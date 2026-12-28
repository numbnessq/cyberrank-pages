import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Laptop,
  Network,
  Printer,
  Router,
  Server,
  Terminal,
} from "lucide-react";
import {
  titles,
  topics,
  officeTask,
  command,
  officeFiles,
  deliver,
  type RoomId,
  type RoomProgress,
} from "./roomPractice";
import { Requests } from "./labs/Requests";
import { HttpLocalPractice } from "./labs/HttpLocalPractice";
import { auditFiles, lookup } from "./labs/audit";
import { Signals } from "./labs/Signals";

import { lessons } from "./labs/lessons";
import { filesForStreams, pipeline } from "./labs/streams";
import { route, tools, type LabProps } from "./labs/track";
import "./room.css";
import "./labs/labs.css";

function Prose({ text }: { text: string }) {
  return (
    <p>
      {text
        .split("~")
        .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
    </p>
  );
}
const theory = {
  ...lessons,
  office: [
    [
      "Два устройства с одним адресом",
      "В офисе заменили ноутбук. Кабель подключён, но принтер отвечает через раз. На схеме новый ноутбук получил тот же адрес, что и принтер. Посмотри на последние числа под устройствами.",
      "IPv4-адрес записывают четырьмя числами от 0 до 255. Он нужен, чтобы отправить данные нужному сетевому интерфейсу. Если в одной сети один адрес заняли два устройства, отправитель может запомнить адрес сетевой карты то одного, то другого. Ответы попадут не туда.",
      "Дома адрес обычно выдаёт служба DHCP. Здесь мы настроим его вручную. В этой сети /24 первые три числа совпадают. Из последних чисел доступны 1–254, часть уже занята. Например, если на стенде заняты 1 и 25, можно выбрать 26.",
      "Дай ноутбуку свободный адрес в сети принтера и отправь пробный пакет.",
      "Оставь 192.168.10 и выбери число от 2 до 254, отличное от номера принтера.",
    ],
    [
      "Почему совпадения трёх чисел мало",
      "Офис разделили на отделы. Принтер остался в своём отделе. У ноутбука по-прежнему тот же кабель, но указанный адрес относится к другой подсети.",
      "В IPv4 всего 32 бита. Запись /26 означает, что первые 26 бит задают сеть. На адреса внутри остаются 6 бит. Каждый бит имеет два состояния, поэтому в блоке 2⁶ = 64 адреса. Границы идут от нуля с шагом 64.",
      "Например, .140 лежит в блоке 128–191. Число 128 обозначает сеть, 191 — широковещательный адрес. На устройства остаются 129–190. Коммутатор связывает устройства внутри этой локальной сети. Если получатель в своей подсети, ноутбук может передать ему данные без маршрутизатора.",
      "Найди на шкале блок принтера. Перенеси в него ноутбук, сохранив уникальность адресов.",
      "Сравни числа принтера и ноутбука с границами на шкале. Возьми свободное число между краями блока принтера.",
    ],
    [
      "Первый переход и конечный адрес",
      "Прямую связь мы проверили. В офисе задания печати сначала попадают на сервер очереди. Он в другой сети. Как передать ему пакет, если к нашему коммутатору сервер не подключён?",
      "Ноутбук сверяет адрес назначения с таблицей маршрутов. На стенде есть всего два пути. К своей подсети можно обратиться напрямую. Для остальных адресов есть маршрут по умолчанию через роутер. Ближайший адрес роутера называют шлюзом.",
      "Для доставки по локальному кабелю ноутбуку нужен MAC-адрес следующего устройства. Если адреса ещё нет в памяти, его узнают через ARP. При отправке за пределы подсети ищут MAC шлюза. Внутри пакета при этом указан IP конечного сервера. В нашей схеме нет преобразования адресов.",
      "Укажи шлюз для доступа к серверу очереди. Проследи, через какое устройство уходит пакет.",
      "Найди роутер на схеме. Нужен его адрес в сети 192.168.10, доступный с ноутбука.",
    ],
    [
      "Запусти печать в соседнем отделе",
      "Другой отдел получил меньшую подсеть /27. У нового ноутбука сброшены сетевые настройки. Кабель подключён, сервер работает. Восстанови связь с очередью печати.",
      "Сначала найди размер блока и границы сети по адресу принтера. Затем проверь, что адрес ноутбука свободен и находится внутри этого блока. В конце выбери устройство, которое передаст пакет в другую сеть.",
      "Успешная доставка на сервер подтвердит приём задания. Готовность бумаги и саму печать придётся проверить отдельно. В следующей комнате ты прочитаешь журнал этого же офиса.",
      "Заполни оба поля и доставь задание P-42 на сервер.",
      "32 − 27 = 5 бит. Блок состоит из 32 адресов. Края блока, принтер и роутер заняты.",
    ],
  ],
  shell: [
    [
      "Откуда начинаются пути",
      "Сервер принял задание P-42. Лист из принтера так и не вышел. Дежурный предложил посмотреть журнал на учебном компьютере. Терминал уже открыт.",
      "Терминал показывает текст и передаёт введённую строку оболочке. Оболочка разбирает команду, находит программу или выполняет встроенное действие. Строка с $ приглашает к вводу. Сам знак набирать не нужно. Нажми Enter, чтобы выполнить команду.",
      "У оболочки есть рабочий каталог. От него отсчитываются короткие пути к файлам. Команда ~pwd~ печатает полный путь. В выводе /home/ira первый слеш обозначает корень, home — каталог внутри корня, ira — каталог внутри home.",
      "Выведи полный путь своего рабочего каталога.",
      "Введи ~pwd~ и нажми Enter.",
    ],
    [
      "Что лежит рядом",
      "Путь показывает, где ты находишься. Теперь нужно узнать, какие имена существуют в этой папке. Для этого используют ~ls~. Без аргументов команда перечислит видимое содержимое рабочего каталога.",
      "Аргумент уточняет, к чему применить команду. В записи ~ls /home~ команда — ~ls~, а /home — аргумент. Она покажет содержимое /home, сохранив текущую папку. Так можно заглянуть в каталог перед переходом.",
      "На стенде к именам папок в списке добавляется слеш. В обычной оболочке оформление может отличаться. Файл readme.txt можно прочитать, а в каталог со слешем можно перейти.",
      "Выведи список содержимого /home/learner. Найди папки печати и отчётов.",
      "Если ты всё ещё в домашнем каталоге, достаточно ~ls~. Полный путь тоже подходит.",
    ],
    [
      "Как сменить рабочую папку",
      "Журналы лежат в print. Чтобы каждый раз не писать длинный путь, сделай эту папку рабочей с помощью ~cd~. За командой через пробел указывают путь.",
      "Путь со слеша начинается от корня. Например, ~cd /home~ сработает из любой папки стенда. Путь без начального слеша отсчитывается от текущего места. Команда ~cd notes~ из /home/ira приведёт в /home/ira/notes, если такой каталог есть.",
      "Команда ~cd~ при успехе обычно ничего не печатает. Изменится путь в приглашении. Для проверки можно снова вызвать ~pwd~. Обозначение .. ведёт к родительскому каталогу.",
      "Перейди в каталог print из домашней папки.",
      "Начни с ~cd~ и имени каталога. Если потерялся, используй ~cd /home/learner/print~.",
    ],
    [
      "Что сообщает журнал",
      "Журнал — обычный текстовый файл. Программа печати дописывает в него событие при каждом изменении состояния задания. Один номер может встретиться несколько раз.",
      "Команда ~cat~ отправляет содержимое файла в стандартный вывод. Здесь это окно терминала. Например, ~cat status.txt~ показывает короткую справку. Если оболочка сообщает, что файл не найден, проверь текущую папку и точное имя через ~pwd~ и ~ls~.",
      "У нашего журнала три поля. Сначала идёт время, затем номер задания, затем событие. ACCEPTED означает приём в очередь, PRINTED — завершение печати. Само по себе первое событие ещё не обещает второго.",
      "Посмотри содержимое print через ls. Выведи целиком файл с расширением .log.",
      "В каталоге print выполни ~cat jobs.log~.",
    ],
    [
      "Как проследить одно задание",
      "Пока ты читал журнал, в очереди появились другие документы. Последняя строка относится к последнему событию всей очереди. Для вывода о конкретном документе нужно связать события по номеру.",
      "Команда ~grep~ ищет строки, совпадающие с образцом. Например, ~grep P-41 jobs.log~ покажет историю задания P-41 в исходном порядке. Сначала идёт образец, затем имя файла. В этой учебной оболочке поиск буквальный, с учётом регистра.",
      "Поиск по слову ACCEPTED отберёт все принятые задания и скроет их дальнейшую судьбу. Поиск по идентификатору сохраняет разные события одного документа. В этом коротком журнале номера уникальны для каждой заявки.",
      "Отфильтруй журнал так, чтобы увидеть обе строки задания P-42 и только их.",
      "Замени номер в примере. Буква P латинская.",
    ],
    [
      "Как передать журнал дежурному",
      "После приёма P-42 принтер сообщил PAPER_EMPTY. На этот момент в лотке закончилась бумага. Сохрани полный журнал для отчёта, чтобы дежурный увидел и соседние события.",
      "Команда ~cp~ принимает два пути. Первый указывает, что скопировать, второй — куда. Если вторым аргументом указан существующий каталог, копия сохранит имя. Например, ~cp status.txt ../report/~ оставляет исходный файл на месте и создаёт копию в соседней папке.",
      "Из print путь .. ведёт в /home/learner. Путь ../report/ сначала поднимается на уровень, затем спускается в папку отчётов. Перед копированием можно проверить её через ~ls ../report/~. В настоящей оболочке существующую копию можно случайно перезаписать.",
      "Скопируй jobs.log в соседнюю папку report под тем же именем. Сохрани оригинал.",
      "Из print выполни ~cp jobs.log ../report/~.",
    ],
  ],
};

function Office({ step, complete }: LabProps) {
  const [variant, change] = useState(0);
  const t = officeTask(step, variant);
  const [host, setHost] = useState(step === 3 ? "" : String(t.initial)),
    [via, setVia] = useState("");
  const [result, show] = useState<ReturnType<typeof deliver>>();
  const ok = result?.ok;
  const field = (name: string, value: string, set: (n: string) => void) => (
    <label>
      {name}
      <span>
        192.168.10.
        <input
          aria-label={name}
          inputMode="numeric"
          autoComplete="off"
          placeholder="…"
          maxLength={3}
          value={value}
          onChange={(e) => {
            set(e.target.value.trim());
            show(undefined);
          }}
        />
      </span>
    </label>
  );
  return (
    <form
      className="rr-net"
      onSubmit={(e) => {
        e.preventDefault();
        const check = deliver(t, host, via);
        show(check);
        if (check.ok) complete();
      }}
    >
      <div className="rr-caption">
        <Network size={16} /> Офис · IPv4 /{t.prefix}
        {step > 0 && (
          <button
            type="button"
            onClick={() => {
              const v = variant + 1;
              change(v);
              show(undefined);
              setVia("");
              setHost(step === 3 ? "" : String(officeTask(step, v).initial));
            }}
          >
            Другая сеть
          </button>
        )}
      </div>
      <div className={"rr-map" + (ok ? " delivered" : "")}>
        <div>
          <Laptop />
          <b>Ноутбук</b>
          <span>192.168.10.{host || "?"}</span>
        </div>
        <i />
        <div>
          <Network />
          <b>Коммутатор</b>
          <span>Локальная сеть</span>
        </div>
        <i />
        <div>
          {t.remote ? <Router /> : <Printer />}
          <b>{t.remote ? "Роутер" : "Принтер"}</b>
          <span>{t.address(t.remote ? t.gateway : t.printer)}</span>
        </div>
        {t.remote && (
          <>
            <i />
            <div>
              <Server />
              <b>Очередь</b>
              <span>{t.target}</span>
            </div>
          </>
        )}
      </div>
      <div className="rr-static">
        {t.remote
          ? "Принтер · " + t.address(t.printer)
          : "Роутер · " + t.address(t.gateway)}{" "}
        · Других устройств в локальной сети нет
      </div>
      {step === 1 && (
        <div className="rr-scale">
          {[0, 64, 128, 192].map((n) => (
            <div key={n}>
              {n}–{n + 63}
              <small>
                {[
                  n === t.start ? "Принтер" : "",
                  host && Number(host) >= n && Number(host) <= n + 63
                    ? "Ноутбук"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </div>
          ))}
        </div>
      )}
      <div className="rr-form">
        {field("Адрес ноутбука", host, setHost)}
        {t.remote && field("Шлюз", via, setVia)}
        <button className="rr-go">
          {step === 3 ? "Отправить P-42" : "Отправить пакет"}{" "}
          <ArrowRight size={17} />
        </button>
      </div>
      <div role="status" className={ok ? "rr-ok" : "rr-hint"}>
        {result?.message ??
          "Заполни настройки и отправь пакет. Здесь появится результат доставки."}
      </div>
    </form>
  );
}

const findings = [
  "Команда показала рабочий каталог. Путь в приглашении будет меняться при переходе в другую папку.",
  "В print хранится журнал, в report можно положить копию. Просмотр списка оставил тебя в той же папке.",
  "Теперь путь к файлу можно отсчитывать от print. Обрати внимание на новое приглашение.",
  "В одном файле перемешаны события нескольких заданий. Для расследования нужен номер документа.",
  "В 09:13 документ приняли, а в 09:15 принтер сообщил PAPER_EMPTY. Доставка прошла, но закончилась бумага.",
  "Проверено содержимое обоих файлов. Полный журнал лежит в report/jobs.log, оригинал сохранился.",
];
const streamFindings = [
  "В фильтр попал весь журнал, на экран вышли пять строк о завершении печати.",
  "Пять строк со статусом PRINTED. Результат wc теперь тоже можно передать дальше по конвейеру.",
  "В report.txt три строки P-42, включая успешную печать в 09:18. Набери cat report.txt, чтобы проверить файл.",
  "В отчёте пять записей. У P-42 есть PRINTED, у P-45 к 09:24 печать ещё не подтверждена.",
];
function Shell({
  step,
  complete,
  mode = "shell",
}: LabProps & { mode?: "shell" | "stream" | "audit" }) {
  const initial = () =>
    mode === "audit"
      ? auditFiles()
      : mode === "stream"
        ? filesForStreams(step)
        : officeFiles(step >= 3);
  const [fs, update] = useState(initial);
  const [log, write] = useState<string[]>([]),
    [line, edit] = useState(""),
    [passed, pass] = useState(false);
  useEffect(() => {
    pass(false);
    edit("");
  }, [step]);
  const output = useRef<HTMLPreElement>(null),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [log]);
  return (
    <>
      <div className="rr-console">
        <div className="rr-caption">
          <Terminal size={18} /> learner · учебный Linux
          <button
            type="button"
            onClick={() => {
              update(initial());
              write([]);
              pass(false);
              edit("");
              input.current?.focus();
            }}
          >
            Начать шаг заново
          </button>
        </div>
        <pre ref={output} role="log">
          {log.length
            ? log.join("\n")
            : "Команда help покажет доступные команды."}
        </pre>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!line.trim()) return;
            const result =
              mode === "audit"
                ? lookup(fs, line)
                : mode === "stream"
                  ? pipeline(fs, line, step)
                  : command(fs, line, step);
            write([
              ...log.slice(-38),
              fs.cwd + " $ " + line,
              ...(result.text ? [result.text] : []),
            ]);
            update(result.state);
            edit("");
            if (result.ok && !passed) {
              pass(true);
              complete();
            }
            input.current?.focus();
          }}
        >
          <label>
            <span>{fs.cwd} $</span>
            <input
              ref={input}
              aria-label="Команда"
              autoCapitalize="none"
              spellCheck={false}
              autoCorrect="off"
              autoComplete="off"
              value={line}
              maxLength={160}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  edit(
                    [...log]
                      .reverse()
                      .find((s) => s.startsWith("/") && s.includes(" $ "))
                      ?.split(" $ ")[1] ?? "",
                  );
                }
              }}
            />
          </label>
          <button>Enter ↵</button>
        </form>
      </div>
      <p role="status" className={passed ? "rr-ok" : "rr-hint"}>
        {passed
          ? mode === "audit"
            ? "В 09:22:11 учётная запись hall запросила отмену P-45. Сервис отказал. Кто сидел за общим компьютером, журнал не показывает."
            : (mode === "stream" ? streamFindings : findings)[step]
          : log.length
            ? "Команда обработана. Сверь результат с заданием выше."
            : "Файлы существуют только на этом стенде. Команды не затрагивают твой компьютер."}
      </p>
    </>
  );
}

