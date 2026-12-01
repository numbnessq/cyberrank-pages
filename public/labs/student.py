"""CyberRank. Реализуйте функцию с именем выбранного задания."""
import argparse
import json
from pathlib import Path


def auth_ids(data):
    raise NotImplementedError("Извлеките уникальные идентификаторы отказов входа")


def timeline(data):
    raise NotImplementedError("Постройте хронологию с учётом часовых поясов")


def http_outcome(data):
    raise NotImplementedError("Прочитайте статус, заголовок X-Trace и JSON-тело")


def dns_inventory(data):
    raise NotImplementedError("Соберите подтверждённые записи A и AAAA")


def file_hash(data):
    raise NotImplementedError("Сверьте SHA-256 каждой последовательности байтов")


def bundle_mac(data):
    raise NotImplementedError("Проверьте HMAC-SHA-256 по учебному ключу")


def file_types(data):
    raise NotImplementedError("Определите сигнатуры по первым байтам")


def binary_header(data):
    raise NotImplementedError("Разберите заголовок CRKB и сверьте длину данных")


def permission_report(data):
    raise NotImplementedError("Подготовьте список файлов с правом записи для остальных")


def archive_index(data):
    raise NotImplementedError("Соберите размеры файлов из метаданных ZIP")


def process_chain(data):
    raise NotImplementedError("Обойдите потомков заданного PID")


def body_length(data):
    raise NotImplementedError("Сравните Content-Length с фактическим числом байтов")


TASKS = {
    "auth-ids": auth_ids,
    "timeline": timeline,
    "http-outcome": http_outcome,
    "dns-inventory": dns_inventory,
    "file-hash": file_hash,
    "bundle-mac": bundle_mac,
    "file-types": file_types,
    "binary-header": binary_header,
    "permission-report": permission_report,
    "archive-index": archive_index,
    "process-chain": process_chain,
    "body-length": body_length,
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Запуск одной лабораторной CyberRank")
    parser.add_argument("task", choices=TASKS)
    parser.add_argument("--fixtures", type=Path, default=Path(__file__).with_name("fixtures.json"))
    args = parser.parse_args()
    fixtures = json.loads(args.fixtures.read_text(encoding="utf-8"))
    report = TASKS[args.task](fixtures[args.task])
    print(json.dumps(report, ensure_ascii=False))
