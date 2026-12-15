// Карточки учебной игры. Все действия ограничены этим набором.
const readers = ["Лиса", "Кот", "Гость"];
const cards = [
  { title: "Маяк", owner: 0 },
  { title: "Парус", owner: 1 },
];
export const rules = {
  signed: "Любой участник после входа",
  first: "Только Лиса",
  owner: "Только участник, которому принадлежит рисунок",
  closed: "Никто",
};
export type Rule = keyof typeof rules;
export const samples = [
  "00",
  "01",
  "02",
  "10",
  "11",
  "12",
  "20",
  "21",
] as const;
export type Sample = (typeof samples)[number];
export type Album = { reads: Sample[]; finding?: Sample; rule?: Rule };

export function readCard(sample: Sample, rule: Rule = "signed") {
  const who = Number(sample[0]),
    index = Number(sample[1]),
    card = cards[index];
  const allowed =
    card &&
    who < 2 &&
    (rule === "signed" ||
      (rule === "first" && who === 0) ||
      (rule === "owner" && card.owner === who));
  return {
    reader: readers[who],
    id: index + 1,
    owner: card ? readers[card.owner] : "нет рисунка",
    status: allowed ? 200 : 404,
    content: allowed ? card.title : "Не найдено",
  };
}

export function checkRule(rule: Rule) {
  return samples.map((sample) => {
    const row = readCard(sample, rule);
    const expected = sample === "00" || sample === "11" ? 200 : 404;
    return { ...row, expected, passed: row.status === expected };
  });
}

export function provesLeak(reads: Sample[], finding: Sample) {
  const row = readCard(finding);
  return (
    reads.includes(finding) &&
    row.status === 200 &&
    row.reader !== row.owner &&
    reads.some((s) => {
      const other = readCard(s);
      return (
        other.reader === row.reader &&
        other.owner === row.reader &&
        other.status === 200
      );
    })
  );
}

export function albumPassed(album?: Album) {
  return !!(
    album?.finding &&
    album.rule &&
    provesLeak(album.reads, album.finding) &&
    checkRule(album.rule).every((row) => row.passed)
  );
}

export function validAlbum(value: unknown): value is Album {
  if (!value || typeof value !== "object") return false;
  const { reads, finding, rule } = value as Album;
  return (
    Array.isArray(reads) &&
    reads.length <= samples.length &&
    reads.every((s) => samples.includes(s)) &&
    new Set(reads).size === reads.length &&
    (finding === undefined
      ? rule === undefined
      : samples.includes(finding) &&
        provesLeak(reads, finding) &&
        (rule === undefined ||
          (typeof rule === "string" && Object.hasOwn(rules, rule))))
  );
}

export type AlbumAction =
  | { kind: "read"; sample: Sample }
  | { kind: "mark"; sample: Sample }
  | { kind: "fix"; rule: Rule };

export function changeAlbum(
  album: Album = { reads: [] },
  action: AlbumAction,
): Album {
  if (albumPassed(album)) return album;
  if (
    action.kind === "read" &&
    !album.finding &&
    !album.reads.includes(action.sample)
  )
    return { reads: [...album.reads, action.sample] };
  if (
    action.kind === "mark" &&
    !album.finding &&
    provesLeak(album.reads, action.sample)
  )
    return { ...album, finding: action.sample };
  if (action.kind === "fix" && album.finding)
    return { ...album, rule: action.rule };
  return album;
}
