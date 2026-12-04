# Сверка учебных материалов

## Дополнительные направления

- Криптография. Представление байтов Base64, операции над битами, назначение хешей и схем RSA. [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648.html) · [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017.html) · [Python hashlib](https://docs.python.org/3/library/hashlib.html)
- Форензика. Сбор и анализ копий, ограничения артефактов и UTC-смещение. [NIST SP 800-86](https://csrc.nist.gov/pubs/sp/800/86/final) · [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html)
- Реверс-инжиниринг. Подстановка значений, побитовые операции и условия в учебном псевдокоде. [Документация выражений Python](https://docs.python.org/3/reference/expressions.html)
- Active Directory. Объекты каталога, подразделения и факторы применения политик. [Microsoft Learn · AD DS](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview) · [Microsoft Learn · групповые политики](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview)

## Источники короткого входного теста · 4 декабря 2026

| Тема | Сверенные утверждения | Открытый первоисточник |
|---|---|---|
| Сети | Совпадение маршрута по наиболее длинному префиксу, подтверждение TCP и смысл полей ответа DNS | [RFC 4632](https://www.rfc-editor.org/rfc/rfc4632.html), [RFC 9293](https://www.rfc-editor.org/rfc/rfc9293.html), [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html) |
| HTTP и веб | Статусы 202, 204, 206 и 304, диапазоны ответа, атрибуты Secure и HttpOnly | [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html), [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265.html) |
| Linux | Разрешение пути, права на файл и каталог, связь PID и PPID | [path_resolution(7)](https://man7.org/linux/man-pages/man7/path_resolution.7.html), [chmod(1)](https://man7.org/linux/man-pages/man1/chmod.1.html), [ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html) |
| Данные и Python | Типы после разбора JSON, преобразование UTF-8 между строками и байтами | [Python JSON](https://docs.python.org/3/library/json.html), [Python Unicode HOWTO](https://docs.python.org/3/howto/unicode.html) |
| Криптография | HMAC использует ключ, Base64 кодирует байты для текстовой передачи | [Python hmac](https://docs.python.org/3/library/hmac.html), [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648.html) |
| Веб-защита | Серверная авторизация, параметризация SQL и безопасный вывод текста | [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [OWASP SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html), [OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) |
| Журналы и методика | UTC-смещение, согласование области и правила проведения оценки | [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html), [NIST SP 800-115](https://csrc.nist.gov/pubs/sp/800/115/final) |

Сверено 1 декабря 2026 года. Таблица перечисляет утверждения, на которых основаны обновлённые темы и задания.

| Материал | Что проверено | Первичный источник |
|---|---|---|
| DNS, TCP, CIDR | Записи и ответы DNS, свойства потока TCP, смысл длины IPv4-префикса | [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035), [RFC 3596](https://www.rfc-editor.org/rfc/rfc3596), [RFC 9293](https://www.rfc-editor.org/rfc/rfc9293), [RFC 4632](https://www.rfc-editor.org/rfc/rfc4632) |
| HTTP, тело и сессия | Семантика кодов, длина в октетах, область действия cookie | [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110), [RFC 9112](https://www.rfc-editor.org/rfc/rfc9112), [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) |
| Контроль доступа | Проверки прав на сервере и разделение аутентификации с авторизацией | [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) |
| Хеш и HMAC | Чтение байтов, различия digest и MAC, тестовые векторы HMAC | [hashlib](https://docs.python.org/3/library/hashlib.html), [hmac](https://docs.python.org/3/library/hmac.html), [RFC 4231](https://www.rfc-editor.org/rfc/rfc4231) |
| Время, заголовок, архив | UTC-смещение, порядок байтов, чтение метаданных ZIP | [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339), [datetime](https://docs.python.org/3/library/datetime.html), [struct](https://docs.python.org/3/library/struct.html), [zipfile](https://docs.python.org/3/library/zipfile.html) |
| Форматы и процессы | Сигнатура PNG и значения PID и PPID | [Спецификация PNG](https://www.w3.org/TR/PNG/), [Документация procps](https://man7.org/linux/man-pages/man1/ps.1.html) |
| Десять тем MITRE ATT&CK | Тактики и платформы Enterprise, подтехники T1078, разделение стратегии и платформенных аналитик | [Enterprise Matrix](https://attack.mitre.org/matrices/enterprise/), [T1078](https://attack.mitre.org/techniques/T1078/), [Detection Strategies](https://attack.mitre.org/detectionstrategies/) |
| Ввод Linux и двоичные данные | Явные участники в формате group, представление TCP-прослушивателей, Base64 и чтение чисел little-endian | [group(5)](https://man7.org/linux/man-pages/man5/group.5.html), [ss(8)](https://man7.org/linux/man-pages/man8/ss.8.html), [base64](https://docs.python.org/3/library/base64.html), [struct](https://docs.python.org/3/library/struct.html) |

Сверка относится к перечисленным утверждениям. Полная редакторская проверка программы остаётся открытой.

2 декабря проверены назначение младших битов RCODE, различие NXDOMAIN и пустого NOERROR, а также формат вывода dig. [Поля DNS-заголовка](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1) · [Отрицательные ответы DNS](https://www.rfc-editor.org/rfc/rfc2308.html#section-2) · [Документация BIND](https://bind9.readthedocs.io/en/latest/manpages.html)

Для вопросов расширенной программы проверены типы JSON, правила HTTP-кеширования, различие OWASP Top 10 и проверочного стандарта ASVS, управление рисками в CSF, жизненный цикл аутентификаторов и назначение build provenance. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) · [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html) · [OWASP Top 10:2025](https://top10.owasp.org/2025/) · [ASVS](https://asvs.owasp.org/) · [NIST CSF](https://www.nist.gov/cyberframework) · [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) · [SLSA 1.2](https://slsa.dev/spec/v1.2/build-provenance)
