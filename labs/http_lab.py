"""CyberRank: реальный локальный HTTP-стенд. Только 127.0.0.1, синтетические данные."""
import argparse
import json
import re
import secrets
import threading
from collections import OrderedDict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


# Не сохраняем ответы на диск; при перезапуске все попытки исчезают.
# Ограничение памяти и один замок на переходы между этапами.
TRIALS = OrderedDict()
LOCK = threading.Lock()
MAX_TRIALS = 32
MAX_BODY = 4096


def new_trial(previous=None):
    with LOCK:
        original = TRIALS.get(previous)
        if previous is not None and original is None:
            return None
        token = secrets.token_hex(8)
        states = ("PRINTED", "PAPER_EMPTY")
        state = next(v for v in states if v != original["state"]) if original else secrets.choice(states)
        retry = secrets.choice(tuple(v for v in (3, 5, 7) if not original or v != original["retry"]))
        trial = {
            "job": "P-" + secrets.token_hex(3).upper(),
            "state": state,
            "retry": retry,
            "accepted": None,
            "unavailable": None,
            "results": [],
        }
        TRIALS[token] = trial
        while len(TRIALS) > MAX_TRIALS:
            TRIALS.popitem(last=False)
        return token


def request_id():
    return "R-" + secrets.token_hex(6).upper()


def evidence_issues(trial, token, answers):
    """Проверяем наблюдения именно текущей попытки, а не авторство ученика."""
    if not trial["accepted"] or not trial["unavailable"] or not trial["results"]:
        return ["Сначала выполни POST и два GET: сервер пока не выдал все три учебных ответа."]
    if not isinstance(answers, dict):
        return ["Передай значения наблюдений в полях формы."]
    value = lambda key: str(answers.get(key, "")).strip()
    issues = []
    location = f"/training/{token}/jobs/{trial['job']}"
    if value("post_id") != trial["accepted"] or value("post_status") != "202":
        issues.append("Приём заявки: проверь POST, строку Status и X-Request-ID именно этого ответа.")
    if value("location") != location:
        issues.append("Связь ответов: выпиши точный относительный путь из Location ответа POST.")
    if value("busy_id") != trial["unavailable"] or value("busy_status") != "503" or value("retry") != str(trial["retry"]):
        issues.append("Временный сбой: сопоставь код, X-Request-ID и Retry-After одного GET.")
    if value("result_id") not in trial["results"] or value("result_status") != "200" or value("state") != trial["state"]:
        issues.append("Результат: проверь именно GET с успехом, его X-Request-ID и state из тела JSON.")
    if value("accepted_meaning") != "accepted" or value("busy_meaning") != "unknown":
        issues.append("Вывод: 202 не завершение операции; 503 не доказывает, что документ пропал или напечатан.")
    expected = "done" if trial["state"] == "PRINTED" else "not_done"
    if value("outcome") != expected:
        issues.append("Вывод: отличи успешное чтение статуса от факта печати. Опирайся на state.")
    return issues


