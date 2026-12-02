# Покрытие аудита CyberRank

Обновление после аудита от 2 декабря 2026 года. Таблицы показывают покрытие учебной проверки по каждой встроенной теме.

Для новых зачётов по теме выбираются два задания. При наличии ручного задания оно обязательно. Диагностика отделена от зачёта. Колонка «Диагностика» считает уникальные вопросы в основном и повторном наборах. Если их два, отдельный повторный набор ещё не написан.

| Пункт аудита | Что сделано | Что открыто |
|---|---|---|
| EDU-01 и EDU-04 | По два верных задания на каждый зачёт. Все 80 тем имеют собственные экзаменационные и диагностические вопросы | Расширение повторной диагностики и содержательная проверка дистракторов |
| EDU-02 и EDU-03 | Ручной ввод в 14 темах и локальный HTTP-сервис из предыдущего выпуска | Больше самостоятельных задач и стендов для систем, защиты и разработки |
| EDU-05 и EDU-06 | Дополнительные разборы и упражнения в 11 несетевых темах | Углубление остальных уроков и комплексные экзамены по направлениям |
| EDU-07 | В профиле показаны учебные зачёты, ручной ввод, практикумы, флаги и сохранённые разборы отдельно от OVR | Независимая аттестация и оценка качества отчётов |
| EDU-08 | Описан протокол пилота | Пилот с начинающими |

## Базовые темы

