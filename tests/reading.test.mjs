import test from "node:test";
import assert from "node:assert/strict";
import {
  readings,
  chapters,
  validReading,
} from "../src/studio/reading/library.ts";
import { isRoom } from "../src/studio/labs/track.ts";
import { fresh, decode, ratings } from "../src/model.ts";

test("Теория · все источники и оба варианта каждого примера", () => {
  assert.equal(chapters.length, 9);
  assert.equal(readings.length, 41);
  assert.equal(new Set(readings.map((r) => r.source)).size, 41);
  assert.equal(readings.filter((r) => r.basis === "locked").length, 3);
  assert.equal(readings.filter((r) => r.basis === "partial").length, 5);
  for (const chapter of chapters) {
    if (chapter.practice) assert.ok(isRoom(chapter.practice));
    for (const entry of chapter.entries) {
      assert.match(entry.id, /^[a-z-]+$/);
      assert.ok(
        entry.lead.length > 75 &&
          entry.concept.length > 120 &&
          entry.takeaway.length > 35,
      );
      assert.equal(entry.views.length, 2);
      for (const [i, v] of entry.views[0].entries()) {
        assert.ok(v && entry.views[1][i] && v !== entry.views[1][i]);
      }
    }
  }
});
test("Теория · отметки переживают экспорт профиля и не меняют OVR", () => {
  const profile = { ...fresh(), reading: readings.map((r) => r.id) };
  assert.ok(validReading(profile.reading));
  const loaded = decode(JSON.stringify(profile));
  assert.deepEqual(loaded.reading, profile.reading);
  assert.deepEqual(ratings(loaded), ratings(fresh()));
  assert.equal(decode(JSON.stringify(fresh())).reading, undefined);
  for (const reading of [null, 1, {}, [0], ["unavailable"], ["goals", "goals"]])
    assert.throws(() => decode(JSON.stringify({ ...profile, reading })));
});
