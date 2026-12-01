export const cases = [
  {
    id: "network-observation",
    title: "Почему страница не открылась?",
    track: "NET",
    intro:
      "Клиент сообщает об ошибке загрузки. Выберите записи, которые вместе подтверждают последний успешный этап и первый незавершённый этап в точке захвата.",
    events: [
      "08:15:00.100  client → resolver   A portal.test?",
      "08:15:00.112  resolver → client   A 192.0.2.34",
      "08:15:00.130–08:15:03.130  client → 192.0.2.34:443   SYN × 3; ответов в захвате нет",
      "08:15:04.041  client → printer   запрос состояния",
    ],
    evidence: [1, 2],
    choices: [
      "DNS вернул адрес; установление TCP в этом захвате не подтверждено.",
      "HTTP вернул 403.",
      "Подтверждена ошибка настройки межсетевого экрана.",
    ],
    key: 0,
    check:
      "Сопоставить захваты с обеих сторон и журнал сетевой службы за интервал.",
    wrongChecks: [
      "Изменить запись DNS немедленно.",
      "Заключить, что сервер выключен.",
    ],
    explain:
      "Ответ A подтверждает разрешение имени. Повторные SYN без видимого ответа локализуют незавершённый этап. Причину должны подтвердить дополнительные наблюдения.",
  },
  {
    id: "soc-session",
    title: "Какая сессия подтверждена?",
    track: "DEF",
    intro:
      "В коротком журнале есть две попытки с одинаковым именем пользователя. Отметьте две записи, которые связывают успешную аутентификацию с созданной сессией.",
    events: [
      "11:40:01Z auth   user=iris result=denied request=R17",
      "11:40:09Z auth   user=iris result=ok request=R22",
      "11:40:10Z session   event=open request=R22 session=S4",
      "11:40:17Z system   event=rotation file=auth.log",
    ],
    evidence: [1, 2],
    choices: [
      "R17 породил сессию S4.",
      "Записи R22 связывают успешную проверку с созданием S4.",
      "Владелец аккаунта лично выполнил вход.",
    ],
    key: 1,
    check: "Сверить источник входа и действия сессии с ожидаемой активностью.",
    wrongChecks: [
      "Считать личность человека доказанной.",
      "Приписать сессию запросу R17.",
    ],
    explain:
      "Совпадение request=R22 связывает события. Записи подтверждают результат аутентификации и открытие сессии, а личность человека и последующие действия ещё требуют проверки.",
  },
];
export type CaseFile = (typeof cases)[number];
export function arrangeCaseAnswers(exercise: CaseFile, random = Math.random) {
  function shuffle<T>(values: T[]): T[] {
    for (let index = values.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [values[index], values[other]] = [values[other], values[index]];
    }
    return values;
  }
  return {
    conclusions: shuffle(exercise.choices.map((text, id) => ({ id, text }))),
    followOptions: shuffle([...exercise.wrongChecks, exercise.check]),
  };
}
export const caseSolved = (
  c: CaseFile,
  ids: number[],
  conclusion: number,
  follow: string,
) =>
  ids.length === c.evidence.length &&
  c.evidence.every((i) => ids.includes(i)) &&
  conclusion === c.key &&
  follow === c.check;
