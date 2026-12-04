import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LABS = ROOT / "public" / "labs"


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


checker = load("checker", LABS / "check.py")
reference = load("reference", ROOT / "src" / "ctf-reference.py")


class PythonCtfTests(unittest.TestCase):
    def test_fresh_inputs_match_all_reference_functions(self):
        for expected_policy in [True, False]:
            generated = checker.fresh_cases(expected_policy)
            another = checker.fresh_cases(expected_policy)
            self.assertEqual(set(generated), set(reference.TASKS))
            for name, run in reference.TASKS.items():
                with self.subTest(name=name):
                    data, expected = generated[name]
                    self.assertNotEqual(data, another[name][0])
                    self.assertEqual(run(data), expected)

    def test_report_requires_a_solution_that_generalizes(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory)
            for name in ("check.py", "fixtures.json"):
                shutil.copyfile(LABS / name, target / name)
            student = target / "student.py"
            shutil.copyfile(ROOT / "src" / "ctf-reference.py", student)
            challenge = "1" * 32
            command = [sys.executable, "-X", "utf8", str(target / "check.py"),
                       "auth-ids", "--challenge", challenge]

            def execute():
                return subprocess.run(command, capture_output=True, encoding="utf-8", check=False, timeout=15)

            good = execute()
            self.assertEqual(good.returncode, 0, good.stdout + good.stderr)
            report = json.loads(good.stdout.splitlines()[-1])
            self.assertEqual((report["task"], report["challenge"], report["checked"]), ("auth-ids", challenge, 6))
            self.assertNotEqual(report["execution"], json.loads(execute().stdout.splitlines()[-1])["execution"])

            examples = dict([(checker.NORMAL["auth-ids"], checker.EXPECTED["auth-ids"]), *checker.VARIATIONS["auth-ids"]])
            student.write_text(
                "import json, sys\nfrom pathlib import Path\n"
                f"examples = {examples!r}\n"
                'data = json.loads(Path(sys.argv[-1]).read_text(encoding="utf-8"))["auth-ids"]\n'
                "print(json.dumps(examples.get(data, [])))\n",
                encoding="utf-8",
            )
            bad = execute()
            self.assertEqual(bad.returncode, 1, bad.stdout + bad.stderr)
            self.assertIn("случай 4", bad.stdout)
            self.assertNotIn(challenge, bad.stdout)


if __name__ == "__main__":
    unittest.main()
