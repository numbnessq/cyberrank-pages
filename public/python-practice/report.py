"""CyberRank. Реализуйте две функции, затем запустите тесты."""
import argparse
import json
from pathlib import Path


def summarize(lines):
    """Верните число уникальных отказов по каждому пользователю.

    lines — итерируемая последовательность строк JSONL. Игнорируйте пустые
    строки, повреждённые записи и другие типы событий. Полные правила в README.
    """
    raise NotImplementedError("Реализуйте подсчёт отказов")


def make_report(lines):
    """Верните полный отчёт: denied_by_user, denied_total и invalid_lines."""
    raise NotImplementedError("Реализуйте подсчёт повреждённых строк и итогов")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Сводка отказов входа")
    parser.add_argument("log", type=Path)
    args = parser.parse_args()
    with args.log.open(encoding="utf-8") as stream:
        print(json.dumps(make_report(stream), ensure_ascii=False))
