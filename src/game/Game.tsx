import { story, chapters } from "./story";
import { Investigation } from "./Investigation";
import { Archive, courtyard, message, discovery, end } from "./Archive";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Volume2,
  VolumeX,
  ChevronLeft,
  MessageCircle,
  Mail,
  Shield,
  Phone,
} from "lucide-react";

import "./game.css";
const key = "cyberrank.double.v1";
const intro = [
  [
    "Лёха · звонок",
    "Миш, я в «Полдне». Столик у окна. Тебе картошку заказать?",
  ],
  ["Миша", "Ты же до десяти в клинике. Что, всех вылечил?"],
  [
    "Лёха",
    "Последний кот сам в переноску залез. Я на такое посмотрел и решил, что на сегодня чудес хватит. Одевайся.",
  ],
  ["Миша", "Беру куртку. И да, закажи. Только себе тоже."],
];
const bar = [
  ["Лёха", "Слушай, а если я у тебя машину куплю, ты по дружбе скинешь?"],
  ["Миша", "Если ты мне сначала объяснишь, откуда у меня машина."],
  [
    "Лёха",
    "Мне тут скинули. Думал, ты прикалываешься. Смотри, фамилия твоя, улица тоже.",
  ],
  ["Миша", "Лёх, ты с ума сошёл?"],
  ["Лёха", "Да я просто спросил."],
  ["Миша", "Я про картошку. Ты мне хоть одну оставь. Дай телефон."],
];
const call = [
  [
    "Лёха",
    "Поставлю на громкую. …Алло, добрый вечер. Я по поводу седана. Как к вам обращаться?",
  ],
  ["Продавец · в телефоне", "Миша. Машину уже продал. Вы за ключами?"],
  ["Лёха", "За какими ключами?"],
  [
    "За столиком",
    "Лёха дважды стукнул ложечкой о чашку. Через мгновение оба звука повторились в трубке.",
  ],
  [
    "Продавец · в телефоне",
    "Лёш, ты на громкой? Спроси у Миши, он ключи сегодня заберёт?",
  ],
  [
    "Миша",
    "Лёх, ты ему даже не представился. Почему он знает, кто с тобой сидит?",
  ],
  [
    "Лёха",
    "Сбросил… И объявление сняли. Я успел сохранить копию. Подожди минутку, ладно?",
  ],
  [
    "Миша",
    "Кого ты там у дверей высматриваешь? Пойдём ко мне. Мне как раз пришло письмо о входе в облако.",
  ],
];
const copy = [
  [
    "Миша",
    "Сохрани объявление. Хочу увеличить фото. Что там в зеркале заднего вида?",
  ],
  ["Лёха", "Сохранил. А на сайте уже «Снято с публикации». Быстро они."],
  ["Миша", "Смотри. Окно «Полдня». Даже собака на наклейке кривая."],
  [
    "Лёха",
    "Это код для сбора в наш приют. Я его сегодня утром клеил. И вообще, так она веселее.",
  ],
  [
    "Миша",
    "А объявление вчерашнее. Пойдём, на компе разберёмся. Ещё и облако пишет, что кто-то вошёл.",
  ],
];
const home = [
  [
    "Миша",
    "Дань, у вас в службе безопасности такое бывает? Кто-то продаёт машину от моего имени. А по дороге в кафе мне пришло уведомление о входе. Это как-то связано?",
  ],
  ["Даня · на связи", "Погоди. Уведомление от кого?"],
  ["Миша", "От облака, где у меня фотки и записи из приюта."],
  [
    "Даня · на связи",
    "Давай проверим, кто сейчас может их открыть. Скинешь экран?",
  ],
];
const finalCall = [
  [
    "Даня · на связи",
    "Объявление вчерашнее. Сегодняшний вход в облако сам по себе его не объясняет.",
  ],
  ["Лёха", "Миш, тихо. Тот продавец мне голосовое прислал. Включаю."],
  [
    "Запись · голос Миши",
    "Я внизу. Ключи у меня. Скажи Мише, пусть подойдёт к окну.",
  ],
  [
    "Миша",
    "В трубке был другой мужик. А это я. Даже вот это дурацкое «у меня» через нос.",
  ],
];
const finalCopy = [
  [
    "Даня · на связи",
    "Свежий вход не объясняет вчерашнюю публикацию. В сохранённой копии есть история правок?",
  ],
  [
    "Миша",
    "Фото заменили сегодня в 19:54. Это через минуту после того, как я к тебе за стол сел.",
  ],
  ["Лёха", "А на втором снимке двор. Вот же твоя арка."],
  ["Миша", "Машина у арки?"],
  ["Лёха", "Миш, отойди от компа. Она прямо сейчас там стоит."],
];
function Street({ finish }: { finish: () => void }) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setWide(true), 1900);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <div className="ii-shot ii-step" />
      <div className={"ii-shot ii-cafe " + (wide ? "ii-visible" : "")} />
      <Rain />
      <button
        className="ii-go ii-cut"
        onClick={() => (wide ? finish() : setWide(true))}
      >
        {wide ? "Войти в «Полдень»" : "К кафе"} <ArrowRight />
      </button>
    </>
  );
}
function Rain() {
  return (
    <div className="ii-rain" aria-hidden="true">
      {Array.from({ length: 94 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37.27) % 107) + "%",
            animationDelay: -(i % 29) / 11 + "s",
            animationDuration: 0.63 + (i % 9) * 0.083 + "s",
          }}
        />
      ))}
    </div>
  );
}
const soundCtx = { current: null as AudioContext | null };
function tone() {
  if (!window.AudioContext) return;
  const c = (soundCtx.current ??= new AudioContext());
  if (c.state === "suspended") void c.resume();
  const t = c.currentTime,
    g = c.createGain();
  g.connect(c.destination);
  g.gain.setValueAtTime(0.055, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  const o = c.createOscillator();
  o.frequency.setValueAtTime(670, t);
  o.frequency.exponentialRampToValueAtTime(910, t + 0.09);
  o.connect(g);
  o.start();
  o.stop(t + 0.22);
}
function Talk({
  lines,
  finish,
  label,
  play,
}: {
  lines: string[][];
  finish: () => void;
  label: string;
  play: () => void;
}) {
  const [i, setI] = useState(0),
    [count, setCount] = useState(0);
  const [name, line] = lines[i],
    done = count >= line.length;
  function next() {
    if (!done) {
      setCount(line.length);
      return;
    }
    play();
    if (i === lines.length - 1) finish();
    else {
      setI(i + 1);
      setCount(0);
    }
  }
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(line.length);
      return;
    }
    const timer = setInterval(
      () =>
        setCount((n) => {
          if (n >= line.length) clearInterval(timer);
          return n + 1;
        }),
      24,
    );
    return () => clearInterval(timer);
  }, [line]);
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (
        e.code === "Space" &&
        !e.repeat &&
        (!(e.target instanceof HTMLButtonElement) ||
          e.target.classList.contains("ii-talk"))
      ) {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });
  return (
    <div className="ii-scene">
      {i > 0 && (
        <button
          className="ii-prev"
          onClick={() => {
            setCount(lines[i - 1][1].length);
            setI(i - 1);
          }}
        >
          ← Назад
        </button>
      )}
      <button className="ii-talk" onClick={next}>
        <b>{name}</b>
        <span>{line.slice(0, count)}</span>
        <small>
          {!done
            ? "Показать реплику"
            : i === lines.length - 1
              ? label
              : "Дальше"}{" "}
          <ArrowRight size={16} />
        </small>
      </button>
    </div>
  );
}
const tasks = [
  [
    "Кто был в сети?",
    "В твоём облаке хранятся фотографии приюта. У тебя два устройства — домашний ноутбук и телефон. Телефон в 19:42 был на мобильном интернете. Укажи номер незнакомого сеанса.",
    "Сеанс — это период, пока устройство остаётся в аккаунте. Проверь тип устройства и время в письмах. Один IP может быть у разных устройств за общим роутером.",
    "Открой «Почту» и «Сеансы». Найди уведомление о новом устройстве и сверь с журналом. Номер начинается с S.",
    "S42",
  ],
  [
    "Заверши сеанс",
    "В разделе «Сеансы» заверши только неизвестный сеанс. Сохрани доступ на своих устройствах.",
    "Выход из аккаунта на этом компьютере не закроет чужой сеанс. Здесь сервер может отозвать доступ у одного устройства.",
    "Посмотри, какой номер ты только что нашёл. Нажми «Завершить» у этой строки.",
    "",
  ],
  [
    "Проверь свою версию",
    "Сравни публикацию с входом в аккаунт. Какое событие произошло раньше? Введи время более раннего события в формате ЧЧ:ММ.",
    "Время без даты может обмануть. Открой «Объявление» и посмотри на день публикации. Все часы здесь местные.",
    "Вход произошёл 12 сентября. Публикация датирована предыдущим днём. Нужно время с карточки автомобиля.",
    "21:16",
  ],
];
function Desktop({
  step,
  advance,
  closed,
}: {
  step: number;
  advance: () => void;
  closed: boolean;
}) {
  const [tab, setTab] = useState(0),
    [hint, setHint] = useState(0),
    [answer, setAnswer] = useState(""),
    [note, setNote] = useState("");
  const [title, prompt, help, extra, correct] = tasks[step];
  const data = [
    ["S17", "Ноутбук · Дом", "18:20", "192.0.2.18"],
    ["S42", "Планшет · Новый", "19:42", "192.0.2.18"],
    ["S38", "Мой телефон", "19:41", "198.51.100.8"],
  ];
  return (
    <div className="ii-desk">
      <div className="ii-apps">
        <div className="ii-tabs">
          {[Mail, Shield, Phone].map((Icon, i) => (
            <button key={i} aria-pressed={tab === i} onClick={() => setTab(i)}>
              <Icon size={17} />
              {["Почта", "Сеансы", "Объявление"][i]}
            </button>
          ))}
        </div>
        <div className="ii-page" key={tab}>
          <small>12 сентября · Местное время</small>
          {tab === 0 ? (
            <>
              <h2>Входящие</h2>
              <article>
                <b>19:42 · Новое устройство</b>
                <p>
                  В ваше облако вошли с планшета. Если это были не вы, откройте
                  список сеансов.
                </p>
              </article>
              <article>
                <b>19:41 · Мобильная сеть</b>
                <p>
                  Ваш телефон переключился с домашнего Wi-Fi на мобильные
                  данные.
                </p>
              </article>
              <article>
                <b>18:20 · Вход с ноутбука</b>
                <p>Знакомое устройство. Домашняя сеть.</p>
              </article>
            </>
          ) : tab === 1 ? (
            <>
              <h2>Моё облако · Сеансы</h2>
              {data.map(([id, name, t, ip]) => (
                <article key={id}>
                  <b>
                    {id} · {name}
                  </b>
                  <p>
                    {t} · IP {ip}
                  </p>
                  {closed && id === "S42" ? (
                    <strong>Завершён</strong>
                  ) : step === 1 ? (
                    <button
                      onClick={() =>
                        id === "S42"
                          ? advance()
                          : setNote(
                              "Это твоё устройство. Сверь время с уведомлением о планшете.",
                            )
                      }
                    >
                      Завершить
                    </button>
                  ) : (
                    <small>Активен</small>
                  )}
                </article>
              ))}
            </>
          ) : (
            <>
              <h2>Объявление · копия</h2>
              <Listing />
            </>
          )}
        </div>
      </div>
      <div className="ii-chat">
        <small>Даня · {step + 1} / 3</small>
        <h2>{title}</h2>
        <p>{prompt}</p>
        {closed && (
          <p className="ii-ok">
            S42 закрыт. Ноутбук и телефон остались в аккаунте. Планшет и ноутбук
            выходили в сеть с одного IP. Это ещё не доказывает, кто держал
            планшет.
          </p>
        )}
        {step !== 1 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (answer.trim().toUpperCase() === correct) advance();
              else
                setNote(
                  step === 0
                    ? "Сверь время входа и устройство. Один и тот же IP не означает один и тот же компьютер."
                    : "Сравни даты. Время 19:42 относится к сегодняшнему входу.",
                );
            }}
          >
            <input
              aria-label="Ответ Дане"
              autoComplete="off"
              placeholder={step ? "ЧЧ:ММ" : "Номер сеанса"}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
            <button className="ii-go">Ответить</button>
          </form>
        )}
        <p role="status">{note}</p>
        {hint > 0 && <p>{help}</p>}
        {hint > 1 && <p>{extra}</p>}{" "}
        {hint < 2 && (
          <button onClick={() => setHint(hint + 1)}>
            <MessageCircle size={16} />
            {hint ? "Покажи, где искать" : "Спросить Даню"}
          </button>
        )}
      </div>
    </div>
  );
}
function Listing() {
  return (
    <article>
      <small>11 сентября · 21:16</small>
      <h2>Седан, 2019</h2>
      <b>1 180 000 ₽</b>
      <p>Один владелец. Посмотреть можно вечером у дома на Маяка.</p>
      <p>
        Продавец · Михаил Ветров
        <br />В описании · +7 ••• ••• 14 07
      </p>
    </article>
  );
}
const names = [
  "",
  "Квартира · 19:35",
  "Улица Маяка · 19:41",
  "Полдень · 19:53",
  "Телефон Лёхи",
  "Полдень · 19:55",
  "Полдень · 19:57",
  "Квартира · 20:22",
  "Компьютер",
  "Компьютер",
  "Компьютер",
  "Квартира · 20:31",
  "Конец первой главы",
  "Двор · 20:32",
  "Глава 02 · Дубль два",
  "Сообщение Кости · 20:35",
  "Записи приюта · 20:38",
  "Квартира · 20:42",
  "Облако · 20:45",
  "Облако · 20:47",
  "Квартира · 20:49",
  "Конец второй главы",
];
const recaps = [
  "",
  "Вчера ты выставил машину на продажу. Сегодня о ней узнал. У тебя даже нет прав.",
  "Во дворе машина из объявления. У капота человек в такой же куртке, как у тебя.",
  "Седан уехал вместе с хозяином. Тогда почему в акте написано, что машину купил Лёха?",
  "Оператор Паша снимал вас в кафе. По его словам, ты сам всё согласовал.",
  "В городских каналах появилось видео, как ты продал машину ради приюта.",
  "Вера напомнила про июньскую съёмку. Что осталось за краем кадра с Роем?",
  "Ты и директор приюта видите разные страницы сбора. Кому переводят деньги?",
  "В очереди на публикацию стоит твоё видео. Только ты его не записывал.",
  "После эфира остался один вопрос. Кто мог писать Косте от имени приюта?",
];
const routes = [story(false), story(true)];
export default function Game() {
  const [stage, setStage] = useState(0),
    [saved, setSaved] = useState(() => {
      try {
        const n = Number(localStorage.getItem(key));
        return names[n] || routes[0][n] ? n : 0;
      } catch {
        return 0;
      }
    }),
    [audio, setAudio] = useState(false),
    [warning, setWarning] = useState(false);
  const [route, setRoute] = useState(() => {
    try {
      return localStorage.getItem(key + ".choice") === "copy" ? "copy" : "call";
    } catch {
      return "call";
    }
  });
  function choose(value: "call" | "copy") {
    setRoute(value);
    try {
      localStorage.setItem(key + ".choice", value);
    } catch {
      setWarning(true);
    }
    go(6);
  }
  const copied = route === "copy";
  const scene = routes[Number(copied)][stage];
  const savedChapter =
    routes[0][saved]?.chapter ?? (saved === 21 ? 3 : saved >= 12 ? 2 : 1);
  const chapter = scene?.chapter ?? (stage < 14 ? 1 : 2);
  const play = () => {
    if (audio) tone();
  };
  function go(n: number) {
    window.scrollTo(0, 0);
    setStage(n);
    play();
    if (n) {
      setSaved(n);
      try {
        localStorage.setItem(key, String(n));
      } catch {
        setWarning(true);
      }
    }
  }
  const next = () => go(stage + 1);
  const bg =
    scene?.art ??
    (stage === 15
      ? "lead"
      : stage === 13 || stage === 14
        ? "yard"
        : stage === 5 || (stage === 6 && copied)
          ? "misha"
          : stage >= 3 && stage <= 6
            ? "bar"
            : stage === 2
              ? "outside"
              : stage && stage !== 12 && stage !== 21
                ? "home"
                : "title");
  return (
    <main
      className={
        "ii ii-" +
        bg +
        (scene ? " ii-story" : "") +
        (stage === 55
          ? " ii-ending"
          : stage === 33
            ? " ii-clip"
            : stage === 36
              ? " ii-flashback"
              : "")
      }
      aria-label="Второй я"
    >
      <div className="ii-top">
        <a href="#studio">
          <ChevronLeft />
          CyberRank
        </a>
        <small>
          {scene
            ? chapter + " · " + chapters[chapter] + " / " + scene.place
            : names[stage]}
        </small>
        <div>
          {!!stage && <button onClick={() => go(0)}>Меню</button>}
          <button
            aria-label="Звук"
            aria-pressed={audio}
            onClick={() => {
              if (!audio) tone();
              setAudio(!audio);
            }}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </div>
      {scene &&
        ("lines" in scene ? (
          <Talk
            key={stage}
            lines={scene.lines}
            label={scene.label}
            finish={next}
            play={play}
          />
        ) : (
          <Investigation
            key={stage}
            action={scene.action}
            next={next}
            menu={() => go(0)}
          />
        ))}
      {warning && <p role="alert">Браузер заблокировал сохранение</p>}
      {stage === 0 || stage === 12 ? (
        <div className="ii-poster">
          <small>
            {stage
              ? "Конец первой главы"
              : saved === 55
                ? "История пройдена"
                : "Глава 0" + savedChapter + " / " + chapters[savedChapter]}
          </small>
          <h1>{stage ? (copied ? "Отражение" : "Чужой голос") : "Второй я"}</h1>
          <p>
            {stage
              ? copied
                ? "У тебя осталась копия снимка. Фотографию обновили, пока вы сидели в кафе. Во дворе кто-то в такой же куртке, как у тебя."
                : "Продавец узнал Лёху и прислал запись с твоим голосом. У подъезда ждёт человек в похожей куртке."
              : saved === 55
                ? "Все девять глав пройдены. Последняя запись Миши сохранена."
                : recaps[savedChapter]}
          </p>
          <button
            className="ii-go"
            onClick={() =>
              go(
                stage ? 14 : saved === 12 ? 14 : saved === 21 ? 22 : saved || 1,
              )
            }
          >
            {stage || saved === 12
              ? "Глава 02 · Дубль два"
              : saved === 55
                ? "Финал"
                : saved === 21
                  ? "Начать третью главу"
                  : saved
                    ? "Продолжить"
                    : "Начать игру"}
            <ArrowRight />
          </button>
          {!stage && !!saved && (
            <button
              onClick={() => {
                if (
                  confirm(
                    "Начать всю историю заново и заменить сохранение игры?",
                  )
                )
                  go(1);
              }}
            >
              С начала
            </button>
          )}
        </div>
      ) : null}
      {stage === 14 && (
        <>
          <Rain />
          <Talk
            lines={courtyard}
            finish={next}
            label="Открыть сообщение"
            play={play}
          />
        </>
      )}
      {stage === 15 && (
        <Talk
          lines={message}
          finish={next}
          label="Найти июньские записи"
          play={play}
        />
      )}
      {stage === 17 && (
        <Talk
          lines={discovery}
          finish={next}
          label="Открыть журнал"
          play={play}
        />
      )}
      {[16, 18, 19].includes(stage) && (
        <Archive key={stage} step={stage === 16 ? 0 : stage - 17} next={next} />
      )}
      {stage === 20 && (
        <Talk lines={end} finish={next} label="Открыть квитанцию" play={play} />
      )}
      {stage === 21 && (
        <div className="ii-phone">
          <small>Конец второй главы</small>
          <article>
            <h2>Дубль два</h2>
            <p>Акт передачи · 20:49</p>
            <b>Михаил Ветров → Алексей Сомов</b>
            <p>Седан · 2019</p>
            <p>Подпись покупателя получена с планшета.</p>
          </article>
          <button className="ii-go" onClick={next}>
            Глава 03 · Шесть минут
          </button>
        </div>
      )}
      {stage === 2 && <Street finish={next} />}
      {stage === 13 && (
        <>
          <Rain />
          <button className="ii-talk" onClick={() => go(12)}>
            <b>Миша</b>
            <span>
              {copied
                ? "Лёх, он у машины. Рыжая куртка и сумка через плечо. Я будто на себя сверху смотрю."
                : "Кто это у капота? Куртка моя, сумка моя… Я будто сам там стою."}
            </span>
            <small>Завершить главу →</small>
          </button>
        </>
      )}
      {stage === 1 && (
        <Talk lines={intro} finish={next} label="Выйти из дома" play={play} />
      )}
      {stage === 3 && (
        <Talk lines={bar} finish={next} label="Взять телефон" play={play} />
      )}
      {stage === 4 && (
        <div className="ii-phone">
          <Listing />
          <button className="ii-go" onClick={next}>
            Даже цифры мои…
          </button>
        </div>
      )}
      {stage === 5 && (
        <div className="ii-choice">
          <small>Миша · Решение</small>
          <h2>Лёх, погоди…</h2>
          <button onClick={() => choose("call")}>
            Позвони продавцу <ArrowRight />
          </button>
          <button onClick={() => choose("copy")}>
            Сохрани фото, пока его не удалили <ArrowRight />
          </button>
        </div>
      )}
      {stage === 6 && (
        <Talk
          lines={copied ? copy : call}
          finish={next}
          label="Вернуться домой"
          play={play}
        />
      )}
      {stage === 7 && (
        <Talk
          lines={home}
          finish={next}
          play={play}
          label="Открыть компьютер"
        />
      )}
      {stage >= 8 && stage <= 10 && (
        <Desktop
          step={stage - 8}
          key={stage}
          advance={next}
          closed={stage === 10}
        />
      )}
      {stage === 11 && (
        <Talk
          lines={copied ? finalCopy : finalCall}
          finish={() => go(13)}
          label="Посмотреть в окно"
          play={play}
        />
      )}
    </main>
  );
}
