import test from "node:test";
import assert from "node:assert/strict";
import init from "sql.js";
import { query } from "../src/studio/labs/sql.ts";
import { evaluate, shifts } from "../src/studio/labs/monitor.ts";
import { inspectResponse, session } from "../src/studio/labs/httpSession.ts";
import { pipeline, filesForStreams } from "../src/studio/labs/streams.ts";
import { recording, lookup, auditFiles } from "../src/studio/labs/audit.ts";
import { lessons } from "../src/studio/labs/lessons.ts";
import {
  topics,
  route,
  printLog,
  validRoomProgress,
} from "../src/studio/labs/track.ts";

test("Все практические темы доступны и сохраняются в границах комнаты", () => {
  const full = Object.fromEntries(route.map((id) => [id, topics[id].length]));
  assert.equal(validRoomProgress(full), true);
  assert.equal(validRoomProgress({ ...full, audit: 4 }), false);
  assert.equal(validRoomProgress({ ...full, queries: -1 }), false);
  assert.equal(validRoomProgress({ ...full, unknown: 1 }), false);
  for (const [k, v] of Object.entries(lessons)) {
    assert.equal(v.length, topics[k].length);
    for (const entry of v) {
      assert.equal(entry.length, 6);
      assert.ok(!entry[4].includes("~"));
      for (const text of entry)
        assert.equal((text.match(/~/g)?.length ?? 0) % 2, 0);
    }
  }
});
test("HTTP · проверка требует источник и правильную вкладку, перезагрузка обновляет ID", () => {
  for (let step = 0; step < 4; step++)
    for (const round of [1, 2]) {
      const data = session(step, round);
      const { key, section, answer } = data;
      assert.ok(answer);
      assert.equal(inspectResponse(data, key, section, answer), "");
      assert.ok(
        inspectResponse(
          data,
          key,
          section === "headers" ? "body" : "headers",
          answer,
        ),
      );
      for (const other of data.rows.keys())
        if (key !== other)
          assert.ok(inspectResponse(data, other, section, answer));
      if (step === 2)
        assert.ok(
          inspectResponse(data, key, section, session(step, round + 1).answer),
        );
    }
});
test("Конвейеры · проверяются фильтр, файл и порядок добавления", () => {
  const fs = filesForStreams(0);
  const execute = (cmd, step) => pipeline(fs, cmd, step);
  assert.ok(execute("cat jobs.log | grep PRINTED", 0).ok);
  assert.ok(!execute("grep PRINTED jobs.log", 0).ok);
  assert.ok(!execute("cat jobs.log | grep ACCEPTED", 0).ok);
  assert.ok(execute("grep 'PRINTED' jobs.log | wc -l", 1).ok);
  assert.ok(!execute("grep ACCEPTED jobs.log | wc -l", 1).ok);
  assert.ok(!execute("cat jobs.log |", 0).ok);
  assert.ok(!execute("cat jobs.log > jobs.log", 2).ok);
  const first = execute("grep P-42 jobs.log > report.txt", 2);
  assert.ok(first.ok);
  assert.deepEqual(first.state, filesForStreams(3));
  assert.equal(
    pipeline(first.state, "grep P-45 jobs.log > report.txt", 3).state,
    first.state,
  );
  const add = "grep P-45 jobs.log >> report.txt";
  const next = pipeline(first.state, add, 3);
  assert.ok(next.ok);
  assert.equal(next.state.files["report.txt"].trim().split("\n").length, 5);
  assert.equal(next.state.files["jobs.log"], printLog.join("\n") + "\n");
  assert.equal(pipeline(next.state, add, 3).ok, false);
});
test("SQLite · варианты запросов, ошибки и контрольная смена", async () => {
  const SQL = await init();
  const answers = [
    "select job as j, state as s from events ORDER BY job DESC;",
    "select time,state from events where 'P-42'=job",
    "select state from events where job='P-42' order by time desc limit 1",
    "select job,count(job) from events group by job",
    "select e.job,j.room from events e inner join jobs j on j.job=e.job where e.state='PAPER_EMPTY'",
    "select time,state from events where job='P-45' order by time desc limit 1",
  ];
  for (const [step, answer] of answers.entries()) {
    const result = query(SQL, step, answer);
    assert.ok(result.ok, result.message);
    assert.ok(result.table.values.length > 0);
    assert.ok(!query(SQL, step, "select * from events").ok);
  }
  for (const s of [
    "",
    "delete from events",
    "SELECT job,state FROM events; SELECT 1",
    "SELECT * FROM missing",
    "SELECT job FROM events WHERE job='NONE'",
    "SELECT * FROM events, jobs",
    "select (select 1)",
  ]) {
    assert.equal(query(SQL, 0, s).ok, false);
  }
  const fixed = query(
    SQL,
    2,
    "select 'PRINTED' from events order by time limit 1",
  );
  assert.equal(fixed.ok, false);
  assert.match(fixed.message, /при смене записей/);
  assert.deepEqual(fixed.table.values, [["PRINTED"]]);
  assert.deepEqual(query(SQL, 5, answers[5]).table.values, [
    ["09:23", "PAPER_EMPTY"],
  ]);
});
test("Оповещения · окна включают границу, работают по каждому принтеру и сдвигаются", () => {
  assert.equal(evaluate(shifts[0], 1, 15).falseAlarms, 1);
  assert.equal(evaluate(shifts[1], 2, 3).missed, 1);
  assert.equal(evaluate(shifts[1], 2, 12).falseAlarms, 1);
  for (const [i, [threshold, minutes]] of [
    [2, 15],
    [2, 4],
    [3, 4],
  ].entries()) {
    const out = evaluate(shifts[i], threshold, minutes);
    assert.equal(out.falseAlarms + out.missed, 0);
  }
  assert.equal(evaluate(shifts[2], 3, 4).rows.at(-1).hit, 10);
});
test("Расследование · время и 403 совпадают у двух разных запросов", () => {
  const r = recording();
  const fs = auditFiles();
  assert.equal(r.rows.filter((row) => row.status === 403).length, 2);
  const res = lookup(fs, "grep " + r.answer + " access.log");
  assert.ok(res.ok);
  assert.match(res.text, /P-45\s+hall\s+CANCEL\s+DENY/);
  assert.ok(!lookup(fs, "grep 09:22:11 access.log").ok);
  assert.ok(!lookup(fs, "grep R-808 access.log").ok);
});
