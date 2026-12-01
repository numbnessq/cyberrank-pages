"""CyberRank. Запускает выбранную реализацию на основном и новом наборе."""
import argparse
import io
import json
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
}


def verify(task, module, temp):
    fixtures = [(NORMAL[task], EXPECTED[task]), *VARIATIONS[task]]
    for index, (data, expected) in enumerate(fixtures, start=1):
        temp.write_text(json.dumps({task: data}, ensure_ascii=False), encoding="utf-8")
        try:
            result = subprocess.run(
                [sys.executable, "-X", "utf8", "-I", "-B", str(FOLDER / f"{module}.py"), task, "--fixtures", str(temp)],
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
            return False
    print(f"{task}: проверено {len(fixtures)} случаев")
    return True


def main():
    parser = argparse.ArgumentParser(description="Проверка решения CyberRank")
    parser.add_argument("task", choices=[*NORMAL, "all"])
    parser.add_argument("--module", choices=["student", "reference"], default="student")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="cyberrank-lab-") as directory:
        temp = Path(directory) / "input.json"
        tasks = list(NORMAL) if args.task == "all" else [args.task]
        all_passed = all([verify(task, args.module, temp) for task in tasks])
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
