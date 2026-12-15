/* global document, window, location, fetch, setTimeout, clearTimeout, Blob, URL, Option */
"use strict";
const $ = (selector) => document.querySelector(selector);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
let current,
  busy = false,
  marks = {},
  alertTimer;
const drafts = new Map();

function message(text) {
  const notice = $('[role="alert"]');
  clearTimeout(alertTimer);
  notice.textContent = text;
  notice.hidden = !text;
  if (text) alertTimer = setTimeout(() => message(""), 6000);
}

function showPreview() {
  const i = Number($("#probe").value);
  $("#preview").textContent = current.probes[i];
  $("#send").disabled =
    !!current.report || busy || current.log.some((row) => row.id === i);
  $("#send").textContent = current.log.some((row) => row.id === i)
    ? "Уже в журнале"
    : "Выполнить пробу";
}

function logbook() {
  const log = $("#log");
  log.replaceChildren();
  if (!current.log.length) log.append(el("p", "Пока нет записей."));
  for (const row of current.log.slice().reverse()) {
    const entry = el("div", "", "entry");
    entry.append(el("p", row.request), el("strong", row.response));
    if (current.code === "C4" && !row.request.includes("CSP")) {
      const frame = el("iframe", "");
      frame.title = "Отображение комментария";
      frame.setAttribute("sandbox", "");
      // Only a fixed harmless mark or strong tag from the case generator may render.
      const content = row.response;
      const safe =
        /^(<mark>[a-f0-9]{10}<\/mark>|<strong>[a-f0-9]{10}<\/strong>)$/.test(
          content,
        )
          ? content
          : content.replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      frame.srcdoc =
        '<meta http-equiv="Content-Security-Policy" content="default-src ' +
        "'none'" +
        '">' +
        safe;
      entry.append(frame);
    }
    const actions = el("div", "");
    for (const [key, label] of [
      ["normal", "Штатный ответ"],
      ["issue", "Нарушение"],
    ]) {
      const button = el("button", label);
      button.setAttribute("aria-pressed", String(marks[key] === row.id));
      button.disabled = !!current.report;
      button.onclick = () => {
        const opposite = key === "issue" ? "normal" : "issue";
        if (marks[opposite] === row.id) delete marks[opposite];
        marks[key] = row.id;
        logbook();
      };
      actions.append(button);
    }
    entry.append(actions);
    log.append(entry);
  }
}

function reportView() {
  const area = $("#result"),
    report = current.report;
  area.replaceChildren();
  if (current.errors === null) return;
  if (report) {
    area.append(
      el("h3", "Повторная проверка пройдена"),
      el(
        "p",
        report.checks + " проверок на двух наборах · " + report.score + "/100",
      ),
    );
    for (const row of report.retest)
      area.append(el("p", row.request + " → " + row.response));
    const download = el("button", "Скачать отчёт");
    download.onclick = () => {
      const a = el("a", "");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(report, null, 2)], {
          type: "application/json",
        }),
      );
      a.download = "CyberRank-" + current.code + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    area.append(download);
    if (report.flags) {
      area.append(el("p", "Флаги · " + report.flags.join(" · ")));
      const verify = el("button", "Проверить подпись запуска");
      verify.onclick = async () => {
        try {
          const r = await fetch("/action/F5", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              op: "signature",
              nonce: current.nonce,
              report,
            }),
          });
          verify.textContent = (await r.json()).valid
            ? "Подпись подтверждена"
            : "Подпись не подтверждена";
        } catch {
          message("Запуск недоступен.");
        }
      };
      area.append(verify);
    }
  } else {
    area.append(el("h3", "Проверка не пройдена"));
    for (const reason of current.errors) area.append(el("p", reason));
  }
  const [text, id] = current.review;
  const link = el("a", "Справка · CWE-" + id + " ↗");
  link.href = "https://cwe.mitre.org/data/definitions/" + id + ".html";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  area.append(el("h3", "Разбор"), el("p", text), link);
}

function draft() {
  return {
    ...marks,
    finding: $("#finding").value,
    impact: $("#impact").value,
    policy: Object.fromEntries(
      [...document.querySelectorAll("#policy select")].map((s) => [
        s.name,
        s.value,
      ]),
    ),
  };
}

