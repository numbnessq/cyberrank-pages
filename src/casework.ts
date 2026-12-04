export const cases = [
  {
    id: "network-observation",
    title: "Почему страница не открылась?",
    track: "NET",
    intro:
      "Клиент сообщает об ошибке загрузки. Выберите записи, которые вместе подтверждают последний успешный этап и первый незавершённый этап в точке захвата.",
    events: [
      "08:15:00.100  client → resolver   A portal.test?",
      "08:15:00.112  resolver → client   A 192.0.2.34",
      "08:15:00.130–08:15:03.130  client → 192.0.2.34:443   SYN × 3; ответов в захвате нет",
      "08:15:04.041  client → printer   запрос состояния",
    ],
    evidence: [1, 2],
    choices: [
      "DNS вернул адрес; установление TCP в этом захвате не подтверждено.",
      "HTTP вернул 403.",
      "Подтверждена ошибка настройки межсетевого экрана.",
    ],
    key: 0,
    check:
      "Сопоставить захваты с обеих сторон и журнал сетевой службы за интервал.",
    wrongChecks: [
      "Изменить запись DNS немедленно.",
      "Заключить, что сервер выключен.",
    ],
    explain:
      "Ответ A подтверждает разрешение имени. Повторные SYN без видимого ответа локализуют незавершённый этап. Причину должны подтвердить дополнительные наблюдения.",
  },
  {
    id: "soc-session",
    title: "Какая сессия подтверждена?",
    track: "DEF",
    intro:
      "В коротком журнале есть две попытки с одинаковым именем пользователя. Отметьте две записи, которые связывают успешную аутентификацию с созданной сессией.",
    events: [
      "11:40:01Z auth   user=iris result=denied request=R17",
      "11:40:09Z auth   user=iris result=ok request=R22",
      "11:40:10Z session   event=open request=R22 session=S4",
      "11:40:17Z system   event=rotation file=auth.log",
    ],
    evidence: [1, 2],
    choices: [
      "R17 породил сессию S4.",
      "Записи R22 связывают успешную проверку с созданием S4.",
      "Владелец аккаунта лично выполнил вход.",
    ],
    key: 1,
    check: "Сверить источник входа и действия сессии с ожидаемой активностью.",
    wrongChecks: [
      "Считать личность человека доказанной.",
      "Приписать сессию запросу R17.",
    ],
    explain:
      "Совпадение request=R22 связывает события. Записи подтверждают результат аутентификации и открытие сессии, а личность человека и последующие действия ещё требуют проверки.",
  },
  {
    id: "web-gateway-trace",
    title: "Почему портал показал 503?",
    menuLabel: "Путь запроса DNS–HTTP",
    track: "NET",
    intro:
      "Синтетическая трасса одной загрузки. Отметьте три строки, подтверждающие получение адреса, получение HTTP-ответа и причину ответа в журнале шлюза.",
    events: [
      "09:12:00Z DNS   portal.test A 192.0.2.34",
      "09:12:01Z TLS   portal.test handshake=ok",
      "09:12:02Z HTTP   GET /portal status=503 request=G81",
      "09:12:02Z gateway   request=G81 upstream=portal-app healthy_backends=0",
      "09:12:03Z HTTP   GET /help status=200 request=G82",
    ],
    evidence: [0, 2, 3],
    choices: [
      "Имя разрешилось, шлюз ответил 503 и для G81 не видел здоровых экземпляров приложения.",
      "Браузер не смог разрешить имя portal.test.",
      "Код 200 для G82 подтверждает успешную загрузку /portal.",
    ],
    key: 0,
    check: "Сверить проверки здоровья и журналы portal-app за тот же интервал.",
    wrongChecks: [
      "Заменить DNS-запись по одному ответу 503.",
      "Закрыть обращение, сославшись на успешный запрос G82.",
    ],
    explain:
      "DNS дал адрес, а HTTP 503 подтверждает, что шлюз ответил. Идентификатор G81 связывает ответ с состоянием пула приложения. Для установления причины отказа нужны проверки здоровья и журналы приложения.",
    reading: {
      label: "MDN · Как работает Веб",
      url: "https://developer.mozilla.org/ru/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works",
    },
  },
  {
    id: "access-regression-evidence",
    title: "Сохранилось ли чтение после исправления?",
    menuLabel: "Повторная проверка прав",
    track: "WEB",
    intro:
      "Политика приватного отчёта разрешает чтение только владельцу. Для гостя и коллеги ожидается 403. Выберите три строки прогона B, которые подтверждают все три условия для одного отчёта.",
    events: [
      "run=A release=before object=R17 actor=colleague action=read status=200",
      "run=B release=after object=R17 actor=owner action=read status=200",
      "run=B release=after object=R17 actor=colleague action=read status=403",
      "run=B release=after object=R17 actor=guest action=read status=403",
      "run=B release=after object=R18 actor=guest action=read status=200 visibility=public",
    ],
    evidence: [1, 2, 3],
    choices: [
      "Исправление сломало чтение для владельца R17.",
      "В прогоне B чтение R17 сохранилось для владельца и закрыто для коллеги и гостя.",
      "Прогон подтверждает правила для всех операций и отчётов.",
    ],
    key: 1,
    check: "Добавить три проверенных случая чтения R17 в регрессионный набор.",
    wrongChecks: [
      "Оставить только проверку 403 для гостя.",
      "Применить результат для R18 ко всем приватным отчётам.",
    ],
    explain:
      "Три строки одного прогона и объекта покрывают всю заданную матрицу чтения. Проверка 200 для владельца защищает штатный сценарий при будущих изменениях.",
    reading: {
      label: "OWASP · Authorization Cheat Sheet",
      url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
    },
  },
  {
    id: "soc-export-timeline",
    title: "Передача смены: что известно об экспорте?",
    menuLabel: "Хронология экспорта",
    track: "DEF",
    intro:
      "В синтетических журналах системы отчётов поднято уведомление об экспорте. Выберите три записи, связывающие вход, создание задания и сохранение файла. Используйте идентификаторы, поскольку строки приведены в порядке доставки.",
    events: [
      "14:06:14Z storage job=J42 file=F9 result=stored zone=internal",
      "14:06:09Z export session=S18 job=J42 result=queued",
      "14:06:07Z auth user=analyst session=S18 result=ok",
      "14:06:11Z export session=S22 job=J43 result=queued",
      "14:06:20Z proxy session=S22 action=download file=F7 result=ok",
    ],
    evidence: [0, 1, 2],
    choices: [
      "Запись о загрузке F7 доказывает внешнюю передачу F9.",
      "Создание J42 подтверждено, но система не записала результат сохранения файла.",
      "Сессия S18 создала J42, файл F9 сохранён внутри системы. Данных о скачивании F9 пока нет.",
    ],
    key: 2,
    check: "Найти события скачивания или передачи F9 в журнале доступа и на прокси.",
    wrongChecks: [
      "Закрыть инцидент, поскольку файл лежит во внутренней зоне.",
      "Объединить J42 и J43 по близким отметкам времени.",
    ],
    explain:
      "Вход в 14:06:07 связан с экспортом в 14:06:09 по S18. Задание J42 связывает экспорт с сохранением F9 в 14:06:14. Для передачи смены укажите эту хронологию и запросите журналы выдачи F9 за нужный интервал.",
    reading: {
      label: "The DFIR Report · примеры хронологий инцидентов",
      url: "https://thedfirreport.com/",
    },
  },
  {
    id: "bash-auth-summary",
    title: "Bash: сводка отказов входа",
    menuLabel: "Bash и журналы",
    track: "SYS",
    intro:
      "Журнал содержит три поля, разделённые табуляцией: время, пользователь, результат. В браузере проверьте, какие строки попадут в сводку. В локальной части напишите скрипт, который выведет число отказов по каждому пользователю.",
    guide: {
      steps: [
        "Bash передаёт скрипту первый аргумент в $1, а число аргументов в $#. В шаблоне путь сохранён в переменной log. Используйте \"$log\", чтобы путь с пробелами остался одним аргументом.",
        "Конвейер | передаёт стандартный вывод следующей команде. awk может выбрать строки по третьему полю и вывести второе поле. Используйте табуляцию как разделитель и сравнивайте значение целиком с denied.",
        "Команда sort собирает одинаковые имена рядом. uniq -c считает соседние повторы. Приведите результат к формату пользователь<TAB>число и проверьте, что при отсутствии отказов вывод пустой.",
      ],
      command: "bash check.sh summary\nbash check.sh grep\nbash check.sh permissions\nbash check.sh processes",
      files: [
        { name: "summarize.sh", label: "Шаблон Bash" },
        { name: "auth.tsv", label: "Учебный журнал" },
        { name: "check.sh", label: "Проверка заданий" },
        { name: "tasks.sh", label: "Шаблон для grep/awk, прав и процессов" },
        { name: "README.md", label: "Условия четырёх заданий" },
      ],
    },
    events: [
      "09:00:01Z    iris     denied",
      "09:00:06Z    max      ok",
      "09:00:09Z    iris     denied",
      "09:00:12Z    max      denied",
      "09:00:15Z    iris     denied_review",
    ],
    evidence: [0, 2, 3],
    choices: [
      "iris — 1, max — 1.",
      "iris — 3, max — 1.",
      "iris — 2, max — 1.",
    ],
    key: 2,
    check: "Запустить скрипт на файле с пробелом в имени и журнале без отказов.",
    wrongChecks: [
      "Проверить только существование файла и не сравнивать вывод.",
      "Считать строки по подстроке denied независимо от поля.",
    ],
    explain:
      "Точное сравнение третьего поля оставляет три строки. После сортировки и подсчёта получается два отказа для iris и один для max. Локальная проверка проверяет вывод вашего скрипта на других журналах.",
    reading: {
      label: "GNU · Bash Reference Manual",
      url: "https://www.gnu.org/software/bash/manual/bash.html",
    },
  },
  {
    id: "asvs-report-authorization",
    title: "ASVS 5.0: проверка доступа к конкретному отчёту",
    menuLabel: "Проверка по ASVS",
    track: "WEB",
    intro:
      "В ASVS 5.0.0 требование 8.2.2 привязывает доступ к конкретным данным. Два сотрудника с одинаковой ролью могут читать только назначенный отчёт. Отметьте три записи, где сравнение разных пользователей и объектов подтверждает это правило для R17 и R18.",
    events: [
      "endpoint=read object=R17 actor=iris role=analyst assigned=yes status=200",
      "endpoint=read object=R17 actor=max role=analyst assigned=no status=403",
      "endpoint=read object=R18 actor=max role=analyst assigned=yes status=200",
      "endpoint=list actor=max role=analyst status=200",
      "endpoint=read object=R17 actor=guest role=none status=401",
    ],
    evidence: [0, 1, 2],
    choices: [
      "В проверенных случаях назначение определяет доступ к отчёту внутри одной роли.",
      "Одинаковая роль даёт обоим сотрудникам право читать любой отчёт.",
      "Этот прогон подтверждает правила чтения, записи и удаления всех отчётов.",
    ],
    key: 0,
    check: "Проверить симметричный случай: Iris читает R18 без назначения.",
    wrongChecks: [
      "Вместо чтения отдельного отчёта проверить только открытие общего списка.",
      "Исключить успешные операции из регрессионной проверки.",
    ],
    explain:
      "Одна роль и разные назначения позволяют проверить доступ на уровне объекта. Случай Max/R18 показывает, что отказ Max/R17 связан с конкретным отчётом в рамках проверенной матрицы. Для полного вывода нужны остальные операции и роли.",
    reading: {
      label: "OWASP ASVS 5.0.0 · V8 Authorization",
      url: "https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x17-V8-Authorization.md",
    },
  },
  {
    id: "soc-detection-validation",
    title: "SOC: проверить качество правила обнаружения",
    menuLabel: "Проверка детекта",
    track: "DEF",
    intro:
      "Текущее правило сигнализирует при трёх отказах за пять минут для одной учётной записи. Разметка analyst получена из дополнительного журнала. Отметьте один ложный сигнал и один пропуск. Каждая строка представляет отдельное окно наблюдения.",
    events: [
      "W1 user=iris failures=4 alert=yes analyst=incident",
      "W2 user=backup failures=3 alert=yes analyst=normal",
      "W3 user=max failures=1 alert=no analyst=incident",
      "W4 user=helpdesk failures=1 alert=no analyst=normal",
    ],
    evidence: [1, 2],
    choices: [
      "Правило пропускает только штатную активность.",
      "W2 даёт ложный сигнал, а W3 показывает пропуск инцидента.",
      "Оба сигнала подтверждают два разных инцидента.",
    ],
    key: 1,
    check: "Проверить отдельный сигнал по телеметрии для W3 на размеченных штатных и инцидентных окнах.",
    wrongChecks: [
      "Поднять порог до четырёх и считать W3 обнаруженным.",
      "Отключить правило и оценить только число исчезнувших ложных сигналов.",
    ],
    explain:
      "W2 сработало на штатном процессе. W3 содержит подтверждённый инцидент с одним отказом. Одно повышение порога не исправит этот пропуск. Новую версию правила сравнивают на размеченных данных по ложным сигналам и по полноте обнаружения.",
    reading: {
      label: "MITRE ATT&CK · Detection Strategies",
      url: "https://attack.mitre.org/detectionstrategies/",
    },
  },
];
export type CaseFile = (typeof cases)[number];
export function arrangeCaseAnswers(exercise: CaseFile, random = Math.random) {
  function shuffle<T>(values: T[]): T[] {
    for (let index = values.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [values[index], values[other]] = [values[other], values[index]];
    }
    return values;
  }
  return {
    conclusions: shuffle(exercise.choices.map((text, id) => ({ id, text }))),
    followOptions: shuffle([...exercise.wrongChecks, exercise.check]),
  };
}
export const caseSolved = (
  c: CaseFile,
  ids: number[],
  conclusion: number,
  follow: string,
) =>
  ids.length === c.evidence.length &&
  c.evidence.every((i) => ids.includes(i)) &&
  conclusion === c.key &&
  follow === c.check;
