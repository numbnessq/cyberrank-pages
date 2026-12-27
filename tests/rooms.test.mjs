import test from "node:test";
import assert from "node:assert/strict";
import { fresh, decode, ratings } from "../src/model.ts";
import {
  command,
  officeFiles,
  deliver,
  officeTask,
} from "../src/studio/roomPractice.ts";

test("Офис · сеть, широковещательный адрес, конфликт и неверный шлюз", () => {
  for (let step = 0; step < 4; step++)
    for (let v = 0; v < 8; v++) {
      const t = officeTask(step, v),
        via = String(t.gateway);
      for (const n of [
        t.start,
        t.end,
        t.printer,
        t.gateway,
        256,
        -1,
        "",
        "12x",
        (t.start + t.size + 5) % 256,
      ]) {
        if (step === 0 && n === 5) continue;
        assert.equal(deliver(t, String(n), via).ok, false);
      }
      assert.equal(deliver(t, String(t.start + 5), via).ok, true);
      assert.equal(
        deliver(t, String(t.start + 5), String(t.printer)).ok,
        !t.remote,
      );
    }
});
test("Оболочка · проверяются найденные строки, папка назначения и исходник", () => {
  let fs = officeFiles();
  for (const [i, line] of [
    "pwd",
    "ls .",
    "cd print",
    "cat ./jobs.log",
    "grep P-42 jobs.log",
    "cp jobs.log ../report/",
  ].entries()) {
    assert.equal(command(fs, "help", i).ok, false);
    if (i === 4)
      assert.equal(command(fs, "grep ACCEPTED jobs.log", i).ok, false);
    if (i === 5)
      assert.equal(
        command(fs, "cp status.txt ../report/jobs.log", i).ok,
        false,
      );
    const result = command(fs, line, i);
    assert.equal(result.ok, true);
    fs = result.state;
  }
  assert.equal(
    fs.files["/home/learner/report/jobs.log"],
    fs.files["/home/learner/print/jobs.log"],
  );
  assert.equal(command(fs, "cp status.txt jobs.log", 5).state, fs);
});
test("Новые комнаты · прогресс сохраняется отдельно от OVR", () => {
  const p = { ...fresh(), roomPractice: { office: 4, shell: 6 } };
  assert.deepEqual(decode(JSON.stringify(p)).roomPractice, p.roomPractice);
  assert.deepEqual(ratings(p), ratings(fresh()));
  assert.throws(() =>
    decode(JSON.stringify({ ...p, roomPractice: { office: 5 } })),
  );
});