PAGE = r'''<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CyberRank · Реальная HTTP-практика</title>
<style>
:root{color-scheme:light;--text:#202833;--dim:#51606e;--accent:#8e304d;--line:#dce1e7}*{box-sizing:border-box}body{margin:0;background:#f6f7fa;color:var(--text);font:16px/1.55 system-ui,sans-serif}main{max-width:880px;margin:auto;padding:28px 20px 50px}h1{font-size:clamp(25px,4vw,36px);line-height:1.15;margin:6px 0 12px}h2{font-size:21px;margin:0 0 12px}p{margin:8px 0 12px}section{background:white;border:1px solid var(--line);border-radius:14px;padding:20px;margin-top:16px}a{color:var(--accent)}.meta{color:var(--dim);font-size:14px}code,pre{font:13px/1.6 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere;white-space:pre-wrap}pre{background:#edf1f5;padding:12px;border-radius:8px;margin:8px 0 16px}.actions{display:flex;flex-wrap:wrap;gap:8px}button{font:inherit;cursor:pointer;background:var(--accent);color:white;border:0;border-radius:8px;padding:10px 14px;min-height:44px}button:disabled{opacity:.5;cursor:default}label{display:grid;gap:5px;font-weight:600;min-width:0}input,select{width:100%;font:inherit;padding:9px;border:1px solid #aeb8c4;border-radius:7px;min-width:0;background:white;color:var(--text)}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.wide{grid-column:1/-1}.status{border-left:4px solid var(--accent);padding:10px 12px;background:#f8edf1;margin-top:12px;overflow-wrap:anywhere}.ok{background:#e8f4eb;border-color:#20723a}details{margin-top:12px}summary{cursor:pointer;font-weight:600}li{margin:5px 0}@media(max-width:480px){main{padding:18px 12px 35px}section{padding:14px}.grid{grid-template-columns:1fr}.actions button{width:100%}}button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #425fbb;outline-offset:3px}
</style><main><p class="meta">CYBERRANK · ЛОКАЛЬНЫЙ HTTP · __MODE__</p><h1>Что на самом деле произошло с заявкой?</h1><p>Разминка показала модель. Здесь браузер и curl отправляют <strong>настоящие HTTP-запросы</strong> локальному Python-сервису. Данные и номера вымышлены, ответы этой попытки меняются при новом задании.</p><p class="meta">Только 127.0.0.1. Никаких внешних целей, аккаунтов или отправки отчётов. Проверка не оценивает OVR.</p>
<section><details __THEORY_OPEN__><summary>1. Что нужно понять</summary><ul><li><b>GET</b> читает представление ресурса; <b>POST</b> передаёт серверу данные для обработки.</li><li><b>202</b>: заявка принята, результат ещё не обещан. В этом стенде Location содержит адрес чтения статуса.</li><li><b>503</b>: временно не удалось получить ответ о состоянии заявки. Retry-After — рекомендация, когда попробовать снова, не гарантия успеха.</li><li><b>200</b>: запрос выполнен успешно; тело JSON может сообщать, что печать остановлена. Заголовки описывают обмен, тело — данные приложения.</li><li><b>X-Request-ID</b> здесь — локальный идентификатор отдельного обмена. Не путай его с номером заявки; свяжи запросы через Location и job в теле.</li></ul></details></section>
<section><h2>2. Собери доказательства</h2><p>На компьютере открой DevTools → <b>Network / Сеть</b>, очисти список. Выполни три действия: POST, затем два GET. Выбери настоящий запрос <code>jobs</code>, затем смотри <b>Headers</b> (метод, статус, заголовки) и <b>Response</b> (JSON). Между чтениями подожди указанное сервером время: стенд намеренно выдаёт один временный сбой; следующий запрос моделирует восстановление.</p><div class="actions"><button id="submit-job">1 · POST заявки</button><button id="read-job" disabled>2 · GET состояния</button></div><div id="activity" class="status" role="status">Запросы ещё не отправлены.</div><p class="meta">Кнопка GET используется дважды. В контрольной попытке попробуй сначала сам определить выводы, не открывая теорию. Ищи фактические данные в Network.</p>
<details><summary>Альтернатива: curl в терминале</summary><p>В macOS/Linux или Git Bash используй первую команду. В Windows PowerShell — вторую (с <code>--%</code>, чтобы кавычки передались без преобразования). Сохрани заголовки ответа, возьми точный путь из Location и сделай GET дважды. В терминале <code>-i</code> печатает заголовки и тело.</p><pre id="curl-post"></pre><pre id="curl-windows"></pre><p>После POST замени <code>ПУТЬ_ИЗ_LOCATION</code> на значение заголовка (со слешем):</p><pre id="curl-get"></pre><p class="meta">Выбирай один способ в одной попытке: POST создаёт заявку один раз. Для повторения используй «Новая попытка».</p></details></section>
<section><h2>3. Проверь наблюдения</h2><p>Не угадывай: перепиши значения из трёх HTTP-ответов. Проверка сравнит их с обменами именно твоей текущей попытки. Пояснения проверяют понимание, а не то, кто выполнил работу.</p><form id="evidence" class="grid"><label>HTTP-статус POST<input name="post_status" inputmode="numeric" required maxlength="3"></label><label>X-Request-ID POST<input name="post_id" required maxlength="32" spellcheck="false" autocapitalize="off"></label><label class="wide">Location из POST<input name="location" required maxlength="120" spellcheck="false" autocapitalize="off"></label><label>HTTP-статус первого GET<input name="busy_status" inputmode="numeric" required maxlength="3"></label><label>X-Request-ID первого GET<input name="busy_id" required maxlength="32" spellcheck="false" autocapitalize="off"></label><label>Retry-After (секунды)<input name="retry" inputmode="numeric" required maxlength="3"></label><label>HTTP-статус повторного GET<input name="result_status" inputmode="numeric" required maxlength="3"></label><label>X-Request-ID повторного GET<input name="result_id" required maxlength="32" spellcheck="false" autocapitalize="off"></label><label>state в теле JSON<input name="state" required maxlength="32" spellcheck="false" autocapitalize="off"></label><label class="wide">Что доказал 202?<select name="accepted_meaning" required><option value="">Выбери вывод</option><option value="accepted">Заявка принята; результата ещё нет</option><option value="done">Документ уже напечатан</option><option value="lost">Документ точно потерян</option></select></label><label class="wide">Что доказал 503?<select name="busy_meaning" required><option value="">Выбери вывод</option><option value="failed">Печать точно провалилась</option><option value="unknown">Состояние пока неизвестно, нужно повторить GET</option><option value="done">Печать точно завершена</option></select></label><label class="wide">Что подтверждает повторный GET?<select name="outcome" required><option value="">Выбери вывод по state</option><option value="done">Печать завершена</option><option value="not_done">Печать не завершена</option></select></label><div class="actions wide"><button>Проверить доказательства</button><a href="/training">Новая попытка с другими данными</a></div></form><div id="feedback" role="status" aria-live="polite"></div></section>
<section><h2>4. Перенос навыка</h2><p>После успешной проверки открой <a href="/training?from=__TOKEN__">контрольную попытку с другим результатом</a>. Номера обменов и заявки изменятся, Retry-After будет другим, а итоговый state — противоположным. Теория свёрнута: попробуй сначала вывести результат самостоятельно. Сформулируй своими словами: что именно удалось доказать, а чего данные не показывают?</p><p>Источники: <a href="https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3" target="_blank" rel="noopener noreferrer">RFC 9110 §9.3 — методы</a>, <a href="https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3" target="_blank" rel="noopener noreferrer">§15.3 — 200/202</a>, <a href="https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.4" target="_blank" rel="noopener noreferrer">§15.6.4 — 503</a>, <a href="https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3" target="_blank" rel="noopener noreferrer">§10.2.3 — Retry-After</a>, <a href="https://developer.chrome.com/docs/devtools/network/" target="_blank" rel="noopener noreferrer">Chrome DevTools Network</a>.</p><p class="meta">Остановить сервер: Ctrl+C в терминале. Вернись к комнатам CyberRank в исходной вкладке.</p></section></main>
<script>
const token='__TOKEN__',endpoint='/training/'+token+'/jobs';let locationPath='',busy=false;
const post=document.querySelector('#submit-job'),read=document.querySelector('#read-job'),activity=document.querySelector('#activity'),feedback=document.querySelector('#feedback');
document.querySelector('#curl-post').textContent=`curl -i -X POST -H 'Content-Type: application/json' -d '{"document":"demo"}' ${window.location.origin}${endpoint}`;
document.querySelector('#curl-windows').textContent=`curl.exe --% -i -X POST -H "Content-Type: application/json" -d "{\\\"document\\\":\\\"demo\\\"}" ${window.location.origin}${endpoint}`;
document.querySelector('#curl-get').textContent='curl -i '+window.location.origin+'ПУТЬ_ИЗ_LOCATION';
post.onclick=async()=>{if(busy)return;busy=true;post.disabled=true;try{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({document:'demo'})});locationPath=r.headers.get('Location')||'';await r.arrayBuffer();activity.textContent='POST выполнен. Открой его в Network, запиши наблюдения.';if(r.status===202&&locationPath)read.disabled=false;else activity.textContent='POST не принят. Начни новую попытку или проверь Network.';}catch{activity.textContent='Нет связи с локальным стендом. Проверь терминал.';post.disabled=false;}finally{busy=false}};
read.onclick=async()=>{if(busy||!locationPath)return;busy=true;read.disabled=true;try{const response=await fetch(locationPath,{cache:'no-store'});await response.arrayBuffer();activity.textContent='GET выполнен. Изучи этот обмен в Network; при временном сбое повтори чтение после Retry-After.';}catch{activity.textContent='Нет связи. Проверь локальный сервер.';}finally{read.disabled=false;busy=false}};
document.querySelector('#evidence').onsubmit=async e=>{e.preventDefault();feedback.className='status';feedback.textContent='Проверяем текущую попытку…';try{const r=await fetch('/training/'+token+'/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});const result=await r.json();feedback.replaceChildren();if(result.ok){feedback.className='status ok';feedback.textContent='Доказательства совпали. Ты связал три фактических HTTP-ответа и правильно отделил статус HTTP-ответа от результата печати. Повтори на новой попытке для закрепления.';}else{const title=document.createElement('b');title.textContent='Есть расхождения:';feedback.append(title);const ul=document.createElement('ul');for(const issue of result.issues||['Попытка недоступна. Начни новую.']){const li=document.createElement('li');li.textContent=issue;ul.append(li)}feedback.append(ul)}}catch{feedback.textContent='Проверка недоступна. Проверь локальный сервер.'}};
</script></html>'''


