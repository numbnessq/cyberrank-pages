"""CyberRank. Запускает выбранную реализацию на основном и новом наборе."""
import argparse
import hashlib
import hmac
import io
import json
import base64
import re
import secrets
import struct
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path


FOLDER = Path(__file__).resolve().parent
NORMAL = json.loads((FOLDER / "fixtures.json").read_text(encoding="utf-8"))


def make_zip(files):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, contents in files:
            archive.writestr(zipfile.ZipInfo(name), contents)
    return buffer.getvalue().hex()


EXPECTED = {
    "auth-ids": ["K1", "K4"],
    "timeline": ["dns", "tcp", "http"],
    "http-outcome": {"code": 202, "trace": "t2", "delivered": False},
    "dns-inventory": {"edge.test.": ["192.0.2.7", "2001:db8::7"]},
    "file-hash": {"journal.txt": True, "note.txt": False},
    "bundle-mac": ["alpha"],
    "file-types": {"photo.txt": "PNG", "packet.png": "ZIP", "empty.pdf": "unknown", "notes": "PDF"},
    "binary-header": {"version": 3, "payload_size": 4},
    "permission-report": ["/srv/public/a.txt", "/var/tmp/open handbook"],
    "archive-index": {"journal/note.txt": 4, "empty": 0},
    "process-chain": [12, 19, 57],
    "body-length": {"declared": 4, "actual": 4, "consistent": True},
    "group-members": ["ana", "mo"],
    "listener-inventory": {"loopback": [8080], "other": [80, 8080]},
    "decode-token": {"a": "ежи", "b": "hi", "c": None, "d": None},
    "strings-offsets": [{"offset": 1, "text": "PREP"}, {"offset": 6, "text": "Ab ~"}, {"offset": 11, "text": "END!"}],
    "section-table": [{"offset": 13, "size": 3}, {"offset": 16, "size": 2}],
    "log-rate": [{"start": 0, "account": "ana", "count": 2}, {"start": 5, "account": "bob", "count": 2}],
    "delivery-evidence": {"mismatch": ["R1"], "confirmed": ["R4"], "incomplete": ["R2", "R3"]},
    "artifact-intake": {"missing": ["timeline.txt"], "unexpected": ["notes.txt"], "changed": ["capture.txt"], "verified": ["audit/login.json"]},
    "identity-triage": ["A8", "Z9"],
    "control-retest": {"guest-read": "fixed", "owner-read": "stable", "revoked-session": "open", "audit-event": "fixed", "backup-restore": "missing"},
}
VARIATIONS = {
    "auth-ids": [
        ("result=denied  action=login request=N9\nrequest=N8 action=logout result=denied\nrequest=N7 action=login result=denied", ["N9", "N7"]),
        ("request=Q1 action=login result=ok", []),
    ],
    "timeline": [
        ([{"id": "z", "at": "2026-03-01T22:00:00Z"}, {"id": "a", "at": "2026-03-02T01:00:00+03:00"}, {"id": "x", "at": "2026-03-01T21:59:00Z"}], ["x", "a", "z"]),
    ],
    "http-outcome": [
        ('HTTP/1.1 200 OK\r\nx-TRACE: new:17\r\n\r\n{"state":"ready"}', {"code": 200, "trace": "new:17", "delivered": True}),
        ('HTTP/1.1 202 Accepted\r\nX-Trace: t3\r\n\r\n{"state":"ready"}', {"code": 202, "trace": "t3", "delivered": False}),
    ],
    "dns-inventory": [
        ("API.test. 1 IN A 192.0.2.9\napi.test. 2 IN A 192.0.2.9\napi.test. 4 IN AAAA 192.0.2.10\napi.test. 4 IN A 999.0.0.3", {"api.test.": ["192.0.2.9"]}),
    ],
    "file-hash": [
        ({"files": [{"name": "unknown", "hex": ""}, {"name": "empty", "hex": ""}], "expected": {"empty": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"}}, {"unknown": False, "empty": True}),
    ],
    "bundle-mac": [
        ({"key": NORMAL["bundle-mac"]["key"], "messages": [
            {"id": "continued", "body": "4869205468657265", "tag": NORMAL["bundle-mac"]["messages"][0]["tag"].upper()},
            {"id": "altered", "body": "4869205468657265", "tag": "00" * 32},
        ]}, ["continued"]),
    ],
    "file-types": [
        ([{"name": "new", "hex": "4749463839613030"}, {"name": "short", "hex": "89504e47"}], {"new": "GIF", "short": "unknown"}),
    ],
    "binary-header": [
        ("43524b423c020003000000010203", {"version": 2, "payload_size": 3}),
        ("43524b423c0200030000000102", None),
        ("0000000000", None),
    ],
    "permission-report": [
        ("777 /demo/a\n621 /demo/b\n642 /demo/c\n179 /wrong\n-rw-rw-rw- /broken", ["/demo/a", "/demo/c"]),
        ("644 /locked", []),
    ],
    "archive-index": [
        (make_zip([("dir/", b""), ("dir/result.txt", b"several"), ("flag", b"x")]), {"dir/result.txt": 7, "flag": 1}),
        (make_zip([]), {}),
    ],
    "process-chain": [
        ({"root": 11, "snapshot": [{"pid": 11, "ppid": 13, "comm": "s"}, {"pid": 13, "ppid": 11, "comm": "t"}]}, [13]),
        ({"root": 11, "snapshot": [{"pid": 13, "ppid": 11, "comm": "t"}]}, []),
    ],
    "body-length": [
        ((b"HTTP/1.1 200 OK\r\ncontent-LENGTH: 2\r\n\r\n" + "ёж".encode("utf-8")).hex(), {"declared": 2, "actual": 4, "consistent": False}),
        (b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n".hex(), {"declared": 0, "actual": 0, "consistent": True}),
    ],
    "group-members": [
        ({"group": "logs", "entries": "log:x:1:no\nlogs:x:2:b,a,z"}, ["a", "b", "z"]),
        ({"group": "logs", "entries": "Logs:x:1:other\nlogs:x:2"}, []),
    ],
    "listener-inventory": [
        ("LISTEN 0 64 127.0.0.2:53 0.0.0.0:*\nLISTEN 0 64 [2001:db8::5]:443 [::]:*", {"loopback": [53], "other": [443]}),
        ("ESTAB 0 0 192.0.2.5:9 192.0.2.1:99", {"loopback": [], "other": []}),
    ],
    "decode-token": [
        ([{"id": "empty", "encoded": ""}, {"id": "truncated", "encoded": "aGk"}, {"id": "valid", "encoded": "YQ=="}],
         {"empty": "", "truncated": None, "valid": "a"}),
    ],
    "strings-offsets": [
        ({"blob": "0041420041427f43", "min": 2}, [{"offset": 1, "text": "AB"}, {"offset": 4, "text": "AB"}]),
        ({"blob": "00ff007f", "min": 1}, []),
    ],
    "section-table": [
        ("43525354020d0003000f0002006162636465", None),
        ("43525354010a00000000", None),
        ("43525354010a00", None),
        ("4352535400", []),
    ],
    "log-rate": [
        ({"threshold": 2, "events": [
            {"id": "a", "minute": 4, "account": "x", "result": "denied"},
            {"id": "a", "minute": 4, "account": "x", "result": "denied"},
            {"id": "b", "minute": 5, "account": "x", "result": "denied"},
        ]}, []),
        ({"threshold": 1, "events": [
            {"id": "a", "minute": 0, "account": "z", "result": "denied"},
            {"id": "a", "minute": 0, "account": "b", "result": "denied"},
        ]}, [{"start": 0, "account": "b", "count": 1}, {"start": 0, "account": "z", "count": 1}]),
    ],
    "delivery-evidence": [
        ({"dns": "", "requests": [{"id": "Q", "host": "missing.test.", "ip": "192.0.2.9", "status": 200}], "receipts": ["Q"]},
         {"mismatch": ["Q"], "confirmed": [], "incomplete": []}),
        ({"dns": "host.test. 2 IN A 192.0.2.9", "requests": [
            {"id": "R6", "host": "host.test.", "ip": "192.0.2.9", "status": 200},
            {"id": "R2", "host": "host.test.", "ip": "192.0.2.9", "status": 200},
        ], "receipts": ["R2", "R6"]}, {"mismatch": [], "confirmed": ["R2", "R6"], "incomplete": []}),
    ],
    "artifact-intake": [
        ({"archive": make_zip([]), "manifest": {"expected": {"size": 0, "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"}}},
         {"missing": ["expected"], "unexpected": [], "changed": [], "verified": []}),
        ({"archive": make_zip([("dir/", b""), ("a", b"")]), "manifest": {"a": {"size": 1, "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"}}},
         {"missing": [], "unexpected": [], "changed": ["a"], "verified": []}),
    ],
    "identity-triage": [
        ({"process": {"root": 10, "snapshot": [{"pid": 8, "ppid": 10, "comm": "auth"}]}, "events": NORMAL["identity-triage"]["events"]}, []),
        ({"process": NORMAL["identity-triage"]["process"], "events": "\n".join(
            json.dumps({"id": name, "pid": 9, "action": action, "result": result, "at": "2026-03-01T22:00:00Z"})
            for name, action, result in [("Z", "login", "denied"), ("A", "login", "denied"), ("X", "logout", "denied"), ("Y", "login", "allowed")]
        )}, ["A", "Z"]),
    ],
    "control-retest": [
        ({"policy": {"publish": "denied"}, "before": [{"id": "publish", "actual": "denied"}],
          "after": [{"id": "publish", "actual": "allowed"}, {"id": "ignored", "actual": "allowed"}]}, {"publish": "broken"}),
        ({"policy": {"read": "allowed", "write": "denied"}, "before": [],
          "after": [{"id": "read", "actual": "allowed"}]}, {"read": "missing", "write": "missing"}),
    ],
}


def fresh_cases(ok):
    rng = secrets.SystemRandom()
    word = secrets.token_hex(6)
    other = secrets.token_hex(6)
    octet = rng.randrange(16, 250)
    first, second = sorted(rng.sample(range(21, 100), 2))
    ip = f"192.0.2.{octet}"
    host = f"n-{word}.test."
    payload = (word + "ёж").encode()
    key = secrets.token_bytes(32)
    digest = hashlib.sha256(payload).hexdigest()
    valid_tag = hmac.digest(key, payload, "sha256").hex()
    port = rng.randrange(1024, 49152)
    size = rng.randrange(1, 25)
    start = rng.randrange(2, 20) * 5
    name = f"events/{word}.txt"
    scope = "127.0.0.1" if ok else ip
    snapshots = [{"pid": first, "ppid": 1}, {"pid": second, "ppid": first}]
    process = {"root": first, "snapshot": snapshots}
    event = {"id": word, "pid": second, "action": "login", "result": "denied", "at": "2026-03-01T22:00:00Z"}
    state = "ready" if ok else "queued"
    head = f"HTTP/1.1 200 OK\r\nContent-Length: {len(payload) + int(not ok)}\r\n\r\n"
    permissions = "646" if ok else "640"
    archive = make_zip([(name, payload)])
    return {
        "auth-ids": (f"request={word} result=denied action=login\naction=login request={other} result=ok", [word]),
        "timeline": ([{"id": other, "at": "2026-03-01T01:00:00-03:00"}, {"id": word, "at": "2026-03-01T03:59:00Z"}], [word, other]),
        "http-outcome": (f'HTTP/1.1 200 OK\r\nX-Trace: {word}\r\n\r\n{{"state":"{state}"}}', {"code": 200, "trace": word, "delivered": ok}),
        "dns-inventory": (f"{host.upper()} {first} IN A {ip}\n{host} {second} IN A {ip}", {host: [ip]}),
        "file-hash": ({"files": [{"name": word, "hex": payload.hex()}], "expected": {word: digest if ok else "0" * 64}}, {word: ok}),
        "bundle-mac": ({"key": key.hex(), "messages": [{"id": word, "body": payload.hex(), "tag": valid_tag if ok else "0" * 64}]}, [word] if ok else []),
        "file-types": ([{"name": name, "hex": ((b"GIF89a" if ok else b"other") + payload).hex()}], {name: "GIF" if ok else "unknown"}),
        "binary-header": ((b"CRKB>" + struct.pack(">HI", first, size) + bytes(size + int(not ok))).hex(), {"version": first, "payload_size": size} if ok else None),
        "permission-report": (f"{permissions} /tmp/{word}\n644 /tmp/{other}", [f"/tmp/{word}"] if ok else []),
        "archive-index": (archive, {name: len(payload)}),
        "process-chain": ({**process, "root": first if ok else second, "snapshot": snapshots[::-1]}, [second] if ok else []),
        "body-length": ((head.encode() + payload).hex(), {"declared": len(payload) + int(not ok), "actual": len(payload), "consistent": ok}),
        "group-members": ({"group": word, "entries": f"{word}:x:{first}:{other},{other},a"}, sorted(["a", other])),
        "listener-inventory": (f"LISTEN 0 64 {scope}:{port} 0.0.0.0:*", {"loopback": [port] if ok else [], "other": [] if ok else [port]}),
        "decode-token": ([{"id": word, "encoded": base64.b64encode(payload).decode()}, {"id": other, "encoded": "#"}], {word: payload.decode(), other: None}),
        "strings-offsets": ({"blob": (bytes(size) + word.encode() + b"\x00").hex(), "min": 5}, [{"offset": size, "text": word}]),
        "section-table": ((b"CRST\x01" + struct.pack("<HH", 9, size) + bytes(size - int(not ok))).hex(), [{"offset": 9, "size": size}] if ok else None),
        "log-rate": ({"threshold": 2, "events": [{"id": ident, "minute": start + i, "account": word, "result": "denied"} for i, ident in enumerate([word, other if ok else word])]}, [{"start": start, "account": word, "count": 2}] if ok else []),
        "delivery-evidence": ({"dns": f"{host} 30 IN A {ip}", "requests": [{"id": word, "host": host, "ip": ip, "status": 200}], "receipts": [word] if ok else []}, {"mismatch": [], "confirmed": [word] if ok else [], "incomplete": [] if ok else [word]}),
        "artifact-intake": ({"archive": archive, "manifest": {name: {"size": len(payload), "sha256": digest if ok else "0" * 64}}}, {"missing": [], "unexpected": [], "changed": [] if ok else [name], "verified": [name] if ok else []}),
        "identity-triage": ({"process": process, "events": json.dumps(event if ok else {**event, "pid": first})}, [word] if ok else []),
        "control-retest": ({"policy": {word: "denied"}, "before": [{"id": word, "actual": "allowed"}], "after": [{"id": word, "actual": "denied" if ok else "allowed"}]}, {word: "fixed" if ok else "open"}),
    }


def verify(task, solution, temp):
    fixtures = [(NORMAL[task], EXPECTED[task]), *VARIATIONS[task],
                *(fresh_cases(ok)[task] for ok in (True, False, secrets.choice((True, False))))]
    for index, (data, expected) in enumerate(fixtures, start=1):
        temp.write_text(json.dumps({task: data}, ensure_ascii=False), encoding="utf-8")
        try:
            result = subprocess.run(
                [sys.executable, "-X", "utf8", "-I", "-B", str(solution), task, "--fixtures", str(temp)],
                capture_output=True, encoding="utf-8", timeout=5, check=False,
            )
            if result.returncode:
                raise ValueError(f"выход с кодом {result.returncode} (реализация не выполнена или завершилась ошибкой)")
            report = json.loads(result.stdout)
            same = json.dumps(report, sort_keys=True) == json.dumps(expected, sort_keys=True)
            if not same:
                raise ValueError("результат отличается по значению или типу")
        except (ValueError, subprocess.TimeoutExpired) as error:
            print(f"{task}: случай {index} из {len(fixtures)} — {error}")
            return 0
    print(f"{task}: проверено {len(fixtures)} случаев")
    return len(fixtures)


def main():
    parser = argparse.ArgumentParser(description="Проверка решения CyberRank")
    parser.add_argument("task", choices=[*NORMAL, "all"])
    parser.add_argument("--module", choices=["student", "reference"], default="student")
    parser.add_argument("--challenge", help="Код задания из текущей попытки в личном CTF")
    args = parser.parse_args()
    if args.challenge is not None and (args.task == "all" or args.module != "student" or
            not re.fullmatch(r"[a-f0-9]{32}", args.challenge)):
        parser.error("--challenge требует одно задание, реализацию student и 32 символа кода из CyberRank")
    solution = FOLDER / f"{args.module}.py"
    repository_reference = FOLDER.parent.parent / "src" / "ctf-reference.py"
    if args.module == "reference" and not solution.is_file() and repository_reference.is_file():
        solution = repository_reference
    with tempfile.TemporaryDirectory(prefix="cyberrank-lab-") as directory:
        temp = Path(directory) / "input.json"
        tasks = list(NORMAL) if args.task == "all" else [args.task]
        checked = [verify(task, solution, temp) for task in tasks]
    if args.challenge is not None and checked[0]:
        print(json.dumps({"version": 1, "task": args.task, "challenge": args.challenge,
                          "execution": secrets.token_hex(16), "checked": checked[0]}))
    return 0 if all(checked) else 1


if __name__ == "__main__":
    sys.exit(main())
