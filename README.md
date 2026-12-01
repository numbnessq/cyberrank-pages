# CyberRank
Русскоязычный тренажёр по кибербезопасности. Разборы, практикумы, входная диагностика и отложенные проверки работают в браузере.

[Открыть CyberRank](https://numbnessq.github.io/cyberrank-pages/) · [Сопровождение проекта — @numbnessq](https://github.com/numbnessq) · [Сообщить об ошибке в уроке](https://github.com/numbnessq/cyberrank-pages/issues/new)

## Как начать

1. Создайте профиль. Если уже знаете основы, в разделе «Экзамены» проверьте знакомые темы.
2. Откройте «Академия → Пентест и CTF». Начните с DNS, TCP, IPv4, Linux и чтения HTTP. Затем перейдите к сессиям, контролю доступа и отчётам.
3. Пройдите лаборатории. Проанализируйте журнал HTTP, подтвердите расхождение в политике доступа и прогоните регрессию. В задании Python напишите парсер журнала и проверьте его автотестами.
4. После общего обучения выберите специализацию Blue Team или Red Team.

## Программа

| Направление | Примеры того, что отрабатывается |
|---|---|
| Сети | DNS, рукопожатие TCP, адресация, маршрутизация и сегментация |
| Системы | Linux, права, служебные учётные записи и восстановление |
| Веб-безопасность | HTTP, сессии, авторизация, OWASP Top 10:2025 |
| Пентест | Область оценки, правила доступа, разбор свидетельств и отчёт |
| Защита | Триаж SOC, корреляция журналов и 10 уроков по MITRE ATT&CK |
| Разработка | Проверка входных данных, безопасная поставка и проверки в CI |

У встроенных уроков есть теория, схема, пример и проверка. Практикумы используют синтетические данные и виртуальную файловую систему. Рейтинг и зачёты отражают прогресс в браузере. Ответы проверяются на клиенте, поэтому результаты предназначены для самостоятельного обучения.

## Источники и проверка

- Протоколы — [RFC 1035 DNS](https://www.rfc-editor.org/rfc/rfc1035.html), [RFC 9293 TCP](https://www.rfc-editor.org/rfc/rfc9293.html), [RFC 9110 HTTP](https://www.rfc-editor.org/rfc/rfc9110.html).
- Веб-безопасность — [OWASP Top 10:2025](https://owasp.org/Top10/2025/), [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/).
- Тактики, техники и обнаружение — [MITRE ATT&CK Enterprise](https://attack.mitre.org/matrices/enterprise/), [Detection Strategies](https://attack.mitre.org/detectionstrategies/).
- Управление и защита — [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework), [ENISA European Cybersecurity Skills Framework](https://www.enisa.europa.eu/topics/education/european-cybersecurity-skills-framework).

Встроенные вопросы связаны с целями уроков. Автоматические проверки контролируют покрытие учебной программы, корректность зачёта, сохранение профиля и сценарии в Chrome. Для исправления фактической ошибки укажите название урока, спорное утверждение и ссылку на первоисточник.

Статическая сборка публикуется в ветке [main](https://github.com/numbnessq/cyberrank-pages/tree/main), исходники для просмотра и сборки доступны в ветке [source](https://github.com/numbnessq/cyberrank-pages/tree/source). Сохранение привязано к браузеру и адресу, резервную копию можно экспортировать через «Импорт материалов».

## Права на использование

Открытая лицензия для CyberRank пока не объявлена. Сведения о правах и обращениях к сопровождающему собраны в файле [RIGHTS.md](https://github.com/numbnessq/cyberrank-pages/blob/main/RIGHTS.md).

В [локальных заданиях](https://numbnessq.github.io/cyberrank-pages/#local-practice) есть 18 самостоятельных задач на Python, три составных сценария и защитный разбор исправлений по журналам. [Личный CTF](https://numbnessq.github.io/cyberrank-pages/#ctf) предлагает три набора по шесть задач. [Матрица приёмки](docs/PENTEST_CTF_ACCEPTANCE.md) описывает проверенные навыки и покрытие.
