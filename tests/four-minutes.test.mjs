import test from "node:test";
import assert from "node:assert/strict";
import {
  freshMorning,
  collectMorning,
  card,
  linked,
  proceed,
  receiptText,
  validMorning,
} from "../src/secondFrequency/morning.ts";
import { locations } from "../src/secondFrequency/district.ts";
import { currentChapter, updateStories } from "../src/secondFrequency/story.ts";

const act = (morning, kind) => proceed(morning, { kind });
const collect = (morning, clue) => proceed(morning, { kind: "collect", clue });
const tie = (morning, a, b, field = "id") =>
  proceed(morning, {
    kind: "link",
    left: { clue: a, field },
    right: { clue: b, field },
  });
const normalize = (morning, minutes = 4) =>
  proceed(morning, { kind: "normalize", minutes });
const claim = (morning, claim) => proceed(morning, { kind: "claim", claim });
const attach = (morning, clue) => proceed(morning, { kind: "attach", clue });
const choose = (morning, lead) => proceed(morning, { kind: "lead", lead });

test("Снимок площади и контрольный импульс относятся к разным часам", () => {
  const empty = freshMorning();
  assert.equal(act(empty, "submit").accepted, false);
  assert.equal(act(empty, "replay").replayed, false);
  assert.doesNotMatch(
    receiptText + card("receipt", false).text,
    /f2-queue|Кромки/u,
  );
  const photo = collect(empty, "photo");
  assert.match(card("photo", false).text, /23:47.*23:54.*семь минут/);
  assert.match(normalize(photo).notice, /часов самого поста/);
  assert.equal(normalize(photo).normalized, false);
  const checked = collect(photo, "clockCheck");
  assert.match(card("clockCheck", false).text, /23:44.*23:48/);
  assert.match(normalize(checked, -4).notice, /импульс/);
  assert.equal(normalize(checked, -4).normalized, false);
  const normalized = normalize(checked);
  assert.match(card("draft", normalized.normalized).text, /23:45 → 23:49/);
  assert.match(card("queued", normalized.normalized).text, /23:46 → 23:50/);
  assert.match(
    card("receipt", normalized.normalized).text,
    /23:58.*подтверждено получение/,
  );
});

test("Две записи с одним временем требуют проверки настоящих значений ID", () => {
  const morning = collectMorning(freshMorning(), "draft", "queued");
  assert.ok(morning.found.includes("nearby"));
  assert.equal(
    card("queued", false).fields.time,
    card("nearby", false).fields.time,
  );
  assert.notEqual(
    card("queued", false).fields.id,
    card("nearby", false).fields.id,
  );
  assert.equal(act(morning, "search").links.length, 0);
  assert.match(
    tie(morning, "queued", "nearby", "time").notice,
    /одинаковое время/i,
  );
  assert.match(
    tie(morning, "queued", "nearby").notice,
    /идентификаторы различаются/i,
  );
  assert.equal(tie(morning, "draft", "queued", "account").links.length, 0);
  const partial = tie(morning, "draft", "queued");
  const found = act(partial, "search");
  assert.equal(linked(found), true);
  assert.ok(found.found.includes("sent"));
  assert.ok(found.links.every((pair) => !pair.includes("nearby")));
});

test("Каждая версия ведёт к сводке, если опыт подкреплён журналом и подпись истолкована аккуратно", () => {
  for (const [lead, forecast] of [
    ["identity", "wait"],
    ["chronology", "skipped"],
    ["event", undefined],
  ]) {
    let m = choose(
      collectMorning(
        freshMorning(),
        "receipt",
        "handoff",
        "clockCheck",
        "queued",
        "draft",
      ),
      lead,
    );
    m = act(tie(normalize(m), "draft", "queued"), "search");
    assert.match(act(m, "submit").notice, /Воспроизведи/);
    if (forecast) m = proceed(m, { kind: "forecast", forecast });
    const demo = act(m, "replay");
    assert.equal(demo.demo, "received");
    assert.equal(demo.attached, undefined);
    assert.match(act(demo, "submit").notice, /журнал фактической отправки/);
    assert.match(attach(demo, "receipt").notice, /не фиксирует/);
    m = attach(act(demo, "resetDemo"), "sent");
    assert.equal(m.demo, "ready");
    assert.equal(m.attached, true);
    assert.match(act(claim(m, "vera"), "submit").notice, /за клавиатурой/);
    const finished = act(
      claim(JSON.parse(JSON.stringify(m)), "account"),
      "submit",
    );
    assert.ok(finished.accepted);
    assert.ok(validMorning(finished));
    assert.equal(finished.closed, undefined);
  }
});

test("Старое подписанное сохранение открывает обе развязки, исправляет фото и сохраняет позицию", () => {
  const original = {
    found: ["draft", "queued", "sent", "handoff", "clockCheck", "receipt"],
    links: [
      ["draft", "queued"],
      ["queued", "sent"],
      ["sent", "receipt"],
    ],
    normalized: true,
    replayed: true,
    accepted: true,
    answers: { 0: 1, 1: 0, 2: 2 },
  };
  assert.ok(validMorning(original));
  const position = { x: 9.2, y: 4.7 };
  const migrated = currentChapter({
    mapVersion: 2,
    position,
    room: "dispatch",
    entrance: "postDoor",
    morning: original,
    evidence: {
      clock:
        "На фото 23:50. Служебный телефон в тот же момент показывает 23:54.",
    },
  });
  assert.equal(migrated.position, position);
  assert.equal(migrated.room, "dispatch");
  assert.match(migrated.evidence.clock, /23:47/);
  assert.ok(migrated.morning.found.includes("nearby"));
  const stories = { metro: { name: "Лина", nick: "test7", chapter: migrated } };
  const finish = (stories, action) =>
    updateStories(stories, { kind: "morningResolution", action });
  const result = (stories) => stories.metro.chapter.morning;
  const visit = finish(stories, "visit");
  assert.equal(finish(visit, "tell"), visit);
  const atVera = {
    metro: {
      ...visit.metro,
      chapter: {
        ...visit.metro.chapter,
        position: locations.guard,
        room: "street",
      },
    },
  };
  const told = finish(atVera, "tell");
  assert.equal(result(told).told, true);
  assert.equal(result(told).closed, undefined);
  assert.equal(result(finish(told, "close")).closed, true);
  const call = finish(stories, "call");
  assert.equal(result(call).method, "call");
  assert.equal(result(call).told, true);
  assert.equal(result(call).closed, undefined);
  assert.ok(validMorning(result(finish(call, "close"))));
});
