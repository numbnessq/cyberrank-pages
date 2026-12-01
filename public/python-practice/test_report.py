import unittest

from report import make_report, summarize


class ReportTests(unittest.TestCase):
    def test_counts_only_unique_denied_logins(self):
        rows = [
            '{"id":"e1","user":"maya","event":"login","result":"denied"}',
            '{"id":"e1","user":"maya","event":"login","result":"denied"}',
            '{"id":"e2","user":"maya","event":"logout","result":"denied"}',
            '{"id":"e3","user":"dev","event":"login","result":"allowed"}',
            '{"id":"e4","user":"dev","event":"login","result":"denied"}',
            '{"id":"e5","user":"dev","event":"login","result":"denied"}',
        ]
        self.assertEqual(summarize(iter(rows)), {"maya": 1, "dev": 2})

    def test_skip_blank_and_track_invalid(self):
        rows = [
            "",
            "broken",
            "[]",
            '{"id":"e1","user":9,"event":"login","result":"denied"}',
            '{"id":"e2","user":"maya","event":"login","result":"denied"}',
            '{"id":"e3","user":" ","event":"login","result":"denied"}',
            '{"id":"e4","user":"lee","event":"login"}',
        ]
        self.assertEqual(
            make_report(iter(rows)),
            {"denied_by_user": {"maya": 1}, "denied_total": 1, "invalid_lines": 5},
        )

    def test_empty_input(self):
        self.assertEqual(
            make_report(iter([])),
            {"denied_by_user": {}, "denied_total": 0, "invalid_lines": 0},
        )


if __name__ == "__main__":
    unittest.main()
