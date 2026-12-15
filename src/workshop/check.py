"""Check the regression suite or replay a student's report from stdin."""
import argparse
import json
import sys

sys.dont_write_bytecode = True
from lab import CATALOG, regression, replay

parser = argparse.ArgumentParser()
parser.add_argument("task", choices=[*CATALOG, "all"])
parser.add_argument("--report", action="store_true", help="read one JSON report from stdin")
opts = parser.parse_args()
if opts.report:
    try:
        report = json.loads(sys.stdin.buffer.read(32769))
        ok = replay(report) and opts.task in ("all", report["code"])
    except (ValueError, RecursionError):
        ok = False
    print("Повторная проверка пройдена." if ok else "Данные не подтверждены.")
    sys.exit(0 if ok else 1)

success = True
for name, cls in CATALOG.items():
    if opts.task not in (name, "all"):
        continue
    case = cls()
    baseline = bool(regression(case, case.initial))
    reference = not regression(case, case.reference)
    mutants = list(case.mutants())
    failed = [label for label, policy in mutants if not regression(case, policy)]
    print(f"{name} · исходная отклонена: {baseline} · эталон прошёл: {reference} · отклонено {len(mutants)-len(failed)}/{len(mutants)}")
    if failed:
        print("Не обнаружены:", *failed)
    success &= baseline and reference and not failed and len(mutants) >= 3
sys.exit(0 if success else 1)