function Streams(props: LabProps) {
  return <Shell {...props} mode="stream" />;
}
const Queries = lazy(() =>
  import("./labs/Queries").then((m) => ({ default: m.Queries })),
);
function Audit(props: LabProps) {
  if (props.step === 0) return <Requests {...props} replay />;
  if (props.step === 1) return <Shell {...props} mode="audit" />;
  return <Queries complete={props.complete} step={5} />;
}
const labs = {
  audit: Audit,
  office: Office,
  shell: Shell,
  requests: Requests,
  streams: Streams,
  queries: Queries,
  signals: Signals,
};

type RoomProps = {
  room: RoomId;
  progress: RoomProgress;
  save: (index: number) => Promise<boolean>;
};
export function Room({ room, progress, save }: RoomProps) {
  const names = topics[room],
    done = progress[room] ?? 0;
  const [step, select] = useState(Math.min(done, names.length - 1)),
    [error, fail] = useState(false);
  const [title, first, second, example, goal, hint] = theory[room][step];
  const Lab = labs[room];
  const other = route[route.indexOf(room) + 1];
  const next = other ? "#studio/" + other : "#studio";
  const nextLabel = other ? titles[other] : "К программе курса";
  const sidebar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = sidebar.current,
      current = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (list && current && list.scrollWidth > list.clientWidth) {
      list.scrollLeft = current.offsetLeft - list.offsetLeft - 16;
    }
  }, [step]);
  const [reset, setReset] = useState(0);
  function go(i: number) {
    if (i !== step + 1) setReset((r) => r + 1);
    select(i);
    window.scrollTo(0, 0);
  }
  async function complete() {
    if (step !== done) return;
    fail(!(await save(step + 1)));
  }
  return (
    <main className="rr-room">
      <div className="rr-path">
        <a href="#studio">Программа</a> / {tools[room]}
      </div>
      <h1>{titles[room]}</h1>
      <div className="rr-body">
        <div
          className="rr-nav"
          role="navigation"
          aria-label="Темы комнаты"
          ref={sidebar}
        >
          <div className="rr-count">
            Пройдено {done} из {names.length}
            <progress value={done} max={names.length} />
          </div>
          {names.map((name, i) => (
            <button
              key={i}
              disabled={i > done}
              aria-current={step === i ? "step" : undefined}
              onClick={() => go(i)}
            >
              <span>
                {i < done ? (
                  <Check size={17} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              {name}
            </button>
          ))}
          <a href={next}>
            {nextLabel} <ArrowRight size={17} />
          </a>
        </div>
        <section>
          <div className="rr-path">
            Тема {step + 1} · {names[step]}
          </div>
          <h2>{title}</h2>
          <Prose text={first} />
          <Prose text={second} />
          <Prose text={example} />
          <div className="rr-goal">
            <b>Твой ход</b> {goal}
          </div>
          <Suspense fallback={<div role="status">Загружаем стенд…</div>}>
            <Lab
              key={room === "shell" ? reset : step}
              step={step}
              complete={complete}
            />
          </Suspense>
          {room === "requests" && <HttpLocalPractice />}
          {error && <button onClick={complete}>Повторить сохранение</button>}
          <div className="rr-end">
            <details key={step}>
              <summary>Нужна подсказка</summary>
              <Prose text={hint} />
            </details>
            {done > step &&
              (step < names.length - 1 ? (
                <button className="rr-go" onClick={() => go(step + 1)}>
                  Следующая тема <ArrowRight size={17} />
                </button>
              ) : (
                <a className="rr-go" href={next}>
                  {nextLabel} <ArrowRight size={17} />
                </a>
              ))}
          </div>
        </section>
      </div>
    </main>
  );
}
