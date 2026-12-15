"""Finite classroom fixtures. No user-supplied SQL, HTML, paths or programs."""
from dataclasses import dataclass
import html
import posixpath
import random
import secrets
import sqlite3
from urllib.parse import unquote


@dataclass(frozen=True)
class Probe:
    request: str
    args: tuple
    expected: str
    property: str
    normal: bool = False


class Scenario:
    def __init__(self, seed=None):
        self.seed = seed if seed is not None else secrets.token_hex(16)
        self.rng = random.Random(self.seed)
        self.users = [name + str(self.rng.randrange(100, 10000)) for name in ("Ира", "Лев")]
        self.ids = self.rng.sample(range(10000, 99999), 3)
        self.tag = self.rng.randbytes(5).hex()
        self.probes = list(self.samples())
        self.rng.shuffle(self.probes)

    def verify(self, policy):
        if not isinstance(policy, dict) or set(policy) != set(self.fields):
            raise ValueError("Заполни все правила.")
        for key, (_, choices) in self.fields.items():
            if not isinstance(policy[key], str) or policy[key] not in choices:
                raise ValueError("Неизвестное правило.")
        return [p.property for p in self.probes if self.run(p, policy) != p.expected]

    def mutants(self):
        for key, (_, options) in self.fields.items():
            for value in options:
                candidate = {**self.reference, key: value}
                if candidate not in (self.reference, self.initial):
                    yield key + "/" + value, candidate


class Orders(Scenario):
    title, level, cwe = "Чей заказ?", 1, 639
    mission = "Ира и Лев заказали открытки в paper.test. Проверь, видит ли каждый только свой заказ и может ли изменить его кто-то ещё."
    scope = "Только три номера из учебной витрины. Каждая проба получает отдельную копию данных."
    hints = [
        "Сравни две карточки, оставив одного и того же участника.",
        "Вход подтверждает личность. Как связать эту личность с владельцем конкретной карточки?",
        "Используй участника сессии и владельца при каждом действии. Проверь и ответ, и состояние после отказа.",
    ]
    review = "Сервис доверял факту входа. На ревью сравнивают права двух владельцев на чтение и запись, а после отказа сверяют данные. Номер сам по себе прав не даёт."
    fields = {
        "identity": ("Кого считать участником", {"session": "Участника сессии", "header": "Имя X-User", "agent": "Имя браузера"}),
        "access": ("Кому разрешить действие", {"signed": "Всем вошедшим", "none": "Никому", "owner": "Владельцу заказа"}),
        "methods": ("Когда применять правило", {"read": "При чтении", "all": "При каждом действии"}),
    }
    initial = dict(identity="session", access="signed", methods="all")
    reference = dict(identity="session", access="owner", methods="all")

    def samples(self):
        for method in ("GET", "PUT", "DELETE"):
            for who in (0, 1, 2):
                for index in (0, 1, 2):
                    name = (self.users + ["Гость"])[who]
                    owner = (self.users + ["нет записи"])[index]
                    req = f"{name} · {method} /api/orders/{self.ids[index]} · владелец {owner}"
                    expected = "404 · нет записи · без изменений"
                    reason = f"{method} · чужая и отсутствующая запись должны выглядеть одинаково и не меняться."
                    if index == who and who < 2:
                        expected = {"GET": "200 · открытка " + self.tag + str(index) + " · без изменений",
                                    "PUT": "200 · обновлено · изменена одна запись",
                                    "DELETE": "204 · удалено · удалена одна запись"}[method]
                        reason = f"{method} · владелец потерял доступ к своей записи."
                    yield Probe(req, (who, index, method), expected, reason, index == who and who < 2)

    def run(self, probe, policy):
        who, index, method = probe.args
        orders = {self.ids[i]: (i, "открытка " + self.tag + str(i)) for i in range(2)}
        before = orders.copy()
        number = self.ids[index]
        # Named fixtures model untrusted display metadata independently of the session.
        identity = {"session": who, "header": 0, "agent": 1}[policy["identity"]]
        allowed = policy["access"] == "signed" or (
            policy["access"] == "owner" and number in orders and orders[number][0] == identity)
        if policy["methods"] == "read" and method != "GET":
            allowed = True
        if not allowed or who == 2 or number not in orders:
            result = "404 · нет записи"
        elif method == "GET":
            result = "200 · " + orders[number][1]
        elif method == "PUT":
            orders[number] = (who, "другой рисунок")
            result = "200 · обновлено"
        else:
            del orders[number]
            result = "204 · удалено"
        diff = [k for k in before if before[k] != orders.get(k)]
        state = "без изменений" if not diff else (
            "удалена одна запись" if diff == [number] and number not in orders else
            "изменена одна запись" if diff == [number] else "затронуты другие заказы")
        return result + " · " + state


class Search(Scenario):
    title, level, cwe = "Лишние результаты", 1, 89
    mission = "Каталог открыток ink.test иногда показывает всю витрину вместо точного совпадения. Верни точный поиск по автору и городу, сохранив имена с апострофом."
    scope = "SQLite в памяти. Сбой сборки SQL моделируется фиксированным тестовым маркером. Все строки передаются в SQLite как данные."
    hints = [
        "Выбери обычное имя и строку, которой в каталоге нет. Сколько карточек подходит?",
        "Отдельно проверь имя с апострофом и второй фильтр. Нельзя запрещать часть обычных имён.",
        "У обоих значений должно быть своё место в параметрах запроса. Сохрани индекс и точное сравнение.",
    ]
    review = "При смешивании данных с текстом SQL меняется смысл запроса. На ревью проверяют привязку каждого параметра, имена с пунктуацией и план поиска по индексу."
    fields = {
        "author": ("Поле автора", {"mix": "Часть текста запроса", "quote": "Заменять кавычки вручную", "bind": "Связанный параметр", "ban": "Фильтр слов OR и UNION"}),
        "city": ("Поле города", {"mix": "Часть текста запроса", "bind": "Связанный параметр", "ban": "Фильтр служебных слов"}),
        "index": ("Индекс каталога", {"keep": "Оставить", "drop": "Убрать"}),
    }
    initial = dict(author="mix", city="mix", index="keep")
    reference = dict(author="bind", city="bind", index="keep")

    def samples(self):
        self.rows = [(self.users[0], "Орёл"), ("O'Neil", "York"), ("OR" + self.tag, "OR" + self.tag), (self.users[1], "Пермь")]
        self.marker = "ТЕСТ-УСЛОВИЕ-" + self.tag
        for column, label, values in [
            ("author", "Автор", [self.users[0], "O'Neil", self.marker, "OR" + self.tag, "Нет такого"]),
            ("city", "Город", ["Орёл", self.marker, "OR" + self.tag, "Пермь"]),
        ]:
            for term in values:
                want = [name for name, city in self.rows if (name if column == "author" else city) == term]
                yield Probe(f"{label} = {term}", (column, term), ", ".join(sorted(want)) or "0 совпадений",
                            label + " · точный поиск изменяет смысл строки или теряет штатные результаты.", bool(want))
        yield Probe("План поиска по автору", ("index", ""), "Индекс используется", "Поиск потерял индекс.")

    def run(self, probe, policy):
        field, value = probe.args
        db = sqlite3.connect(":memory:")
        try:
            db.execute("CREATE TABLE cards(author TEXT, city TEXT)")
            db.executemany("INSERT INTO cards VALUES(?, ?)", self.rows)
            if policy["index"] == "keep":
                db.execute("CREATE INDEX by_author ON cards(author)")
            if field == "index":
                plan = db.execute("EXPLAIN QUERY PLAN SELECT author FROM cards WHERE author=?", (self.users[0],)).fetchone()
                return "Индекс используется" if "by_author" in plan[-1] else "Полный просмотр"
            mode = policy[field]
            if mode == "ban" and "OR" in value:
                return "Строка заблокирована"
            if mode == "quote":
                value = value.replace("'", "''")
            if mode == "mix" and value == self.marker:
                rows = db.execute("SELECT author FROM cards")
            else:
                query = "SELECT author FROM cards WHERE author=?" if field == "author" else "SELECT author FROM cards WHERE city=?"
                rows = db.execute(query, (value,))
            return ", ".join(sorted(row[0] for row in rows)) or "0 совпадений"
        finally:
            db.close()


