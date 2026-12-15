import test from "node:test";
import assert from "node:assert/strict";
import { fresh, decode, ratings } from "../src/model.ts";
import { readResult, workshopTasks } from "../src/workshop/results.ts";

test("45 локальных самопроверок сохраняют вариант и подсказки отдельно от OVR", () => {
  const keys = Object.keys(workshopTasks);
  assert.equal(keys.length, 45);
  assert.deepEqual(keys.slice(0, 5), ["B1", "C1", "C4", "C8", "B5"]);
  const p = fresh();
  const result = { seed: "3a".repeat(16), hints: 2 };
  const workshop = Object.fromEntries(keys.map(id => [id, result]));
  const restored = decode(JSON.stringify({ ...p, workshop }));
  assert.deepEqual(restored.workshop, workshop);
  assert.deepEqual(ratings(restored), ratings(p));
  for (const bad of [{ missing: result }, { B1: { ...result, hints: 4 } }, { C8: { ...result, seed: "abc" } }, { B1: { ...result, ovr: 99 } }])
    assert.throws(() => decode(JSON.stringify({ ...p, workshop: bad })));
  assert.throws(() => readResult(JSON.stringify({ ...result, code: "B1", score: 90, version: 1 })));
});
