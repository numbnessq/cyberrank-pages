import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, journey } from "../src/studio/progress.ts";
import { appLessons } from "../src/course.ts";
import { trials, dials } from "../src/studio/models.ts";
import { fresh, decode, ratings } from "../src/model.ts";
import { findLessonStudy } from "../src/lessonStudy.ts";
test("Every lesson has a diagram, a solvable experiment and a task", () => {
  assert.equal(journey.length, 105);
  for (const l of appLessons) {
    assert.equal(findLessonStudy(l.id)[2].length, 3);
    assert.ok(l.answers[l.correct]);
    const d = dials[l.id];
    if (d) {
      assert.ok(!d.run(d.start)[1]);
      assert.ok(
        Array.from({ length: d.max + 1 }, (_, i) => d.run(i)[1]).some(Boolean),
      );
    } else assert.equal(trials[l.id].length, 6);
  }
});
test("Study progress is incremental, idempotent and survives export without exam credit", () => {
  let p = fresh();
  for (const { id } of journey) {
    assert.equal(advance(p, id, 3), p);
    const before = ratings(p);
    for (const s of [1, 2, 3]) {
      p = advance(p, id, s);
      assert.equal(advance(p, id, s), p);
    }
    const after = ratings(p);
    assert.equal(after.xp, before.xp + 35);
    assert.deepEqual(after.values, before.values);
    assert.equal(after.ovr, before.ovr);
  }
  assert.deepEqual(decode(JSON.stringify(p)), p);
  assert.equal(p.completed.length, 0);
  assert.equal(ratings(p).ovr, 0);
  assert.throws(() => decode(JSON.stringify({ ...p, study: { dns: 9 } })));
});

test("У всех вводных задач три разных условия, подсказка и блокировка до повторения", async () => {
  const { challenge, updateRun } = await import("../src/studio/challenge.ts");
  const { introIds } = await import("../src/studio/progress.ts");
  for (const id of introIds) {
    let p = { ...fresh(), study: { ["start/" + id]: 2 } };
    const seen = new Set();
    for (const v of [0, 1, 2]) {
      const q = challenge(id, v);
      seen.add(JSON.stringify(q.records));
      assert.ok(q.hint && q.reason && q.answer);
      assert.notEqual(q.answer, challenge(id, v + 1).answer);
      p = updateRun(p, id, v, "answer", "ошибка");
      assert.deepEqual(decode(JSON.stringify(p)), p);
      assert.equal(updateRun(p, id, v, "answer", q.answer), p);
      assert.equal(p.introRuns[id].misses, v + 1);
      if (v !== 2) p = updateRun(p, id, v, "retry");
    }
    assert.equal(seen.size, 3);
    assert.equal(updateRun(p, id, 2, "retry"), p);
    p = updateRun(p, id, 2, "experiment");
    assert.equal(updateRun(p, id, 2, "answer", challenge(id, 2).answer), p);
    p = updateRun(p, id, 3, "answer", challenge(id, 3).answer);
    assert.equal(ratings(p).xp, 35);
    assert.equal(ratings(p).ovr, 0);
  }
  assert.throws(() =>
    decode(
      JSON.stringify({
        ...fresh(),
        introRuns: { dns: { misses: 3, waiting: false, variant: 2 } },
      }),
    ),
  );
});
