"""Проверка стенда по локальному HTTP, независимо от браузера."""
import importlib.util
import json
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

spec = importlib.util.spec_from_file_location(
    "http_lab", Path(__file__).resolve().parents[1] / "public" / "labs" / "http_lab.py"
)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class HttpLabTest(unittest.TestCase):
    def setUp(self):
        self.server = module.ThreadingHTTPServer(("127.0.0.1", 0), module.LabHandler)
        self.worker = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.worker.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def test_trace_ties_async_request_to_ready_result(self):
        with urlopen(self.base + "/jobs/request", timeout=3) as accepted:
            self.assertEqual(accepted.status, 202)
            self.assertEqual(json.load(accepted), {"state": "queued"})
            trace = accepted.headers["X-Trace"]
        with urlopen(self.base + "/jobs/result", timeout=3) as ready:
            self.assertEqual(ready.status, 200)
            self.assertEqual(ready.headers["X-Trace"], trace)
            self.assertEqual(json.load(ready), {"state": "ready"})

    def test_head_matches_length_and_unknown_route_is_404(self):
        with urlopen(self.base + "/health", timeout=3) as health:
            length = len(health.read())
        with urlopen(Request(self.base + "/health", method="HEAD"), timeout=3) as head:
            self.assertEqual(int(head.headers["Content-Length"]), length)
            self.assertEqual(head.read(), b"")
        with self.assertRaises(HTTPError) as missing:
            urlopen(self.base + "/unknown", timeout=3)
        with missing.exception as error:
            self.assertEqual(error.code, 404)
            self.assertEqual(json.load(error), {"state": "missing"})


if __name__ == "__main__":
    unittest.main()