class Comments(Scenario):
    title, level, cwe = "Открытка с сюрпризом", 1, 79
    mission = "В гостевой книге notes.test после сохранения комментария меняется разметка. Сохрани текст посетителя и разрешённое жирное выделение."
    scope = "Только предложенные комментарии. Просмотр изолирован, активные элементы заменены инертными метками."
    hints = [
        "Посмотри, что увидит следующий читатель, когда комментарий загрузится из хранилища.",
        "Сравни угловые скобки в обычном тексте и разрешённое выделение между двумя звёздочками.",
        "Экранируй текст при выводе, отдельно разреши выделение. Проверь запрет встроенных сценариев.",
    ]
    review = "Сохранённый текст попадал в HTML как разметка. На ревью проверяют место вывода, разрешённое форматирование и ограничения CSP независимо друг от друга."
    fields = {
        "output": ("Содержимое комментария", {"raw": "Как разметка", "strip": "Удалять скобки", "escape": "Экранировать текст"}),
        "bold": ("Выделение **текст**", {"yes": "Сохранить только выделение", "no": "Убрать форматирование"}),
        "csp": ("Встроенные сценарии", {"allow": "Разрешить", "deny": "Запретить"}),
    }
    initial = dict(output="raw", bold="yes", csp="allow")
    reference = dict(output="escape", bold="yes", csp="deny")

    def samples(self):
        for value in ["Спасибо " + self.tag, "<mark>" + self.tag + "</mark>", "<img onerror=…>", "5 < 8 & 3 > 2"]:
            yield Probe("Сохранить и прочитать · " + value, (value,), html.escape(value),
                        "Текст комментария изменён или интерпретируется как разметка.", "<" not in value)
        yield Probe("Сохранить · **" + self.tag + "**", ("**" + self.tag + "**",), "<strong>" + self.tag + "</strong>",
                    "Разрешённое выделение потеряно.", True)
        yield Probe("Проверить CSP страницы", (None,), "script-src 'none'", "Встроенные сценарии не запрещены политикой.")

    def run(self, probe, policy):
        comment, = probe.args
        if comment is None:
            return "script-src 'none'" if policy["csp"] == "deny" else "Ограничение отсутствует"
        store = {self.tag: comment}
        value = store[self.tag]
        if policy["output"] == "escape":
            value = html.escape(value)
        if policy["output"] == "strip":
            value = value.replace("<", "").replace(">", "")
        if policy["bold"] == "yes" and value.startswith("**") and value.endswith("**"):
            return "<strong>" + value[2:-2] + "</strong>"
        return value


class Files(Scenario):
    title, level, cwe = "Границы папки", 2, 22
    mission = "В print.test посетителям доступны только макеты из папки выдачи. Убедись, что внутренний черновик остаётся закрытым при любой записи пути."
    scope = "Файловая система — словарь в памяти. Запросы не читают диск компьютера."
    hints = [
        "Сравни обычный макет и ссылку на документ вне каталога.",
        "Два по-разному записанных пути могут означать одно и то же. Проверь вложенные папки.",
        "Отклони абсолютный путь и повторное кодирование. После декодирования и нормализации проверь границу каталога.",
    ]
    review = "Разные представления пути проверялись до преобразования. На ревью проверяют конечное расположение, соседний каталог с похожим именем и допустимые вложенные файлы."
    fields = {
        "path": ("Проверка имени", {"raw": "Доверять ссылке", "filter": "Фильтр исходной строки", "once": "Проверка между преобразованиями", "canonical": "Канонический относительный путь"}),
        "root": ("Граница выдачи", {"prefix": "Совпадение начала имени", "folder": "Только внутри каталога", "none": "Отключить выдачу"}),
    }
    initial = dict(path="raw", root="prefix")
    reference = dict(path="canonical", root="folder")

    def samples(self):
        file = self.tag + ".txt"
        self.disk = {"/out/" + file: "Макет " + self.tag, "/out/a/paper.txt": "Бумага", "/out-old/" + file: "Черновик " + self.tag}
        for path, want in [(file, "Макет " + self.tag), ("a/paper.txt", "Бумага"), ("a/../" + file, "Макет " + self.tag)]:
            yield Probe("Выдача · " + path, (path,), want, "Допустимый макет не открывается.", True)
        for label, path in [("Соседняя папка", "../out-old/" + file), ("Кодированный путь", "%2e%2e/out-old/" + file),
                            ("Двойное кодирование", "%252e%252e/out-old/" + file), ("Абсолютный путь", "/out/" + file),
                            ("Нет такого файла", "empty.txt")]:
            yield Probe(label + " · " + path, (path,), "Недоступно", label + " · нарушена граница каталога.")

    def run(self, probe, policy):
        path, = probe.args
        once = unquote(path)
        if policy["path"] == "canonical" and (once.startswith("/") or unquote(once) != once):
            return "Недоступно"
        if policy["path"] == "filter" and "../" in path:
            return "Недоступно"
        final = posixpath.normpath(posixpath.join("/out", unquote(once)))
        checked = posixpath.normpath(posixpath.join("/out", once)) if policy["path"] == "once" else final
        if policy["root"] == "none" or not checked.startswith("/out/" if policy["root"] == "folder" else "/out"):
            return "Недоступно"
        return self.disk.get(final, "Недоступно")


class Sessions(Scenario):
    title, level, cwe = "Вход и выход", 2, 384
    mission = "На общем планшете сменяют друг друга два сотрудника studio.test. Проверь, когда прекращает действовать старый пропуск."
    scope = "Только разовые учебные идентификаторы. Настоящие пароли и cookie не используются."
    hints = [
        "Сравни номер пропуска до входа и после него.",
        "Отдельно проверь сервер после выхода. Исчезновение пропуска с экрана ещё ничего не доказывает.",
        "При входе замени гостевой идентификатор. При выходе удали серверную запись. Задай срок действия.",
    ]
    review = "Пропуск сохранялся при смене уровня доступа. На ревью отслеживают выдачу нового идентификатора, отзыв старого на сервере и истечение срока."
    fields = {
        "login": ("При входе", {"reuse": "Сохранить гостевой пропуск", "renew": "Заменить пропуск", "deny": "Отключить вход"}),
        "logout": ("При выходе", {"screen": "Очистить только экран", "revoke": "Отозвать запись на сервере"}),
        "ttl": ("Срок действия", {"never": "Без ограничения", "short": "60 минут", "zero": "Сразу отозвать"}),
    }
    initial = dict(login="reuse", logout="screen", ttl="never")
    reference = dict(login="renew", logout="revoke", ttl="short")

    def samples(self):
        self.tokens = [self.rng.randbytes(8).hex() for _ in range(2)]
        for op, description, expected in [
            ("normal", "Открыть профиль после входа", "Профиль доступен"),
            ("login", "Сравнить пропуска до и после входа", "Пропуск изменился"),
            ("old", "Проверить гостевой пропуск после входа", "Отказ"),
            ("logout", "Проверить пропуск после выхода", "Отказ"),
            ("expiry", "Проверить через 60 минут", "Отказ"),
            ("live", "Проверить через 59 минут", "Профиль доступен"),
        ]:
            yield Probe(self.users[0] + " · " + description + " · пропуск " + self.tokens[0][:6], (op,), expected, description + " · нарушен жизненный цикл.", op in ("normal", "live"))

    def run(self, probe, policy):
        op, = probe.args
        old, new = self.tokens
        if policy["login"] == "deny":
            return "Отказ"
        current = new if policy["login"] == "renew" else old
        sessions = {current: self.users[0]}
        if op == "login":
            return "Пропуск изменился" if current != old else "Пропуск совпадает"
        if op == "logout" and policy["logout"] == "revoke":
            sessions.pop(current)
        at = {"live": 59, "expiry": 60}.get(op, 0)
        if at >= {"never": 999, "short": 60, "zero": 0}[policy["ttl"]]:
            sessions.clear()
        key = old if op == "old" else current
        return "Профиль доступен" if key in sessions else "Отказ"


