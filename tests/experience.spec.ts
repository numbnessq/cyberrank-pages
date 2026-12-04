import { expect, test } from "@playwright/test";

test("На мобильной карте видны ветки, практикум сохраняет заметку и экспортирует Markdown", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#tree");
  const directions = page.getByRole("region", { name: "Дополнительные направления" });
  await expect(directions.getByRole("region")).toHaveCount(4);
  const branch = directions.getByRole("region", { name: "Криптография" });
  await expect(branch.getByRole("listitem")).toHaveCount(8);
  await branch.getByRole("link", { name: "Байты в карточке" }).press("Enter");
  await page.getByRole("textbox", { name: "Ответ" }).fill("AC");
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(page.getByRole("heading", { name: "Что произошло" })).toBeVisible();
  await page.getByRole("textbox", { name: "Личная заметка" }).fill("Сверил два байта.");
  await page.getByRole("button", { name: "Сохранить заметку" }).click();
  await expect(page.getByText("Заметка сохранена.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Личная заметка" })).toHaveValue("Сверил два байта.");
  await page.screenshot({ path: info.outputPath("practice-mobile.png"), fullPage: true });
  await page.goto("/#character");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспорт в Markdown" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("cyberrank-writeups.md");
  const chunks = [];
  for await (const chunk of (await file.createReadStream())!) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString()).toContain("> Сверил два байта.");
});

test("После первой победы короткий тест можно пропустить до настроек", async ({ page }) => {
  await page.goto("/#first-win");
  await page.getByRole("textbox", { name: "Ответ" }).fill("FLAG{BRONZE}");
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await page.getByRole("link", { name: "Подобрать уровень за 2–3 минуты" }).press("Enter");
  await expect(page.getByText("Вопрос 1 из 10", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await page.reload();
  await expect(page.getByText("Вопрос 2 из 10", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(page).toHaveURL(/#tree$/);
  await page.goto("/#settings");
  await page.getByRole("link", { name: "Короткий тест уровня" }).click();
  await expect(page.getByText("Вопрос 2 из 10", { exact: true })).toBeVisible();
});

test("Карточка ошибки остаётся в очереди после перезагрузки и возвращается через три дня", async ({ page }) => {
  const now = new Date(2026, 11, 4, 12);
  const day = 86400000;
  await page.clock.setFixedTime(now);
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
    version: 1, name: "Кедр", completed: ["dns"],
    reviews: { dns: { due: 0, attempts: 1, streak: 0, repair: [{ question: "review:0", step: 0, due: 0, attempts: 1 }] } },
  })));
  await page.goto("/#challenges");
  await expect(page.getByText("Карточек: 1 · около 1 мин.")).toBeVisible();
  await page.reload();
  await expect(page.locator(".review-round")).toHaveCount(1);
  await page.locator(".review-round .options button").first().click();
  await expect(page.getByText("На сегодня карточек нет.")).toBeVisible();
  await page.clock.setFixedTime(new Date(now.getTime() + 3 * day));
  await page.reload();
  await expect(page.getByText("Карточек: 1 · около 1 мин.")).toBeVisible();
  await expect(page.getByText(/повтор через 3 дн/)).toBeVisible();
});

test("Термин доступен с клавиатуры, новая карточка не раскрывает позывной", async ({ page, context }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
    version: 1, name: "ПриватныйПозывной", completed: ["dns"],
  })));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#knowledge/elective-crypto-codec");
  const term = page.getByRole("button", { name: "Base64", exact: true }).first();
  await term.press("Enter");
  await expect(page.getByRole("tooltip")).toContainText("Представление двоичных данных");
  await term.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.goto("/#achievements");
  const card = page.getByRole("article", { name: "Анонимная карточка достижения" });
  await expect(card).toContainText("Освоенные навыки");
  await expect(card).not.toContainText("ПриватныйПозывной");
  for (const [width, height] of [[390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await card.screenshot({ path: info.outputPath("achievement-" + width + ".png") });
  }
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать карточку PNG" }).click();
  expect((await download).suggestedFilename()).toBe("cyberrank-achievement.png");
  await page.getByRole("button", { name: "Скопировать ссылку на сайт" }).click();
  await expect(page.getByText("Ссылка скопирована.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://numbnessq.github.io/cyberrank-pages/");
});

test("Комната контроля доступа даёт обратную связь, перенос на новые данные и сохраняет вывод", async ({ page }, info) => {
  await page.goto("/#academy");
  await page.getByRole("button", { name: "Пентест и CTF" }).click();
  await page.getByRole("link", { name: "Комната 1. Чей это объект?" }).press("Enter");
  const cases = page.getByRole("group", { name: "Объекты учебного каталога" });
  const rows = cases.getByRole("combobox");
  const check = page.getByRole("button", { name: "Проверить случаи" });
  const initialIds = await cases.locator("code").allTextContents();
  for (const row of await rows.all()) await row.selectOption("403");
  await check.press("Enter");
  await expect(page.getByRole("status")).toContainText("Не совпало проверок: 3 из 3");
  await expect(rows.first()).toHaveValue("403");
  await page.getByRole("button", { name: /Подсказка/ }).click();
  await expect(page.getByText(/Роль у сотрудников одна/)).toBeVisible();
  for (const [width, height] of [[390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("access-room-" + width + ".png"), fullPage: true });
  }
  const solve = async (owner: string) => {
    for (const row of await rows.all()) {
      const label = await row.locator("..").locator("span").textContent();
      await row.selectOption(label?.endsWith(owner) ? "200" : "404");
    }
    await check.click();
  };
  await solve("Ира");
  await expect(page.getByRole("heading", { name: "Почему проверка сработала" })).toBeVisible();
  await page.getByRole("button", { name: "Перейти к финалу" }).click();
  expect((await cases.locator("code").allTextContents()).some((id) => initialIds.includes(id))).toBe(false);
  await solve("Лина");
  await expect(page.getByRole("heading", { name: "Комната пройдена" })).toBeVisible();
  for (const field of await page.getByRole("textbox").all()) await field.fill("Сравнил разрешённый запрос и отказ.");
  await page.getByRole("button", { name: "Сохранить вывод" }).click();
  await expect(page.getByText("Вывод сохранён.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Комната пройдена" })).toBeVisible();
  await page.getByText("Последний сохранённый вывод").click();
  await expect(page.getByText(/Доказательство: Сравнил/)).toBeVisible();
});

