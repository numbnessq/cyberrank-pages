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
  for (const { id, track } of journey) {
    assert.equal(advance(p, id, 3), p);
    const before = ratings(p);
    for (const s of [1, 2, 3]) {
      p = advance(p, id, s);
      assert.equal(advance(p, id, s), p);
    }
    const after = ratings(p);
    assert.equal(after.xp, before.xp + 35);
    assert.ok(
      after.values[track] >= before.values[track] && after.ovr >= before.ovr,
    );
  }
  assert.deepEqual(decode(JSON.stringify(p)), p);
  assert.equal(p.completed.length, 0);
  assert.equal(ratings(p).ovr, 40);
  assert.throws(() => decode(JSON.stringify({ ...p, study: { dns: 9 } })));
});
