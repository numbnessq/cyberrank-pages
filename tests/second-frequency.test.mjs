import test from "node:test";
import assert from "node:assert/strict";
import { fresh, decode } from "../src/model.ts";
import { backup, restore } from "../src/library.ts";
import { ratings } from "../src/scoring.ts";
import { locations, pathTo } from "../src/secondFrequency/district.ts";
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
function chapter(stories) {
  return stories.metro.chapter;
}
function travel(stories, place) {
  return updateStories(stories, {
    kind: "move",
    point: locations[place],
    place,
  });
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
  s = consoleAction(s, "manual");
  assert.equal(displayedIssue(chapter(s), "north").number, 218);
  s = consoleAction(s, "httpNorth");
  assert.equal(displayedIssue(chapter(s), "north").number, 214);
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
  assert.ok(pathTo(locations.guest, locations.clinic).length > 0);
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
