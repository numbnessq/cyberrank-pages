import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  play,
  record,
  resume,
  validBroadcast,
} from "../src/firstShift/story.ts";
import { fresh, decode } from "../src/model.ts";
import { ratings } from "../src/scoring.ts";
const move = (scene, tool, value = "") => ({ scene, tool, value });
test("Приёмник, TCP и выпуск проверяют результат и объясняют ошибку", () => {
  let s = initial();
  const act = (tool, value) => (s = play(s, move(s.scene, tool, value)));
  act("tune", "192.0.2.17");
  assert.match(s.reply, /музыка/);
  act("inspect");
  assert.match(s.output, /192.0.2.41/);
  act("tune", "192.0.2.41");
  assert.equal(s.scene, 1);
  act("connect", "8080");
  assert.match(s.reply, /архив/);
  assert.equal(s.scene, 1);
  act("connect", "8001");
  act("GET", "/");
  assert.match(s.output, /404/);
  act("HEAD", "/releases/morning.txt");
  assert.doesNotMatch(s.output, /Паром/);
  act("GET", "/releases/night.txt");
  assert.equal(s.scene, 2);
  act("GET", "/releases/morning.txt");
  assert.equal(s.scene, 3);
  act("shell", "cd inbox");
  act("shell", "cp morning.txt ../air/live.txt");
  assert.equal(s.scene, 4);
  assert.equal(
    s.fs.files["/home/radio/air/live.txt"],
    s.fs.files["/home/radio/inbox/morning.txt"],
  );
});
test("Смена переживает перенос профиля и отклоняет запоздалое действие предыдущей сцены", () => {
  const moves = [
    move(0, "inspect"),
    move(0, "tune", "192.0.2.41"),
    move(1, "connect", "8001"),
    move(2, "GET", "/releases/morning.txt"),
    move(3, "shell", "cp inbox/morning.txt air/live.txt"),
  ];
  const broadcast = moves.reduce(record, undefined);
  assert.equal(resume(broadcast).scene, 4);
  assert.equal(record(broadcast, moves[0]), broadcast);
  const p = { ...fresh(), broadcast };
  assert.deepEqual(decode(JSON.stringify(p)), p);
  assert.deepEqual(ratings(p), ratings(fresh()));
  assert.equal(
    validBroadcast({ version: 1, moves: [move(0, "external")] }),
    false,
  );
});
