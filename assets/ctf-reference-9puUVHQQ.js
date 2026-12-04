var e=`"""CyberRank. Эталонные реализации для самопроверки после решения."""
import argparse
import base64
import binascii
import hashlib
import hmac
import io
import ipaddress
import json
import re
import struct
import zipfile
from datetime import datetime
from pathlib import Path


def auth_ids(data):
    found = {}
    for line in data.splitlines():
        fields = dict(re.findall(r"(?<!\\S)([a-z]+)=([^\\s]+)", line))
        if fields.get("action") == "login" and fields.get("result") == "denied":
            if fields.get("request"):
                found[fields["request"]] = None
    return list(found)


def timeline(data):
    def utc_order(event):
        timestamp = datetime.fromisoformat(event["at"].replace("Z", "+00:00"))
        if timestamp.utcoffset() is None:
            raise ValueError("Для сравнения требуется часовой пояс")
        return timestamp, event["id"]

    return [event["id"] for event in sorted(data, key=utc_order)]


def http_outcome(data):
    head, body = data.split("\\r\\n\\r\\n", 1)
    status, *lines = head.split("\\r\\n")
    headers = {}
    for line in lines:
        name, value = line.split(":", 1)
        headers[name.strip().lower()] = value.strip()
    code = int(status.split()[1])
    state = json.loads(body)["state"]
    return {"code": code, "trace": headers["x-trace"], "delivered": 200 <= code < 300 and code != 202 and state == "ready"}


def dns_inventory(data):
    found = {}
    for line in data.splitlines():
        fields = line.split()
        if len(fields) != 5:
            continue
        name, ttl, scope, kind, value = fields
        if not ttl.isdecimal() or scope != "IN" or kind not in {"A", "AAAA"}:
            continue
        try:
            address = ipaddress.ip_address(value)
        except ValueError:
            continue
        if address.version != (4 if kind == "A" else 6):
            continue
        found.setdefault(name.lower(), set()).add(address.compressed)
    return {name: sorted(values) for name, values in found.items()}


def file_hash(data):
    return {
        item["name"]: hashlib.sha256(bytes.fromhex(item["hex"])).hexdigest() == data["expected"].get(item["name"])
        for item in data["files"]
    }


def bundle_mac(data):
    key = bytes.fromhex(data["key"])
    verified = []
    for item in data["messages"]:
        actual = hmac.digest(key, bytes.fromhex(item["body"]), "sha256")
        if hmac.compare_digest(actual, bytes.fromhex(item["tag"])):
            verified.append(item["id"])
    return verified


def file_types(data):
    headers = [
        (bytes.fromhex("89504e470d0a1a0a"), "PNG"),
        (b"PK\\x03\\x04", "ZIP"),
        (b"%PDF-", "PDF"),
        (b"GIF87a", "GIF"),
        (b"GIF89a", "GIF"),
    ]
    return {
        item["name"]: next((label for magic, label in headers if bytes.fromhex(item["hex"]).startswith(magic)), "unknown")
        for item in data
    }


def binary_header(data):
    blob = bytes.fromhex(data)
    if len(blob) < 11 or blob[:4] != b"CRKB" or blob[4:5] not in {b"<", b">"}:
        return None
    byte_order = blob[4:5].decode("ascii")
    version, length = struct.unpack_from(byte_order + "HI", blob, 5)
    return {"version": version, "payload_size": length} if len(blob) == 11 + length else None


def permission_report(data):
    writable = []
    for line in data.splitlines():
        fields = line.split(maxsplit=1)
        if len(fields) == 2 and re.fullmatch(r"[0-7]{3}", fields[0]) and int(fields[0][-1]) & 2:
            writable.append(fields[1])
    return sorted(writable)


def archive_index(data):
    with zipfile.ZipFile(io.BytesIO(bytes.fromhex(data))) as archive:
        return {entry.filename: entry.file_size for entry in archive.infolist() if not entry.is_dir()}


def process_chain(data):
    root = data["root"]
    snapshot = data["snapshot"]
    if not any(row["pid"] == root for row in snapshot):
        return []
    children = {}
    for row in snapshot:
        children.setdefault(row["ppid"], []).append(row["pid"])
    seen = {root}
    pending = [root]
    while pending:
        for child in children.get(pending.pop(), []):
            if child not in seen:
                pending.append(child)
                seen.add(child)
    return sorted(seen - {root})


def body_length(data):
    head, body = bytes.fromhex(data).split(b"\\r\\n\\r\\n", 1)
    lines = head.split(b"\\r\\n")[1:]
    headers = dict((name.lower(), value.strip()) for name, value in (line.split(b":", 1) for line in lines))
    declared = int(headers[b"content-length"])
    actual = len(body)
    return {"declared": declared, "actual": actual, "consistent": declared == actual}


def delivery_evidence(data):
    known = dns_inventory(data["dns"])
    receipts = set(data["receipts"])
    report = {"mismatch": [], "confirmed": [], "incomplete": []}
    for request in data["requests"]:
        ip = ipaddress.ip_address(request["ip"]).compressed
        if ip not in known.get(request["host"].lower(), []):
            report["mismatch"].append(request["id"])
        elif request["status"] == 200 and request["id"] in receipts:
            report["confirmed"].append(request["id"])
        else:
            report["incomplete"].append(request["id"])
    return {bucket: sorted(ids) for bucket, ids in report.items()}


def group_members(data):
    for line in data["entries"].splitlines():
        fields = line.split(":")
        if len(fields) == 4 and fields[0] == data["group"]:
            return sorted(set(filter(None, fields[3].split(","))))
    return []


def listener_inventory(data):
    buckets = {"loopback": set(), "other": set()}
    for row in data.splitlines():
        fields = row.split()
        if fields and fields[0] == "LISTEN":
            address, port = fields[3].rsplit(":", 1)
            scope = "loopback" if ipaddress.ip_address(address.strip("[]")).is_loopback else "other"
            buckets[scope].add(int(port))
    return {scope: sorted(values) for scope, values in buckets.items()}


def decode_token(data):
    report = {}
    for row in data:
        try:
            report[row["id"]] = base64.b64decode(row["encoded"], validate=True).decode("utf-8")
        except (binascii.Error, ValueError):
            report[row["id"]] = None
    return report


def strings_offsets(data):
    return [
        {"offset": match.start(), "text": match.group().decode("ascii")}
        for match in re.finditer(rb"[\\x20-\\x7e]+", bytes.fromhex(data["blob"]))
        if len(match.group()) >= data["min"]
    ]


def section_table(data):
    blob = bytes.fromhex(data)
    if len(blob) < 5 or blob[:4] != b"CRST":
        return None
    table_end = 5 + 4 * blob[4]
    if table_end > len(blob):
        return None
    sections = sorted(struct.iter_unpack("<HH", blob[5:table_end]))
    boundary = table_end
    for offset, size in sections:
        if not size or offset < boundary or offset + size > len(blob):
            return None
        boundary = offset + size
    return [{"offset": offset, "size": size} for offset, size in sections]


def log_rate(data):
    groups = {}
    for event in data["events"]:
        if event["result"] == "denied":
            start = event["minute"] // 5 * 5
            groups.setdefault((start, event["account"]), set()).add(event["id"])
    return [
        {"start": start, "account": account, "count": len(ids)}
        for (start, account), ids in sorted(groups.items()) if len(ids) >= data["threshold"]
    ]


def artifact_intake(data):
    manifest = data["manifest"]
    with zipfile.ZipFile(io.BytesIO(bytes.fromhex(data["archive"]))) as archive:
        names = {item.filename for item in archive.infolist() if not item.is_dir()}
        changed, verified = [], []
        for name in sorted(names & manifest.keys()):
            content = archive.read(name)
            expected = manifest[name]
            if len(content) == expected["size"] and hashlib.sha256(content).hexdigest() == expected["sha256"]:
                verified.append(name)
            else:
                changed.append(name)
    return {
        "missing": sorted(manifest.keys() - names),
        "unexpected": sorted(names - manifest.keys()),
        "changed": changed,
        "verified": verified,
    }


def identity_triage(data):
    descendants = set(process_chain(data["process"]))
    events = (json.loads(row) for row in data["events"].splitlines() if row.strip())
    return timeline([
        event for event in events
        if event["pid"] in descendants and event["action"] == "login" and event["result"] == "denied"
    ])


def control_retest(data):
    before = {item["id"]: item["actual"] for item in data["before"]}
    after = {item["id"]: item["actual"] for item in data["after"]}
    report = {}
    for name, expected in data["policy"].items():
        if name not in before or name not in after:
            report[name] = "missing"
        elif after[name] == expected:
            report[name] = "stable" if before[name] == expected else "fixed"
        else:
            report[name] = "broken" if before[name] == expected else "open"
    return report


TASKS = {
    "auth-ids": auth_ids,
    "timeline": timeline,
    "http-outcome": http_outcome,
    "dns-inventory": dns_inventory,
    "file-hash": file_hash,
    "bundle-mac": bundle_mac,
    "file-types": file_types,
    "binary-header": binary_header,
    "permission-report": permission_report,
    "archive-index": archive_index,
    "process-chain": process_chain,
    "body-length": body_length,
    "group-members": group_members,
    "listener-inventory": listener_inventory,
    "decode-token": decode_token,
    "strings-offsets": strings_offsets,
    "section-table": section_table,
    "log-rate": log_rate,
    "delivery-evidence": delivery_evidence,
    "artifact-intake": artifact_intake,
    "identity-triage": identity_triage,
    "control-retest": control_retest,
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Запуск одной лабораторной CyberRank")
    parser.add_argument("task", choices=TASKS)
    parser.add_argument("--fixtures", type=Path, default=Path(__file__).with_name("fixtures.json"))
    args = parser.parse_args()
    fixtures = json.loads(args.fixtures.read_text(encoding="utf-8"))
    print(json.dumps(TASKS[args.task](fixtures[args.task]), ensure_ascii=False))
`;export{e as default};