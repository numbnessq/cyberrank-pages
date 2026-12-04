import {
  attackLessons,
  appliedPracticeLessons,
} from "../src/attackCurriculum.ts";
import { enterpriseTactics } from "../src/attackTactics.ts";
import { careerLessons } from "../src/careerCurriculum.ts";
import { owaspLessons } from "../src/owaspCurriculum.ts";
import { globalLessons } from "../src/globalCurriculum.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { fresh, complete, ratings, decode } from "../src/model.ts";
const recruit = { ...fresh(), name: "Лис" };
test("Дополнительные направления содержат пять уроков и три практикума и переживают импорт", async () => {
  const { electiveLessons, electivePaths } = await import("../src/electives.ts");
  const { electivePractice } = await import("../src/electivePractice.ts");
  const { findLessonStudy } = await import("../src/lessonStudy.ts");
  const { lessonSources } = await import("../src/lessonSources.ts");
  const { appLessons } = await import("../src/course.ts");
  const { backup, restore } = await import("../src/library.ts");
  const { writePractice, exportPracticeNotes } = await import("../src/practiceJournal.ts");
  for (const id of Object.keys(electivePaths)) {
    const branch = electiveLessons.filter((item) => item.id.startsWith("elective-" + id + "-"));
    assert.equal(branch.length, 5);
    assert.equal(electivePractice.filter(({ path }) => path === id).length, 3);
    for (const entry of branch) {
      assert.equal(findLessonStudy(entry.id)[2].length, 3);
      assert.ok(lessonSources(entry).every(({ url }) => url.startsWith("https://")));
    }
  }
  assert.ok(appLessons.every((lesson) => lessonSources(lesson).length));
  const first = complete(recruit, electiveLessons[0].id);
  const id = electivePractice[0].id;
  const practiceJournal = writePractice(undefined, id, 1000, "Моя заметка");
  const profile = restore(backup({ profile: { ...first, practiceJournal }, modules: [] })).profile;
  assert.deepEqual(profile.completed, [electiveLessons[0].id]);
  assert.equal(profile.practiceJournal.entries[id].note, "Моя заметка");
  assert.match(exportPracticeNotes(profile.practiceJournal, () => "Байты"), /## Байты\n\n> Моя заметка/);
});

test("Короткий тест предлагает продолжение по ответам и отклоняет повторный ответ", async () => {
  const { quickQuestions, nextQuickAnswer, quickRecommendation } = await import("../src/quickRoute.ts");
  assert.equal(quickQuestions.length, 10);
  for (const correct of [false, true]) {
    let quickRoute;
    for (const [i, q] of quickQuestions.entries()) {
      const answer = correct ? (q.kind === "choice" ? q.correct : q.expected) : null;
      quickRoute = nextQuickAnswer(quickRoute, i, answer);
      assert.equal(nextQuickAnswer(quickRoute, i, answer), quickRoute);
    }
    const restored = decode(JSON.stringify({ ...fresh(), quickRoute }));
    assert.equal(quickRecommendation(restored.quickRoute).id, correct ? "elective-crypto-codec" : "dns");
    assert.equal(ratings(restored).ovr, 0);
  }
});

test("Ошибка сохраняется во встроенной очереди и возвращается через 1, 3, 7 и 21 день", async () => {
  const { repairQueue, answerRepair, repairIntervals } = await import("../src/review.ts");
  const day = 86400000;
  let state = schedule(complete(recruit, "dns"), 0);
  state = answerReview(state, "dns", 2, day, 0);
  let last = day;
  for (const [step, days] of repairIntervals.entries()) {
    const due = last + days * day;
    assert.equal(repairQueue(state, due - 1).length, 0);
    const [item] = repairQueue(state, due);
    assert.equal(item.card.step, step);
    const next = answerRepair(state, "dns", item.card, item.question.correct, due);
    assert.notEqual(next, state);
    assert.equal(answerRepair(next, "dns", item.card, item.question.correct, due), next);
    state = decode(JSON.stringify(next));
    last = due;
  }
  assert.deepEqual(repairQueue(state, last + 100 * day), []);
});
test("Сброс очищает учебные данные, сохраняя позывной, уроки и формат копии", async () => {
  const { resetProgress, backup, restore } = await import("../src/library.ts");
  const modules = parsePack(example);
  const previous = {
    profile: { ...recruit, completed: ["dns"], placement: ["dns"], specialization: "red",
      placementSession: {}, labBadges: ["example"], reviews: {}, activity: [], exams: {}, ctf: {} },
    modules,
  };
  const reset = resetProgress(previous, "reset-1");
  assert.deepEqual(reset.profile, { ...fresh(), name: "Лис" });
  assert.equal(reset.modules, modules);
  assert.deepEqual(previous.profile.completed, ["dns"]);
  assert.equal(reset.progressResetId, "reset-1");
  assert.deepEqual(restore(backup(reset)), { profile: reset.profile, modules });
});
test("Новый профиль и открытие занятия дают нулевые рейтинги", () => {
  assert.deepEqual(Object.values(ratings(recruit).values), [0, 0, 0, 0, 0, 0]);
  assert.equal(ratings(recruit).level, 1);
});
test("Предпосылки и повторное начисление", () => {
  assert.equal(complete(recruit, "http"), recruit);
  const first = complete(recruit, "dns");
  assert.equal(complete(first, "dns"), first);
  assert.equal(ratings(first).xp, 50);
  assert.equal(ratings(first).ovr, 1);
  const all = complete(complete(first, "tcp"), "http");
  assert.deepEqual(decode(JSON.stringify(all)), all);
  assert.equal(ratings(all).level, 2);
  assert.ok(Object.values(ratings(all).values).every((n) => n >= 0 && n <= 99));
});
test("Повреждённые и будущие форматы отклоняются", () => {
  for (const bad of [
    "{}",
    "null",
    "{",
    JSON.stringify({ ...recruit, version: 2 }),
    JSON.stringify({ ...recruit, completed: ["http"] }),
  ])
    assert.throws(() => decode(bad));
});

test("TCP доступен с нуля, HTTP открывается после TCP, старый профиль сохраняет зачёты и XP", () => {
  const tcp = complete(recruit, "tcp");
  assert.deepEqual(tcp.completed, ["tcp"]);
  assert.deepEqual(complete(tcp, "http").completed, ["tcp", "http"]);
  const old = decode(
    JSON.stringify({ ...recruit, completed: ["dns", "tcp", "http"] }),
  );
  assert.deepEqual(old.completed, ["dns", "tcp", "http"]);
  const score = ratings(old);
  assert.equal(score.ovr, 2);
  assert.equal(score.metrics.knowledge.done, 3);
  assert.equal(score.xp, 150);
  assert.equal(score.level, 2);
});
import { creditPlacement, probes } from "../src/assessmentModel.ts";
import { parsePack, restore, backup } from "../src/library.ts";
import { initialFs, run, solved } from "../src/linuxLab.ts";
import { readFileSync } from "node:fs";
const example = JSON.parse(
  readFileSync(
    new URL("../public/example-module.json", import.meta.url),
    "utf8",
  ),
);
test("Диагностика: HTTP без TCP, ошибки, повтор и чтение сохранения", () => {
  const answers = probes.http.map((q) => q.key);
  assert.equal(creditPlacement(recruit, "http", [-1, 2]), recruit);
  const passed = creditPlacement(recruit, "http", answers);
  assert.equal(ratings(passed).xp, 50);
  assert.deepEqual(decode(JSON.stringify(passed)), passed);
  assert.equal(creditPlacement(passed, "http", answers), passed);
  assert.equal(creditPlacement(fresh(), "http", answers).completed.length, 0);
});
test("Пакет: версия, дубликаты, отсутствующая зависимость, цикл и индекс", () => {
  const [item] = parsePack(example);
  for (const value of [
    { ...example, version: 2 },
    { ...example, modules: [item, item] },
    ...[
      { requires: "missing" },
      { requires: item.id },
      { key: 9 },
      { track: "NONE" },
      { id: "home" },
    ].map((change) => ({ ...example, modules: [{ ...item, ...change }] })),
  ])
    assert.throws(() => parsePack(value));
  assert.throws(() => parsePack(example, [item]));
});
test("Резервная копия сохраняет локальный урок, диагностический зачёт и практикум", () => {
  const modules = parsePack(example),
    profile = {
      ...creditPlacement(
        recruit,
        "logs",
        probes.logs.map((q) => q.key),
      ),
      labBadges: ["linux-file-preservation"],
    };
  profile.completed = [...profile.completed, modules[0].id];
  assert.deepEqual(restore(backup({ profile, modules })), { profile, modules });
  assert.throws(() =>
    restore({ ...backup({ profile, modules }), modules: [] }),
  );
});
test("Команды Linux работают только с виртуальным деревом и проверяют содержимое", () => {
  let s = initialFs();
  assert.equal(run(s, "pwd").text, "/home/learner");
  assert.equal(run(s, "cd /missing").state, s);
  assert.equal(run(s, "unknown").state, s);
  s = run(s, "mkdir evidence").state;
  assert.equal(solved(s), false);
  s = run(s, "cp /samples/event.log evidence").state;
  assert.equal(solved(s), true);
  assert.equal(
    run(run(s, "cd evidence").state, "cat ../evidence/event.log").text,
    s.files["/samples/event.log"],
  );
});
import { answerReview, schedule } from "../src/review.ts";
import { cases, caseSolved } from "../src/casework.ts";
test("Повторение учитывает срок, одну попытку и новый вариант, XP сохраняется", () => {
  const p = schedule(complete(recruit, "dns"), 1000);
  const due = p.reviews.dns.due;
  assert.equal(answerReview(p, "dns", 0, due - 1, 0), p);
  const first = answerReview(p, "dns", 0, due, 0);
  assert.equal(first.reviews.dns.streak, 1);
  assert.equal(answerReview(first, "dns", 0, due, 0), first);
  const second = answerReview(first, "dns", 1, first.reviews.dns.due, 1);
  assert.equal(second.reviews.dns.streak, 2);
  assert.deepEqual(decode(JSON.stringify(second)), second);
  assert.equal(ratings(second).xp, 50);
  const miss = answerReview(p, "dns", 2, due, 0);
  assert.equal(miss.reviews.dns.streak, 0);
  assert.ok(miss.reviews.dns.due > due);
});
test("Расследование требует свидетельств, допустимого вывода и следующей проверки", () => {
  for (const c of cases) {
    assert.equal(caseSolved(c, c.evidence, c.key, c.check), true);
    assert.equal(caseSolved(c, [0, 1], c.key, c.check), false);
    assert.equal(caseSolved(c, c.evidence, c.key, c.wrongChecks[0]), false);
  }
});
import { specialties, qualified, activeTitle } from "../src/specialties.ts";
test("Специализация требует навыки и практикум и сохраняется в копии", () => {
  const s = specialties[0],
    p = { ...recruit, completed: ["dns", "tcp"] };
  assert.equal(qualified(p, s), false);
  assert.throws(() => decode(JSON.stringify({ ...p, specialization: s.id })));
  const active = { ...p, labBadges: [s.lab], specialization: s.id };
  assert.deepEqual(decode(JSON.stringify(active)), active);
  assert.equal(activeTitle(active), s.name);
});
import { evidence } from "../src/scoring.ts";
import { appendAttempt } from "../src/activity.ts";
import { removeModule } from "../src/library.ts";
test("Практика и удержание изменяют владение темой независимо от XP", () => {
  const confirmed = complete(recruit, "tcp"),
    practiced = { ...confirmed, labBadges: ["network-observation"] };
  assert.equal(evidence(confirmed, "tcp").mastery, 54);
  assert.equal(evidence(practiced, "tcp").mastery, 84);
  const reviewed = {
    ...practiced,
    reviews: { tcp: { attempts: 2, streak: 2, due: 1 } },
  };
  assert.equal(evidence(reviewed, "tcp").mastery, 99);
  assert.equal(ratings(reviewed).xp, 50);
  const logged = appendAttempt(reviewed, "lab", "Трафик", true, 0, 1234);
  assert.deepEqual(decode(JSON.stringify(logged)), logged);
  assert.equal(logged.activity[0].ovr, ratings(reviewed).ovr);
});
test("Удаление защищает пройденные и обязательные модули", () => {
  const [a] = parsePack(example),
    b = { ...a, id: "private-second", requires: a.id };
  assert.throws(() =>
    removeModule({ profile: recruit, modules: [a, b] }, a.id),
  );
  assert.throws(() =>
    removeModule(
      { profile: { ...recruit, completed: [a.id] }, modules: [a] },
      a.id,
    ),
  );
  assert.deepEqual(
    removeModule({ profile: recruit, modules: [a] }, a.id).modules,
    [],
  );
});
test("Локальная диагностика засчитывает занятие до его предпосылки и входит в копию", () => {
  const modules = parsePack(example),
    catalog = [...modules];
  const l = modules[0],
    p = creditPlacement(recruit, l.id, [l.correct, l.key], catalog);
  assert.deepEqual(p.completed, [l.id]);
  assert.deepEqual(restore(backup({ profile: p, modules })), {
    profile: p,
    modules,
  });
});
import { lessons as curriculum } from "../src/course.ts";
import { questionsFor } from "../src/assessmentModel.ts";
import { cards } from "../src/review.ts";
test("Темы имеют входные задания и достижимые предпосылки", () => {
  assert.equal(curriculum.length, 80);
  const ids = new Set(curriculum.map((l) => l.id));
  assert.equal(ids.size, curriculum.length);
  for (const l of curriculum) {
    const questions = questionsFor(l);
    assert.equal(questions.length, 2);
    if (
      !l.id.startsWith("off-") &&
      !globalLessons.includes(l) &&
      !owaspLessons.includes(l) &&
      !careerLessons.includes(l) &&
      !attackLessons.includes(l) &&
      !appliedPracticeLessons.includes(l)
    )
      assert.equal(cards[l.id].length, 2);
    for (const q of questions)
      assert.ok(q.key >= 0 && q.key < q.choices.length);
    const seen = new Set();
    let node = l;
    while (node?.requires) {
      assert.ok(!seen.has(node.id) && ids.has(node.requires));
      seen.add(node.id);
      node = curriculum.find((x) => x.id === node.requires);
    }
  }
});

import { evaluatePolicy, policyLabs } from "../src/policyLabs.ts";
test("У каждой веб-лаборатории есть урок и проверка частичного результата", () => {
  assert.equal(policyLabs.length, 4);
  for (const lab of policyLabs) {
    assert.ok(curriculum.some((lesson) => lesson.id === lab.lesson));
    assert.ok(evaluatePolicy(lab, {}).every((row) => !row.passed));
    const decisions = Object.fromEntries(
      lab.cases.map((row) => [row.id, row.expected]),
    );
    assert.ok(evaluatePolicy(lab, decisions).every((row) => row.passed));
  }
});

test("Тема международной программы вносит вклад в учебный OVR", () => {
  for (const track of ["NET", "SYS", "WEB", "OFF", "DEF", "DEV"]) {
    assert.equal(
      globalLessons.filter((lesson) => lesson.track === track).length,
      3,
    );
  }
  for (const lesson of globalLessons) {
    assert.equal(new URL(lesson.reading.url).protocol, "https:");
    assert.ok(lesson.intro.length > 120 && lesson.example.length > 40);
  }
  const previous = { ...recruit, completed: ["dns", "tcp", "http"] };
  assert.equal(ratings(previous).ovr, 2);
  const expanded = complete(previous, "headers");
  assert.equal(ratings(expanded).ovr, 3);
  assert.equal(ratings(expanded).xp, 200);
  assert.deepEqual(decode(JSON.stringify(expanded)), expanded);
});

test("OWASP 2025: A01–A10 представлены по одному разу и проверяются", () => {
  const ids = Array.from(
    { length: 10 },
    (_, i) => "A" + String(i + 1).padStart(2, "0"),
  );
  for (const id of ids) {
    const matches = curriculum.filter((lesson) =>
      lesson.title.startsWith(id + ":2025"),
    );
    assert.equal(matches.length, 1, id);
    const [lesson] = matches;
    assert.ok(lesson.example.length > 35 && lesson.feedback.length > 20, id);
    assert.equal(new URL(lesson.reading.url).hostname, "owasp.org", id);
    const answers = questionsFor(lesson).map((question) => question.key);
    assert.deepEqual(
      creditPlacement(recruit, lesson.id, answers).completed,
      [lesson.id],
      id,
    );
    assert.equal(
      creditPlacement(recruit, lesson.id, [-1, answers[1]]),
      recruit,
      id,
    );
  }
  assert.ok(
    curriculum.some((lesson) => lesson.id === "security-review-workflow"),
  );
});

test("Карьерные уроки покрывают направления и учитываются в общем учебном OVR", () => {
  assert.equal(careerLessons.length, 18);
  assert.equal(new Set(careerLessons.map((lesson) => lesson.track)).size, 6);
  for (const lesson of careerLessons) {
    assert.ok(curriculum.includes(lesson));
    assert.equal(new URL(lesson.reading.url).protocol, "https:");
    const answers = questionsFor(lesson).map((question) => question.key);
    const credited = creditPlacement(recruit, lesson.id, answers);
    assert.equal(ratings(credited).xp, 50);
    assert.equal(ratings(credited).metrics.knowledge.done, 0.5);
    assert.deepEqual(decode(JSON.stringify(credited)), credited);
  }
});

test("Enterprise v20.1 охвачен всеми тактиками и десятью уроками", () => {
  const expected =
    "TA0043 TA0042 TA0001 TA0002 TA0003 TA0004 TA0005 TA0112 TA0006 TA0007 TA0008 TA0009 TA0011 TA0010 TA0040".split(
      " ",
    );
  assert.deepEqual(
    enterpriseTactics.map((tactic) => tactic.id),
    expected,
  );
  assert.equal(attackLessons.length, 10);
  assert.equal(
    new Set(appliedPracticeLessons.map((lesson) => lesson.track)).size,
    6,
  );
  for (const tactic of enterpriseTactics) {
    assert.ok(attackLessons.some((lesson) => lesson.id === tactic.lesson));
    assert.ok(tactic.evidence.length > 5);
  }
});
import { lessons } from '../src/course.ts';
import { lessonStudy } from '../src/lessonStudy.ts';
import { checkInputLab, inputLabs } from '../src/inputLabs.ts';
import { initialPermissionsFs, permissionsLabId, permissionsSolved } from '../src/linuxLab.ts';
import { reviewLabs, runReviewChecks } from '../src/reviewLabs.ts';
import { studyExamples } from '../src/studyExamples.ts';

test('Каждый встроенный урок имеет теорию, схему, учебный пример и вывод', () => {
  assert.deepEqual(Object.keys(lessonStudy).sort(), lessons.map((lesson) => lesson.id).sort());
  for (const lesson of lessons) {
    const [fundamentals, mechanics, diagram, example, walkthrough, takeaway] = lessonStudy[lesson.id];
    for (const paragraph of [fundamentals, mechanics, example, walkthrough, takeaway]) {
      assert.ok(paragraph.trim(), lesson.id);
    }
    assert.equal(diagram.length, 3, lesson.id);
    for (const step of diagram) {
      assert.match(step, /^[^|]+\|[^|]+$/, lesson.id);
    }
  }
});

test("Длина ответа не выдаёт ключ в практике, экзамене и диагностике", () => {
  const groups = [
    lessons.map((lesson) => [lesson.answers, lesson.correct]),
    lessons.map((lesson) => [lesson.choices, lesson.key]),
    Object.values(probes).flat().map((probe) => [probe.choices, probe.key]),
  ];
  for (const questions of groups) {
    let longest = 0;
    let shortest = 0;
    for (const [options, key] of questions) {
      assert.equal(new Set(options).size, options.length);
      const correct = options[key].length;
      const distractors = options.filter((_, index) => index !== key);
      longest += Number(distractors.every((option) => option.length < correct));
      shortest += Number(distractors.every((option) => option.length > correct));
    }
    assert.ok(longest / questions.length < 0.45);
    assert.ok(shortest / questions.length < 0.45);
  }
});

test("Самостоятельный ввод и chmod проверяют результат и сохраняют новые зачёты", () => {
  const initial = initialPermissionsFs();
  assert.match(run(initial, "ls -l incident.log").text, /^-rw-rw-rw-/);
  assert.equal(permissionsSolved(run(initial, "chmod 644 incident.log").state), false);
  const fixed = run(initial, "chmod 640 incident.log").state;
  assert.ok(permissionsSolved(fixed));
  assert.match(run(fixed, "ls -l incident.log").text, /^-rw-r-----/);
  assert.match(run(fixed, "grep DENIED incident.log").text, /req=R19/);
  assert.equal(permissionsSolved(initial), false);
  for (const lab of inputLabs) {
    const answers = lab.fields.map((field) => " " + field.expected + " ");
    assert.ok(checkInputLab(lab, answers).every(Boolean));
    answers[0] = "неверно";
    assert.equal(checkInputLab(lab, answers)[0], false);
  }
  const badges = [permissionsLabId, ...inputLabs.map((lab) => lab.id)];
  assert.deepEqual(decode(JSON.stringify({ ...recruit, labBadges: badges })).labBadges, badges);
});

test("Дополнительные примеры охватывают 25 самых коротких уроков", () => {
  const wordCount = (id) => lessonStudy[id].filter((part) => typeof part === "string")
    .join(" ").split(/\s+/).length;
  const shortest = [...lessons].sort((a, b) => wordCount(a.id) - wordCount(b.id)).slice(0, 25);
  assert.deepEqual(Object.keys(studyExamples).sort(), shortest.map((lesson) => lesson.id).sort());
  for (const [basic, advanced, pitfalls] of Object.values(studyExamples)) {
    assert.ok(basic.length > 65 && advanced.length > 75);
    assert.equal(pitfalls.length, 2);
  }
});

test("Регрессия: исходная модель нарушает правила, блокировка всего ломает штатный случай", () => {
  for (const lab of reviewLabs) {
    assert.ok(runReviewChecks(lab, 0).some((item) => !item.passed));
    const full = runReviewChecks(lab, 1, true);
    assert.ok(full.length > lab.checks.length);
    assert.ok(full.every((item) => item.passed));
    assert.ok(runReviewChecks(lab, 2).some((item) => !item.passed));
  }
  const badges = reviewLabs.map((lab) => lab.id);
  assert.deepEqual(decode(JSON.stringify({ ...recruit, labBadges: badges })).labBadges, badges);
});

test("Отчёт Python принимает любой порядок ключей и проверяет вложенные типы", () => {
  const lab = inputLabs.find((item) => item.id === "python-log-report");
  assert.deepEqual(checkInputLab(lab, ['{"invalid_lines":2,"denied_total":3,"denied_by_user":{"lee":1,"ira":2}}']), [true]);
  assert.deepEqual(checkInputLab(lab, ['{"invalid_lines":"2","denied_total":3,"denied_by_user":{"lee":1,"ira":2}}']), [false]);
});

test("Текст учебных вариантов использует проверяемый синтаксис и раскрывает KEV", () => {
  const rights = lessons.find((lesson) => lesson.id === "rights");
  assert.ok(rights.choices.every((option) => /^[-rwx]{10}$/.test(option)));
  const json = lessons.find((lesson) => lesson.id === "json");
  assert.deepEqual(json.choices.map((option) => JSON.parse(option)), ["false", 0, false]);
  assert.ok(lessonStudy.json.some((line) => typeof line === "string" && line.includes('"false"')));
  assert.match(lessonStudy.severity[0], /Known Exploited Vulnerabilities/);
  assert.doesNotMatch(lessons.find((lesson) => lesson.id === "security-review-workflow").title, /Codex Security/);
});

test("В разборах меняется порядок выводов и действий при сохранении ключей", async () => {
  const { arrangeCaseAnswers, cases } = await import("../src/casework.ts");
  for (const exercise of cases) {
    const mixed = arrangeCaseAnswers(exercise, () => 0);
    const original = arrangeCaseAnswers(exercise, () => 0.999);
    assert.notDeepEqual(mixed.conclusions, original.conclusions);
    assert.notDeepEqual(mixed.followOptions, original.followOptions);
    assert.deepEqual(mixed.conclusions.map(({ id }) => id).sort(), exercise.choices.map((_, id) => id));
    assert.ok(mixed.followOptions.includes(exercise.check));
  }
});

test("Практикум Python объявляет границы проверки реализации", () => {
  const lab = inputLabs.find((item) => item.id === "python-log-report");
  assert.match(lab.explanation, /Код не проверялся/);
});

test("Экзамен хранит выбор по ID, исчерпывает новые вопросы и сохраняется в копии", async () => {
  const { examPool, examResult, makeQuestion, startExam, submitExam, EXAM_RETRY_MS } = await import("../src/examAttempt.ts");
  const lesson = lessons.find((item) => item.id === "dns");
  const [first] = examPool(lesson);
  const second = makeQuestion("dns:exam:test", "Вторая проверка", ["Да", "Нет"], 0, "Контроль.");
  const pool = [first, second];
  const pending = startExam(undefined, pool, 10, "attempt-1", () => 0.999);
  assert.equal(pending.rounds[0].question, first.id);
  assert.equal(startExam(undefined, pool, 10, "mixed", () => 0).rounds[0].question, second.id);
  assert.equal(startExam(pending, pool, 20, "another"), pending);
  const wrong = first.options.find((option) => option.id !== first.correct).id;
  const partial = submitExam(pending, pool, pending.id, first.id, wrong, 20);
  assert.equal(examResult(partial, pool), undefined);
  assert.equal(submitExam(partial, pool, pending.id, first.id, first.correct, 21), partial);
  assert.equal(partial.rounds[0].answer, wrong);
  assert.equal(submitExam(partial, pool, "other", second.id, second.correct, 22), partial);
  const exhausted = submitExam(partial, pool, pending.id, second.id, second.correct, 23);
  assert.equal(examResult(exhausted, pool).errors, 1);
  assert.equal(exhausted.retryAt, 23 + EXAM_RETRY_MS);
  assert.equal(startExam(exhausted, pool, 24, "too-soon"), exhausted);
  assert.equal(startExam(exhausted, pool, exhausted.retryAt, "retry"), exhausted);
  const profile = { ...recruit, exams: { dns: exhausted } };
  assert.deepEqual(decode(JSON.stringify(profile)).exams, profile.exams);
  const old = { version: 1, id: "old", question: first.id, used: [first.id], order: first.options.map((item) => item.id), answer: first.correct, retryAt: 0 };
  const legacy = { ...recruit, completed: ["dns"], exams: { dns: old } };
  assert.deepEqual(decode(JSON.stringify(legacy)).completed, ["dns"]);
  const third = makeQuestion("dns:exam:test-3", "Третья проверка", ["Да", "Нет"], 0, "Контроль.");
  assert.equal(startExam(decode(JSON.stringify(legacy)).exams.dns, pool, 24, "upgrade"), undefined);
  assert.equal(startExam(decode(JSON.stringify(legacy)).exams.dns, [...pool, third], 24, "upgrade").version, 2);
  const fourth = makeQuestion("dns:exam:test-4", "Четвёртая проверка", ["Да", "Нет"], 0, "Контроль.");
  assert.deepEqual(
    startExam(exhausted, [...pool, third, fourth], exhausted.retryAt, "new-content", () => 0.999)
      .rounds.map((round) => round.question),
    [third.id, fourth.id],
  );
  assert.equal(decode(JSON.stringify(recruit)).exams, undefined);
  assert.ok(lessons.every((lesson) => new Set(examPool(lesson).map((question) => question.prompt)).size >= 2));
  const dnsPool = examPool(lesson);
  const initial = startExam(undefined, dnsPool, 0, "dns-first", () => 0.999);
  const incomplete = submitExam(initial, dnsPool, initial.id, first.id, first.correct, 1);
  assert.equal(examResult(incomplete, dnsPool), undefined);
  assert.equal(examResult(submitExam(incomplete, dnsPool, initial.id, initial.rounds[1].question, " nxdomain ", 2), dnsPool).errors, 0);
});

test("У всех 80 тем минимум шесть вопросов, тренировочный вопрос не попадает в экзамен или диагностику", async () => {
  const { questionBank } = await import("../src/routeQuestions.ts");
  const { examPool } = await import("../src/examAttempt.ts");
  assert.deepEqual(Object.keys(questionBank).sort(), lessons.map((lesson) => lesson.id).sort());
  assert.ok(attackLessons.every((lesson) => questionBank[lesson.id]));
  for (const id of Object.keys(questionBank)) {
    const lesson = lessons.find((item) => item.id === id);
    const exams = examPool(lesson).map((question) => question.prompt);
    const first = questionsFor(lesson);
    const retry = questionsFor(lesson, true);
    const check = [...first, ...retry].map((question) => question.prompt);
    assert.equal(first.length, 2, id);
    assert.equal(retry.length, 2, id);
    assert.equal(new Set(first.map((question) => question.prompt)).size, 2, id);
    assert.equal(new Set(retry.map((question) => question.prompt)).size, 2, id);
    assert.ok(new Set([lesson.exercise, ...exams, ...check]).size >= 6, id);
    assert.ok(!exams.includes(lesson.exercise), id);
    for (const prompt of check) assert.ok(![lesson.exercise, ...exams].includes(prompt), id);
    for (const q of [...first, ...retry]) assert.equal(new Set(q.choices).size, q.choices.length, id);
  }
  for (const ids of [Object.keys(await import("../src/foundationBank.ts").then((m) => m.foundationBank)),
    Object.keys(await import("../src/securityBank.ts").then((m) => m.securityBank)),
    Object.keys(await import("../src/careerBank.ts").then((m) => m.careerBank))]) {
    const items = ids.flatMap((id) => [...questionBank[id].exam, ...questionBank[id].diagnostic]);
    assert.ok(items.filter(([, a, b, c]) => a.length > Math.max(b.length, c.length)).length / items.length < 0.45);
    assert.ok(items.filter(([, a, b, c]) => a.length < Math.min(b.length, c.length)).length / items.length < 0.45);
  }
});

test("Новый банк сохраняет начатые экзамены и диагностику старого каталога", async () => {
  const { examPool, makeQuestion, optionId, startExam, submitExam, examResult } = await import("../src/examAttempt.ts");
  const { lessonProbes } = await import("../src/assessmentModel.ts");
  const { placementCursor, submitPlacement } = await import("../src/placementSession.ts");
  const lesson = lessons.find((item) => item.id === "json");
  const [primary] = examPool(lesson);
  const previous = makeQuestion("json:practice", lesson.exercise, lesson.answers, lesson.correct, lesson.feedback);
  const exam = startExam(undefined, [primary, previous], 10, "old-library", () => 0.999);
  const mid = submitExam(exam, [primary, previous], exam.id, primary.id, primary.correct, 20);
  const resumed = examPool(lesson, mid);
  assert.ok(resumed.find((item) => item.id === previous.id).historical);
  assert.equal(startExam(mid, resumed, 21, "fresh"), mid);
  assert.equal(examResult(submitExam(mid, resumed, mid.id, previous.id, previous.correct, 22), resumed).errors, 0);
  assert.ok(!examPool(lesson).some((item) => item.id === previous.id));

  const topicQuestions = lessonProbes(lesson).map((question, index) =>
    makeQuestion("json:placement:" + index, question.prompt, question.choices, question.key, question.why));
  const topic = { id: "json", alternate: false,
    signature: optionId(JSON.stringify(topicQuestions.map(({ prompt, options, correct }) => ({ prompt, options, correct })))),
    order: topicQuestions.map((question) => question.options.map((option) => option.id)) };
  const profile = { ...recruit, placementSession: { version: 1, id: "old-placement", topics: [topic], answers: [topicQuestions[0].correct] } };
  assert.equal(placementCursor(profile.placementSession, lessons).legacy, true);
  assert.ok(submitPlacement(profile, lessons, "old-placement", 1, topicQuestions[1].correct, 30).completed.includes("json"));
});

test("Ручной ввод в 14 темах требует интерпретации данных и хранит регистр путей", async () => {
  const { examPool, startExam, submitExam, examResult } = await import("../src/examAttempt.ts");
  const topics = lessons.filter((lesson) => examPool(lesson).some((question) => question.input));
  assert.equal(topics.length, 14);
  for (const lesson of topics) {
    const pool = examPool(lesson);
    assert.ok(pool.filter((question) => question.input).length >= 2, lesson.id);
    const attempt = startExam(undefined, pool, 10, "manual", () => 0.999);
    const [first, second] = attempt.rounds.map((round) => pool.find((question) => question.id === round.question));
    assert.ok(second.input && !second.options.length, lesson.id);
    const mid = submitExam(attempt, pool, attempt.id, first.id, first.correct, 11);
    assert.equal(examResult(submitExam(mid, pool, mid.id, second.id, second.input.expected, 12), pool).errors, 0, lesson.id);
    if (lesson.id === "linux") {
      assert.equal(examResult(submitExam(mid, pool, mid.id, second.id, second.input.expected.toUpperCase(), 12), pool).errors, 1);
    }
  }
});

test("Резервная копия хранит диагностику, а устаревшие ответы не дают второй зачёт", async () => {
  const { startPlacement, submitPlacement, placementCursor } = await import("../src/placementSession.ts");
  const started = startPlacement(recruit, lessons, ["dns", "dns", "tcp"], "placement-1");
  const first = placementCursor(started.placementSession, lessons);
  assert.equal(first.status, "question");
  assert.equal(first.topic.id, "dns");
  const mid = submitPlacement(started, lessons, "placement-1", 0, first.question.correct, 1000);
  assert.deepEqual(decode(JSON.stringify(mid)), mid);
  assert.equal(submitPlacement(mid, lessons, "placement-1", 0, null, 1000), mid);
  assert.equal(submitPlacement(mid, lessons, "placement-2", 1, null, 1000), mid);
  const second = placementCursor(mid.placementSession, lessons);
  assert.equal(submitPlacement(mid, lessons, "placement-1", 1, "wrong-id", 1000), mid);
  const secondSaved = submitPlacement(mid, lessons, "placement-1", 1, second.question.correct, 1000);
  const third = placementCursor(secondSaved.placementSession, lessons);
  assert.deepEqual(secondSaved.completed, []);
  const passed = submitPlacement(secondSaved, lessons, "placement-1", 2, third.question.correct, 1000);
  assert.deepEqual(passed.completed, ["dns"]);
  assert.equal(passed.activity.length, 1);
  assert.equal(placementCursor(passed.placementSession, lessons).topic.id, "tcp");
  assert.equal(submitPlacement(passed, lessons, "placement-1", 1, null, 1000), passed);
});

test("Входной тест даёт 40 новых заданий, сохраняет ход и не начисляет прогресс", async () => {
  const { orientationBank, beginOrientation, answerOrientation, orientationReport } = await import("../src/orientation.ts");
  assert.ok(orientationBank.length >= 80);
  for (const success of [false, true]) {
    let profile = { ...fresh(), orientation: beginOrientation(undefined, 1000, 42, "first") };
    const seen = new Set();
    for (let cursor = 0; cursor < 40; cursor++) {
      const state = profile.orientation;
      const question = orientationBank.find(({ id }) => id === state.run.questions[cursor]);
      assert.ok(question);
      if (!success && cursor >= 16) assert.equal(question.difficulty, 1, question.id);
      assert.ok(!seen.has(question.id));
      seen.add(question.id);
      const correct = question.kind === "entry" ? question.expected : question.correct;
      const next = answerOrientation(state, "first", cursor, success ? correct : null, 2000);
      assert.equal(answerOrientation(next, "first", cursor, correct, 2000), next);
      profile = decode(JSON.stringify({ ...profile, orientation: next }));
    }
    assert.equal(profile.orientation.run.questions.length, 40);
    assert.equal(profile.orientation.run.finishedAt, 2000);
    assert.deepEqual(profile.completed, []);
    assert.equal(ratings(profile).ovr, 0);
    assert.equal(orientationReport(profile.orientation).filter(({ level }) => level === "confident").length, success ? 8 : 0);
    assert.equal(beginOrientation(profile.orientation, 86401999, 44, "too-soon"), profile.orientation);
    let next = beginOrientation(profile.orientation, 86402000, 44, "second");
    for (let cursor = 0; cursor < 40; cursor++) {
      const id = next.run.questions[cursor];
      assert.ok(id && !seen.has(id), id);
      next = answerOrientation(next, "second", cursor, null, 86402001);
    }
    assert.equal(next.used.length, 80);
  }
});

test("Банк входного теста отделён от экзаменов, сбалансирован и без слов-подсказок", async () => {
  const { orientationBank, orientationBlocks } = await import("../src/orientation.ts");
  const { examPool } = await import("../src/examAttempt.ts");
  const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const exam = new Set(lessons.flatMap((lesson) => examPool(lesson).map(({ prompt }) => normalize(prompt))));
  assert.equal(orientationBlocks.length, 8);
  for (const { id } of orientationBlocks) {
    const block = orientationBank.filter(({ block }) => block === id);
    assert.ok(block.length >= 10, id);
    assert.ok(block.filter(({ kind }) => kind === "entry").length >= block.length * 0.3, id);
  }
  assert.ok(orientationBank.every(({ prompt }) => !exam.has(normalize(prompt))));
  const items = orientationBank.filter(({ kind }) => kind === "choice");
  const cues = /(?:^|[^\p{L}])(только|без|все|сразу|точно)(?=$|[^\p{L}])/iu;
  const correct = items.map((item) => item.options.find(({ id }) => id === item.correct).text);
  const wrong = items.flatMap((item) => item.options.filter(({ id }) => id !== item.correct).map(({ text }) => text));
  assert.ok(wrong.filter((text) => cues.test(text)).length / wrong.length <= correct.filter((text) => cues.test(text)).length / correct.length);
  const longest = items.filter((item, index) => item.options.every(({ id, text }) =>
    id === item.correct || text.length < correct[index].length));
  assert.ok(longest.length / items.length <= 0.4);
});

test("У каждой встроенной темы два банка по шесть различных вопросов", async () => {
  const { placementBank } = await import("../src/placementSession.ts");
  const { examPool } = await import("../src/examAttempt.ts");
  const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const shortages = [];
  for (const lesson of lessons) {
    const diagnostic = new Set(placementBank(lesson).map(({ prompt }) => normalize(prompt)));
    const exam = new Set(examPool(lesson).map(({ prompt }) => normalize(prompt)));
    if (diagnostic.size < 6 || exam.size < 6) shortages.push(lesson.id + ": " + diagnostic.size + "/" + exam.size);
  }
  assert.deepEqual(shortages, []);
});

test("В новой диагностике по каждой встроенной теме нужны три независимых ответа", async () => {
  const { startPlacement, placementCursor, placementBank } = await import("../src/placementSession.ts");
  const { examPool } = await import("../src/examAttempt.ts");
  const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  for (const lesson of lessons) {
    const started = startPlacement(recruit, lessons, [lesson.id], "current", 1000);
    const cursor = placementCursor(started.placementSession, lessons);
    assert.equal(cursor.status, "question");
    assert.equal(new Set(cursor.questions.map(({ prompt }) => prompt)).size, 3, lesson.id);
    const other = new Set([lesson.exercise, lesson.exam, ...examPool(lesson).map(({ prompt }) => prompt),
      ...cards[lesson.id].map(([prompt]) => prompt)].map(normalize));
    const bank = placementBank(lesson);
    assert.ok(bank.every(({ prompt }) => !other.has(normalize(prompt))), lesson.id);
    assert.ok(bank.every(({ options }) => new Set(options.map(({ id }) => id)).size === options.length), lesson.id);
  }
});

test("Неудачная диагностика переживает копирование профиля, а повтор получает другие вопросы", async () => {
  const { startPlacement, submitPlacement, placementCursor } = await import("../src/placementSession.ts");
  const start = startPlacement(recruit, lessons, ["dns"], "first", 1000);
  const first = placementCursor(start.placementSession, lessons);
  const partial = submitPlacement(start, lessons, "first", 0, null, 1000);
  const second = submitPlacement(partial, lessons, "first", 1, null, 2000);
  const failed = submitPlacement(second, lessons, "first", 2, null, 2000);
  const { placementSession: removed, ...profile } = failed;
  assert.equal(removed.id, "first");
  const copied = decode(JSON.stringify(profile));
  assert.equal(startPlacement(copied, lessons, ["dns"], "too-soon", 601999), copied);
  const next = startPlacement(copied, lessons, ["dns"], "next", 602000);
  assert.ok(next.placementSession);
  const replacement = placementCursor(next.placementSession, lessons);
  assert.ok(replacement.questions.every((item) => first.questions.every((old) => old.prompt !== item.prompt)));
});

test("Длина и слова-подсказки не выдают ключ вариантов урока", async () => {
  const { examPool } = await import("../src/examAttempt.ts");
  const { readableChoices } = await import("../src/distractors.ts");
  const { appLessons } = await import("../src/course.ts");
  const words = /(?:^|[^\p{L}])(только|без|все|сразу|точно|немедленно)(?=$|[^\p{L}])/iu;
  const lessonQuestions = appLessons.flatMap((l) => [[readableChoices(l.answers, l.correct), l.correct], [readableChoices(l.choices, l.key), l.key]]);
  const examQuestions = appLessons.flatMap((l) => examPool(l).filter((q) => q.options.length)
    .map((q) => [q.options.map(({ text }) => text), q.options.findIndex(({ id }) => id === q.correct)]));
  const rows = [...lessonQuestions, ...examQuestions];
  const longest = rows.filter(([options, key]) => options.every((option, i) => i === key || option.length < options[key].length));
  assert.ok(longest.length / rows.length <= 0.4);
  const correct = lessonQuestions.map(([options, key]) => options[key]);
  const wrong = lessonQuestions.flatMap(([options, key]) => options.filter((_, i) => i !== key));
  assert.ok(wrong.every((option) => !words.test(option)));
  assert.ok(Math.abs(correct.filter((option) => words.test(option)).length / correct.length -
    wrong.filter((option) => words.test(option)).length / wrong.length) <= 0.05);
});

test("Повторение во всех темах использует вопросы, отличные от вопросов урока", () => {
  for (const lesson of lessons) {
    assert.ok(cards[lesson.id].length >= 2, lesson.id);
    for (const [prompt] of cards[lesson.id]) {
      assert.notEqual(prompt, lesson.exercise, lesson.id);
      assert.notEqual(prompt, lesson.exam, lesson.id);
    }
  }
});

test("Вопрос, разобранный в повторении, не возвращается в новый экзамен", async () => {
  const { examPool, startExam } = await import("../src/examAttempt.ts");
  const { revealedReviewExams } = await import("../src/review.ts");
  const lesson = lessons.find(({ id }) => id === "net-zones");
  const p = { ...recruit, completed: [lesson.id], placement: [lesson.id],
    reviews: { [lesson.id]: { due: 0, attempts: 0, streak: 0 } } };
  const card = cards[lesson.id][0];
  const firstExam = startExam(undefined, examPool(lesson), 10, "open", () => 0.999);
  const open = { ...p, exams: { [lesson.id]: firstExam } };
  assert.equal(answerReview(open, lesson.id, card[2], 10, 0), open);
  const reviewed = decode(JSON.stringify(answerReview(p, lesson.id, card[2], 10, 0)));
  const exposed = revealedReviewExams(lesson.id, reviewed.reviews[lesson.id]);
  const exam = startExam(undefined, examPool(lesson, undefined, exposed), 10, "later", () => 0.999);
  assert.deepEqual(exposed, [card[4]]);
  assert.ok(exam.rounds.every(({ question }) => !exposed.includes(question)));
});

test("Диагностический зачёт даёт половину веса до экзамена или связанного практикума", async () => {
  const { confirmExam } = await import("../src/model.ts");
  const placed = decode(JSON.stringify({ ...recruit, completed: ["tcp"], placement: ["tcp"] }));
  assert.equal(ratings(placed).metrics.knowledge.done, 0.5);
  assert.equal(ratings({ ...placed, labBadges: ["network-observation"] }).metrics.knowledge.done, 1);
  const upgraded = confirmExam(placed, "tcp");
  assert.equal(ratings(decode(JSON.stringify(upgraded))).metrics.knowledge.done, 1);
  assert.deepEqual(upgraded.placement, ["tcp"]);
});

test("Ежедневный вызов выбирается по дате, сохраняет заработанные дни и использует одну заморозку", async () => {
  const { dailyProgress, freezeDaily, finishDaily, mergeDailyGuest, missionTitle, puzzleForDay } = await import("../src/dailyModel.ts");
  const { firstPuzzle, puzzleSolved } = await import("../src/engagement.ts");
  assert.equal(puzzleSolved(firstPuzzle, " flag{bronze} "), true);
  assert.equal(puzzleSolved(firstPuzzle, "403"), false);
  assert.notEqual(puzzleForDay("2026-12-04"), puzzleForDay("2026-12-05"));
  const started = finishDaily(undefined, "2026-12-04");
  assert.deepEqual(finishDaily(started, "2026-12-04"), started);
  const frozen = freezeDaily(started, "2026-12-06");
  assert.equal(frozen.frozenDay, "2026-12-05");
  const joined = mergeDailyGuest({ firstWin: true }, finishDaily(frozen, "2026-12-06"));
  assert.deepEqual(dailyProgress(joined, "2026-12-06"), { done: true, streak: 2, canFreeze: false });
  assert.equal(missionTitle(joined), "Наблюдатель");
  assert.equal(freezeDaily(joined, "2026-12-08"), joined);
  assert.deepEqual(decode(JSON.stringify({ ...recruit, engagement: joined })).engagement, joined);
});

test("Личный CTF: 18 уникальных задач, ограничение повторов, истечение, пауза и блокировка после разбора", async () => {
  const { ctfSets, ctfElapsed, ctfFinished, ctfPoints, contestMs, updateCtf, parseCtfReport } = await import("../src/ctf.ts");
  const { localPractice } = await import("../src/localPracticeData.ts");
  const ids = Object.values(ctfSets).flatMap((set) => set.tasks);
  assert.equal(new Set(ids).size, 18);
  assert.ok(ids.every((id) => localPractice.some((item) => item.id === id)));
  const run = (runs, mode, action) => updateCtf(runs, "evidence", mode, action);
  const challenge = "1".repeat(32);
  const attempt = { kind: "start", challenge, now: 1000 };
  const started = run({}, "contest", attempt);
  const report = { version: 1, task: "auth-ids", challenge, execution: "a".repeat(32), checked: 6 };
  assert.deepEqual(parseCtfReport(JSON.stringify(report)), report);
  assert.equal(parseCtfReport("CR{11111111111111111111}"), undefined);
  assert.equal(run(started, "contest", { kind: "pause", now: 2000 }), started);
  assert.equal(run(started, "contest", { kind: "reveal", now: 2000 }), started);
  const bad = run(started, "contest", { kind: "answer", now: 2000, task: "auth-ids", report: { ...report, challenge: "0".repeat(32) } });
  const valid = { kind: "answer", task: "auth-ids", report };
  assert.equal(run(bad, "contest", { ...valid, now: 2001 }), bad);
  const helped = run(bad, "contest", { kind: "hint", now: 3000, task: "auth-ids" });
  const solved = run(helped, "contest", { ...valid, now: 10000 });
  assert.equal(ctfPoints(solved["evidence:contest"]), 75);
  assert.equal(run(solved, "contest", { ...valid, now: 10001 }), solved);
  assert.equal(ctfFinished(solved["evidence:contest"], "contest", 1000 + contestMs), true);
  assert.equal(run(solved, "contest", { ...valid, now: 1000 + contestMs, task: "file-types" }), solved);
  assert.deepEqual(decode(JSON.stringify({ ...recruit, ctf: solved })).ctf, solved);
  const forfeited = run(started, "contest", { kind: "forfeit", task: "auth-ids", now: 2000 });
  assert.equal(run(forfeited, "contest", { ...valid, now: 10000 }), forfeited);
  const { challenge: removed, ...oldRun } = started["evidence:contest"];
  assert.equal(removed, challenge);
  const legacy = { "evidence:contest": oldRun };
  assert.deepEqual(run(legacy, "contest", { kind: "prepare", challenge, now: 1001 }), started);
  let practice = run({}, "practice", attempt);
  practice = run(practice, "practice", { kind: "pause", now: 2000 });
  assert.equal(ctfElapsed(practice["evidence:practice"], 9000), 1000);
  practice = run(practice, "practice", { kind: "resume", now: 9000 });
  assert.equal(ctfElapsed(practice["evidence:practice"], 10000), 2000);
  practice = run(practice, "practice", { kind: "finish", now: 11000 });
  practice = run(practice, "practice", { kind: "reveal", now: 12000 });
  assert.equal(run(practice, "contest", { ...attempt, now: 13000 }), practice);
});

test("OVR достигает 99, а пороги зависят от самостоятельной практики и повторения", async () => {
  const { scoringLabs } = await import("../src/scoring.ts");
  assert.equal(Object.keys(cards).length, lessons.length);
  const completed = lessons.map((lesson) => lesson.id);
  const labIds = scoringLabs.map((lab) => lab.id);
  const at = (labs, retained) => ({
    ...recruit,
    completed,
    labBadges: labIds.slice(0, labs),
    reviews: Object.fromEntries(completed.slice(0, retained).map((id) => [id, { due: 0, attempts: 2, streak: 2 }])),
  });
  assert.equal(ratings(recruit).ovr, 0);
  assert.equal(ratings(at(0, 0)).ovr, 49);
  assert.equal(ratings(at(Math.ceil(labIds.length * 0.4), 20)).ovr, 69);
  assert.equal(ratings(at(labIds.length, 47)).limit.cap, 89);
  assert.equal(ratings(at(Math.ceil(labIds.length * 0.8), 48)).limit, undefined);
  const max = at(labIds.length, completed.length);
  assert.equal(ratings(max).ovr, 99);
  assert.equal(ratings(decode(JSON.stringify(max))).ovr, 99);
  const historical = { at: 1, kind: "lesson", subject: "DNS", passed: true, errors: 0, ovr: 8 };
  assert.deepEqual(decode(JSON.stringify({ ...recruit, activity: [historical] })).activity, [historical]);
});
test("Учебные комнаты охватывают все встроенные темы ровно один раз и дают четыре этапа", async () => {
  const { courseRooms, resolveRoomPage, roomHref, roomLabSlug, roomStages } = await import("../src/courseRooms.ts");
  const { appLessons } = await import("../src/course.ts");
  const { cases } = await import("../src/casework.ts");
  const { linuxLabs } = await import("../src/linuxLab.ts");
  const { inputLabs } = await import("../src/inputLabs.ts");
  const { reviewLabs } = await import("../src/reviewLabs.ts");
  const { localPractice } = await import("../src/localPracticeData.ts");
  const { electivePractice } = await import("../src/electivePractice.ts");
  const { ctfSets } = await import("../src/ctf.ts");
  assert.deepEqual(courseRooms.flatMap(({ topics }) => topics).sort(), appLessons.map(({ id }) => id).sort());
  const allowedLabs = new Set([
    ...[...cases, ...linuxLabs, ...inputLabs, ...reviewLabs].map(({ id }) => "labs/" + id),
    ...localPractice.map(({ id }) => "local-practice/" + id),
    ...Object.values(ctfSets).flatMap(({ tasks }) => tasks.map((id) => "ctf/" + id)),
    ...electivePractice.map(({ id }) => id), "room-object-access", "policy-studio",
  ]);
  for (const room of courseRooms) {
    assert.ok(room.labs.length > 0);
    for (const [stage] of roomStages) assert.equal(resolveRoomPage(roomHref(room.id, stage).slice(1)).stage, stage);
    for (const lab of room.labs) {
      assert.ok(allowedLabs.has(lab.href), lab.href);
      assert.equal(resolveRoomPage(roomHref(room.id, "labs", roomLabSlug(lab.href)).slice(1)).lab, lab);
    }
  }
  assert.equal(resolveRoomPage("academy/networks/exam/elective-crypto-codec"), undefined);
});