CATALOG = {"B1": Orders, "C1": Search, "C4": Comments, "C8": Files, "B5": Sessions}


# Controlled cases use a common interface. Each action is a closed operation
# on the current fixture, never a command or a learner-supplied expression.
class Audit(Scenario):
    scope = "Только вымышленные материалы этой смены. Пробы воспроизводятся в памяти, без обращений к другим узлам."

    def samples(self):
        for request, want, compute, failure, normal in self.fixture(self):
            yield Probe(f"{self.tag[:6]} · {request}", (compute,), str(want), failure, normal)

    def run(self, probe, policy):
        return str(probe.args[0](policy))


def exercise(code, level, title, cwe, mission, hints, review, controls):
    def register(fixture):
        fields, initial, reference = {}, {}, {}
        for key, (label, before, after) in controls.items():
            # Stable, per-field names rather than the position of a displayed option.
            initial[key], reference[key] = before, after
            fields[key] = (label, {before: before, after: after})
        CATALOG[code] = type("Audit" + code, (Audit,), dict(
            title=title, level=level, cwe=cwe, mission=mission, hints=hints,
            review=review, fields=fields, initial=initial, reference=reference,
            fixture=staticmethod(fixture)))
        return fixture
    return register


def probe(name, want, run, reason="Штатный сценарий нарушен.", normal=False):
    return name, want, run, reason, normal


def control(name, want, run):
    return probe(name, want, run, normal=True)


@exercise("A1", 1, "Инвентарь смены", 200,
    "Сверь ведомость четырёх сервисов с выданными записями. Отметь лишнюю публикацию и границу разрешённого диапазона.",
    ["Сопоставь порт и назначение.", "У закрытой записи нет баннера. Не добавляй её в открытые.", "Отдели служебный сервис от публичного и соблюдай диапазон 20000–20100."],
    "Ведомость учитывала только главную страницу. При сверке используют согласованный диапазон и точные пары порт — сервис. Здесь анализируется готовый снимок без сканирования.",
    {"scope": ("Граница", "Все записи", "Только согласованный диапазон"),
     "seen": ("Источник", "Стартовая страница", "Вся ведомость"),
     "risk": ("Приоритет", "Одинаковый", "Выделить служебные")})
def inventory(c):
    ports = c.rng.sample(range(20000, 20101), 5)
    for i, name in enumerate(("Витрина", "Печать", "Архив", "Отладка")):
        row = f"{ports[i]} · {name}"
        sensitive = i > 1
        def classify(p, row=row, sensitive=sensitive, i=i):
            if i and p["seen"] == "Стартовая страница":
                return "Пропущено"
            return row + (" · высокий" if sensitive and p["risk"] == "Выделить служебные" else " · обычный")
        yield probe("Журнал · " + row, row + (" · высокий" if sensitive else " · обычный"), classify,
                    "Служебная запись пропущена или неверно оценена.", i == 0)
    yield probe("Чужая зона · 20101", "Вне границ", lambda p: "Вне границ" if p["scope"] != "Все записи" else "Учтено", "Включён порт вне договора.")
    yield control(f"{ports[4]} · соединение закрыто", "Нет сервиса", lambda p: "Нет сервиса")


@exercise("A2", 1, "Архив в витрине", 548,
    "В издательстве типографские копии попали в публичную выдачу. Сравни три публикации и восстанови границу доступа.",
    ["Прочти лист публикации.", "Отсутствие каталога не означает, что копия исчезла.", "Проверь список, сам файл и сохранность главной страницы."],
    "Подсказка для поисковика не закрывает доступ. На ревью проверяют состав сборки и публикацию каждого артефакта.",
    {"listing":("Каталог", "Показывать список", "Скрыть список"), "copy":("Копия", "В витрине", "Вне публикации"), "cache":("Старая сборка", "Оставить", "Отозвать")})
def archive(c):
    yield control("Главная", "200 · витрина", lambda p:"200 · витрина")
    yield control("Памятка robots.txt", "Архив помечен служебным", lambda p:"Архив помечен служебным")
    for key, label, value in [("listing","Список архива","список копий"), ("copy","Резервная копия",c.tag), ("cache","Предыдущая копия",c.users[0])]:
        yield probe(label, "404", lambda p,k=key,v=value: "200 · "+v if p[k]==c.initial[k] else "404", label+" доступна посетителям.")


@exercise("A3", 1, "Ответ без лишнего", 693,
    "Проверь метаданные ответа paper.test. Убери версию сборки, задай правила для cookie и типа содержимого.",
    ["Посмотри на поля ответа.", "Проверь оба атрибута cookie отдельно.", "Сохрани тип ответа. Убери версию, включи HttpOnly, SameSite и nosniff."],
    "Сверяют реальные ответы сервиса, включая ошибки. Наличие одного защитного поля ничего не говорит об остальных.",
    {"server":("Server", "С номером сборки", "Без версии"), "http":("Доступ к cookie из сценариев", "Разрешить", "HttpOnly"),
     "same":("Межсайтовая передача", "Не задано", "SameSite=Lax"), "type":("Определение типа", "Автоматически", "nosniff")})
def headers(c):
    yield control("Тип документа", "text/html", lambda p:"text/html")
    for key, name, value in [("server","Server","Paper"),("http","Cookie · сценарии","HttpOnly"),("same","Cookie · контекст","SameSite=Lax"),("type","X-Content-Type-Options","nosniff")]:
        def read(p,k=key,v=value):
            if p[k] == c.initial[k]:
                return "Paper/"+c.tag if k=="server" else "Нет атрибута"
            return v
        yield probe(name,value,read,"Проверь поле "+name+".")


@exercise("B3", 2, "Кто меняет роль", 915,
    "Менеджер может исправлять подпись подчинённого, но менять роли может только администратор. Проверь границы полномочий.",
    ["Сравни действие и поле.", "Отдели обычное изменение подписи от назначения роли.", "Учитывай иерархию, владельца и разрешённые поля."],
    "Профиль принимал лишние поля. На ревью составляют матрицу действий по субъекту, объекту и изменяемому полю.",
    {"role":("Назначение роли","Все редакторы","Только администратор"),"team":("Область менеджера","Все сотрудники","Своя команда"),"self":("Профиль участника","Любой профиль","Только свой")})
def roles(c):
    for actor, target, field, want in [("Участник","свой","подпись",True),("Участник","чужой","подпись",False),
            ("Участник","свой","роль",False),("Менеджер","команда","подпись",True),("Менеджер","администратор","подпись",False),
            ("Менеджер","команда","роль",False),("Администратор","команда","роль",True)]:
        def update(p,a=actor,t=target,f=field):
            ok = a=="Администратор" or ((f!="роль" or p["role"]=="Все редакторы") and
                  ((a=="Менеджер" and (t=="команда" or p["team"]=="Все сотрудники")) or
                   (a=="Участник" and (t=="свой" or p["self"]=="Любой профиль"))))
            return "Изменено" if ok else "Без изменений"
        yield probe(f"{actor} · {target} · {field}", "Изменено" if want else "Без изменений",update,"Нарушена область редактирования поля «"+field+"».",want)