class LabHandler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.request.settimeout(5)

    def send_json(self, status, trace, body, include_body=True, extra=None):
        payload = json.dumps(body, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Trace", trace)
        for name, value in (extra or {}).items():
            self.send_header(name, str(value))
        self.end_headers()
        if include_body:
            self.wfile.write(payload)

    def serve_fixture(self, include_body):
        paths = {
            "/health": (200, "lab-health", {"state": "ready"}),
            "/jobs/request": (202, "lab-job", {"state": "queued"}),
            "/jobs/result": (200, "lab-job", {"state": "ready"}),
        }
        status, trace, body = paths.get(self.path, (404, "lab-missing", {"state": "missing"}))
        self.send_json(status, trace, body, include_body)

    def local_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def training_error(self, status, message, include_body=True):
        self.send_json(status, "training", {"ok": False, "issues": [message]}, include_body,
                       {"X-Request-ID": request_id()})

    def do_GET(self):
        if not self.path.startswith("/training"):
            return self.serve_fixture(include_body=True)
        if not self.local_host():
            return self.training_error(403, "Используй адрес 127.0.0.1, указанный сервером.")
        control = re.fullmatch(r"/training\?from=([0-9a-f]{16})", self.path)
        if self.path == "/training" or control:
            previous = control.group(1) if control else None
            token = new_trial(previous)
            if token is None:
                return self.training_error(404, "Предыдущая попытка устарела. Открой /training заново.")
            payload = (PAGE.replace("__TOKEN__", token)
                       .replace("__MODE__", "КОНТРОЛЬНАЯ ПОПЫТКА" if control else "10–15 минут")
                       .replace("__THEORY_OPEN__", "" if control else "open")).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'")
            self.end_headers()
            self.wfile.write(payload)
            return
        match = re.fullmatch(r"/training/([0-9a-f]{16})/jobs/(P-[0-9A-F]{6})", self.path)
        if not match:
            return self.training_error(404, "Учебный путь не найден. Проверь Location.")
        token, job = match.groups()
        with LOCK:
            trial = TRIALS.get(token)
            if not trial or job != trial["job"] or not trial["accepted"]:
                return self.training_error(404, "Заявка не найдена в текущей попытке.")
            rid = request_id()
            if trial["unavailable"] is None:
                trial["unavailable"] = rid
                result = (503, {"error": "queue temporarily unavailable"}, {"Retry-After": trial["retry"], "X-Request-ID": rid})
            else:
                trial["results"].append(rid)
                trial["results"] = trial["results"][-8:]
                result = (200, {"job": job, "state": trial["state"]}, {"X-Request-ID": rid})
        self.send_json(result[0], "training", result[1], extra=result[2])

    def do_POST(self):
        if not self.local_host() or self.headers.get("Origin") not in (None, f"http://127.0.0.1:{self.server.server_port}"):
            return self.training_error(403, "Только локальный стенд.")
        match = re.fullmatch(r"/training/([0-9a-f]{16})/(jobs|check)", self.path)
        if not match:
            return self.training_error(404, "Учебный путь не найден.")
        if self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() != "application/json":
            return self.training_error(415, "Нужно тело application/json.")
        try:
            if self.headers.get("Transfer-Encoding"):
                raise ValueError("unsupported framing")
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                self.close_connection = True
                return self.training_error(413, "Недопустимый размер учебного запроса.")
            raw = self.rfile.read(length)
            if len(raw) != length:
                raise ValueError("short body")
            body = json.loads(raw)
        except (ValueError, UnicodeError, TimeoutError, OSError):
            self.close_connection = True
            return self.training_error(400, "Некорректный JSON или неполное тело запроса.")
        token, action = match.groups()
        with LOCK:
            trial = TRIALS.get(token)
            if not trial:
                return self.training_error(404, "Попытка не существует или устарела. Начни новую.")
            if action == "check":
                issues = evidence_issues(trial, token, body)
                result = (200 if not issues else 422, {"ok": not issues, "issues": issues}, {"X-Request-ID": request_id()})
            elif body != {"document": "demo"}:
                return self.training_error(400, "Ожидается синтетический документ demo.")
            elif trial["accepted"]:
                return self.training_error(409, "В этой попытке заявка уже принята. Начни новую, чтобы отправить POST снова.")
            else:
                rid = request_id()
                trial["accepted"] = rid
                location = f"/training/{token}/jobs/{trial['job']}"
                result = (202, {"job": trial["job"], "state": "QUEUED"}, {"Location": location, "X-Request-ID": rid})
        self.send_json(result[0], "training", result[1], extra=result[2])

    def do_HEAD(self):
        if self.path.startswith("/training"):
            return self.training_error(405, "В упражнении используй GET и POST.", False)
        self.serve_fixture(include_body=False)


def main():
    parser = argparse.ArgumentParser(description="Запустить учебный сервис на 127.0.0.1")
    parser.add_argument("--port", type=int, default=8765, help="0 выбирает свободный локальный порт")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), LabHandler) as server:
        print(f"http://127.0.0.1:{server.server_port}/training · остановка Ctrl+C", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
