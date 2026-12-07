import {
  inspectRecords,
  panelAddress,
  liveAddress,
  route,
  service,
  type Panel,
} from "./network.ts";
import type { Chapter, ConsoleAction } from "./story.ts";

export const lookup = "getent hosts " + service;
export const request = "curl -i http://" + service + route;
export const readFile = "cat /etc/hosts";

export function parseBoothCommand(
  input: string,
  panel: Panel,
): ConsoleAction | undefined {
  const cmd = input.trim().replace(/\s+/g, " ");
  if (cmd === lookup) return panel === "north" ? "dnsNorth" : "dnsEast";
  if (cmd === request) return panel === "north" ? "httpNorth" : "httpEast";
  if (cmd === readFile && panel === "north") return "hosts";
}

type Task = {
  title: string;
  why: string;
  hint: string;
  exact: string;
  panel?: Panel;
  command?: string;
};
const tasks = {
  north: {
    title: "Узнай, куда подключается Север",
    why: "Пассажиры стоят у закрытой решётки. Начни с одного вопроса: к какому серверу Север идёт за объявлением? Первая команда уже в строке. Нажми Enter или «Выполнить».",
    hint: "У табло настроено имя signs.severin.test. Команда getent hosts показывает IP-адрес, который эта машина получила для имени.",
    exact:
      "Запусти готовую строку на Севере. В ответе появится адрес; он останется в журнале сравнения.",
    panel: "north",
    command: lookup,
  },
  east: {
    title: "Сравни адрес с Востоком",
    why: "Адрес Севера записан. Теперь выполни ту же команду на восточном табло: оно показывает актуальное объявление.",
    hint: "Одно имя может разрешаться по-разному на двух машинах. Сравни последние числа в ответах.",
    exact:
      "Пульт предлагает Восток и ту же команду getent hosts. Нажми «Выполнить».",
    panel: "east",
    command: lookup,
  },
  northText: {
    title: "Запроси объявление на Севере",
    why: "Ты проверил адреса. Теперь прочитай документ, который Север получает по этому имени.",
    hint: "curl запрашивает документ. Ключ -i показывает заголовки вместе с текстом. Номер объявления указан в X-Edition.",
    exact:
      "Выполни предложенный curl на Севере и посмотри на номер выпуска рядом с его адресом.",
    panel: "north",
    command: request,
  },
  eastText: {
    title: "Прочитай выпуск Востока",
    why: "Северный ответ сохранён. Запроси тот же документ с Востока и сравни два номера.",
    hint: "Даже два ответа 200 OK могут содержать разные объявления. Этот код говорит, что запрос выполнен.",
    exact:
      "Выполни предложенный curl на Востоке. Оба выпуска останутся в сравнении.",
    panel: "east",
    command: request,
  },
  file: {
    title: "Прочитай файл имён на Севере",
    why: "Теперь проследи, откуда Север берёт адрес. В этой конфигурации локальный файл /etc/hosts проверяется раньше DNS.",
    hint: "cat выводит содержимое файла. Ищи имя службы объявлений и сравни адрес в этой строке с результатом getent.",
    exact:
      "Выполни cat /etc/hosts на Севере. Найди signs.severin.test и комментарий «временно».",
    panel: "north",
    command: readFile,
  },
  edit: {
    title: "Исправь файл /etc/hosts на Севере",
    why: "Убери временную привязку службы объявлений к резервному серверу. Тогда при следующем запросе Север воспользуется штатным DNS. Часы и телеметрия тоже используют этот файл.",
    hint: "Сравни четыре строки редактора. Какая из них связывает имя службы объявлений с адресом старого сервера?",
    exact:
      "Удали строку «192.0.2.14 signs.severin.test …» целиком или закомментируй её символом #. Сохрани файл. Оставь записи localhost, clock.severin.test и telemetry.severin.test; их исходные значения есть в ведомости под редактором.",
  },
  cause: {
    title: "Объясни, почему Север показывал старый выпуск",
    why: "Файл исправлен. Выбери объяснение, которое подтверждают адреса и ответы двух панелей.",
    hint: "Оба HTTP-запроса завершились успешно, но исходные IP-адреса отличались. Что определяло адрес на Севере?",
    exact:
      "Отметь вариант о локальной записи, которая направляла Север к резервной машине.",
  },
  verify: {
    title: "Проверь ремонт на обеих панелях",
    why: "Запусти контрольный запрос. Обе панели должны получить 218 по штатному имени; локальные адреса часов и телеметрии тоже должны сохраниться.",
    hint: "Проверка заново вычислит адреса и запросит выпуски на обеих панелях.",
    exact:
      "Нажми «Проверить состояние обеих панелей». После успешной проверки выйди к северному табло.",
  },
  done: {
    title: "С улицы проверь северное табло",
    why: "Обе панели получили 218. Выйди из будки и прочитай объявление у решётки.",
    hint: "Северное табло — под синей восьмёркой.",
    exact: "Закрой пульт, выйди из будки и подойди к табло у закрытого входа.",
  },
} satisfies Record<string, Task>;

export function boothStage(s: Chapter): keyof typeof tasks {
  if (s.fixed) return "done";
  if (!s.evidence.dnsNorth) return "north";
  if (!s.evidence.dnsEast) return "east";
  if (!s.evidence.httpNorth) return "northText";
  if (!s.evidence.httpEast) return "eastText";
  if (!s.evidence.hosts && !inspectRecords(s.hosts)) return "file";
  if (!inspectRecords(s.hosts)) return "edit";
  if (s.hypothesis !== "override") return "cause";
  return "verify";
}
export function boothTask(s: Chapter): Task {
  const stage = boothStage(s);
  if (stage === "edit" && panelAddress("north", s.hosts) === liveAddress) {
    return {
      title: "Сверь оставшиеся записи с ведомостью",
      why: "Север уже находит штатный сервер. Теперь восстанови записи служб, которые используют этот же файл.",
      hint: "Открой ведомость под редактором. В конце приведены три нужные строки с адресами.",
      exact:
        "Перенеси три строки из раздела «Записи для локальных служб» в редактор вместо текущего содержимого и нажми «Сохранить /etc/hosts».",
    };
  }
  return tasks[stage];
}
