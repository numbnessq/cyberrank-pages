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

# Integration tests for the independent, live HTTP exercise. Run via unittest discovery.
class LiveHttpPracticeTest(unittest.TestCase):
    def setUp(self):
        self.server = module.ThreadingHTTPServer(("127.0.0.1", 0), module.LabHandler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def reply(self, path, body=None, headers=None):
        request = Request(self.base + path, data=None if body is None else json.dumps(body).encode(),
                          headers=({"Content-Type": "application/json"} if body is not None else {}) | (headers or {}))
        try:
            with urlopen(request, timeout=3) as reply:
                return reply.status, dict(reply.headers), reply.read()
        except HTTPError as reply:
            return reply.code, dict(reply.headers), reply.read()

    def trial(self, previous=None):
        import re
        status, _, page = self.reply("/training" + ("?from=" + previous if previous else ""))
        self.assertEqual(status, 200)
        self.assertIn(b"CyberRank", page)
        match = re.search(rb"const token='([0-9a-f]{16})'", page)
        self.assertIsNotNone(match)
        return match.group(1).decode()

    def observe(self, token):
        status, headers, raw = self.reply(f"/training/{token}/jobs", {"document": "demo"})
        self.assertEqual(status, 202)
        location = headers["Location"]
        self.assertEqual(json.loads(raw)["state"], "QUEUED")
        busy, busy_headers, _ = self.reply(location)
        self.assertEqual(busy, 503)
        result, result_headers, data = self.reply(location)
        self.assertEqual(result, 200)
        state = json.loads(data)["state"]
        self.assertIn(state, ("PRINTED", "PAPER_EMPTY"))
        self.assertEqual(json.loads(data)["job"], location.split("/")[-1])
        ids = [headers["X-Request-ID"], busy_headers["X-Request-ID"], result_headers["X-Request-ID"]]
        self.assertEqual(len(set(ids)), 3)
        return {"post_status": "202", "post_id": ids[0], "location": location,
                "busy_status": "503", "busy_id": ids[1], "retry": busy_headers["Retry-After"],
                "result_status": "200", "result_id": ids[2], "state": state,
                "accepted_meaning": "accepted", "busy_meaning": "unknown",
                "outcome": "done" if state == "PRINTED" else "not_done"}

    def check(self, token, answers):
        status, _, raw = self.reply(f"/training/{token}/check", answers)
        return status, json.loads(raw)

    def test_positive_and_changed_trial_rejects_old_evidence(self):
        one, two = self.trial(), self.trial()
        a, b = self.observe(one), self.observe(two)
        self.assertNotEqual(a["location"], b["location"])
        self.assertNotEqual(a["post_id"], b["post_id"])
        self.assertEqual(self.check(one, a), (200, {"ok": True, "issues": []}))
        self.assertEqual(self.check(two, b), (200, {"ok": True, "issues": []}))
        status, result = self.check(two, a)
        self.assertEqual(status, 422)
        self.assertFalse(result["ok"])
        self.assertGreaterEqual(len(result["issues"]), 4)
        control = self.trial(one)
        c = self.observe(control)
        self.assertNotEqual(c["state"], a["state"])
        self.assertNotEqual(c["retry"], a["retry"])
        self.assertEqual(self.check(control, c)[0], 200)
        self.assertEqual(self.check(control, a)[0], 422)

    def test_wrong_semantics_and_mismatched_response_id_rejected(self):
        token = self.trial()
        a = self.observe(token)
        for patch in ({"busy_id": a["post_id"]}, {"location": "/training/wrong"},
                      {"retry": "999"}, {"accepted_meaning": "done"},
                      {"busy_meaning": "failed"}, {"state": "QUEUED"},
                      {"outcome": "not_done" if a["outcome"] == "done" else "done"}):
            status, data = self.check(token, a | patch)
            self.assertEqual(status, 422)
            self.assertFalse(data["ok"])
            self.assertTrue(data["issues"])
        self.assertEqual(self.check(token, a)[0], 200)

    def test_requires_observed_responses_and_confines_local_traffic(self):
        token = self.trial()
        self.assertEqual(self.check(token, {})[0], 422)
        path = f"/training/{token}/jobs"
        self.assertEqual(self.reply(path, {"document": "not-demo"})[0], 400)
        self.assertEqual(self.reply(path, {"document": "demo"}, {"Origin": "https://example.test"})[0], 403)
        self.assertEqual(self.reply(path, {"document": "demo"}, {"Host": "example.test"})[0], 403)
        self.assertEqual(self.reply(path, {"document": "demo"})[0], 202)
        self.assertEqual(self.reply(path, {"document": "demo"})[0], 409)
        self.assertEqual(self.check(token, {})[0], 422)
        self.assertEqual(self.server.server_address[0], "127.0.0.1")


if __name__ == "__main__":
    unittest.main()
