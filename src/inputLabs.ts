export type InputField = {
  label: string;
  expected: string;
  hint: string;
  format?: "json";
};

export type InputLab = {
  id: string;
  name: string;
  title: string;
  track: "NET" | "WEB" | "DEV";
  scenario: string;
  evidence: string;
  fields: InputField[];
  explanation: string;
  creditLabel?: string;
  resources?: readonly { file: string; label: string }[];
};

export const inputLabs: InputLab[] = [
  {
    id: "network-subnet-plan",
    name: "Подсеть IPv4",
    title: "Спланировать адреса для сегмента",
    track: "NET",
    scenario:
      "У рабочей станции адрес 198.51.100.146/27. Подготовьте запись для инвентаря: сеть с префиксом, первый и последний адрес узла, широковещательный адрес. Здесь используется обычная IPv4-подсеть.",
    evidence: "Интерфейс: eth0\nIPv4: 198.51.100.146/27\nУзел: archive-04",
    fields: [
      { label: "Сеть с префиксом", expected: "198.51.100.128/27", hint: "В /27 остаётся 5 битов узла, поэтому шаг блока в последнем октете равен 32." },
      { label: "Первый адрес узла", expected: "198.51.100.129", hint: "Начальный адрес блока обозначает саму сеть. Прибавьте к нему единицу." },
      { label: "Последний адрес узла", expected: "198.51.100.158", hint: "Последний адрес узла предшествует широковещательному." },
      { label: "Широковещательный адрес", expected: "198.51.100.159", hint: "Это адрес перед началом следующего блока." },
    ],
    explanation:
      "146 попадает в блок от 128 до 159. Крайние адреса обозначают сеть и широковещательную рассылку. Назначаемые адреса идут с .129 по .158.",
  },
  {
    id: "web-trace-reading",
    name: "Трассировка HTTP",
    title: "Найти, где оборвался запрос документа",
    track: "WEB",
    scenario:
      "Посетитель видит ошибку на странице PDF. Запишите идентификатор неудачного запроса на PDF, статус, который получил браузер, и узел, к которому не смог подключиться прокси. Пользуйтесь только данным фрагментом журналов.",
    evidence:
      "09:31:01 edge id=R11 GET /guide → 200\n09:31:02 edge id=R12 GET /guide.pdf → 502\n09:31:02 edge id=R12 upstream=pdf-worker connect_timeout\n09:31:02 edge id=R13 GET /cover.png → 404\n09:31:03 edge id=R14 upstream=media-worker → 200",
    fields: [
      { label: "Идентификатор запроса", expected: "R12", hint: "Найдите строку с методом GET и путём /guide.pdf." },
      { label: "Код ответа браузеру", expected: "502", hint: "Берите код из строки запроса на PDF, а не из запроса обложки." },
      { label: "Вышестоящий узел", expected: "pdf-worker", hint: "Сопоставьте идентификатор с другой строкой прокси и прочтите upstream." },
    ],
    explanation:
      "Запрос R12 получил 502, а связанная строка показывает тайм-аут при подключении к pdf-worker. Для выяснения причины тайм-аута понадобятся данные с другой стороны соединения.",
  },
  {
    id: "python-log-report",
    name: "Python · журналы",
    title: "Сводка отказов входа на Python",
    track: "DEV",
    scenario:
      "Напишите две функции: подсчёт уникальных отказов по пользователям и итоговую сводку с числом повреждённых записей. Скачайте файлы в одну папку. Автотесты Python проверяют функции на отдельных данных. После их прохождения вставьте JSON результата в поле ниже.",
    evidence: "1. Откройте README.txt и реализуйте функции в report.py.\n2. py -m unittest -v проверяет функции.\n3. py report.py events.jsonl печатает JSON для зачёта.\nНа Linux или macOS замените py на python3.",
    resources: [
      { file: "README.txt", label: "Условия и подсказки" },
      { file: "report.py", label: "Шаблон Python" },
      { file: "test_report.py", label: "Автотесты Python" },
      { file: "events.jsonl", label: "Журнал событий" },
    ],
    fields: [{
      label: "JSON-отчёт из терминала",
      format: "json",
      expected: '{"denied_by_user":{"ira":2,"lee":1},"denied_total":3,"invalid_lines":2}',
      hint: "Проверьте имена полей и типы значений. Учитывайте уникальные отказы входа, пропускайте пустые строки и отдельно считайте некорректные записи.",
    }],
    explanation: "Отчёт проверен. Код не проверялся на сайте. Для проверки реализации запустите автотесты Python с другим набором записей.",
    creditLabel: "Отчёт зачтён · код проверяется отдельно",
  },
];

function canonicalJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [
      key,
      canonicalJson((value as Record<string, unknown>)[key]),
    ]));
  }
  return value;
}

export function checkInputLab(lab: InputLab, responses: string[]) {
  return lab.fields.map((field, index) => {
    const response = responses[index] ?? "";
    if (field.format !== "json") return response.trim().toLowerCase() === field.expected.toLowerCase();
    try {
      return JSON.stringify(canonicalJson(JSON.parse(response))) ===
        JSON.stringify(canonicalJson(JSON.parse(field.expected)));
    } catch {
      return false;
    }
  });
}
