import test from "node:test";
import { investigationObjective as goal } from "../src/secondFrequency/guidance.ts";
import assert from "node:assert/strict";
import { fresh, decode } from "../src/model.ts";
import { backup, restore } from "../src/library.ts";
import { ratings } from "../src/scoring.ts";
import {
  furniture,
  interiorExits,
  locations,
  pathTo,
  walkable,
} from "../src/secondFrequency/district.ts";
import {
  actorDepth,
  inFrontOf,
  solidDepth,
  spriteOverlaps,
} from "../src/secondFrequency/depth.ts";
import {
  fetchIssue,
  initialNorth,
  liveAddress,
  otherHosts,
  panelAddress,
  reserveAddress,
  verifyPanels,
} from "../src/secondFrequency/network.ts";
import {
  closingReceipt,
  confirmedStorySkills,
  displayedIssue,
  updateStories,
  validStories,
} from "../src/secondFrequency/story.ts";

const start = () =>
  updateStories(undefined, {
    kind: "begin",
    name: " Марк ",
    nick: " sh1zuka ",
    response: "translation",
  });

test("Персонаж перед мебелью рисуется поверх неё, перекрытие с обратной стороны обнаруживается", () => {
  const examples = [
    [furniture.desk, 34, locations.booth, "office"],
    [furniture.cabinet, 62, { x: 6.4, y: 2.8 }, "office"],
    [furniture.exam, 30, { x: 3.3, y: 3.8 }, "reception"],
    [furniture.counter, 35, { x: 8.4, y: 2.8 }, "reception"],
    [furniture.table, 27, { x: 8.7, y: 7.2 }, "reception"],
  ];
  for (const [footprint, height, feet, room] of examples) {
    const solid = { ...footprint, height };
    assert.ok(walkable(feet, room));
    assert.ok(spriteOverlaps(feet, solid));
    assert.ok(
      feet.x + feet.y < solidDepth(solid),
      "Старая отрисовка ставила мебель перед героем",
    );
    assert.ok(actorDepth(feet, [solid]) > solidDepth(solid));
  }
  const desk = { ...furniture.desk, height: 34 };
  const behind = { x: 1.6, y: 1.6 };
  assert.ok(spriteOverlaps(behind, desk) && !inFrontOf(behind, desk));
  assert.ok(actorDepth(behind, [desk]) < solidDepth(desk));
  assert.equal(spriteOverlaps(locations.officeExit, desk), false);
  for (const [room, id] of Object.entries(interiorExits)) {
    assert.ok(walkable(locations[id], room));
  }
});

test("Цели следуют за уликами в обоих порядках и переживают загрузку", () => {
  const opening = start();
  const north = travel(opening, "north");
  const east = travel(opening, "east");
  assert.match(goal(chapter(opening)), /северном табло/);
  assert.match(goal(chapter(north)), /восточного входа/);
  assert.match(goal(chapter(east)), /северной решётки/);
  let help = updateStories(travel(opening, "guest"), {
    kind: "choose",
    route: "escort",
  });
  assert.match(goal(chapter(help)), /красной таксе/);
  help = door(travel(door(help, "clinicDoor"), "clinic"), "swing");
  assert.match(goal(chapter(help)), /за чайным киоском/);
  for (const before of [
    travel(north, "east"),
    travel(east, "north"),
    travel(travel(help, "east"), "north"),
  ]) {
    const expected = "Узнать, откуда северная панель получает выпуск 214";
    assert.equal(goal(chapter(before)), expected);
    const restored = restore(
      backup({ profile: { ...fresh(), stories: before }, modules: [] }),
    ).profile.stories;
    assert.equal(goal(chapter(restored)), expected);
    const lead = travel(before, "guard");
    assert.match(goal(chapter(lead)), /Осмотреть пульт в будке/);
    assert.match(
      goal(chapter(travel(lead, "booth"))),
      /Узнай, куда подключается Север/,
    );
  }
  const hint = { kind: "hint", level: "where" };
  assert.doesNotMatch(
    chapter(updateStories(north, hint)).messages.at(-1).reply,
    /вижу 214/,
  );
  const attached = updateStories(north, {
    kind: "hint",
    level: "attach",
    clue: "gate",
  });
  assert.match(
    chapter(updateStories(attached, hint)).messages.at(-1).reply,
    /вижу 214 и 22:10/,
  );
});
function chapter(stories) {
  return stories.metro.chapter;
}
const move = (stories, place) =>
  updateStories(stories, { kind: "move", point: locations[place], place });
const door = (stories, place) =>
  updateStories(move(stories, place), { kind: "door", place });
