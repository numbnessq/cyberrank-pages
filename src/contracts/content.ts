export type Contract = {
  id: string; title: string; district: string; client: string; dispatch: string; goal: string;
  skill: string; prerequisite: string; level: number; lesson: string; reference: string;
  files: Record<string,string>; editable?: string; evidence: string; theory: string; hints: string[];
  question: string; reasons: string[]; answer: number; debrief: string;
};
export const contracts: Contract[] = [
  {
    id: "relay", title: "Потерянное соединение", district: "Network District", client: "Мира · дежурная по сети", level: 1,
    dispatch: "После переноса status.ops.test оператор перестал получать сводку. Соседние сервисы работают. У вас консоль рабочей станции и письмо о переносе.",
    goal: "Восстановите доступ по имени, сохранив разрешение localhost. Проверьте ответ сервиса.",
    skill: "Разрешение имён и HTTP", prerequisite: "IPv4, имя узла и порт", lesson: "tcp", reference: "https://man7.org/linux/man-pages/man5/hosts.5.html",
    files: {"/mail/change.txt":"Смена 06:00 UTC. status.ops.test перенесён с 192.0.2.9 на 192.0.2.18. TCP/80. Оба адреса в локальной сети. Старый узел отключён. Внутренний DNS уже обновлён.", "/etc/hosts":"127.0.0.1 localhost\n192.0.2.9 status.ops.test", "/etc/nsswitch.conf":"hosts: files dns", "/mail/dns.txt":"Снимок внутренней зоны: status.ops.test. 300 IN A 192.0.2.18"},
    editable: "/etc/hosts", evidence: "/mail/change.txt",
    theory: "Клиент сначала ищет имя в hosts. Совпадение здесь завершает поиск до обращения к DNS. Маска /24 помещает оба адреса в одну подсеть. HTTP требует работающего TCP-соединения. Модель содержит одну станцию и один HTTP-сервис.",
    hints:["Что изменилось во время переноса?","Сопоставьте адрес в письме с ответом getent.","Порядок источников имён задан в nsswitch.conf.","Запись 192.0.2.7 printer.test связывает имя принтера с его IPv4.","Исправьте адрес status.ops.test в hosts и снова проверьте HTTP."],
    question:"Почему смена маршрута по умолчанию не решает инцидент?",reasons:["Оба адреса локальны, а клиент выбирает старый адрес по имени.","HTTP всегда игнорирует таблицу маршрутов.","Для HTTP обязательно использовать DNS."],answer:0,
    debrief:"Устаревшая запись hosts направляла клиента на отключённый узел. Проверка по имени после правки подтверждает работу разрешения имени и сервиса вместе."
  },
  {
    id:"collector",title:"Подозрительный процесс",district:"Linux Underground",client:"Лев · инженер смены",level:2,
    dispatch:"Мониторинг отметил новый PID после рестарта сборщика. Сверьте снимок процессов с журналом запуска и заявкой. Аудитору нужна копия журнала с доступом на чтение для группы.",
    goal:"Установите происхождение PID 724. Сохраните журнал /var/log/collector.log в /home/learner/evidence/collector.log с режимом 640.",
    skill:"Триаж процессов и сохранение журнала",prerequisite:"Пути, PID и биты доступа",lesson:"rights",reference:"https://www.gnu.org/software/coreutils/manual/html_node/File-permissions.html",
    files:{"/mail/change.txt":"CHG-48: обновление collector; служебная учётная запись telemetry. Группа рабочей копии заранее назначена audit.", "/proc-snapshot/ps.txt":"PID USER      COMMAND\n  1 root      /sbin/init\n724 telemetry /opt/telemetry/collector", "/var/log/collector.log":"06:04:11Z supervisor start pid=724 user=telemetry change=CHG-48\n06:04:12Z collector ready pid=724"},
    evidence:"/var/log/collector.log",
    theory:"PID обозначает процесс в момент снимка и может использоваться повторно. Связывайте PID со временем запуска, пользователем и заявкой. Цифры режима задают права владельца, группы и остальных. Чтение имеет вес 4, запись 2, выполнение 1.",
    hints:["Есть ли у изменения согласованное окно?","Сопоставьте PID и пользователя в двух источниках.","Копия должна сохранить содержимое, но иметь собственные права.","Режим 600 даёт владельцу чтение и запись; следующая цифра задаёт права группы.","Создайте каталог evidence, скопируйте журнал и задайте копии режим 640."],
    question:"Какой вывод поддерживают артефакты?",reasons:["Новый PID доказывает компрометацию.","Запуск согласуется с CHG-48; снимок сам по себе не подтверждает целостность бинарного файла.","Имя telemetry гарантирует подлинность процесса."],answer:1,
    debrief:"Заявка, пользователь и событие запуска связывают PID с плановым изменением. Копия с ограниченным доступом сохраняет исходный журнал для дальнейшей проверки."
  },
  {
    id:"portal",title:"Небезопасный портал",district:"Web City",client:"Ада · владелец архива",level:3,
    dispatch:"Перед выпуском портала команда прислала журнал контроля качества. Обычный сотрудник получил разрешение на экспорт. Исправьте таблицу ролей и проверьте матрицу на локальной модели.",
    goal:"Разрешите экспорт только аудитору. Сохраните доступ сотрудников и аудиторов к сводке, а гостю оставьте отказ.",
    skill:"Авторизация и регрессионные проверки",prerequisite:"HTTP, сессия и роль",lesson:"http",reference:"https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
    files:{"/mail/release.txt":"Сервер устанавливает роль по проверенной сессии. Без сессии требуется 401. Для каждой операции JSON содержит список разрешённых ролей. Допустимые роли staff и auditor.", "/var/log/qa.log":"test=export actor=staff expected=403 observed=200\ntest=summary actor=staff expected=200 observed=200","/srv/roles.json":'{\n  "summary": ["staff", "auditor"],\n  "export": ["auditor", "staff"]\n}'},
    editable:"/srv/roles.json",evidence:"/var/log/qa.log",
    theory:"После проверки сессии сервер проверяет разрешение роли на конкретную операцию. 401 означает отсутствие действительных учётных данных, 403 — отказ в доступе. Проверка исправления охватывает разрешённые и запрещённые роли.",
    hints:["Какой тест разошёлся с ожиданием?","Разделите проверку личности и разрешения.","Политика задаёт список ролей для каждой операции.","Для операции чтения правило [\"staff\"] пропускает сотрудника с установленной ролью staff.","Удалите staff из списка export, сохраните summary и повторите матрицу."],
    question:"Почему портал принимал запрос сотрудника?",reasons:["Сессия истекла.","Код состояния меняет роль.","Политика экспорта включала роль staff после успешной проверки сессии."],answer:2,
    debrief:"Избыточное разрешение находилось в серверной таблице ролей. Повторная матрица проверяет доступ аудитора, отказ сотруднику и поведение без сессии."
  }
];
