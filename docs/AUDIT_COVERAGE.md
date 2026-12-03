# Покрытие зачётов CyberRank

Обновление после аудита от 4 декабря 2026 года. Таблица строится из встроенной программы.

- Тем с шестью самостоятельными вопросами диагностики: 7/80.
- Тем с шестью разными формулировками экзамена: 7/80.
- Тем с ручным вводом: 14/80.
- Тем с карточками отсроченного повторения: 80/80.

Формулировки экзамена считаются по тексту вопроса. Варианты ручного задания с другой записью, но тем же вопросом, вынесены в отдельную колонку.

Перестроить таблицу можно командой `node scripts/assessment-coverage.mjs --write`.

## Сети

| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |
|---|---:|---:|---:|---:|
| [Как работает DNS](https://numbnessq.github.io/cyberrank-pages/#dns) | 6 | 6 | 3 | 2 |
| [Установление TCP-соединения](https://numbnessq.github.io/cyberrank-pages/#tcp) | 6 | 6 | 0 | 2 |
| [IPv4 и границы подсети](https://numbnessq.github.io/cyberrank-pages/#cidr) | 6 | 6 | 3 | 2 |
| [Маршрутизация и длиннейший префикс](https://numbnessq.github.io/cyberrank-pages/#routes) | 4 | 3 | 0 | 2 |
| [Сегментация и карта потоков](https://numbnessq.github.io/cyberrank-pages/#net-zones) | 3 | 3 | 0 | 2 |
| [Zero Trust и условия доступа](https://numbnessq.github.io/cyberrank-pages/#net-trust) | 3 | 3 | 0 | 2 |
| [Инженер сетевой и технической защиты](https://numbnessq.github.io/cyberrank-pages/#cv-network) | 3 | 3 | 0 | 2 |
| [OT/ICS и безопасность изменений](https://numbnessq.github.io/cyberrank-pages/#cv-ot) | 3 | 3 | 0 | 2 |
| [Архитектор ИБ и принятие компромиссов](https://numbnessq.github.io/cyberrank-pages/#cv-architecture) | 3 | 3 | 0 | 2 |
| [DNS-телеметрия для расследования](https://numbnessq.github.io/cyberrank-pages/#net-dns-logs) | 3 | 3 | 0 | 2 |

## Системы

| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |
|---|---:|---:|---:|---:|
| [Пути и каталоги Linux](https://numbnessq.github.io/cyberrank-pages/#linux) | 6 | 6 | 2 | 2 |
| [Права доступа Linux](https://numbnessq.github.io/cyberrank-pages/#rights) | 6 | 6 | 2 | 2 |
| [Группы и жизненный цикл доступа](https://numbnessq.github.io/cyberrank-pages/#groups) | 3 | 3 | 0 | 2 |
| [Учётные записи системных служб](https://numbnessq.github.io/cyberrank-pages/#services) | 3 | 3 | 0 | 2 |
| [RPO, RTO и проверка восстановления](https://numbnessq.github.io/cyberrank-pages/#sys-restore) | 3 | 4 | 2 | 2 |
| [IAM, IGA и привилегированный доступ](https://numbnessq.github.io/cyberrank-pages/#cv-iam) | 3 | 3 | 0 | 2 |
| [Облачная безопасность и разграничение ответственности](https://numbnessq.github.io/cyberrank-pages/#cv-cloud) | 3 | 3 | 0 | 2 |
| [Восстановление после потери сервиса](https://numbnessq.github.io/cyberrank-pages/#sys-recovery-drill) | 3 | 3 | 0 | 2 |

## Веб-безопасность

| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |
|---|---:|---:|---:|---:|
| [Чтение HTTP-ответа](https://numbnessq.github.io/cyberrank-pages/#http) | 6 | 6 | 3 | 2 |
| [Cookies и границы сессии](https://numbnessq.github.io/cyberrank-pages/#cookies) | 4 | 3 | 0 | 2 |
| [Заголовки как проверяемые требования](https://numbnessq.github.io/cyberrank-pages/#headers) | 3 | 3 | 0 | 2 |
| [Аутентификация, MFA и восстановление](https://numbnessq.github.io/cyberrank-pages/#auth) | 3 | 3 | 0 | 2 |
| [OWASP ASVS в приёмке приложения](https://numbnessq.github.io/cyberrank-pages/#web-requirements) | 3 | 3 | 0 | 2 |
| [A01:2025 · Контроль доступа](https://numbnessq.github.io/cyberrank-pages/#owasp-a01) | 4 | 3 | 0 | 2 |
| [A02:2025 · Ошибки конфигурации](https://numbnessq.github.io/cyberrank-pages/#owasp-a02) | 3 | 3 | 0 | 2 |
| [A03:2025 · Цепочка поставки ПО](https://numbnessq.github.io/cyberrank-pages/#owasp-a03) | 3 | 3 | 0 | 2 |
| [A04:2025 · Криптографическая защита](https://numbnessq.github.io/cyberrank-pages/#owasp-a04) | 3 | 3 | 0 | 2 |
| [A05:2025 · Инъекции и разделение данных и команд](https://numbnessq.github.io/cyberrank-pages/#owasp-a05) | 3 | 3 | 0 | 2 |
| [A06:2025 · Безопасное проектирование](https://numbnessq.github.io/cyberrank-pages/#owasp-a06) | 3 | 3 | 0 | 2 |
| [A07:2025 · Аутентификация и восстановление](https://numbnessq.github.io/cyberrank-pages/#owasp-a07) | 3 | 3 | 0 | 2 |
| [A08:2025 · Целостность ПО и данных](https://numbnessq.github.io/cyberrank-pages/#owasp-a08) | 3 | 4 | 2 | 2 |
| [A09:2025 · Журналы и оповещения](https://numbnessq.github.io/cyberrank-pages/#owasp-a09) | 3 | 3 | 0 | 2 |
| [A10:2025 · Исключения и отказоустойчивость](https://numbnessq.github.io/cyberrank-pages/#owasp-a10) | 3 | 4 | 2 | 2 |
| [AppSec и критерии выпуска](https://numbnessq.github.io/cyberrank-pages/#cv-appsec) | 3 | 3 | 0 | 2 |
| [AppSec · Проверка прав после смены владельца](https://numbnessq.github.io/cyberrank-pages/#web-audit-tests) | 4 | 3 | 0 | 2 |

## Пентест

| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |
|---|---:|---:|---:|---:|
| [Границы пентеста](https://numbnessq.github.io/cyberrank-pages/#scope) | 4 | 3 | 0 | 2 |
| [Отчёт по итогам проверки](https://numbnessq.github.io/cyberrank-pages/#report) | 4 | 3 | 0 | 2 |
| [HTTP-свидетельства для отчёта](https://numbnessq.github.io/cyberrank-pages/#off-http-evidence) | 4 | 3 | 0 | 2 |
| [Жизненный цикл сессии](https://numbnessq.github.io/cyberrank-pages/#off-session) | 4 | 3 | 0 | 2 |
| [Матрица ролей и владельцев](https://numbnessq.github.io/cyberrank-pages/#off-access-matrix) | 4 | 3 | 0 | 2 |
| [Инварианты бизнес-процесса](https://numbnessq.github.io/cyberrank-pages/#off-workflow) | 4 | 3 | 0 | 2 |
| [Инвентаризация в рамках проверки](https://numbnessq.github.io/cyberrank-pages/#assets) | 3 | 3 | 0 | 2 |
| [Приоритет исправления и рабочий риск](https://numbnessq.github.io/cyberrank-pages/#severity) | 3 | 3 | 0 | 2 |
| [Связь наблюдений и критерий повторной проверки](https://numbnessq.github.io/cyberrank-pages/#evidence) | 3 | 3 | 0 | 2 |
| [Аудит ИБ и свидетельства контроля](https://numbnessq.github.io/cyberrank-pages/#cv-audit) | 3 | 3 | 0 | 2 |
| [Оценка защиты и отчёт для заказчика](https://numbnessq.github.io/cyberrank-pages/#cv-pentest) | 3 | 3 | 0 | 2 |
| [Red Team · Приёмка отчёта об оценке защиты](https://numbnessq.github.io/cyberrank-pages/#off-report-quality) | 3 | 3 | 0 | 2 |

## Защита

| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |
|---|---:|---:|---:|---:|
| [Как читать журнал событий](https://numbnessq.github.io/cyberrank-pages/#logs) | 6 | 6 | 0 | 2 |
| [Корреляция событий](https://numbnessq.github.io/cyberrank-pages/#events) | 4 | 4 | 2 | 2 |
| [Триаж инцидента и решения под неопределённостью](https://numbnessq.github.io/cyberrank-pages/#incident) | 3 | 3 | 0 | 2 |
| [Покрытие детекта и качество телеметрии](https://numbnessq.github.io/cyberrank-pages/#def-detection) | 3 | 4 | 2 | 2 |
| [NIST CSF 2.0 и реестр рисков](https://numbnessq.github.io/cyberrank-pages/#def-risk) | 3 | 3 | 0 | 2 |
| [SOC L1 и первичная эскалация](https://numbnessq.github.io/cyberrank-pages/#cv-soc) | 3 | 3 | 0 | 2 |
| [DFIR и учёт цифровых свидетельств](https://numbnessq.github.io/cyberrank-pages/#cv-dfir) | 3 | 3 | 0 | 2 |
| [CTI и аналитическая сводка](https://numbnessq.github.io/cyberrank-pages/#cv-cti) | 3 | 3 | 0 | 2 |
| [GRC, ISMS и оценка поставщика](https://numbnessq.github.io/cyberrank-pages/#cv-grc) | 3 | 3 | 0 | 2 |
| [Privacy и карты обработки данных](https://numbnessq.github.io/cyberrank-pages/#cv-privacy) | 3 | 4 | 2 | 2 |
| [Security Awareness и оценка обучения](https://numbnessq.github.io/cyberrank-pages/#cv-awareness) | 3 | 3 | 0 | 2 |
| [Руководитель ИБ и управленческие решения](https://numbnessq.github.io/cyberrank-pages/#cv-ciso) | 3 | 3 | 0 | 2 |
| [ATT&CK 01 · Как устроена матрица](https://numbnessq.github.io/cyberrank-pages/#attack-basics) | 4 | 3 | 0 | 2 |
| [ATT&CK 02 · Подготовка и первичный доступ](https://numbnessq.github.io/cyberrank-pages/#attack-before) | 4 | 3 | 0 | 2 |
| [ATT&CK 03 · Выполнение, закрепление и привилегии](https://numbnessq.github.io/cyberrank-pages/#attack-host) | 4 | 3 | 0 | 2 |
| [ATT&CK 04 · Stealth и Defense Impairment](https://numbnessq.github.io/cyberrank-pages/#attack-visibility) | 4 | 3 | 0 | 2 |
| [ATT&CK 05 · Учётные данные, разведка среды и перемещение](https://numbnessq.github.io/cyberrank-pages/#attack-identity) | 4 | 3 | 0 | 2 |
| [ATT&CK 06 · Сбор, управление, вывод данных и воздействие](https://numbnessq.github.io/cyberrank-pages/#attack-data) | 4 | 3 | 0 | 2 |
| [ATT&CK 07 · Сопоставление событий с TTP](https://numbnessq.github.io/cyberrank-pages/#attack-mapping) | 4 | 3 | 0 | 2 |
| [ATT&CK 08 · Стратегии детекта и аналитики](https://numbnessq.github.io/cyberrank-pages/#attack-detect) | 4 | 4 | 2 | 2 |
| [ATT&CK 09 · Карта покрытия и Navigator](https://numbnessq.github.io/cyberrank-pages/#attack-coverage) | 4 | 3 | 0 | 2 |
| [ATT&CK 10 · Итоговый разбор расследования](https://numbnessq.github.io/cyberrank-pages/#attack-capstone) | 4 | 3 | 0 | 2 |
| [Передача расследования между сменами](https://numbnessq.github.io/cyberrank-pages/#soc-handoff) | 3 | 3 | 0 | 2 |

## Разработка

| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |
|---|---:|---:|---:|---:|
| [Чтение структурированных данных](https://numbnessq.github.io/cyberrank-pages/#json) | 4 | 4 | 2 | 2 |
| [Проверка схемы данных](https://numbnessq.github.io/cyberrank-pages/#schema) | 4 | 3 | 0 | 2 |
| [Моделирование угроз по потокам данных](https://numbnessq.github.io/cyberrank-pages/#dev-boundaries) | 3 | 3 | 0 | 2 |
| [Безопасная поставка и происхождение сборки](https://numbnessq.github.io/cyberrank-pages/#dev-release) | 3 | 3 | 0 | 2 |
| [Тесты безопасности в CI](https://numbnessq.github.io/cyberrank-pages/#dev-validation) | 3 | 3 | 0 | 2 |
| [Проверка находок при ревью кода](https://numbnessq.github.io/cyberrank-pages/#security-review-workflow) | 3 | 3 | 0 | 2 |
| [DevSecOps и политика CI/CD](https://numbnessq.github.io/cyberrank-pages/#cv-devsecops) | 3 | 3 | 0 | 2 |
| [Исследование безопасности и качество вывода](https://numbnessq.github.io/cyberrank-pages/#cv-research) | 3 | 3 | 0 | 2 |
| [Резюме ИБ для РФ и ЕС](https://numbnessq.github.io/cyberrank-pages/#cv-portfolio) | 3 | 3 | 0 | 2 |
| [DevSecOps · Доверие к результатам CI](https://numbnessq.github.io/cyberrank-pages/#dev-trust-ci) | 3 | 4 | 2 | 2 |
