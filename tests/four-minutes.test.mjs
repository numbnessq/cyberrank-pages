import test from "node:test";
import assert from "node:assert/strict";
import {
  freshMorning,
  collectMorning,
  card,
  linked,
  proceed,
  validMorning,
} from "../src/secondFrequency/morning.ts";

const move = (m, clue) => proceed(m, { kind: "collect", clue });
const tie = (m, a, b, field = "id") =>
  proceed(m, { kind: "link", cards: [a, b], field });
const normalize = (m, minutes = 4) =>
  proceed(m, { kind: "normalize", minutes });
const submit = (m) => proceed(m, { kind: "submit" });
test("Пустой стол и фотография не доказывают ни время поста, ни личность", () => {
  const empty = freshMorning();
  assert.equal(submit(empty).accepted, false);
  const photo = move(empty, "photo");
  assert.match(normalize(photo).notice, /часов самого поста/);
  assert.equal(normalize(photo).normalized, false);
  assert.equal(proceed(photo, { kind: "replay" }).replayed, false);
  assert.equal(tie(photo, "draft", "receipt").links.length, 0);
});
test("Поправка часов не доказывает доставку; независимые записи образуют проверяемую цепочку", () => {
  let m = collectMorning(
    freshMorning(),
    "draft",
    "queued",
    "receipt",
    "handoff",
    "clockCheck",
  );
  m = normalize(m);
  assert.match(card("draft", m.normalized).text, /23:45 → 23:49/);
  assert.match(card("queued", m.normalized).text, /23:46 → 23:50/);
  assert.match(
    card("receipt", m.normalized).text,
    /23:58.*подтверждено получение/,
  );
  assert.equal(tie(m, "draft", "queued", "account").links.length, 0);
  assert.match(submit(m).notice, /идентификатору/);
  m = move(m, "sent");
  m = tie(tie(tie(m, "queued", "draft"), "sent", "queued"), "receipt", "sent");
  assert.equal(linked(m), true);
  assert.match(submit(m).notice, /Воспроизведи/);
  m = proceed(m, { kind: "replay" });
  assert.match(submit(m).notice, /подпись аккаунта/);
  m = [1, 0, 2].reduce(
    (state, choice, index) => proceed(state, { kind: "answer", index, choice }),
    m,
  );
  const restored = JSON.parse(JSON.stringify(m));
  assert.equal(validMorning(restored), true);
  const finished = submit(restored);
  assert.equal(finished.accepted, true);
  assert.equal(validMorning(finished), true);
  assert.match(card("receipt", false).text, /порт Кромки/);
});