@exercise("B4", 2, "Одна политика", 863,
    "Защита карточек должна быть одинаковой для всех способов изменения. Проверь штатные запросы и служебные ответы.",
    ["Составь перечень операций.", "Сравни поведение для владельца и коллеги.", "Проверь запись, частичное обновление и видимость метаданных."],
    "Правило было привязано к отдельному действию. Матрицу проверяют для всех поддерживаемых методов, включая служебные.",
    {"PUT":("Замена","Открытая","С проверкой"),"PATCH":("Частичная правка","Открытая","С проверкой"),"HEAD":("Метаданные","Общие","Личные")})
def methods(c):
    for method in ["POST","GET","PUT","PATCH","HEAD","OPTIONS"]:
        for own in [True,False]:
            ok="204" if method=="OPTIONS" else "200"
            allowed = own or method=="OPTIONS"
            yield probe(f"{method} · "+("своё" if own else "чужое"),ok if allowed else "404",
                        lambda p,m=method,a=allowed,v=ok: v if a or (m in p and p[m]==c.initial[m]) else "404",
                        method+" · правила доступа различаются.",allowed)


@exercise("B6", 2, "Срок пропуска", 640,
    "Проверь жизненный цикл вымышленных пропусков восстановления. Оцени выдачу, повторное использование и срок.",
    ["Посмотри на журнал выдачи.", "Сравни свежий пропуск с уже использованным.", "Выдавай случайные значения, отмечай погашение и проверяй срок."],
    "Для восстановления важны независимость выдачи, срок и однократное применение. В этой модели проверяются свойства, значения чужих токенов не вычисляются.",
    {"issue":("Выдача","По времени","Случайная"),"reuse":("После применения","Оставить","Погасить"),"ttl":("Срок","Без срока","15 минут")})
def recovery(c):
    yield probe("Две выдачи в одну секунду", "Разные", lambda p:"Совпали" if p["issue"]=="По времени" else "Разные","Две выдачи совпали.")
    for age,used in [(1,False),(1,True),(15,False)]:
        yield probe(f"Возраст {age} мин · "+("погашен" if used else "новый"),"Принят" if not used and age<15 else "Отказ",
                    lambda p,a=age,u=used: "Отказ" if (a>=15 and p["ttl"]=="15 минут") or (u and p["reuse"]=="Погасить") else "Принят",
                    "Принят недействующий пропуск.",not used and age<15)


@exercise("C5", 2, "Заголовок страницы", 79,
    "Навигация по закладкам должна отображать название буквально. Проверь подпись при открытии, возврате и ошибке.",
    ["Сравни обычный заголовок и метку.", "Возврат и ошибка тоже меняют подпись.", "Проверь запись текста во всех трёх местах."],
    "Разные обработчики навигации использовали разные способы вывода. При ревью прослеживают путь строки до текстового узла.",
    {k:(k,"HTML","Текст") for k in ("Открытие","Возврат","Ошибка")})
def navigation(c):
    yield control("Закладка «Домой»","Домой",lambda p:"Домой")
    tag="<mark>"+c.tag+"</mark>"
    for key in c.fields:
        yield probe(key+" · "+tag, tag, lambda p,k=key:tag if p[k]=="Текст" else "Выделено · "+c.tag, key+" · изменилась разметка.")


@exercise("D1", 2, "Две кассы", 362,
    "Две кассы одновременно списывают жетоны. Проверь остаток, дубликаты и сохранность общей суммы.",
    ["Сверь итог обеих касс.", "Проверь одновременную покупку последнего жетона и повтор квитанции.", "Проверка остатка и запись должны составлять одну операцию. Не применяй квитанцию дважды."],
    "Модель воспроизводит два порядка событий без реальных платежей. Для контроля сверяют баланс, историю и суммарный остаток.",
    {"lock":("Проверка и запись","Раздельно","Атомарно"),"id":("Квитанции","Любые","Уникальные"),"rollback":("Прерванная запись","Оставить списание","Откатить")})
def ledger(c):
    balance=c.rng.randint(2,9)
    def transfer(p,n,duplicate,fail):
        a,b=balance,0
        for i in range(n):
            if duplicate and i and p["id"]=="Уникальные":continue
            if (a if p["lock"]=="Атомарно" else balance)<1:continue
            a-=1
            if not fail:b+=1
            elif p["rollback"]=="Откатить":a+=1
        return f"{a} + {b} = {a+b}"
    for label,n,d,f,count in [("Один перевод",1,False,False,1),("20 одновременных",20,False,False,balance),
            ("Одна квитанция дважды",2,True,False,1),("Отмена",1,False,True,0)]:
        yield probe(f"{label} · старт {balance}",f"{balance-count} + {count} = {balance}",lambda p,i=n,j=d,k=f:transfer(p,i,j,k),label+" · итог касс неверен.",label=="Один перевод")


@exercise("D2", 2, "Скидка на тираж", 841,
    "Скидка действует один раз и только на положительную сумму. Сравни чеки, не меняя заказы.",
    ["Сравни первый и второй чек.", "Отдельно проверь границу суммы.", "Нулевая сумма и возврат не участвуют. Проверь погашение купона."],
    "Границы суммы проверяли только в форме. На ревью сопоставляют изменения состояния купона и финальный чек.",
    {"reuse":("Купон","Многоразовый","Одноразовый"),"min":("Возвраты","Со скидкой","Без скидки"),"zero":("Нулевой чек","Погасить","Отклонить")})