function travel(stories, place) {
  if (chapter(stories).room !== locations[place].room) {
    if (chapter(stories).room === "office")
      stories = door(stories, "officeExit");
    if (chapter(stories).room === "reception")
      stories = door(stories, "receptionExit");
    if (locations[place].room === "office")
      stories = door(stories, "boothDoor");
    if (locations[place].room === "reception")
      stories = door(stories, "clinicDoor");
  }
  return move(stories, place);
}
function consoleAction(stories, action, value) {
  return updateStories(stories, { kind: "console", action, value });
}
function diagnose(stories) {
  stories = travel(stories, "booth");
  for (const action of [
    "dnsNorth",
    "dnsEast",
    "httpNorth",
    "httpEast",
    "hosts",
    "roster",
  ]) {
    stories = consoleAction(stories, action);
  }
  return updateStories(stories, { kind: "hypothesis", value: "override" });
}
function solve(stories) {
  return consoleAction(consoleAction(stories, "apply", otherHosts), "verify");
}

test("Имена кампаний независимы, прежние профиль, OVR и резервная копия совместимы", () => {
  const initial = { ...fresh(), name: "Имя профиля", completed: ["dns"] };
  assert.deepEqual(decode(JSON.stringify(initial)), initial);
  let stories = start();
  assert.equal(stories.metro.name, "Марк");
  assert.equal(stories.metro.nick, "sh1zuka");
  const metro = stories.metro;
  stories = updateStories(stories, {
    kind: "identity",
    origin: "village",
    name: "Иван",
    nick: "pump",
  });
  assert.equal(stories.metro, metro);
  assert.deepEqual(stories.village, { name: "Иван", nick: "pump" });
  assert.deepEqual(
    updateStories(stories, {
      kind: "begin",
      name: "Другой",
      nick: "name",
      response: "joke",
    }),
    stories,
  );
  const completed = solve(diagnose(stories));
  const profile = { ...initial, stories: completed };
  assert.deepEqual(restore(backup({ profile, modules: [] })).profile, profile);
  assert.deepEqual(ratings(profile), ratings(initial));
  const rechecked = consoleAction(completed, "verify");
  assert.deepEqual(
    [...confirmedStorySkills(rechecked)],
    ["dns-local-resolution", "http-edition-evidence"],
  );
  assert.equal(
    validStories({
      ...stories,
      village: { ...stories.village, chapter: chapter(stories) },
    }),
    false,
  );
});

test("Даня анализирует приложенные материалы и не выводит предположения из неприсланных записей", () => {
  const step = (s, level, clue) =>
    updateStories(s, { kind: "hint", level, clue });
  let s = start();
  assert.equal(chapter(s).messages.length, 0);
  s = step(s, "attach", "httpNorth");
  assert.match(chapter(s).messages.at(-1).reply, /ничего не прикреплено/);
  s = diagnose(s);
  s = step(s, "where");
  assert.match(chapter(s).messages.at(-1).reply, /одинаково/);
  s = step(s, "attach", "receipt");
  assert.match(chapter(s).messages.at(-1).reply, /снимаю версию/);
  s = step(s, "attach", "httpNorth");
  assert.match(chapter(s).messages.at(-1).reply, /200 OK/);
  s = step(step(s, "attach", "hosts"), "attach", "dnsEast");
  for (let i = 0; i < 62; i++) s = step(s, "stuck");
  assert.match(
    chapter(s).messages.at(-1).reply,
    /удали только локальную запись/,
  );
  assert.equal(chapter(s).messages.length, 60);
});

test("200 OK совместим с 214; ручной экран и испорченные соседние строки не проходят контроль", () => {
  let s = diagnose(start());
  assert.equal(panelAddress("north", chapter(s).hosts), reserveAddress);
  assert.equal(panelAddress("east", chapter(s).hosts), liveAddress);
  assert.match(chapter(s).evidence.httpNorth, /200 OK[\s\S]*X-Edition: 214/);
  assert.match(chapter(s).evidence.httpEast, /200 OK[\s\S]*X-Edition: 218/);
  assert.equal(
    fetchIssue(reserveAddress, true).issue.number,
    initialNorth.number,
  );
  assert.match(chapter(s).channels.north.dns, /192.0.2.14/);
  assert.match(chapter(s).channels.east.dns, /192.0.2.18/);
  s = consoleAction(s, "manual");
  assert.equal(displayedIssue(chapter(s), "north").number, 218);
  s = consoleAction(s, "httpNorth");
  assert.equal(displayedIssue(chapter(s), "north").number, 214);
  assert.equal(chapter(s).manualReverted, true);
  const hint = updateStories(s, { kind: "hint", level: "where" });
  assert.match(
    chapter(hint).messages.at(-1).reply,
    /умеет показывать правильный текст/,
  );
  s = consoleAction(s, "apply", "127.0.0.1 localhost");
  assert.equal(displayedIssue(chapter(s), "north").number, 218);
  s = consoleAction(s, "verify");
  assert.equal(chapter(s).fixed, false);
  assert.equal(
    verifyPanels(otherHosts + "\n" + liveAddress + " signs.severin.test"),
    false,
  );
  s = solve(s);
  assert.equal(chapter(s).fixed, true);
  assert.equal(displayedIssue(chapter(s), "north").number, 218);
  assert.equal(chapter(consoleAction(s, "manual")).manual, false);
});

