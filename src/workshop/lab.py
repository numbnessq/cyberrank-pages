"""CyberRank · local, finite training scenarios. Python 3.10+."""
import argparse
import time
import hmac
import hashlib
import json
import random
import secrets
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.dont_write_bytecode = True
from scenarios import CATALOG

ASSETS = {name: Path(__file__).with_name(name).read_bytes() for name in ("index.html", "client.js", "style.css")}
MAX_BODY = 8192
LIFETIME = 3600
SIGNING_KEY = secrets.token_bytes(32)


def regression(case, policy):
    errors = case.verify(policy)
    errors += type(case)().verify(policy)
    return list(dict.fromkeys(errors))


class Attempt:
    def __init__(self, code, seed=None):
        self.code = code
        self.case = CATALOG[code](seed)
        self.started = None
        self.log = {}
        self.hints = 0
        self.errors = None
        self.report = None
        self.draft = {}
        self.nonce = secrets.token_hex(16)
        self.sessions = [secrets.token_hex(16) for _ in range(3)]

    def state(self):
        c = self.case
        fields = {}
        shuffle = random.Random(c.seed + "options")
        for key, (title, options) in c.fields.items():
            items = list(options.items())
            shuffle.shuffle(items)
            fields[key] = [title, items]
        if self.code=="F5" and self.started is None:
            self.started = time.monotonic()
        remaining = max(0, 1200-int(time.monotonic()-self.started)) if self.started is not None else None
        return dict(remaining=remaining, requireAll=getattr(c,"all_issues",False), code=self.code, seed=c.seed, title=c.title, mission=c.mission, scope=c.scope,
                    tasks={k: [t.title, t.level] for k, t in CATALOG.items()}, nonce=self.nonce,
                    probes=[p.request for p in c.probes], fields=fields, log=list(self.log.values()),
                    orders=[(method, c.ids[index], self.sessions[who]) for who, index, method in
                            (p.args for p in c.probes)] if self.code == "B1" else [],
                    hints=c.hints[:self.hints], draft=self.draft, errors=self.errors, report=self.report,
                    review=[c.review, c.cwe] if self.errors is not None else None)

    def record(self, i):
        if type(i) is not int or not 0 <= i < len(self.case.probes):
            raise ValueError("Выбери пробу из списка.")
        p = self.case.probes[i]
        self.log[i] = dict(id=i, variant=self.case.tag, request=p.request, response=self.case.run(p, self.case.initial))

    def submit(self, data):
        c = self.case
        for key in ("finding", "impact"):
            text = data.get(key)
            if not isinstance(text, str) or not 12 <= len(text.strip()) <= 500:
                raise ValueError("Опиши находку и влияние своими словами. В каждом поле от 12 до 500 знаков.")
        if data["finding"].strip() == data["impact"].strip():
            raise ValueError("Раздели наблюдение и его последствия.")
        normal, issue = data.get("normal"), data.get("issue")
        if any(type(i) is not int or i not in self.log for i in [normal, issue]):
            raise ValueError("Приложи оба ответа из журнала этого запуска.")
        if not c.probes[normal].normal or self.log[normal]["response"] != c.probes[normal].expected:
            raise ValueError("Для сравнения нужна успешная штатная операция.")
        if self.log[issue]["response"] == c.probes[issue].expected:
            raise ValueError("Эта запись не показывает нарушения. Проверь другой случай.")
        if self.code == "B1" and c.probes[normal].args[::2] != c.probes[issue].args[::2]:
            raise ValueError("Для сравнения оставь одного участника и один метод.")
        extra = []
        if getattr(c, "all_issues", False):
            extra = [i for i, p in enumerate(c.probes) if i != issue and c.run(p, c.initial) != p.expected]
            if any(i not in self.log for i in extra):
                raise ValueError("Собери все пробы для этого задания. Нарушения попадут в отчёт автоматически.")
        policy = data.get("policy")
        self.errors = regression(c, policy)
        self.draft = {k: data[k] for k in ("normal", "issue", "finding", "impact", "policy")}
        if not self.errors:
            pair = [self.log[i] for i in [normal, issue, *extra]]
            again = [{**entry, "response": c.run(c.probes[entry["id"]], policy)} for entry in pair]
            self.report = dict(version=1, code=self.code, seed=c.seed, **self.draft, evidence=pair,
                               retest=again, checks=2*len(c.probes), hints=self.hints, score=100-5*self.hints)

            if self.code == "F5":
                # Tags are only verifiable during this server process.
                self.report["flags"] = [hmac.new(SIGNING_KEY, (c.seed+k).encode(), hashlib.sha256).hexdigest()[:16] for k in c.fields]
                self.report["signature"] = sign(self.report)

    def action(self, data):
        op = data.get("op")
        if op == "reset":
            return Attempt(self.code)
        if self.started is not None and time.monotonic() - self.started >= 1200:
            raise ValueError("Время истекло. Начни новый вариант.")
        if self.report:
            raise ValueError("Отчёт завершён. Начни новый вариант.")
        if op == "probe":
            self.record(data.get("id"))
        elif op == "hint":
            self.hints = min(self.hints + 1, 3)
        elif op == "submit":
            self.submit(data)
        else:
            raise ValueError("Неизвестное действие.")
        return self


def sign(report):
    payload = json.dumps(report,sort_keys=True,ensure_ascii=True).encode()
    return hmac.new(SIGNING_KEY, payload, hashlib.sha256).hexdigest()