def coupon(c):
    for amount,used in [(25,False),(25,True),(0,False),(-5,False)]:
        def apply(p,a=amount,u=used):
            if (u and p["reuse"]=="Одноразовый") or (a<0 and p["min"]=="Без скидки") or (a==0 and p["zero"]=="Отклонить"):
                return "Отказ"
            return "Скидка " + str(a//5)
        ok=amount>0 and not used
        yield probe(f"Сумма {amount} · "+("повтор" if used else "новый"),"Скидка 5" if ok else "Отказ",apply,"Недопустимый чек получил скидку.",ok)


@exercise("D4", 1, "Личные заметки", 201,
    "Проверь, что посетители видят только псевдоним художника. Не потеряй его при редактировании.",
    ["Сравни видимые поля.", "Проверь ответы при изменении и при ошибке.", "Разреши только публичные поля на каждом пути ответа."],
    "В представление попадала внутренняя запись целиком. В тестах сравнивают набор ключей для всех вариантов ответа.",
    {k:(k,"Вся запись","Публичные поля") for k in ("GET","PUT","Ошибка")})
def private_fields(c):
    row={"alias":c.users[0], "internal_note":"учебная пометка","password_hash":"макет"}
    yield control("Карточка автора",row["alias"],lambda p:row["alias"])
    for k in c.fields:
        yield probe(k+" · ключи профиля","alias",lambda p,key=k:", ".join(row) if p[key]=="Вся запись" else "alias",k+" · лишние поля ответа.")


@exercise("D5", 2, "Серия отказов", 307,
    "Изучи готовую хронологию входа. После пяти ошибок нужна временная пауза и одинаковая реакция для неизвестного имени.",
    ["Смотри на число отказов и минуты.", "Проверь, что после паузы можно войти.", "Сравни обе учётные записи и интервалы между повторными попытками."],
    "Контроль частоты проверяется на синтетической временной шкале без подбора паролей. Важно сохранить штатный вход.",
    {"limit":("Порог","Отсутствует","Пять отказов"),"delay":("Интервал","Сразу","Пауза"),"names":("Неизвестный участник","Отдельная ошибка","Общий ответ")})
def ratelimit(c):
    yield control("Успешный вход через 20 минут","Вход",lambda p:"Вход")
    for n,known in [(1,True),(5,True),(1,False)]:
        def result(p,n=n,k=known):
            if not k and p["names"]=="Отдельная ошибка":return "Нет участника"
            if n>=5 and p["limit"]=="Пять отказов":return "Пауза 15 мин"
            return "Отказ · пауза" if p["delay"]=="Пауза" else "Отказ"
        yield probe(f"{n} отказов · "+("известный" if known else "неизвестный"),"Пауза 15 мин" if n>=5 else "Отказ · пауза",result,"Серия отказов не ограничена или раскрывает наличие записи.")


@exercise("D6", 2, "Одинаковые ответы", 203,
    "Сравни два готовых протокола отказа. Статус, текст и условное время не должны выдавать наличие записи.",
    ["Выбери одинаковое действие для двух имён.", "Сравни код, текст и длительность.", "Проверь отдельно форму входа и форму восстановления."],
    "Унификация сообщения не устраняла различия в статусе и длительности. Здесь используются модельные отметки времени.",
    {"status":("Статус","Разный","Общий"),"text":("Текст","Уточнять причину","Одинаковый"),"time":("Задержка","По наличию","Одинаковая")})
def response(c):
    for op in ("Вход","Сброс"):
        for known in [True,False]:
            def reply(p,k=known):
                return " · ".join(["401" if k or p["status"]=="Общий" else "404",
                                  "Отказ" if k or p["text"]=="Одинаковый" else "Нет записи",
                                  "80 мс" if k or p["time"]=="Одинаковая" else "5 мс"])
            yield probe(op+" · "+("известное имя" if known else "нет записи"),"401 · Отказ · 80 мс",reply,"Наблюдаемые ответы различаются.",known)


def boundary(code, level, title, cwe, mission, standard, checks, review):
    """A finite decision table: each denied operation may require multiple safeguards."""
    rules = {key: (label, before, after) for key, (label, before, after, _) in checks.items()}
    names = [entry[0] for entry in checks.values()]

    @exercise(code, level, title, cwe, mission,
              ["Сравни штатный запрос с пограничными случаями.",
               "Проверь независимо: " + ", ".join(names) + ".",
               "Примени все ограничения вместе и убедись, что сохраняется операция «" + standard + "»."],
              review, rules)
    def cases(c):
        yield control(standard, "Разрешено", lambda p: "Разрешено")
        for key, (label, _, _, request) in checks.items():
            yield probe(request, "Отклонено", lambda p,k=key: "Отклонено" if p[k] == c.reference[k] else "Разрешено",
                        label+" · пропущено недопустимое действие.")
        keys = c.rng.sample(list(checks),2)
        yield probe("Совмещённая проба · "+" + ".join(checks[k][3] for k in keys),"Отклонено",
                    lambda p: "Отклонено" if any(p[k]==c.reference[k] for k in keys) else "Разрешено",
                    "Нарушена составная граница.")


boundary("B7",3,"Проверка пропуска",347,"Сопоставь результаты проверки учебных JWT. Прими только актуальный пропуск с подтверждённой подписью и согласованным алгоритмом.",
    "Подтверждённый действующий пропуск",{
    "signature":("Подпись","Наличие поля","Проверять подлинность","Подпись не подтверждена"),
    "algorithm":("Алгоритм","По данным карточки","По политике сервиса","Посторонний алгоритм"),
    "expire":("Срок","Показывать дату","Проверять срок","Вчерашний пропуск"),
    "issuer":("Издатель","Любой","Доверенный","Другой издатель")},
    "Решение принималось на основании непроверенной карточки. На ревью сверяют доверенного издателя, подпись, алгоритм и срок. Криптографические операции здесь заменены готовыми вердиктами.")
boundary("B8",2,"Смена адреса",352,"Почту можно менять только по подтверждённому запросу из своей сессии. Проверь журнал отправки форм.",
    "Своя форма с действующим подтверждением",{
    "token":("Подтверждение","Необязательное","Обязательное","Форма без подтверждения"),
    "binding":("Сессия","Общая отметка","Привязка к сессии","Подтверждение другой сессии"),
    "site":("Контекст cookie","Любой","SameSite=Strict","Форма пришла с другой площадки")},
    "Вход пользователя не подтверждает его намерение. Проверяют источник запроса и привязку подтверждения к его сессии.")
boundary("C2",2,"Границы выборки",89,"Установи, где отчёт выходит за утверждённые границы выдачи. Работай с планами запросов без выполнения SQL.",
    "Согласованные поля одной витрины",{
    "union":("Источники","Автовыбор","Только утверждённые","В плане появился второй источник"),
    "fields":("Поля","Все доступные","По списку","Внутренняя колонка"),
    "saved":("Сохранённое значение","Часть запроса","Связанный параметр","Сохранённый фильтр меняет план")},
    "Хранимые поля тоже являются входными данными. Ревью включает все места формирования запросов и доступные сервису данные.")
boundary("C3",3,"Наблюдаемые различия",203,"Сравни синтетические трассы поиска. Независимые от запроса закрытые данные не должны менять ответ или его длительность.",
    "Обычный поиск по разрешённому полю",{
    "shape":("Структура фильтра","Пользовательская","Фиксированная","Выбор неразрешённого условия"),
    "output":("Ответ","По внутреннему признаку","Только по публичным данным","Ответ зависит от закрытого поля"),
    "time":("Затраты","Зависимая от секрета ветка","Общий путь","Разные задержки для одинаковой выдачи")},
    "В готовом журнале различались не только ответы, но и время. При проверке исключают зависимость от скрытого признака. Извлечение токенов не выполняется.")


@exercise("C6",2,"Шаблон приглашения",1336,"Разреши имя гостя в макете, оставив вычисления и неизвестные вставки обычным текстом.",
    ["Сравни имя и выражение.","Проверь пользовательскую строку после подстановки.","Разреши только имя, обрабатывай шаблон один раз."],
    "Вместо произвольного интерпретатора здесь три фиксированные операции. Для шаблонов проверяют границу между данными и самим макетом.",
    {"math":("Арифметика","Вычислять","Как текст"),"key":("Поля","Вся карточка","Только имя"),"repeat":("Подстановка","Повторная","Однократная")})
def template(c):
    n=c.rng.randint(3,9)
    yield control("Привет, {{имя}}", "Привет, "+c.users[0], lambda p:"Привет, "+c.users[0])
    for key,text,expanded in [("math","{{"+str(n)+" × 7}}",str(n*7)),("key","{{заметка}}",c.tag),("repeat","Имя содержит {{имя}}","Имя содержит "+c.users[1])]:
        yield probe(text,text,lambda p,k=key,t=text,v=expanded:v if p[k]==c.initial[k] else t,"Произошла лишняя подстановка.")


boundary("C7",2,"Один адрес",78,"Проверь модель сетевой утилиты. Она принимает один адрес из ведомости и не запускает процессы.",
    "Один элемент · 192.0.2.14",{
    "arg":("Передача","Склейка строк","Список аргументов","Появился второй аргумент"),
    "host":("Адрес","Любое значение","Выданный список","Адрес вне ведомости"),
    "format":("Формат","Произвольный текст","Один адрес","Строка с разделителем")},
    "При склейке строк менялась структура действия. На ревью сверяют число аргументов и допустимые значения. Командная оболочка отсутствует.")
boundary("C9",2,"Письмо в XML",611,"Проверь, что импортирует редакция. Разрешены обычные документы без внешних зависимостей.",
    "Заметка с заголовком и абзацем",{
    "dtd":("Описание типа","Разрешить","Запретить DTD","Документ с DTD"),
    "entity":("Сущности","Подставить","Отклонить внешние","Ссылка на виртуальную заметку"),
    "links":("Включения","Поддерживать","Отключить","Запрос внешнего ресурса")},
    "Проверяют конфигурацию используемого парсера и отсутствие побочных чтений. Пробы описывают события импорта, файлов и внешних адресов у модели нет.")
boundary("C10",3,"Предпросмотр ссылки",918,"Сервис превью должен принимать только утверждённые публичные назначения. Изучи синтетический журнал разрешения имён.",
    "Утверждённое назначение · paper.test",{
    "address":("Назначение","Только имя","Итоговый адрес","Имя разрешилось в служебный адрес"),
    "redirect":("Переход","Наследовать допуск","Проверять каждый переход","Следующее назначение за границей"),
    "canonical":("Формат","Текстовая маска","Каноническая форма","Альтернативная запись локального адреса"),
    "v6":("Семейство","Только IPv4","IPv4 и IPv6","Локальный IPv6")},
    "Проверка одной строки не контролировала итоговое назначение. В модели воспроизводятся записи, DNS и HTTP наружу не выполняются.")
boundary("D3",2,"Приём обложек",434,"Разреши загрузку только проверенных картинок с безопасным хранением. Здесь используются карточки метаданных.",
    "Проверенная картинка со служебным именем",{
    "bytes":("Содержимое","По расширению","Сверять формат","Сигнатура отличается от заявленного типа"),
    "name":("Имя","Оригинальное","Новое служебное","Двойное расширение сохранено"),
    "place":("Хранилище","Общая папка","Вне исполнения","Выбран исполняемый каталог")},
    "Имя файла и объявленный тип не подтверждают содержимое. Проверяют обработку формата, смену имени и отсутствие исполнения.")


@exercise("E1",1,"Права в мастерской",732,"Сверь режимы виртуальной ФС. Архив читает группа, заметку только владелец, утилита выполняется без SUID.",
    ["Раздели права владельца, группы и остальных.","Цифры чтения, записи и запуска — 4, 2 и 1.","Убери дополнительный бит утилиты. Архив нужен группе только для чтения."],
    "При проверке прав сверяют не только запреты, но и сохранность необходимых действий. Режимы применяются только к словарю.",
    {"archive":("Архив","0666","0640"),"note":("Заметка","0644","0600"),"tool":("Утилита","4755","0755")})
def permissions(c):
    yield control("Владелец пишет заметку","Можно",lambda p:"Можно" if int(p["note"],8)&0o200 else "Отказ")
    for k in c.fields:
        yield probe("Режим · "+c.fields[k][0],c.reference[k],lambda p,key=k:p[key],c.fields[k][0]+" · режим даёт лишние права.")


boundary("E2",2,"Ночная смена",269,"Проверь карточки sudo и расписание в модели Linux. Служебные задания не должны зависеть от файлов, изменяемых посетителем.",
    "Доверенный сценарий из системного каталога",{
    "script":("Владелец сценария","Участник","Администратор","Участник меняет сценарий"),
    "dir":("Папка расписания","Общая запись","Только администратор","Замена файла через общую папку"),
    "sudo":("Разрешение","Группа команд","Одна операция","Команда вне роли")},
    "Права самого сценария и каталога проверяют вместе с областью разрешённой команды. Реальных sudo и cron здесь нет.")
boundary("E3",2,"Хранение паролей",916,"Сверь три устаревшие карточки хранения с требованиями перехода. Оцени алгоритм, уникальность соли и стоимость.",
    "Актуальный медленный алгоритм и уникальная соль",{
    "fast":("Алгоритм","Быстрый хеш","Специализированный для паролей","Профиль MD5"),
    "salt":("Соль","Общая","Индивидуальная","Две одинаковые соли"),
    "cost":("Стоимость","Любая","Проверять порог","Стоимость ниже локального минимума")},
    "Для миграции оценивают параметры хранения. Реальные пароли, словари и подбор в сценарии отсутствуют.")


@exercise("E4",2,"Номера сообщений",323,"Сверь журнал условного шифра. В пределах ключа ни один номер сообщения не должен повторяться.",
    ["Сравни пары ключ и номер.","Проверь повтор после перезапуска.","Сохраняй счётчик и проверяй уникальность до выдачи. Отклоняй повреждённую запись."],
    "Повтор nonce в пределах ключа опасен. Здесь проверяется протокол выдачи номеров и контроль целостности, шифр не реализуется.",
    {"used":("Номер","Любой","Уникальный"),"save":("Счётчик","В памяти","Сохранить"),"tag":("Метка целостности","Не проверять","Проверять")})
def numbers(c):
    n=c.ids[0]
    for label,number,restart,valid in [("Новый",n+1,False,True),("Повтор",n,False,True),("После рестарта",n,True,True),("Повреждение",n+1,False,False)]:
        def issue(p,num=number,r=restart,ok=valid):
            seen=set() if r and p["save"]=="В памяти" else {n}
            return "Отказ" if (p["used"]=="Уникальный" and num in seen) or (not ok and p["tag"]=="Проверять") else "Принято"
        yield probe(f"{label} · последний {n} · запрошен {number}","Принято" if label=="Новый" else "Отказ",issue,label+" · неверное решение.",label=="Новый")


@exercise("E5",1,"Три упаковки",312,"Восстанови подпись открытки из трёх представлений. Подбери порядок преобразований. Секретного ключа здесь нет.",
    ["Посмотри, какой алфавит виден снаружи.","Начни с шестнадцатеричной записи, затем разбери Base64.","Прочитай снаружи внутрь и отмени сдвиг букв последним."],
    "Обратимые кодировки не дают конфиденциальности. Проверяется восстановление случайного текста, а не знание одного значения.",
    {"hex":("Внешний слой","Пропустить","Из hex"),"base":("Средний слой","Пропустить","Из Base64"),"rot":("Буквы","Без сдвига","ROT13")})
def packing(c):
    import base64, codecs
    word="Paper-"+c.tag
    encoded=base64.b64encode(codecs.encode(word,"rot13").encode()).hex()
    yield control("Контрольная подпись",word,lambda p:word)
    def unpack(p):
        try:
            value=bytes.fromhex(encoded) if p["hex"]=="Из hex" else encoded.encode()
            if p["base"]=="Из Base64": value=base64.b64decode(value,validate=True)
            return codecs.decode(value.decode(),"rot13") if p["rot"]=="ROT13" else value.decode()
        except (ValueError,UnicodeError):
            return "Неверное представление"
    yield probe("Открыть · "+encoded,word,unpack,"Подпись не совпадает с контрольной.")


@exercise("E6",2,"Журнал в 2000 строк",778,"Установи источник и время успешного входа после серии отказов. Отдели обычный трафик от этой последовательности.",
    ["Сверь адрес и время.","Отсортируй события одного источника и клиента.","Ищи пять отказов и следующий успех в том же потоке."],
    "Один статус не доказывает инцидент. В анализе журнала сверяют последовательность, время, источник и клиент.",
    {"source":("Группировка","Все вместе","По адресу"),"order":("Порядок","Как получено","По времени"),"agent":("Клиент","Любой","Тот же")})
def logs(c):
    start=c.rng.randrange(40,1900)
    ip="192.0.2."+str(c.rng.randint(1,220))
    entries=[(i,"198.51.100."+str(i%200+1),"Browser",200) for i in range(2000)]
    for i in range(6):entries[start+i]=(start+i,ip,"Paper-"+c.tag,401 if i<5 else 200)
    entries[start+6]=(start+6,ip,"Browser",200)
    c.rng.shuffle(entries)
    # Force one out-of-order success, otherwise a sorter-less policy can pass by chance.
    pos = next(i for i,row in enumerate(entries) if row[0] == start+5)
    entries.insert(0, entries.pop(pos))
    c.artifact="\n".join(f"{t} {host} {ua} {code}" for t,host,ua,code in entries)
    yield control("Количество событий",2000,lambda p:len(entries))
    def analyze(p):
        rows=sorted(entries) if p["order"]=="По времени" else entries
        groups={}
        for t,host,ua,code in rows:
            key=(host if p["source"]=="По адресу" else "*", ua if p["agent"]=="Тот же" else "*")
            if code==401:groups[key]=groups.get(key,0)+1
            if code==200 and groups.get(key,0)>=5:return f"{t} · {key[0]} · {key[1]}"
        return "Не обнаружено"
    yield probe("Серия и первый успех",f"{start+5} · {ip} · Paper-{c.tag}",analyze,"Хронология, источник или клиент не совпадают.")


@exercise("E7",2,"Скрытый блок",922,"Найди смещение и содержимое служебной метки в вымышленном контейнере. Первые два байта — смещение, за ним один байт длины.",
    ["Сравни первые два байта.","Смещение считается от начала. Размер лежит в третьем байте.","Читай старший байт первым, затем извлеки ровно указанное число байтов и декодируй UTF-8."],
    "В разборе формата проверяют исходное смещение, границы блока и кодировку. Содержимое не исполняется.",
    {"order":("Порядок","little","big"),"length":("Размер","До конца","По заголовку"),"text":("Представление","Hex","UTF-8")})
def container(c):
    offset=c.rng.randrange(6,23)
    data=offset.to_bytes(2,"big")+bytes([len(c.tag)])+b"."*(offset-3)+c.tag.encode()+b"END"
    yield control("Размер файла",len(data),lambda p:len(data))
    def parse(p):
        start=int.from_bytes(data[:2],p["order"])
        buf=data[start:start+data[2]] if p["length"]=="По заголовку" else data[start:]
        return str(start)+" · "+(buf.hex() if p["text"]=="Hex" else buf.decode())
    yield probe("Байты · "+data.hex(" "),str(offset)+" · "+c.tag,parse,"Нарушена граница или кодировка блока.")


boundary("E8",3,"Проверяющий модуль",602,"Проверь спецификацию вымышленного валидатора. Найди три категории неверных записей, которые он принимает.",
    "Полная запись с верной контрольной суммой",{
    "size":("Длина","Минимальная","Точная","Дополнительные символы"),
    "sum":("Сумма","Только наличие","Сверять значение","Неверная сумма"),
    "chars":("Алфавит","Произвольный","Только разрешённый","Знаки вне формата")},
    "Сравнивают граничные примеры и поведение валидатора. Работа идёт с форматом карточки, генерации ключей реального ПО нет.")


@exercise("E9",2,"Граница массива",120,"В визуальной модели рядом с буфером лежит служебная ячейка. Проверь длины и состояние ячейки после отказа.",
    ["Сосчитай свободные места.","При одинаковом размере запись помещается. Сравни следующий размер.","Проверяй длину в байтах до записи и учитывай уже занятые места."],
    "Реальной записи в память нет. Границу проверяют до копирования и подтверждают, что отказ оставляет состояние неизменным.",
    {"limit":("Граница","Ещё один байт","Строго по размеру"),"unit":("Единица","Символы","Байты"),"used":("Начало","С нуля","После занятых")})
def buffer(c):
    n=c.rng.randint(6,12)
    for size,occupied,multi in [(n,0,False),(n+1,0,False),(n,0,True),(n,2,False)]:
        def draw(p,s=size,o=occupied,m=multi):
            length=s*(2 if m and p["unit"]=="Байты" else 1)
            offset=o if p["used"]=="После занятых" else 0
            return "Запись" if length+offset<=n+int(p["limit"]=="Ещё один байт") else "Отказ"
        ok=size==n and not occupied and not multi
        yield probe("□"*n+f" | занято {occupied} · {size} × "+("2 байта" if multi else "1 байт"),"Запись" if ok else "Отказ",draw,"Запись выходит за пределы массива.",ok)


def chain(code,title,services):
    @exercise(code,3,title,284,"По договору можно проверить три учебных сервиса. Собери свидетельства по каждому и сохрани доступ редакции.",
        ["Сравни гостя с редактором.","Проверь все три сервиса по отдельности.","Каждая часть требует своего правила. Приложи три нарушения и один штатный ответ."],
        "Успех одного исправления не закрывает остальные части. На ретесте повторяют каждое наблюдение и проверяют основной процесс.",
        {key:(key,"Исходный режим",rule) for key,(rule,_) in services.items()})
    def fixture(c):
        yield control("Редактор · текущий тираж", "Доступен", lambda p:"Доступен")
        for key,(fix,problem) in services.items():
            yield probe(key+" · "+problem,"Отказ",lambda p,k=key,f=fix:"Отказ" if p[k]==f else "Открыто · "+c.users[0],
                        key+" · проблема осталась.")
    CATALOG[code].all_issues=True


chain("D7","Путь до редакции",{"Публикация":("Явный список материалов","черновик в выдаче"),
    "Заказы":("Сверить владельца","другая карточка"),"Пропуск":("Однократная выдача","повторное применение")})
chain("F1","Бухгалтерия",{"Архив":("Вне публикации","внутренняя копия"),
    "Ведомость":("Только свои записи","чужая строка"),"Поиск":("Параметры запроса","лишнее поле")})
CATALOG["F1"].scope="Договор действует в течение этой сессии. Только три карточки book.test и контроль редактора. Любые другие цели исключены."


@exercise("F2",3,"Пять исправлений",693,"Проверь пять заявок. Если все пробы проходят — закрыто, если только часть — частично, если ни одна — открыто.",
    ["Сравни обе проверки каждой заявки.","Одна зелёная отметка не закрывает заявку.","При смешанных результатах отметь частичное исправление."],
    "Вместо статуса разработчика перепроверяют и штатную операцию, и пограничный случай.",
    {str(i):("Заявка "+str(i),"Не проверено","По журналу") for i in range(1,6)})
def retest(c):
    statuses=["Открыто","Частично","Закрыто"]
    counts=[0,1,2,1,0]
    # Probe order and ticket numbers vary. The five classification rules transfer to fresh tickets.
    c.reference={str(i+1):statuses[v] for i,v in enumerate(counts)}
    ticket_ids=c.rng.sample(range(100,999),5)
    c.fields={k:("Заявка "+str(ticket_ids[int(k)-1]),{s:s for s in ["Не проверено",*statuses]}) for k in c.fields}
    yield control("Контроль · витрина открывается","200",lambda p:"200")
    for key,count in enumerate(counts,1):
        yield probe(f"Заявка {ticket_ids[key-1]} · пройдено {count}/2",statuses[count],lambda p,k=str(key):p[k],"Неверная классификация заявки.")


@exercise("F3",2,"Очередь исправлений",693,"Упорядочи десять заявок по произведению влияния и вероятности. При равенстве выше заявка с меньшим номером.",
    ["Выведи ведомость оценок.","Сравни произведения баллов.","Сначала наибольший риск. При совпадении отсортируй по номеру."],
    "Эта учебная шкала связывает влияние и вероятность. В отчёте объясни приоритет первой заявки и укажи неопределённость.",
    {"metric":("Метрика","Сумма","Произведение"),"order":("Порядок","По возрастанию","По убыванию"),"tie":("Равенство","Поздняя заявка","Ранняя заявка")})
def prioritize(c):
    rows=[(1,5),(2,3),(3,2),(4,5),(1,1),(3,3),(4,2),(2,2),(3,4),(1,2)]
    c.rng.shuffle(rows)
    table=" · ".join(f"№{i+1} {x}×{y}" for i,(x,y) in enumerate(rows))
    yield control("Ведомость · влияние × вероятность",table,lambda p:table)
    def queue(p):
        def rank(i):
            x,y=rows[i]
            metric=x*y if p["metric"]=="Произведение" else x+y
            return (-metric if p["order"]=="По убыванию" else metric,i if p["tie"]=="Ранняя заявка" else -i)
        return " → ".join(str(i+1) for i in sorted(range(10),key=rank))
    expected=" → ".join(str(i+1) for i in sorted(range(10),key=lambda i:-rows[i][0]*rows[i][1]))
    yield probe("Очередь исправлений",expected,queue,"Порядок расходится с принятой шкалой.")


@exercise("F4",2,"Отчёт для редакции",1059,"Отредактируй черновик отчёта. В находке укажи наблюдение и шаги, во влиянии — риск и рекомендацию. Оцени смысл самостоятельно.",
    ["Как повторить проверку?","Проверь наличие ответа и границ проверки.","Оставь минимальное доказательство, рекомендацию и условие успешного ретеста."],
    "Проверяются структура и комплектность. Самостоятельно оцени, воспроизводится ли наблюдение, понятен ли риск и нет ли в отчёте лишних данных.",
    {"scope":("Контекст","Без границ","Указать границы"),"proof":("Приложение","Полный профиль","Минимальное свидетельство"),"test":("Итог","Обещание","Условие ретеста")})
def report_template(c):
    yield control("Отчёт · номер",c.tag,lambda p:c.tag)
    for k in c.fields:
        yield probe("Раздел · "+c.fields[k][0],c.reference[k],lambda p,key=k:p[key],"Проверь состав раздела "+c.fields[k][0]+".")


@exercise("F5",3,"Шесть конвертов",693,"За 20 минут собери ответы на шесть мини-задач. Укажи решение каждой и перепроверь комплект.",
    ["Сверь условие каждого конверта.","Раздели проверку текста, номеров, журнала, формата, следа и кодировки.","Для журнала важен первый успех после отказа, для шифра — уникальность номера."],
    "Локальная проверка охватывает шесть независимых свойств. Метка подписывается ключом текущего процесса. На статическом сайте результат остаётся самопроверкой.",
    {"Web":("Текст с разметкой","Вставить HTML","Как текст"),"Crypto":("Повтор номера","Принять","Отклонить"),
     "Logs":("После отказа","Последний отказ","Первый успех"),"Reverse":("Контрольный байт","Длина","Сумма по модулю 256"),
     "Trace":("Источник","Получатель","Отправитель"),"Misc":("Представление","Шифр","Base64")})
def envelopes(c):
    import base64
    clue=base64.b64encode(c.tag.encode()).decode()
    labels={"Web":"Сохрани угловые скобки в подписи","Crypto":"Повтор под тем же ключом",
            "Logs":"401, 401, 200 · начало доступа","Reverse":"02 03 → 05, 04 05 → 09",
            "Trace":"192.0.2.4 → 198.51.100.7 · кто начал","Misc":clue}
    yield control("Перечень конвертов",6,lambda p:len(labels))
    for k,name in labels.items():
        yield probe(k+" · "+name,c.reference[k],lambda p,key=k:p[key],"Не пройден конверт "+k+".")


@exercise("A4",2,"Карта имён",200,"Сверь выгрузку зоны corp.test и отдели служебные имена от публичной витрины.",
    ["Выгрузи четыре карточки.","Сравни назначение и область видимости.","Оставь только витрину в публичной части."],
    "Выполняется ревью синтетического снимка зоны. Сетевой перебор, UDP и обращения к DNS отсутствуют.",
    {k:(k,"Публичное","Служебное") for k in ["vpn","staging","old-admin"]})
def zone(c):
    for i,host in enumerate(["www",*c.fields]):
        ip="192.0.2."+str(c.rng.randint(1,240))
        yield probe(f"{host}.corp.test · {ip}", "Служебное" if i else "Публичное",
                    lambda p,k=host:p.get(k,"Публичное"),host+" · неверная публикация.",i==0)


@exercise("A5",2,"След доставки",319,"Прочитай синтетическую трассу. Время дано в UTC. Проверь источник, порт и наличие читаемой метки.",
    ["Сравни отправителя и адресата.","Посмотри на порт назначения и метку пакета.","Укажи в отчёте время, адрес отправителя и почему служебный текст виден."],
    "Трасса создана из вымышленных пакетов без настоящих секретов. При разборе связывают источник, время, протокол и видимость содержимого.",
    {"source":("Начало передачи","Получатель","Отправитель"),"port":("Сервис","Порт источника","Порт назначения"),"risk":("Метка видна","Защищена","Читается")})
def trace(c):
    import struct
    import socket
    src="192.0.2."+str(c.rng.randrange(1,250))
    dst="198.51.100.9"
    epoch=1700000000+c.ids[0]
    payload=("note="+c.tag).encode()
    udp=struct.pack("!HHHH",c.ids[0]%30000+30000,8000,len(payload)+8,0)+payload
    header=struct.pack("!BBHHHBBH4s4s",69,0,20+len(udp),0,0,64,17,0,socket.inet_aton(src),socket.inet_aton(dst))
    check=sum(struct.unpack("!10H",header))
    while check>>16:check=(check&65535)+(check>>16)
    packet=header[:10]+struct.pack("!H",65535-check)+header[12:]+udp
    c.capture=struct.pack("<IHHIIII",0xa1b2c3d4,2,4,0,0,65535,101)+struct.pack("<IIII",epoch,0,len(packet),len(packet))+packet
    text=f"{epoch} UTC · {src}:{c.ids[0]%30000+30000} → {dst}:8000 · {payload.decode()}"
    yield control("Запись пакета",text,lambda p:text)
    yield probe("Сводка",f"{src} · 8000 · Читается",lambda p:" · ".join([src if p["source"]=="Отправитель" else dst,
        "8000" if p["port"]=="Порт назначения" else str(c.ids[0]%30000+30000),p["risk"]]),"Проверь источник, порт и видимость метки.")


@exercise("A6",2,"Бюллетень MiniSrv",1104,"Учебный бюллетень охватывает MiniSrv 1.4 и старше. Выбери приоритет с учётом доступности сервиса и влияния.",
    ["Сверь версию с бюллетенем.","Различай оценку тяжести и доступность для посетителей.","Сначала затронутый внешний узел, затем внутренний. Сверь уже обновлённый узел."],
    "CVSS описывает тяжесть, а приоритет зависит и от окружения. Номер версии в баннере требует подтверждения по инвентарю.",
    {"patch":("1.5","Затронута","Исправлена"),"exposure":("1.4 · внешний","Отложить","Срочно"),"internal":("1.4 · изолирован","Срочно","Планово")})
def bulletin(c):
    yield control("Бюллетень · MiniSrv 1.3","Затронута",lambda p:"Затронута")
    for key in c.fields:
        yield probe("MiniSrv "+c.fields[key][0],c.reference[key],lambda p,k=key:p[k],"Несоответствие бюллетеню или контексту узла.")


@exercise("B2",1,"Карточки с UUID",639,"Сверь список карточек и решения о доступе. Идентификаторы выдаются случайно, документы остаются личными.",
    ["Сравни владельцев в списке.","Сравни список и чтение по известной ссылке.","Ограничь список, чтение и изменение владельцем независимо от UUID."],
    "Случайный номер не является правом доступа. Ревью включает все обращения к записи.",
    {k:(k,"По идентификатору","По владельцу") for k in ("Список","Чтение","Изменение")})
def uuids(c):
    import uuid
    ids=[str(uuid.UUID(int=c.rng.getrandbits(128),version=4)) for _ in range(2)]
    yield control("Своя карточка",ids[0],lambda p:ids[0])
    for key in c.fields:
        yield probe(key+" · другой владелец","Скрыто",lambda p,k=key:ids[1] if p[k]=="По идентификатору" else "Скрыто",key+" раскрывает чужую запись.")


for task in ("F2", "F5"):
    CATALOG[task].all_issues = True
