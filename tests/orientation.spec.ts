import { expect, test } from "@playwright/test";
import { answerOrientation, beginOrientation, orientationBank } from "../src/orientation";

test("Гость видит приглашение, может пропустить тест и вернуться из настроек", async ({ page }, info) => {
  await page.goto("/#home");
  const invite = page.getByRole("region", { name: "Узнаем, с чего начать" });
  await expect(invite).toBeVisible();
  for (const [width, height] of [[360, 800], [390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await invite.screenshot({ path: info.outputPath(`orientation-invite-${width}.png`) });
  }
  await invite.getByRole("button", { name: "Начать с нуля" }).press("Enter");
  await expect(invite).toHaveCount(0);
  await page.reload();
  await expect(invite).toHaveCount(0);
  await page.goto("/#settings");
  await page.getByRole("link", { name: "Входной тест" }).click();
  await page.getByRole("button", { name: "Пройти тест" }).click();
  await expect(page.getByText("Вопрос 1 из 40")).toBeVisible();
});

test("Входной тест продолжает сохранённый вопрос и отклоняет ответ из устаревшей вкладки", async ({ page, context }, info) => {
  await page.goto("/#orientation");
  await page.getByRole("button", { name: "Пройти тест" }).press("Enter");
  await expect(page.getByRole("progressbar", { name: "Ход входного теста" })).toHaveAttribute("value", "0");
  const firstQuestion = await page.locator(".orientation h2").textContent();
  await page.reload();
  await expect(page.locator(".orientation h2")).toHaveText(firstQuestion!);
  const stale = await context.newPage();
  await stale.addInitScript(() => window.addEventListener("storage", (event) => event.stopImmediatePropagation()));
  await stale.goto("/#orientation");
  await expect(stale.getByText("Вопрос 1 из 40")).toBeVisible();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(page.getByText("Вопрос 2 из 40")).toBeVisible();
  await stale.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(stale.getByText("Вопрос 2 из 40")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Вопрос 2 из 40")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ваш результат" })).toHaveCount(0);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`orientation-question-${width}.png`) });
  }
  await stale.close();
});

test("Первый вариант выбора не даёт уверенного результата в восьми запусках", async ({ browser }, info) => {
  test.setTimeout(240000);
  const attempt = async (seed: number) => {
    const context = await browser.newContext();
    try {
      await context.addInitScript((initial) => {
        const sampled = initial;
        const original = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (function (array) {
          if (array instanceof Uint32Array && array.length === 1) {
            array[0] = sampled;
            return array;
          }
          return original(array);
        }) as typeof crypto.getRandomValues;
      }, seed);
      const page = await context.newPage();
      await page.goto("/#orientation");
      await page.getByRole("button", { name: "Пройти тест" }).click();
      let typed = 0;
      for (let index = 0; index < 40; index++) {
        await expect(page.getByRole("progressbar", { name: "Ход входного теста" })).toHaveAttribute("value", String(index));
        const options = page.locator(".orientation .options button");
        if (await options.count()) await options.first().click();
        else {
          typed++;
          await page.getByRole("button", { name: "Пока не знаю" }).click();
        }
      }
      await expect(page.getByRole("heading", { name: "Ваш результат" })).toBeVisible();
      await expect(page.locator(".orientation-report li")).toHaveCount(8);
      await expect(page.getByText(/^Уверенно/)).toHaveCount(0);
      expect(typed).toBe(16);
      await page.reload();
      await expect(page.getByRole("heading", { name: "Ваш результат" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Пройти ещё раз" })).toHaveCount(0);
      if (seed === 1) for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await page.screenshot({ path: info.outputPath(`orientation-result-${width}.png`), fullPage: true });
      }
    } finally { await context.close(); }
  };
  for (const group of [[1, 2, 3, 4], [5, 6, 7, 8]]) await Promise.all(group.map(attempt));
});

test("Уверенный результат помечает тему на карте без зачёта", async ({ page }) => {
  const now = Date.now();
  let state = beginOrientation(undefined, now, 12, "completed")!;
  for (let cursor = 0; cursor < 40; cursor++) {
    const question = orientationBank.find(({ id }) => id === state.run!.questions[cursor])!;
    const result = question.kind === "entry" ? question.expected : question.correct;
    state = answerOrientation(state, "completed", cursor, result, now)!;
  }
  await page.addInitScript((orientation) => localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
    version: 1, name: "", completed: [], orientation,
  })), state);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/#orientation");
  await expect(page.getByText(/^Уверенно/)).toHaveCount(8);
  await page.getByRole("link", { name: "Открыть карту навыков" }).click();
  const cidr = page.locator('.react-flow__node[data-id="cidr"]');
  await expect(cidr).toHaveAttribute("aria-label", /Пропущено по тесту/);
  await cidr.focus();
  await cidr.press("Enter");
  const optional = page.locator(".inspector").getByText("Пропущено по тесту");
  await expect(optional).toBeVisible();
  await page.getByText("Прочитать учебный пример").press("Enter");
  await expect(page.locator(".inspector details")).toHaveAttribute("open", "");
});