def replay(report):
    if not isinstance(report, dict) or not isinstance(report.get("code"), str) or report["code"] not in CATALOG:
        return False
    seed = report.get("seed")
    if not isinstance(seed, str) or len(seed) != 32 or not all(c in "0123456789abcdef" for c in seed):
        return False
    attempt = Attempt(report["code"], seed)
    if type(report.get("hints")) is not int or not 0 <= report["hints"] <= 3:
        return False
    attempt.hints = report["hints"]
    try:
        for i in ("normal", "issue"):
            attempt.record(report.get(i))
        if getattr(attempt.case,"all_issues",False):
            for i in range(len(attempt.case.probes)):
                attempt.record(i)
        attempt.submit(report)
    except ValueError:
        return False
    if attempt.report and attempt.code=="F5":
        # The offline checker reruns the controls. It cannot authenticate the original process.
        for key in ("flags","signature"):
            attempt.report.pop(key)
        report = {k:v for k,v in report.items() if k not in ("flags","signature")}
    return attempt.report == report


class Handler(BaseHTTPRequestHandler):
    server_version = "CyberRank"
    sys_version = ""

    def setup(self):
        super().setup()
        self.connection.settimeout(4)

    def log_message(self, *args):
        pass

    def send(self, value, status=200, mime="application/json"):
        body = value if isinstance(value, bytes) else json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; frame-src 'self'; form-action 'none'; base-uri 'none'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def parse_request(self):
        if not super().parse_request():
            return False
        if self.headers.get_all("Host") != [self.server.host]:
            self.send({}, 403)
            return False
        lengths = self.headers.get_all("Content-Length", ["0"])
        if self.headers.get("Transfer-Encoding") is not None or len(lengths) != 1 or not lengths[0].isascii() or not lengths[0].isdigit():
            self.send({}, 400)
            return False
        if len(lengths[0]) > 5 or int(lengths[0]) > MAX_BODY:
            self.send({}, 413)
            return False
        self.size = int(lengths[0])
        return True

    def order(self):
        # Only the pre-issued identities and cards of this isolated batch exist.
        if self.headers.get("Origin") not in (None, "http://" + self.server.host):
            return self.send({}, 403)
        with self.server.lock:
            a = self.server.attempts["B1"]
            session = self.headers.get("X-Card-Session")
            if session not in a.sessions:
                return self.send({}, 403)
            who = a.sessions.index(session)
            for i, p in enumerate(a.case.probes):
                actor, index, method = p.args
                if actor == who and self.command == method and self.path == "/api/orders/" + str(a.case.ids[index]):
                    if a.report:
                        result = a.case.run(p, a.report["policy"])
                    else:
                        a.record(i)
                        result = a.log[i]["response"]
                    status = int(result[:3])
                    body = b"" if status == 204 else {"result": result}
                    break
            else:
                status, body = 404, {"result": "404 · нет записи · без изменений"}
        self.send(body, status)

    do_PUT = order
    do_DELETE = order

    def do_GET(self):
        if self.path in ["/access.log","/trace.pcap"]:
            if self.path=="/access.log":
                return self.send(self.server.attempts["E6"].case.artifact.encode(), mime="text/plain")
            return self.send(self.server.attempts["A5"].case.capture, mime="application/vnd.tcpdump.pcap")
        if self.path.startswith("/api/orders/"):
            return self.order()
        static = {"/": ("index.html", "text/html"), "/client.js": ("client.js", "text/javascript"), "/style.css": ("style.css", "text/css")}
        if self.path in static:
            name, mime = static[self.path]
            return self.send(ASSETS[name], mime=mime)
        if self.path == "/favicon.ico":
            return self.send(b"", 204)
        code = self.path.removeprefix("/state/")
        if self.path.startswith("/state/") and code in CATALOG:
            with self.server.lock:
                result = self.server.attempts[code].state()
            return self.send(result)
        return self.send({}, 404)

    def do_POST(self):
        code = self.path.removeprefix("/action/")
        if not self.path.startswith("/action/") or code not in CATALOG:
            return self.send({}, 404)
        if self.headers.get("Origin") not in (None, "http://" + self.server.host) or self.headers.get_content_type() != "application/json":
            return self.send({}, 403)
        try:
            request = json.loads(self.rfile.read(self.size))
            with self.server.lock:
                attempt = self.server.attempts[code]
                if not isinstance(request, dict) or request.get("nonce") != attempt.nonce:
                    return self.send({"error": "Вариант сменился. Обнови страницу."}, 409)
                if code=="F5" and request.get("op")=="signature":
                    doc = request.get("report")
                    if not isinstance(doc,dict) or not isinstance(doc.get("signature"),str):
                        return self.send({"valid":False})
                    sig=doc.pop("signature")
                    return self.send({"valid":hmac.compare_digest(sig.encode(),sign(doc).encode())})
                new = attempt.action(request)
                self.server.attempts[code] = new
                result = new.state()
        except (json.JSONDecodeError, UnicodeError, RecursionError):
            return self.send({"error": "Не удалось прочитать данные."}, 400)
        except ValueError as exc:
            return self.send({"error": str(exc)[:200]})
        self.send(result)


def serve(port, code, seconds=LIFETIME):
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        server.host = "127.0.0.1:" + str(server.server_port)
        server.lock = threading.Lock()
        server.attempts = {k: Attempt(k) for k in CATALOG}
        timer = threading.Timer(min(LIFETIME, seconds), server.shutdown)
        timer.daemon = True
        timer.start()
        print("http://" + server.host + "/#" + code, flush=True)
        try:
            server.serve_forever(poll_interval=0.1)
        except KeyboardInterrupt:
            pass
        finally:
            timer.cancel()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--task", choices=CATALOG, default="B1")
    opts = parser.parse_args()
    serve(opts.port, opts.task)