function render(next) {
  const fresh = current?.seed !== next.seed;
  if (fresh && current) {
    if (current.code === next.code) drafts.delete(current.seed);
    else drafts.set(current.seed, draft());
  }
  current = next;
  deadline =
    current.remaining === null || current.report
      ? 0
      : Date.now() + 1000 * current.remaining;
  tick();
  if (fresh) {
    const data = current.report || drafts.get(current.seed) || current.draft;
    marks = { issue: data.issue, normal: data.normal };
    const groups = ["P0", "A", "B", "C", "D", "E", "F"];
    $("#tasks").replaceChildren(
      ...groups.map((prefix, i) => {
        const group = el("optgroup", "");
        group.label = [
          "Начало",
          "Сети",
          "Доступ",
          "Ввод и вывод",
          "Логика и API",
          "Системы и анализ",
          "Итоговые случаи",
        ][i];
        const entries = Object.entries(current.tasks);
        const subset =
          i === 0
            ? entries.slice(0, 5)
            : entries
                .slice(5)
                .filter(([k]) => k.startsWith(prefix))
                .sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)));
        for (const [code, [title, level]] of subset)
          group.append(new Option(code + " · " + title + " · L" + level, code));
        return group;
      }),
    );
    $("#tasks").value = current.code;
    $("#extra").replaceChildren();
    if (current.requireAll)
      $("#extra").append(
        el(
          "p",
          "Выполни все пробы и отметь одну пару ответов. Остальные нарушения приложатся к отчёту автоматически.",
        ),
      );
    if (["E6", "A5"].includes(current.code)) {
      const a = el(
        "a",
        current.code === "E6" ? "Скачать access.log" : "Скачать trace.pcap",
      );
      a.href = current.code === "E6" ? "/access.log" : "/trace.pcap";
      a.download = a.href.split("/").pop();
      $("#extra").append(a);
    }
    $("h1").textContent = current.title;
    $("#mission").textContent = current.mission;
    $("#scope").textContent = current.scope;
    $("#probe").replaceChildren(
      ...current.probes.map((value, i) => new Option(value, i)),
    );
    $("#finding").value = data.finding || "";
    $("#impact").value = data.impact || "";
    $("#policy").replaceChildren(
      ...Object.entries(current.fields).map(([key, [label, items]]) => {
        const box = el("label", label),
          select = el("select", "");
        select.name = key;
        select.append(
          new Option("Выбери правило", ""),
          ...items.map(([id, text]) => new Option(text, id)),
        );
        select.value = data.policy?.[key] || "";
        box.append(select);
        return box;
      }),
    );
    window.scrollTo(0, 0);
  }
  $("#meta").textContent =
    current.code +
    " · L" +
    current.tasks[current.code][1] +
    " · " +
    (100 - 5 * current.hints.length) +
    "/100";
  $("#hints").replaceChildren(
    ...current.hints.map((hint, i) => el("p", i + 1 + ". " + hint)),
  );
  $("#hint").hidden = !!current.report || current.hints.length === 3;
  $("#hint").textContent =
    "Подсказка " + (current.hints.length + 1) + " из 3 · −5";
  $("#submit").hidden = !!current.report;
  for (const control of document.querySelectorAll("textarea,section select"))
    control.disabled = !!current.report;
  logbook();
  reportView();
  showPreview();
}

async function request(op, body = {}) {
  if (busy) return;
  busy = true;
  message("");
  const code = op ? current.code : location.hash.slice(1) || "B1";
  try {
    if (!/^[A-F][0-9]{1,2}$/.test(code))
      throw Error("Выбери задание из списка.");
    if (op === "probe" && code === "B1") {
      const [method, number, ticket] = current.orders[body.id];
      const response = await fetch("/api/orders/" + number, {
        method,
        headers: { "X-Card-Session": ticket },
      });
      if (![200, 204, 404].includes(response.status))
        throw Error("Обнови вариант заказа.");
      op = null;
    }
    const r = await fetch(
      (op ? "/action/" : "/state/") + code,
      op
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...body, op, nonce: current.nonce }),
          }
        : {},
    );
    const result = await r.json();
    if (!r.ok || result.error)
      throw Error(result.error || "Задание недоступно.");
    render(result);
    if (op === "submit") $("#result").scrollIntoView({ block: "nearest" });
  } catch (e) {
    message(
      e instanceof TypeError
        ? "Стенд не отвечает. Проверь, запущен ли lab.py."
        : e.message,
    );
  } finally {
    busy = false;
    if (current) showPreview();
    if (code !== (location.hash.slice(1) || "B1")) void request();
  }
}
let deadline = 0;
function tick() {
  const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  $("#clock").textContent = deadline
    ? "Осталось · " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
    : "";
}
window.setInterval(tick, 1000);
$("#tasks").onchange = () => {
  location.hash = $("#tasks").value;
};
$("#probe").onchange = showPreview;
$("#send").onclick = () => request("probe", { id: Number($("#probe").value) });
$("#hint").onclick = () => request("hint");
$("#submit").onclick = () => request("submit", draft());
$("#reset").onclick = () => $("dialog").showModal();
$("#cancel").onclick = () => $("dialog").close();
$("#confirm").onclick = () => {
  $("dialog").close();
  void request("reset");
};
window.onhashchange = () => request();
void request();