test("На главной открывается каталог комнат, а зачёт темы возвращает в её комнату", async ({ page }, info) => {
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.goto("/#home");
  await page.getByRole("link", { name: "Открыть учебные комнаты" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Учебные комнаты" })).toBeVisible();
  const foundation = page.getByRole("region", { name: "Фундамент" });
  await foundation.getByRole("link", { name: /Сети и передача данных/ }).press("Enter");
  const stages = page.getByRole("navigation", { name: "Этапы комнаты" });
  await expect(stages.getByRole("link")).toHaveCount(4);
  await expect(stages.getByRole("link", { name: "Теория" })).toHaveAttribute("aria-current", "page");
  for (const [width, height] of [[390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path: info.outputPath("course-room-" + width + ".png"), fullPage: true});
  }
  await page.getByRole("link", { name: "Как работает DNS" }).click();
  await expect(page.getByRole("heading", { name: "Как работает DNS", exact: true })).toBeVisible();
  await stages.getByRole("link", { name: "Практика" }).click();
  await page.getByRole("button", { name: "Как работает DNS" }).click();
  await page.getByRole("button", { name: "192.0.2.48", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Верно.");
  await page.getByRole("link", { name: "В комнату · Сети и передача данных" }).click();
  await stages.getByRole("link", { name: "Лаборатории" }).click();
  await page.getByRole("link", { name: "Составить план подсети IPv4" }).click();
  await expect(page.getByRole("heading", { name: "Спланировать адреса для сегмента" })).toBeVisible();
  await page.getByRole("link", { name: "К лабораториям комнаты" }).click();
  await stages.getByRole("link", { name: "Экзамен" }).click();
  await expect(page.getByRole("button", { name: "Установление TCP-соединения" })).toBeEnabled();
  await page.getByRole("button", { name: "Как работает DNS" }).click();
  await page.getByLabel("Позывной").fill("Атлас комнат");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.getByRole("button", { name: "Начать экзамен" }).click();
  await page.getByRole("button", { name: "Для имени получен IPv4-адрес" }).click();
  await page.getByRole("textbox", { name: "Код ответа DNS" }).fill("NXDOMAIN");
  await page.getByRole("button", { name: "Сохранить ответ" }).click();
  await page.getByRole("link", { name: "К экзаменам комнаты" }).click();
  await expect(page.locator(".room-header-count")).toContainText("1/5");
  await page.reload();
  await expect(page.locator(".room-header-count")).toContainText("1/5");
});
