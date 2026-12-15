import http.client
import json
from pathlib import Path
import subprocess
import sys
import unittest
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1] / "src/workshop"
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True
import lab


class Workshop(unittest.TestCase):
    def start(self, seconds=20):
        proc = subprocess.Popen([sys.executable, "-B", "-c", f"import lab;lab.serve(0,'B1',{seconds})"],
                                cwd=ROOT, stdout=subprocess.PIPE, text=True)
        self.addCleanup(proc.stdout.close)
        self.addCleanup(proc.wait)
        self.addCleanup(proc.terminate)
        url = urlparse(proc.stdout.readline().strip())
        self.assertEqual(url.hostname, "127.0.0.1")
        self.assertGreater(url.port, 0)
        return proc, url.port

    def request(self, port, path, body=None, headers=None):
        with_connection = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
        try:
            with_connection.request("GET" if body is None else "POST", path, body, headers or {})
            response = with_connection.getresponse()
            return response.status, json.loads(response.read())
        finally:
            with_connection.close()

    def test_catalog_matches_site(self):
        manifest = json.loads((ROOT / "catalog.json").read_text())
        self.assertEqual(len(manifest), 45)
        self.assertEqual(list(manifest), list(lab.CATALOG))
        for code, cls in lab.CATALOG.items():
            self.assertEqual(manifest[code], dict(title=cls.title, level=cls.level, scope=cls.scope, mission=cls.mission))
            self.assertEqual(len(cls.hints), 3)
            self.assertTrue(cls.review)

    def test_b1_http(self):
        _, port = self.start()
        _, state = self.request(port, "/state/B1")
        case = lab.Attempt("B1",state["seed"]).case
        def call(i):
            method, number, ticket = state["orders"][i]
            conn = http.client.HTTPConnection("127.0.0.1",port,timeout=3)
            try:
                conn.request(method, "/api/orders/"+str(number), headers={"X-Card-Session":ticket})
                response = conn.getresponse()
                body = response.read()
                return response.status, json.loads(body)["result"] if body else ""
            finally:
                conn.close()
        for i,p in enumerate(case.probes):
            text = case.run(p,case.initial)
            self.assertEqual(call(i), (int(text[:3]),text if not text.startswith("204") else ""))
        normal = next(i for i,p in enumerate(case.probes) if p.args==(0,0,"GET"))
        issue = next(i for i,p in enumerate(case.probes) if p.args==(0,1,"GET"))
        data=dict(op="submit",nonce=state["nonce"],finding="Карточка соседа доступна при чтении",impact="Покупатель видит чужую открытку",
                  normal=normal,issue=issue,policy=case.reference)
        status,result=self.request(port,"/action/B1",json.dumps(data),{"Content-Type":"application/json"})
        self.assertEqual(status,200)
        self.assertTrue(lab.replay(result["report"]))
        for i,p in enumerate(case.probes):
            self.assertEqual(call(i),(int(p.expected[:3]),p.expected if not p.expected.startswith("204") else ""))

    def test_attachments_and_clock(self):
        _, port = self.start()
        for path in ("/access.log", "/trace.pcap"):
            conn = http.client.HTTPConnection("127.0.0.1",port,timeout=3)
            try:
                conn.request("GET",path)
                res=conn.getresponse()
                self.assertEqual(res.status,200)
                blob=res.read()
                if path.endswith("log"):
                    self.assertEqual(len(blob.splitlines()),2000)
                else:
                    self.assertEqual(blob[:4],bytes.fromhex("d4c3b2a1"))
                    self.assertEqual(int.from_bytes(blob[32:36],"little"),len(blob)-40)
            finally:
                conn.close()
        exam=lab.Attempt("F5")
        self.assertEqual(exam.state()["remaining"],1200)
        exam.started -= 1201
        with self.assertRaises(ValueError):
            exam.action({"op":"hint"})

    def test_expiry(self):
        self.assertEqual(lab.LIFETIME, 3600)
        server, port = self.start(0.45)
        self.assertEqual(self.request(port, "/state/B1")[0], 200)
        self.assertEqual(server.wait(timeout=3), 0)
        with self.assertRaises(OSError):
            self.request(port, "/state/B1")

    def test_boundary_and_fresh_runs(self):
        _, port = self.start()
        _, other = self.start()
        for code in lab.CATALOG:
            route = "/state/" + code
            action = "/action/" + code
            headers = {"Content-Type": "application/json"}
            self.assertEqual(self.request(port, route, headers={"Host": "invalid.test"})[0], 403)
            self.assertEqual(self.request(port, action, "x" * 8193, headers)[0], 413)
            self.assertEqual(self.request(port, action, "{}", {**headers, "Origin": "http://invalid.test"})[0], 403)
            self.assertEqual(self.request(port, action, "{}", headers)[0], 409)
            first = self.request(port, route)[1]
            second = self.request(other, route)[1]
            for key in ["seed", "nonce", "probes"]:
                self.assertNotEqual(first[key], second[key])
            reset = json.dumps(dict(op="reset", nonce=first["nonce"]))
            result, fresh = self.request(port, action, reset, headers)
            self.assertEqual(result, 200)
            self.assertNotEqual(first["seed"], fresh["seed"])
            self.assertEqual(self.request(port, action, reset, headers)[0], 409)

    def test_all_rules(self):
        for code, cls in lab.CATALOG.items():
            for _ in range(3):
                c = cls()
                self.assertTrue(lab.regression(c, c.initial), code)
                self.assertEqual(lab.regression(c, c.reference), [], code)
                mutants = list(c.mutants())
                self.assertGreaterEqual(len(mutants), 3)
                for key, policy in mutants:
                    self.assertTrue(lab.regression(c, policy), (code,key))
                with self.assertRaises(ValueError):
                    c.verify({"expected": [p.expected for p in c.probes]})

    def test_evidence_and_replay(self):
        for code in lab.CATALOG:
            attempt = lab.Attempt(code)
            for _ in range(4):
                attempt.action({"op": "hint"})
            c = attempt.case
            normal, issue = next((i,j) for i,a in enumerate(c.probes) for j,b in enumerate(c.probes)
                                 if a.normal and c.run(b,c.initial) != b.expected and
                                 (code != "B1" or a.args[::2] == b.args[::2]))
            data = dict(normal=normal, issue=issue, finding="Неверный результат для второй пробы",
                        impact="Нарушено правило выдачи информации", policy=c.reference)
            with self.assertRaises(ValueError):
                attempt.submit(data)
            attempt.record(normal)
            attempt.record(issue)
            with self.assertRaises(ValueError):
                attempt.submit({**data, "issue": normal})
            if getattr(c,"all_issues",False):
                with self.assertRaises(ValueError):
                    attempt.submit(data)
                for i in range(len(c.probes)):
                    attempt.record(i)
            attempt.submit({**data, "policy": c.initial})
            self.assertTrue(attempt.errors)
            self.assertIsNone(attempt.report)
            attempt.submit(data)
            self.assertEqual(attempt.report["score"], 85)
            self.assertTrue(lab.replay(attempt.report))
            self.assertFalse(lab.replay({**attempt.report, "seed": lab.Attempt(code).case.seed}))
            self.assertFalse(lab.replay({**attempt.report, "evidence": []}))
            self.assertFalse(lab.replay({**attempt.report, "retest": []}))
            self.assertFalse(lab.replay({**attempt.report, "score":100}))


if __name__ == "__main__":
    unittest.main()