test("Оба маршрута ведут к выпуску 219 после уличной проверки и собеседования", () => {
  let help = travel(start(), "guest");
  help = updateStories(help, { kind: "choose", route: "escort" });
  assert.ok(pathTo(locations.guest, locations.clinicDoor).length > 0);
  help = updateStories(travel(help, "clinic"), { kind: "patient" });
  assert.equal(chapter(help).route, "escort");
  assert.equal(chapter(help).patient, true);
  let metro = travel(travel(travel(start(), "north"), "east"), "clock");
  metro = updateStories(travel(metro, "guard"), { kind: "redirect" });
  metro = consoleAction(diagnose(metro), "noCache");
  assert.equal(chapter(metro).route, "investigate");

  for (let s of [help, metro]) {
    const route = chapter(s).route;
    s = solve(diagnose(s));
    assert.equal(
      chapter(updateStories(travel(s, "clinic"), { kind: "finish" })).finished,
      false,
    );
    s = travel(travel(s, "kiosk"), "clinic");
    s = door(s, "swing");
    s = travel(s, "kitchen");
    s = updateStories(s, { kind: "interview" });
    assert.equal(
      chapter(s).interview,
      route === "escort" ? "rehearsal" : "during",
    );
    s = updateStories(s, { kind: "finish" });
    assert.equal(chapter(s).finished, true);
    assert.equal(validStories(s), true);
  }
  assert.match(closingReceipt, /23:58.*F2[\s\S]*219/);
});

test("Архив после ремонта мигрирует к двери, интерьер сохраняется и возвращает к своему входу", () => {
  const fixed = solve(diagnose(start()));
  const old = { ...chapter(fixed), position: { x: 193, y: 540 } };
  delete old.mapVersion;
  delete old.room;
  delete old.entrance;
  const oldProfile = {
    ...fresh(),
    stories: { metro: { ...fixed.metro, chapter: old } },
  };
  const restored = restore(backup({ profile: oldProfile, modules: [] })).profile
    .stories;
  assert.equal(restored.metro.name, "Марк");
  assert.equal(chapter(restored).fixed, true);
  assert.equal(chapter(restored).room, "street");
  assert.deepEqual(chapter(restored).position, locations.boothDoor);
  const inside = door(restored, "boothDoor");
  assert.equal(chapter(inside).room, "office");
  assert.equal(chapter(inside).entrance, "boothDoor");
  const walked = travel(inside, "booth");
  const saved = restore(
    backup({ profile: { ...fresh(), stories: walked }, modules: [] }),
  ).profile.stories;
  assert.deepEqual(chapter(saved), chapter(walked));
  assert.deepEqual(
    chapter(door(saved, "officeExit")).position,
    locations.boothDoor,
  );
});
test("Видимые корпуса нельзя пересечь, входы и двор соединены проходимыми путями", () => {
  assert.equal(walkable({ x: 20.9, y: 17.2 }), false);
  assert.ok(pathTo(locations.kiosk, locations.arch).length > 0);
  assert.ok(pathTo(locations.arch, locations.clinicDoor).length > 0);
  assert.ok(pathTo(locations.swing, locations.kitchen, "reception").length > 0);
  assert.equal(
    pathTo(locations.officeExit, { x: 4, y: 3 }, "office").length,
    0,
  );
});

test("Старое завершение после квитанции открывает утро без повторной ночной главы", () => {
  let s = solve(diagnose(start()));
  s = travel(travel(s, "kiosk"), "clinic");
  s = travel(door(s, "swing"), "kitchen");
  s = updateStories(updateStories(s, { kind: "interview" }), {
    kind: "finish",
  });
  for (const actions of [
    ["receiptCompare", "receiptSend"],
    ["receiptSend", "receiptCompare"],
  ]) {
    const pending = updateStories(s, { kind: actions[0] });
    assert.equal(
      Boolean(chapter(pending).receiptSent),
      actions[0] === "receiptSend",
    );
    const both = updateStories(pending, { kind: actions[1] });
    assert.equal(chapter(both).receiptCompared, true);
    assert.equal(chapter(both).receiptSent, true);
  }
  const old = chapter(s);
  delete old.receiptSent;
  const profile = restore(
    backup({ profile: { ...fresh(), stories: s }, modules: [] }),
  ).profile;
  const morning = updateStories(profile.stories, { kind: "morningStart" });
  assert.equal(chapter(morning).room, "street");
  assert.ok(chapter(morning).morning);
  assert.equal(chapter(morning).fixed, true);
  assert.equal(validStories(morning), true);
});

test("Терминал использует выбранную панель и принимает ввод только в учебной модели",async()=>{
  const {parseBoothCommand,request,lookup,readFile}=await import("../src/secondFrequency/boothLesson.ts");
  assert.equal(parseBoothCommand("  "+lookup.replace(" ","   "),"east"),"dnsEast");
  assert.equal(parseBoothCommand(request,"north"),"httpNorth");
  assert.equal(parseBoothCommand(readFile,"north"),"hosts");
  assert.equal(parseBoothCommand(readFile,"east"),undefined);
  assert.equal(parseBoothCommand("curl -i https://example.com","north"),undefined);
});
