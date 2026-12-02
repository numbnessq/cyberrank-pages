"""Учебный HTTP-сервис с синтетическими ответами. Только 127.0.0.1."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class LabHandler(BaseHTTPRequestHandler):
    def send_json(self, status, trace, body, include_body=True):
        payload = json.dumps(body, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Trace", trace)
        self.end_headers()
        if include_body:
            self.wfile.write(payload)

    def serve_fixture(self, include_body):
        paths = {
            "/health": (200, "lab-health", {"state": "ready"}),
            "/jobs/request": (202, "lab-job", {"state": "queued"}),
            "/jobs/result": (200, "lab-job", {"state": "ready"}),
        }
        status, trace, body = paths.get(
            self.path, (404, "lab-missing", {"state": "missing"})
        )
        self.send_json(status, trace, body, include_body)

    def do_GET(self):
        self.serve_fixture(include_body=True)

    def do_HEAD(self):
        self.serve_fixture(include_body=False)


def main():
    parser = argparse.ArgumentParser(description="Запустить учебный сервис на 127.0.0.1")
    parser.add_argument("--port", type=int, default=8765, help="0 выбирает свободный локальный порт")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), LabHandler) as server:
        print(f"http://127.0.0.1:{server.server_port} · остановка Ctrl+C", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
