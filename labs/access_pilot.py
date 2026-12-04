"""Loopback demonstration of server-side object authorization on synthetic records."""

import argparse
import json
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def new_records():
    keys = [secrets.token_hex(8) for _ in range(3)]
    return {keys[0]: "editor-a", keys[1]: "editor-b"}, keys


def read_record(records, actor, key):
    owner = records.get(key)
    # Keep the denial body identical for absent and foreign records.
    if owner != actor or owner is None:
        return 404, {"status": "not-found"}, "denied"
    return 200, {"status": "ok", "record": key}, "allowed"


def audit(records, keys):
    rows = []
    for label, actor, key in zip(("own", "other", "missing"), ("editor-a",) * 3, keys):
        code, body, decision = read_record(records, actor, key)
        rows.append({"case": label, "actor": actor, "object": key, "status": code,
                     "response": body, "journal": {"action": "read", "decision": decision}})
    return {"checks": rows}


class LocalAuditServer(ThreadingHTTPServer):
    def __init__(self, port):
        super().__init__(("127.0.0.1", port), AuditHandler)
        self.records, self.keys = new_records()


class AuditHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
            self.send_error(421)
            return
        if self.path not in {"/", "/checks"}:
            self.send_error(404)
            return
        data = json.dumps(audit(self.server.records, self.server.keys), indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def main():
    parser = argparse.ArgumentParser(description="Локальная проверка контроля доступа к объекту")
    parser.add_argument("--port", type=int, default=0, help="0 выбирает свободный порт")
    args = parser.parse_args()
    with LocalAuditServer(args.port) as server:
        print(f"http://127.0.0.1:{server.server_port}/checks", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