| Тема | Зачёт | Диагностика | Варианты ручного задания |
|---|---:|---:|---:|
| [Как работает DNS](https://numbnessq.github.io/cyberrank-pages/#dns) | 6 | 4 | 3 |
| [Установление TCP-соединения](https://numbnessq.github.io/cyberrank-pages/#tcp) | 3 | 4 | — |
| [Чтение HTTP-ответа](https://numbnessq.github.io/cyberrank-pages/#http) | 6 | 4 | 3 |
| [Пути и каталоги Linux](https://numbnessq.github.io/cyberrank-pages/#linux) | 5 | 4 | 2 |
| [Границы пентеста](https://numbnessq.github.io/cyberrank-pages/#scope) | 3 | 4 | — |
| [Как читать журнал событий](https://numbnessq.github.io/cyberrank-pages/#logs) | 3 | 4 | — |
| [Чтение структурированных данных](https://numbnessq.github.io/cyberrank-pages/#json) | 5 | 4 | 2 |
| [IPv4 и границы подсети](https://numbnessq.github.io/cyberrank-pages/#cidr) | 6 | 4 | 3 |
| [Права доступа Linux](https://numbnessq.github.io/cyberrank-pages/#rights) | 5 | 4 | 2 |
| [Cookies и границы сессии](https://numbnessq.github.io/cyberrank-pages/#cookies) | 3 | 4 | — |
| [Отчёт по итогам проверки](https://numbnessq.github.io/cyberrank-pages/#report) | 3 | 4 | — |
| [Корреляция событий](https://numbnessq.github.io/cyberrank-pages/#events) | 5 | 4 | 2 |
| [Проверка схемы данных](https://numbnessq.github.io/cyberrank-pages/#schema) | 3 | 4 | — |

## Веб-проверка

| Тема | Зачёт | Диагностика | Варианты ручного задания |
|---|---:|---:|---:|
| [HTTP-свидетельства для отчёта](https://numbnessq.github.io/cyberrank-pages/#off-http-evidence) | 3 | 4 | — |
| [Жизненный цикл сессии](https://numbnessq.github.io/cyberrank-pages/#off-session) | 3 | 4 | — |
| [Матрица ролей и владельцев](https://numbnessq.github.io/cyberrank-pages/#off-access-matrix) | 3 | 4 | — |
| [Инварианты бизнес-процесса](https://numbnessq.github.io/cyberrank-pages/#off-workflow) | 3 | 4 | — |

## Расширенная программа

| Тема | Зачёт | Диагностика | Варианты ручного задания |
|---|---:|---:|---:|
| [Маршрутизация и длиннейший префикс](https://numbnessq.github.io/cyberrank-pages/#routes) | 3 | 4 | — |
| [Сегментация и карта потоков](https://numbnessq.github.io/cyberrank-pages/#net-zones) | 3 | 2 | — |
| [Zero Trust и условия доступа](https://numbnessq.github.io/cyberrank-pages/#net-trust) | 3 | 2 | — |
| [Группы и жизненный цикл доступа](https://numbnessq.github.io/cyberrank-pages/#groups) | 3 | 2 | — |
| [Учётные записи системных служб](https://numbnessq.github.io/cyberrank-pages/#services) | 3 | 2 | — |
| [RPO, RTO и проверка восстановления](https://numbnessq.github.io/cyberrank-pages/#sys-restore) | 5 | 2 | 2 |
| [Заголовки как проверяемые требования](https://numbnessq.github.io/cyberrank-pages/#headers) | 3 | 2 | — |
| [Аутентификация, MFA и восстановление](https://numbnessq.github.io/cyberrank-pages/#auth) | 3 | 2 | — |
| [OWASP ASVS в приёмке приложения](https://numbnessq.github.io/cyberrank-pages/#web-requirements) | 3 | 2 | — |
| [Инвентаризация в рамках проверки](https://numbnessq.github.io/cyberrank-pages/#assets) | 3 | 2 | — |
| [Приоритет исправления и рабочий риск](https://numbnessq.github.io/cyberrank-pages/#severity) | 3 | 2 | — |
| [Связь наблюдений и критерий повторной проверки](https://numbnessq.github.io/cyberrank-pages/#evidence) | 3 | 2 | — |
| [Триаж инцидента и решения под неопределённостью](https://numbnessq.github.io/cyberrank-pages/#incident) | 3 | 2 | — |
| [Покрытие детекта и качество телеметрии](https://numbnessq.github.io/cyberrank-pages/#def-detection) | 5 | 2 | 2 |
| [NIST CSF 2.0 и реестр рисков](https://numbnessq.github.io/cyberrank-pages/#def-risk) | 3 | 2 | — |
| [Моделирование угроз по потокам данных](https://numbnessq.github.io/cyberrank-pages/#dev-boundaries) | 3 | 2 | — |
| [Безопасная поставка и происхождение сборки](https://numbnessq.github.io/cyberrank-pages/#dev-release) | 3 | 2 | — |
| [Тесты безопасности в CI](https://numbnessq.github.io/cyberrank-pages/#dev-validation) | 3 | 2 | — |

## OWASP и ревью

| Тема | Зачёт | Диагностика | Варианты ручного задания |
|---|---:|---:|---:|
| [A01:2025 · Контроль доступа](https://numbnessq.github.io/cyberrank-pages/#owasp-a01) | 3 | 4 | — |
| [A02:2025 · Ошибки конфигурации](https://numbnessq.github.io/cyberrank-pages/#owasp-a02) | 3 | 2 | — |
| [A03:2025 · Цепочка поставки ПО](https://numbnessq.github.io/cyberrank-pages/#owasp-a03) | 3 | 2 | — |
| [A04:2025 · Криптографическая защита](https://numbnessq.github.io/cyberrank-pages/#owasp-a04) | 3 | 2 | — |
| [A05:2025 · Инъекции и разделение данных и команд](https://numbnessq.github.io/cyberrank-pages/#owasp-a05) | 3 | 2 | — |
| [A06:2025 · Безопасное проектирование](https://numbnessq.github.io/cyberrank-pages/#owasp-a06) | 3 | 2 | — |
| [A07:2025 · Аутентификация и восстановление](https://numbnessq.github.io/cyberrank-pages/#owasp-a07) | 3 | 2 | — |
| [A08:2025 · Целостность ПО и данных](https://numbnessq.github.io/cyberrank-pages/#owasp-a08) | 5 | 2 | 2 |
| [A09:2025 · Журналы и оповещения](https://numbnessq.github.io/cyberrank-pages/#owasp-a09) | 3 | 2 | — |
| [A10:2025 · Исключения и отказоустойчивость](https://numbnessq.github.io/cyberrank-pages/#owasp-a10) | 5 | 2 | 2 |
| [Проверка находок при ревью кода](https://numbnessq.github.io/cyberrank-pages/#security-review-workflow) | 3 | 2 | — |

## Карьерные направления

| Тема | Зачёт | Диагностика | Варианты ручного задания |
|---|---:|---:|---:|
| [SOC L1 и первичная эскалация](https://numbnessq.github.io/cyberrank-pages/#cv-soc) | 3 | 2 | — |
| [DFIR и учёт цифровых свидетельств](https://numbnessq.github.io/cyberrank-pages/#cv-dfir) | 3 | 2 | — |
| [CTI и аналитическая сводка](https://numbnessq.github.io/cyberrank-pages/#cv-cti) | 3 | 2 | — |
| [AppSec и критерии выпуска](https://numbnessq.github.io/cyberrank-pages/#cv-appsec) | 3 | 2 | — |
| [DevSecOps и политика CI/CD](https://numbnessq.github.io/cyberrank-pages/#cv-devsecops) | 3 | 2 | — |
| [IAM, IGA и привилегированный доступ](https://numbnessq.github.io/cyberrank-pages/#cv-iam) | 3 | 2 | — |
| [Облачная безопасность и разграничение ответственности](https://numbnessq.github.io/cyberrank-pages/#cv-cloud) | 3 | 2 | — |
| [Инженер сетевой и технической защиты](https://numbnessq.github.io/cyberrank-pages/#cv-network) | 3 | 2 | — |
| [OT/ICS и безопасность изменений](https://numbnessq.github.io/cyberrank-pages/#cv-ot) | 3 | 2 | — |
| [Аудит ИБ и свидетельства контроля](https://numbnessq.github.io/cyberrank-pages/#cv-audit) | 3 | 2 | — |
| [GRC, ISMS и оценка поставщика](https://numbnessq.github.io/cyberrank-pages/#cv-grc) | 3 | 2 | — |
| [Privacy и карты обработки данных](https://numbnessq.github.io/cyberrank-pages/#cv-privacy) | 5 | 2 | 2 |
| [Оценка защиты и отчёт для заказчика](https://numbnessq.github.io/cyberrank-pages/#cv-pentest) | 3 | 2 | — |
| [Архитектор ИБ и принятие компромиссов](https://numbnessq.github.io/cyberrank-pages/#cv-architecture) | 3 | 2 | — |
| [Исследование безопасности и качество вывода](https://numbnessq.github.io/cyberrank-pages/#cv-research) | 3 | 2 | — |
| [Security Awareness и оценка обучения](https://numbnessq.github.io/cyberrank-pages/#cv-awareness) | 3 | 2 | — |
| [Руководитель ИБ и управленческие решения](https://numbnessq.github.io/cyberrank-pages/#cv-ciso) | 3 | 2 | — |
| [Резюме ИБ для РФ и ЕС](https://numbnessq.github.io/cyberrank-pages/#cv-portfolio) | 3 | 2 | — |

## MITRE ATT&CK и прикладные навыки

| Тема | Зачёт | Диагностика | Варианты ручного задания |
|---|---:|---:|---:|
| [ATT&CK 01 · Как устроена матрица](https://numbnessq.github.io/cyberrank-pages/#attack-basics) | 3 | 4 | — |
| [ATT&CK 02 · Подготовка и первичный доступ](https://numbnessq.github.io/cyberrank-pages/#attack-before) | 3 | 4 | — |
| [ATT&CK 03 · Выполнение, закрепление и привилегии](https://numbnessq.github.io/cyberrank-pages/#attack-host) | 3 | 4 | — |
| [ATT&CK 04 · Stealth и Defense Impairment](https://numbnessq.github.io/cyberrank-pages/#attack-visibility) | 3 | 4 | — |
| [ATT&CK 05 · Учётные данные, разведка среды и перемещение](https://numbnessq.github.io/cyberrank-pages/#attack-identity) | 3 | 4 | — |
| [ATT&CK 06 · Сбор, управление, вывод данных и воздействие](https://numbnessq.github.io/cyberrank-pages/#attack-data) | 3 | 4 | — |
| [ATT&CK 07 · Сопоставление событий с TTP](https://numbnessq.github.io/cyberrank-pages/#attack-mapping) | 3 | 4 | — |
| [ATT&CK 08 · Стратегии детекта и аналитики](https://numbnessq.github.io/cyberrank-pages/#attack-detect) | 5 | 4 | 2 |
| [ATT&CK 09 · Карта покрытия и Navigator](https://numbnessq.github.io/cyberrank-pages/#attack-coverage) | 3 | 4 | — |
| [ATT&CK 10 · Итоговый разбор расследования](https://numbnessq.github.io/cyberrank-pages/#attack-capstone) | 3 | 4 | — |
| [Передача расследования между сменами](https://numbnessq.github.io/cyberrank-pages/#soc-handoff) | 3 | 2 | — |
| [Red Team · Приёмка отчёта об оценке защиты](https://numbnessq.github.io/cyberrank-pages/#off-report-quality) | 3 | 2 | — |
| [AppSec · Проверка прав после смены владельца](https://numbnessq.github.io/cyberrank-pages/#web-audit-tests) | 3 | 4 | — |
| [DNS-телеметрия для расследования](https://numbnessq.github.io/cyberrank-pages/#net-dns-logs) | 3 | 2 | — |
| [Восстановление после потери сервиса](https://numbnessq.github.io/cyberrank-pages/#sys-recovery-drill) | 3 | 2 | — |
| [DevSecOps · Доверие к результатам CI](https://numbnessq.github.io/cyberrank-pages/#dev-trust-ci) | 5 | 2 | 2 |
