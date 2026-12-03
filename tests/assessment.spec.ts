import { expect, test } from "@playwright/test";
import { lessons } from "../src/course";
import { examPool } from "../src/examAttempt";
import { cards } from "../src/review";

test("500 первых вариантов диагностики в трёх новых профилях", async ({ browser }, info) => {
  test.setTimeout(120000);
  let clicks = 0;
  const results: string[] = [];
  for (const [seed, topics] of [[1, 80], [2, 80], [3, 7]]) {
    const context = await browser.newContext();
    try {
      await context.addInitScript((initial) => {
        let rng = initial;
        Math.random = () => {
          rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
          return rng / 4294967296;
        };
        localStorage.setItem("cyberrank.profile.v1", JSON.stringify({ version: 1, name: "Проверка", completed: [] }));
      }, seed);
      const page = await context.newPage();
      await page.goto("/#exams");
      await page.getByRole("button", { name: "Начать диагностику" }).click();
      const progress = page.getByRole("progressbar", { name: "Ход диагностики" });
      const budget = Math.min(topics * 3, 500 - clicks);
      for (let position = 0; position < budget; position++) {
        await expect(progress).toHaveAttribute("value", String(position));
        await page.locator(".assessment .options button").first().click();
        clicks++;
      }
      if (topics === 80) {
        await expect(page.getByRole("heading", { name: "Результат диагностики" })).toBeVisible();
        const passed = await page.locator(".review-round").getByText("Подтверждена диагностикой", { exact: true }).count();
        results.push(`Профиль ${seed}: ${passed}/80`);
        expect(passed).toBeLessThanOrEqual(8);
      } else {
        await expect(progress).toHaveAttribute("value", String(budget));
        results.push(`Профиль ${seed}: ${budget} ответов в незавершённой попытке`);
      }
    } finally {
      await context.close();
    }
  }
  expect(clicks).toBe(500);
  await info.attach("Результаты перебора", { body: results.join("\n"), contentType: "text/plain" });
  console.log(results.join(" | "));
});

test("После показа ключа исчерпанный экзамен нельзя повторить", async ({ page }) => {
  const lesson = lessons.find(({ id }) => id === "scope")!;
  const pool = examPool(lesson);
  const start = Date.now();
  await page.clock.setFixedTime(start);
  await page.addInitScript(() => {
    Math.random = () => 0.999;
    localStorage.setItem("cyberrank.profile.v1", JSON.stringify({ version: 1, name: "Проверка", completed: [] }));
  });
  await page.goto("/#scope");
  await page.getByRole("button", { name: "Перейти к практике" }).click();
  await page.getByRole("button", { name: lesson.answers[lesson.correct], exact: true }).click();
  const result = page.getByRole("heading", { name: "Попытка не зачтена" });
  const seen = new Set<string>();
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await page.getByRole("button", { name: "Начать новую попытку" }).click();
    for (let round = 1; round <= 2; round++) {
      await expect(page.getByText(new RegExp(`Задание ${round} из 2`))).toBeVisible();
      await expect(page.locator(".study-feedback")).toHaveCount(0);
      const prompt = await page.locator(".lesson-reader h2").textContent();
      const question = pool.find(({ prompt: value }) => value === prompt)!;
      expect(seen.has(question.id)).toBe(false);
      seen.add(question.id);
      const wrong = question.options.find(({ id }) => id !== question.correct)!;
      await page.getByRole("button", { name: wrong.text, exact: true }).click();
    }
    await expect(result).toBeVisible();
    await expect(page.locator(".study-feedback")).toHaveCount(2);
  }
  await expect(result).toBeVisible();
  await expect(page.locator(".study-feedback")).toHaveCount(2);
  await expect(page.getByRole("status")).toContainText("Банк вопросов исчерпан");
  await page.clock.setFixedTime(start + 24 * 60 * 60 * 1000);
  await page.reload();
  await expect(result).toBeVisible();
  await expect(page.getByRole("button", { name: "Начать новую попытку" })).toHaveCount(0);
});

test("Первый вариант экзамена проверен на всех 80 темах", async ({ page }, info) => {
  test.setTimeout(240000);
  await page.addInitScript((completed) => {
    let rng = 16843009;
    Math.random = () => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      return rng / 4294967296;
    };
    localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
      version: 1, name: "Перебор", completed, placement: completed,
    }));
  }, lessons.map(({ id }) => id));
  const passes: string[] = [];
  for (const lesson of lessons) {
    await page.goto("/#" + lesson.id);
    await page.getByRole("button", { name: "Перейти к практике" }).click();
    await page.getByRole("button", { name: lesson.answers[lesson.correct], exact: true }).click();
    for (let round = 1; round <= 2; round++) {
      await expect(page.getByText(new RegExp(`Задание ${round} из 2`))).toBeVisible();
      const options = page.locator(".lesson-reader .options button");
      if (await options.count()) await options.first().click();
      else {
        await page.locator(".lesson-reader input[name=answer]").fill("NOANSWER");
        await page.getByRole("button", { name: "Сохранить ответ" }).click();
      }
    }
    const pass = page.getByText("Экзамен завершён", { exact: true });
    const fail = page.getByRole("heading", { name: "Попытка не зачтена" });
    await expect(pass.or(fail)).toBeVisible();
    if (await pass.isVisible()) passes.push(lesson.id);
  }
  const summary = `${passes.length}/${lessons.length}: ${passes.join(", ")}`;
  await info.attach("Экзамены первым вариантом", { body: summary, contentType: "text/plain" });
  console.log(summary);
  expect(passes.length).toBeLessThanOrEqual(lessons.length * 0.1);
});

test("Повторение предлагает сначала сформулировать ответ", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
    version: 1, name: "Проверка", completed: ["dns"], reviews: { dns: { due: 0, attempts: 0, streak: 0 } },
  })));
  await page.goto("/#challenges");
  const [prompt, options, correct] = cards.dns[0];
  await expect(page.getByText(prompt, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: options[correct], exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Показать варианты после прогноза" }).press("Enter");
  await page.getByRole("button", { name: options[correct], exact: true }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Верно.");
  await page.reload();
  await expect(page.getByText(/Следующая проверка/)).toBeVisible();
});

test("Экран диагностики на мобильном и десктопе", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
    version: 1, name: "Проверка", completed: [],
  })));
  await page.goto("/#exams");
  await page.getByRole("button", { name: "Проверить только: Как работает DNS" }).press("Enter");
  await expect(page.getByText(/Вопрос 1 из 3/)).toBeVisible();
  for (const width of [390, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`diagnostic-question-${width}.png`) });
  }
  for (let position = 1; position <= 3; position++) {
    await expect(page.getByText(new RegExp(`Вопрос ${position} из 3`))).toBeVisible();
    await page.getByRole("button", { name: "Пока не знаю" }).click();
  }
  await expect(page.getByRole("heading", { name: "Результат диагностики" })).toBeVisible();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`diagnostic-result-${width}.png`) });
  }
});
