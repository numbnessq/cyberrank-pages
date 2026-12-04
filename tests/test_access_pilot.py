import json
from copy import deepcopy
import sys
import threading
import unittest
from unittest.mock import patch
from pathlib import Path
from urllib.request import urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "public" / "labs"))
from access_pilot import LocalAuditServer, audit, new_records, read_record, regression


class ObjectAccessPilotTests(unittest.TestCase):
    def assert_access_report(self, rows):
        self.assertEqual([row["status"] for row in rows], [200, 404, 404])
        self.assertEqual(rows[1]["response"], rows[2]["response"])
        self.assertEqual([row["journal"]["decision"] for row in rows], ["allowed", "denied", "denied"])

    def test_owner_boundary_and_indistinguishable_denials(self):
        records, (own, foreign, missing) = new_records()
        code, result, audit = read_record(records, "editor-a", own)
        self.assertEqual((code, result["record"], audit), (200, own, "allowed"))
        denied = read_record(records, "editor-a", foreign)
        self.assertEqual(denied, (404, {"status": "not-found"}, "denied"))
        self.assertEqual(denied, read_record(records, "editor-a", missing))
        self.assertEqual(read_record(records, "editor-b", foreign)[0], 200)
        self.assertEqual(read_record(records, "editor-b", own)[0], 404)

    def test_http_server_stays_on_loopback_and_evidence_agrees(self):
        with LocalAuditServer(0) as server:
            self.assertEqual(server.server_address[0], "127.0.0.1")
            run = threading.Thread(target=server.serve_forever)
            run.start()
            try:
                with urlopen(f"http://127.0.0.1:{server.server_port}/checks", timeout=3) as response:
                    rows = json.load(response)["checks"]
                self.assert_access_report(rows)
                with urlopen(f"http://127.0.0.1:{server.server_port}/regression", timeout=3) as response:
                    report = json.load(response)
                self.assertTrue(report["passed"])
                self.assertEqual([row["status"] for row in report["checks"]], [200, 200, 404, 404, 404, 404])
            finally:
                server.shutdown()
                run.join()

    def test_regression_detects_incorrect_denial_metadata(self):
        def changed_policy(records, actor, key):
            result = read_record(records, actor, key)
            if actor == "guest":
                return 404, {"status": "denied"}, "denied"
            return result

        with patch("access_pilot.read_record", side_effect=changed_policy):
            report = regression(*new_records())
        self.assertFalse(report["passed"])
        self.assertEqual([check["case"] for check in report["checks"] if not check["passed"]], ["guest"])

    def test_changed_evidence_does_not_pass_regression(self):
        rows = audit(*new_records())["checks"]
        self.assert_access_report(rows)
        for index, field, invalid in ((1, "status", 200), (0, "status", 404),
                                      (1, "response", {"status": "foreign"})):
            with self.subTest(index=index, field=field):
                changed = deepcopy(rows)
                changed[index][field] = invalid
                with self.assertRaises(AssertionError):
                    self.assert_access_report(changed)


if __name__ == "__main__":
    unittest.main()
