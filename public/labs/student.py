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


def delivery_evidence(data):
    raise NotImplementedError("Сопоставьте DNS, HTTP и подтверждения приложения")


def group_members(data):
    raise NotImplementedError("Прочитайте список членов указанной группы")


def listener_inventory(data):
    raise NotImplementedError("Разнесите порты по видам локального адреса")


def decode_token(data):
    raise NotImplementedError("Декодируйте Base64 и проверьте UTF-8")


def strings_offsets(data):
    raise NotImplementedError("Найдите диапазоны печатных ASCII-байтов")


def section_table(data):
    raise NotImplementedError("Разберите и проверьте таблицу секций")


def log_rate(data):
    raise NotImplementedError("Подсчитайте уникальные отказы в окнах")


def artifact_intake(data):
    raise NotImplementedError("Сверьте состав и целостность содержимого архива")


def identity_triage(data):
    raise NotImplementedError("Отберите и упорядочьте отказы для потомков процесса")


def control_retest(data):
    raise NotImplementedError("Сопоставьте исходные и повторные проверки с политикой")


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
    "group-members": group_members,
    "listener-inventory": listener_inventory,
    "decode-token": decode_token,
    "strings-offsets": strings_offsets,
    "section-table": section_table,
    "log-rate": log_rate,
    "delivery-evidence": delivery_evidence,
    "artifact-intake": artifact_intake,
    "identity-triage": identity_triage,
    "control-retest": control_retest,
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Запуск одной лабораторной CyberRank")
    parser.add_argument("task", choices=TASKS)
    parser.add_argument("--fixtures", type=Path, default=Path(__file__).with_name("fixtures.json"))
    args = parser.parse_args()
    fixtures = json.loads(args.fixtures.read_text(encoding="utf-8"))
    report = TASKS[args.task](fixtures[args.task])
    print(json.dumps(report, ensure_ascii=False))
