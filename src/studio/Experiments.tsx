import { useState, useEffect, type ReactNode } from "react";
import {
  Laptop,
  Router,
  Server,
  ArrowRight,
  ArrowLeft,
  Globe2,
  LockKeyhole,
  ImageOff,
  Database,
  type LucideIcon,
} from "lucide-react";

type Props = { step: number; pass: () => void };
function Node({
  icon: Icon,
  name,
  detail,
}: {
  icon: LucideIcon;
  name: string;
  detail: string;
}) {
  return (
    <div className="cr-node">
      <Icon size={34} />
      <b>{name}</b>
      <small>{detail}</small>
    </div>
  );
}
function Line({ active = false, off = false, back = false }) {
  return (
    <div
      className={
        "cr-line" +
        (active ? " live" : "") +
        (off ? " broken" : "") +
        (back ? " reverse" : "")
      }
    >
      {off ? "×" : ""}
    </div>
  );
}
function Panel({
  children,
  log,
  tools,
}: {
  children: ReactNode;
  log: ReactNode;
  tools?: ReactNode;
}) {
  return (
    <>
      <div className="cr-display">{children}</div>
      <div className="cr-log" role="status">
        {log}
      </div>
      {tools && <div className="cr-tools">{tools}</div>}
    </>
  );
}
function Internet({ step, pass }: Props) {
  const [cut, setCut] = useState(step === 2),
    [pos, setPos] = useState(0);
  const end = cut ? 2 : 5;
  useEffect(() => {
    if (!pos || pos === end) return;
    const timer = setTimeout(() => {
      if (pos + 1 === end && cut === (step === 1)) pass();
      setPos(pos + 1);
    }, 700);
    return () => clearTimeout(timer);
  }, [pos, cut, end, step, pass]);
  const moving = pos > 0 && pos < end;
  return (
    <Panel
      log={
        step === 2
          ? "Wi-Fi подключён · Линия провайдера отключена"
          : cut && pos === 2
            ? "Пакет дошёл до роутера. Дальше нет связи с провайдером."
            : [
                "Браузер готов открыть atlas.test",
                "Ноутбук отправляет запрос роутеру.",
                "Роутер пересылает запрос к серверу.",
                "Сервер отправляет ответ.",
                "Роутер передаёт ответ ноутбуку.",
                "Страница получена. Ответ вернулся через роутер.",
              ][pos]
      }
      tools={
        step !== 2 && (
          <>
            {step === 1 && (
              <button
                disabled={moving}
                onClick={() => {
                  setCut(!cut);
                  setPos(0);
                }}
              >
                {cut ? "Подключить" : "Отключить"} линию
              </button>
            )}
            <button disabled={moving} onClick={() => setPos(1)}>
              Открыть сайт <ArrowRight />
            </button>
          </>
        )
      }
    >
      <div className="cr-chain">
        <Node icon={Laptop} name="Ноутбук" detail="Браузер" />
        <Line active={pos === 1 || pos === 4} back={pos === 4} />
        <Node icon={Router} name="Роутер" detail="Домашняя сеть" />
        <Line
          active={!cut && (pos === 2 || pos === 3)}
          off={cut}
          back={pos === 3}
        />
        <Node icon={Server} name="Сервер" detail="atlas.test" />
      </div>
    </Panel>
  );
}
function Subnet({ step, pass }: Props) {
  const [n, setN] = useState(step ? 154 : 75),
    [small, setSmall] = useState(step === 2);
  const block = Math.floor(n / 64),
    reserved = small ? [0, 63].includes(n % 64) : n === 0 || n === 255;
  return (
    <Panel
      log={
        step === 2
          ? "Источник 192.0.2.75/26 → получатель 192.0.2.154"
          : reserved
            ? "Граница блока. Выбери другой адрес для устройства."
            : !small || block === 1
              ? "Оба адреса в одной подсети. Шлюз не нужен."
              : "Получатель в другом блоке. Ноутбук передаст пакет шлюзу."
      }
      tools={
        step === 1 && (
          <button
            onClick={() => {
              setSmall(!small);
              setN(154);
            }}
          >
            Сменить маску на {small ? "/24" : "/26"}
          </button>
        )
      }
    >
      <div className="cr-pair">
        <span>
          Ноутбук<b>192.0.2.75/{small ? 26 : 24}</b>
        </span>
        <span>
          Получатель<b>192.0.2.{n}</b>
        </span>
      </div>
      <div className="cr-blocks">
        {(small ? ["0–63", "64–127", "128–191", "192–255"] : ["0–255"]).map(
          (label, i) => (
            <div key={label} className={!small || i === 1 ? "mine" : ""}>
              {label}
            </div>
          ),
        )}
      </div>
      <input
        type="range"
        min="0"
        max="255"
        value={n}
        aria-label="Последнее число адреса"
        disabled={step === 2}
        onChange={(e) => {
          const v = Number(e.target.value);
          setN(v);
          if (step === 0 ? v === 154 : small && v > 64 && v < 127) pass();
        }}
      />
      {step === 0 && (
        <button
          onClick={() => {
            setN(154);
            pass();
          }}
        >
          Выбрать .154
        </button>
      )}
    </Panel>
  );
}
function Dns({ step, pass }: Props) {
  const [q, setQ] = useState(0),
    [later, setLater] = useState(false);
  const cached = step === 0 ? q > 0 : !later || q === 2;
  if (step === 2)
    return (
      <Panel log="Сейчас 12:00:30 · Запись у владельца 192.0.2.90">
        <div className="cr-records">
          <p>12:00:00 · Твой резолвер получил .12 · TTL 60 с</p>
          <p>12:00:15 · Смена адреса с .12 на .90</p>
          <p>12:00:30 · Коллега получил .90</p>
        </div>
      </Panel>
    );
  return (
    <Panel
      log={
        later && q === 1
          ? "Срок истёк. Запроси адрес заново."
          : q
            ? `Ответ браузеру → 192.0.2.${q === 2 ? 90 : 12} · ${(step === 1 && q === 1) || q === 3 ? "из кэша" : "получен у владельца и сохранён"}`
            : "Запрос A-записи для atlas.test · нужен IPv4-адрес"
      }
      tools={
        <>
          <button
            onClick={() => {
              setQ(later ? 2 : q === 1 && step === 0 ? 3 : 1);
              if (!step || later) pass();
            }}
          >
            Узнать адрес
          </button>
          {step === 1 && (
            <button disabled={!q || later} onClick={() => setLater(true)}>
              + 60 секунд
            </button>
          )}
        </>
      }
    >
      <div className="cr-chain" key={q}>
        <Node icon={Laptop} name="Браузер" detail="atlas.test" />
        <Line active={!!q && cached} back />
        <Node
          icon={Database}
          name="Резолвер"
          detail={cached ? `.${q === 2 ? 90 : 12} · 60 с` : "Кэш пуст"}
        />
        <Line active={!!q && q !== 3 && (!step || q === 2)} back />
        <Node icon={Globe2} name="DNS зоны" detail={step ? ".90" : ".12"} />
      </div>
    </Panel>
  );
}
function Tcp({ step, pass }: Props) {
  const [i, setI] = useState(0);
  const packets =
    step === 0
      ? ["SYN", "SYN + ACK", "ACK"]
      : ["SYN", "SYN + ACK", "SYN", "SYN + ACK", "ACK"];
  const notes =
    step === 0
      ? [
          "Клиент готов начать обмен.",
          "Клиент отправил свой начальный номер.",
          "Сервер подтвердил номер клиента и прислал свой.",
          "Клиент подтвердил номер сервера. Соединение готово.",
        ]
      : [
          "Начни новую попытку.",
          "Сервер получил SYN.",
          "Ответ потерян. Время ожидания истекло.",
          "Клиент повторил SYN.",
          "Ответ дошёл. Осталось подтвердить его.",
          "Связь установлена со второй попытки.",
        ];
  if (step === 2)
    return (
      <Panel log="Запись за 3 секунды · только со стороны клиента">
        <div className="cr-records">
          <p>00:00 · SYN → atlas.test</p>
          <p>00:01 · SYN → atlas.test</p>
          <p>00:03 · Конец записи</p>
        </div>
      </Panel>
    );
  return (
    <Panel
      log={notes[i]}
      tools={
        <button
          onClick={() => {
            if (i + 1 === packets.length) pass();
            setI(i === packets.length ? 0 : i + 1);
          }}
        >
          {i === packets.length
            ? "Сначала"
            : (step === 1 && i === 2 ? "Повторить " : "Отправить ") +
              packets[i]}
        </button>
      }
    >
      <div className="cr-pair">
        <b>Клиент</b>
        <b>Сервер</b>
      </div>
      <div className="cr-ladder">
        {packets.map((p, j) => (
          <div key={j} className={j < i ? "sent" : ""}>
            {j < i &&
              (step && j === 1 ? (
                <>
                  × потеря <ArrowLeft />
                </>
              ) : j % 2 ? (
                <>
                  <ArrowLeft />
                  {p}
                </>
              ) : (
                <>
                  {p}
                  <ArrowRight />
                </>
              ))}
          </div>
        ))}
      </div>
    </Panel>
  );
}
function Repair({ pass }: Pick<Props, "pass">) {
  const [path, setPath] = useState("/cover.jpg");
  const [sent, setSent] = useState("/cover.jpg");
  const ok = sent === "/images/cover.jpg";
  const hint =
    sent === "/cover.jpg"
      ? "404 · В корне сайта файла нет. В какой папке он лежит?"
      : !sent.startsWith("/")
        ? "Начни путь от корня сайта со знака /."
        : sent.startsWith("/images/")
          ? "404 · Папка верная. Проверь имя и расширение файла."
          : "404 · Сверь путь с деревом файлов. Между папкой и именем нужен знак /.";
  return (
    <Panel
      log={
        ok
          ? "200 OK · Обложка загружена. Исправление пути решило проблему."
          : hint
      }
    >
      <div className="cr-browser">
        <div>
          <LockKeyhole /> https://atlas.test/guide
        </div>
        <section>
          Путеводитель{" "}
          {ok ? (
            <span
              className="cr-photo"
              role="img"
              aria-label="Обложка с закатом"
            />
          ) : (
            <ImageOff />
          )}
        </section>
      </div>
      <div className="cr-records">
        <p>
          GET /guide <b>200 OK</b>
        </p>
        <p>
          GET {sent} <strong>{ok ? "200 OK" : "404 Not Found"}</strong>
        </p>
      </div>
      <div>
        Файлы сайта
        <pre>{`/
├── guide
└── images/
    └── cover.jpg`}</pre>
      </div>
      <form
        className="cr-fix"
        onSubmit={(e) => {
          e.preventDefault();
          setSent(path.trim());
          if (path.trim() === "/images/cover.jpg") pass();
        }}
      >
        <label>
          Путь к обложке
          <input
            value={path}
            disabled={ok}
            spellCheck={false}
            autoCapitalize="none"
            maxLength={70}
            onChange={(e) => setPath(e.target.value)}
          />
        </label>
        <button disabled={ok}>Загрузить</button>
      </form>
    </Panel>
  );
}
function Http({ step, pass }: Props) {
  const [secure, setSecure] = useState(false),
    [i, setI] = useState(step);
  if (step === 2) return <Repair pass={pass} />;
  return (
    <Panel
      log={
        i === 0 ? (
          "Открой страницу, чтобы увидеть первый ответ."
        ) : (
          <>
            В сети видно ·{" "}
            {secure
              ? "зашифрованные данные"
              : i === 1
                ? "GET /guide → 200"
                : "GET /cover.jpg → 404"}
          </>
        )
      }
      tools={
        <>
          {step === 1 && (
            <button
              aria-pressed={secure}
              onClick={() => {
                setSecure(!secure);
                setI(1);
              }}
            >
              {secure ? "Выключить" : "Включить"} HTTPS
            </button>
          )}
          <button
            onClick={() => {
              setI(i === 0 ? 1 : 2);
              if (i && (!step || secure)) pass();
            }}
          >
            {!i
              ? "Открыть страницу"
              : i === 2
                ? "Повторить запрос"
                : "Запросить картинку"}
          </button>
        </>
      }
    >
      <div className="cr-browser">
        <div>
          {secure && <LockKeyhole size={15} />}
          {secure ? "https" : "http"}://atlas.test/guide
        </div>
        <section>
          {!!i && (
            <>
              <b>Путеводитель</b>
              {i === 2 && <ImageOff />}
            </>
          )}
        </section>
      </div>
      <div className="cr-records">
        {!!i && (
          <p>
            GET /guide <b>200 OK</b>
          </p>
        )}
        {i === 2 && (
          <p>
            GET /cover.jpg <strong>404 Not Found</strong>
          </p>
        )}
      </div>
    </Panel>
  );
}
export const experiments = [Internet, Subnet, Dns, Tcp, Http];
