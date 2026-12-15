import { test, expect } from "@playwright/test";
import { lessons } from "../src/course";

for (const [id, label, answer] of [
  ["linux", "Абсолютный путь", "/srv/logs/today.log"],
  ["def-detection", "Recall в процентах", "75"],
  ["owasp-a08", "ID файла", "P32"],
  ["dev-trust-ci", "ID публикации", "B42"],
] as const) {
  test("Независимый практический зачёт · " + id, async ({ page }, info) => {
    const lesson = lessons.find((item) => item.id === id)!;
    await page.addInitScript((requires) => {
      Math.random = () => 0.999;
      const completed = requires ? [requires] : [];
      localStorage.setItem("cyberrank.profile.v1", JSON.stringify({ version: 1, name: "Атлас", completed, placement: completed }));
    }, lesson.requires);
    await page.goto("/#" + id);
    await expect(page.getByRole("heading", { name: "Разбор перед самостоятельной проверкой" })).toBeVisible();
    await page.getByRole("button", { name: "Перейти к практике" }).click();
    await page.getByRole("button", { name: lesson.answers[lesson.correct], exact: true }).click();
    await page.getByRole("button", { name: lesson.choices[lesson.key], exact: true }).click();
    const field = page.getByRole("textbox", { name: label });
    await expect(field).toBeVisible();
    await expect(page.getByText("+50 XP", { exact: true })).toHaveCount(0);
    if (id === "linux") {
      for (const [width, height] of [[390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ reducedMotion: "reduce" });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await page.screenshot({ path: info.outputPath("practical-" + width + ".png"), fullPage: true });
      }
    }
    await field.fill(answer);
    await field.press("Enter");
    await expect(page.getByText("+50 XP", { exact: true })).toBeVisible();
    await page.goto("/#character");
    const results = page.getByText("Учебные результаты", { exact: true });
    await results.press("Enter");
    await expect(results.locator("..").getByRole("definition").nth(1)).toHaveText("1");
  });
}

test("Личный CTF сохраняет таймер и баллы, ограничивает повторы и открывает разбор после финиша", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Атлас", completed: [] })));
  await page.clock.install();
  await page.goto("/#ctf");
  await expect(page.getByRole("heading", { name: "Личный CTF · тренировка" })).toBeVisible();
  await expect(page.getByText(/Баллы записываются в личный профиль для самопроверки/)).toBeVisible();
  await page.getByRole("button", { name: "Начать набор" }).click();
  await expect(page.getByRole("navigation", { name: "Задачи набора" }).getByRole("button")).toHaveCount(6);
  await expect(page.getByRole("button", { name: "Пауза" })).toHaveCount(0);
  const report = page.getByRole("textbox", { name: "Отчёт проверки" });
  const verify = page.getByRole("button", { name: "Проверить отчёт" });
  const reference = page.getByRole("button", { name: "Скачать reference.py" });
  await expect(reference).toHaveCount(0);
  const execution = "a".repeat(32);
  await report.fill(JSON.stringify({version: 1, task: "auth-ids", challenge: "0".repeat(32), execution, checked: 6}));
  await verify.click();
  await expect(page.getByText("Отчёт относится к другой задаче или попытке.")).toBeVisible();
  await expect(verify).toBeDisabled();
  await page.getByRole("button", { name: "Открыть подсказку" }).click();
  await expect(page.getByText(/Открыто подсказок 1 из 3/)).toBeVisible();
  await page.clock.runFor(8500);
  const command = await page.locator(".ctf-task pre").textContent();
  const challenge = command?.match(/--challenge ([a-f0-9]{32})/)?.[1];
  expect(challenge).toBeTruthy();
  await report.fill(JSON.stringify({version: 1, task: "auth-ids", challenge, execution, checked: 6}));
  await verify.press("Enter");
  await expect(page.getByText(/1 \/ 6 · 75 баллов/)).toBeVisible();
  await expect(reference).toBeVisible();
  const download = page.waitForEvent("download");
  await reference.click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("reference.py");
  const chunks = [];
  for await (const chunk of (await file.createReadStream())!) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString()).toContain("def auth_ids(data):");
  expect(Buffer.concat(chunks).toString()).not.toContain("def timeline(data):");
  await page.getByText("Мой разбор задачи", { exact: true }).click();
  await page.getByLabel("Гипотеза").fill("В журнале есть повторная запись одного отказа.");
  await page.getByRole("button", { name: "Сохранить разбор" }).click();
  await expect(page.getByText("Разбор сохранён.")).toBeVisible();
  await page.reload();
  await expect(page.getByText(/1 \/ 6 · 75 баллов/)).toBeVisible();
  await page.getByText("Мой разбор задачи", { exact: true }).click();
  await expect(page.getByLabel("Гипотеза")).toHaveValue("В журнале есть повторная запись одного отказа.");
  await page.getByText("Мой разбор задачи", { exact: true }).click();
  for (const [width, height] of [[360, 800], [390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("ctf-" + width + ".png"), fullPage: true });
  }
  await expect(page.getByRole("button", { name: "Открыть разборы" })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Задачи набора" }).getByRole("button").nth(1).click();
  await expect(reference).toHaveCount(0);
  await page.getByRole("button", { name: "Отказаться от задачи" }).click();
  await page.getByRole("button", { name: "Подтвердить отказ" }).click();
  await expect(reference).toBeVisible();
  await expect(report).toHaveCount(0);
  await expect(page.getByText(/1 \/ 6 · 75 баллов/)).toBeVisible();
  await page.getByRole("button", { name: "Завершить набор" }).click();
  await page.getByRole("button", { name: "Открыть разборы" }).click();
  await expect(page.getByRole("heading", { name: "Разбор" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("ctf-result.png"), fullPage: true });
  expect(errors).toEqual([]);
});

test("Ошибка на зачёте сохраняется при перезагрузке и во второй вкладке", async ({ page, context }) => {
  await context.addInitScript(() => { Math.random = () => 0.999; });
  await page.addInitScript(() => localStorage.setItem(
    "cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Атлас", completed: [] }),
  ));
  await page.goto("/#dns");
  await page.getByRole("button", { name: "Перейти к практике" }).click();
  await page.getByRole("button", { name: "192.0.2.48", exact: true }).click();
  await expect(page.getByText("Открыть объяснение и схему", { exact: true })).toHaveCount(0);
  const second = await context.newPage();
  try {
    await second.goto("/#dns");
    const exam = page.getByRole("heading", { name: /страница не открылась/ });
    await expect(exam).toBeVisible();
    await expect(second.getByRole("heading", { name: /страница не открылась/ })).toBeVisible();
    await page.getByRole("button", { name: "Для имени открыт TCP-сеанс" }).click();
    await expect(second.getByRole("textbox", { name: "Код ответа DNS" })).toBeVisible();
    await expect(second.getByText("Попытка не зачтена", { exact: true })).toHaveCount(0);
    await page.reload();
    await page.getByRole("textbox", { name: "Код ответа DNS" }).fill("NXDOMAIN");
    await page.getByRole("button", { name: "Сохранить ответ" }).click();
    await expect(page.getByRole("heading", { name: "Попытка не зачтена" })).toBeVisible();
    await expect(second.getByRole("heading", { name: "Попытка не зачтена" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Попытка не зачтена" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Для имени получен IPv4-адрес" })).toHaveCount(0);
  } finally {
    await second.close();
  }
});
test("Профиль → разбор DNS → практика → экзамен → сохранение", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.goto("/#home");
  await page.getByRole("button", { name: "Начать занятие" }).click();
  await page.getByLabel("Позывной").fill("Атлас");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await page.getByRole("button", { name: "Перейти к практике" }).click();
  await page.getByRole("button", { name: "192.0.2.12", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("В записи A");
  await page.getByRole("button", { name: "192.0.2.48" }).click();
  await page
    .getByRole("button", { name: "Для имени получен IPv4-адрес" })
    .click();
  await expect(page.getByText("+50 XP", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Код ответа DNS" })).toBeVisible();
  const initialViewport = page.viewportSize()!;
  for (const [width, height] of [[360, 800], [390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("dns-exam-" + width + ".png"), fullPage: true });
  }
  await page.setViewportSize(initialViewport);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("textbox", { name: "Код ответа DNS" }).fill("nxdomain");
  await page.getByRole("button", { name: "Сохранить ответ" }).press("Enter");
  await expect(page.getByText("+50 XP", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Разбор ответов" }),
  ).toBeVisible();
  await page.getByRole("link", { name: /В центр подготовки/ }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Атлас" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Установление TCP-соединения" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Дерево навыков" }).click();
  await page.getByLabel("Поиск", { exact: true }).fill("HTTP");
  await page
    .locator(".atlas-results button")
    .filter({ hasText: "Чтение HTTP" })
    .click();
  await expect(
    page.getByRole("button", { name: "Занятие закрыто" }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});
for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
  [390, 844],
])
  test("Экран " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#home");
    await expect(page.getByAltText("Белая маска кицунэ")).toBeVisible();
    await page.screenshot({
      path: info.outputPath("dashboard.png"),
      fullPage: true,
    });
    for (const section of ["tree", "character"]) {
      await page.goto("/#" + section);
      if (section === "tree") {
        await expect(page.locator(".react-flow__edge").first()).toBeVisible();
        await expect(page.locator(".atlas-canvas")).toBeVisible();
        await page.waitForTimeout(450);
      }
      await page.screenshot({
        path: info.outputPath(section + ".png"),
        fullPage: true,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });

test("Предпросмотр рамок и экспорт заработанной карты", async ({ page }, info) => {
  await page.goto("/#character");
  const mask = page.getByRole("img", { name: "Белая маска кицунэ" });
  await expect(mask).toBeVisible();
  await expect(mask).toHaveJSProperty("naturalWidth", 660);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await page.getByRole("article", { name: "Коллекционная карточка" }).screenshot({ path: info.outputPath(`kitsune-card-${width}.png`) });
  }
  await page.getByLabel("Предпросмотр рамки").selectOption("Diamond");
  await expect(
    page.getByRole("button", { name: "Экспорт PNG" }),
  ).toBeDisabled();
  await page.getByLabel("Предпросмотр рамки").selectOption("Bronze");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспорт PNG" }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("CyberRank-Bronze.png");
  const stream = await file.createReadStream();
  const chunks = [];
  for await (const chunk of stream!) chunks.push(chunk);
  const data = Buffer.concat(chunks);
  expect(data.subarray(1, 4).toString()).toBe("PNG");
  expect(data.readUInt32BE(16)).toBeGreaterThan(400);
});

test("Разбор OVR на пяти ширинах и доступ с клавиатуры", async ({ page }, info) => {
  await page.goto("/#character");
  const summary = page.getByText("Как считается OVR", { exact: true });
  await summary.focus();
  await summary.press("Enter");
  await expect(page.getByText("Знания · вес 55%")).toBeVisible();
  await expect(page.getByText(/Порог 49 OVR/)).toContainText("практикумов — 5");
  await expect(page.getByText(/Порог 49 OVR/)).toContainText("повторениями — 8");
  for (const [width, height] of [[360, 800], [390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("ovr-" + width + ".png"), fullPage: true });
  }
});
test("Независимый старт TCP, ветка Пентест и мобильная навигация", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#tree");
  await page.getByLabel("Направление").selectOption("OFF");
  await expect(page.locator(".inspector h2")).toHaveText("Пентест");
  await page.getByLabel("Направление").selectOption("NET");
  await page.getByLabel("Поиск", { exact: true }).fill("TCP");
  await page.getByLabel("Поиск", { exact: true }).press("Enter");
  await expect(page.locator(".inspector .signal")).toHaveText("Доступно");
  await page.getByRole("button", { name: "Меню", exact: true }).click();
  await page.getByRole("link", { name: "Специализации" }).click();
  await expect(
    page.getByRole("heading", { name: "Специализации", exact: true }),
  ).toBeVisible();
});

for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 720], [390, 844]]) {
  test(`Разбор DNS на экране ${width}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#home");
    await page.getByRole("button", { name: "Начать занятие" }).click();
    await page.getByLabel("Позывной").fill("Атлас");
    await page.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByRole("heading", { name: "Как это работает" })).toBeVisible();
    await expect(page.locator("figure")).toContainText("Резолвер");
    await expect(page.locator("figure li")).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("dns-lesson.png"), fullPage: true });
    const practice = page.getByRole("button", { name: "Перейти к практике" });
    await practice.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: /Какой адрес получил/ })).toBeFocused();
    await page.getByText("Открыть объяснение и схему", { exact: true }).click();
    await expect(page.getByRole("heading", { name: "Разбор на примере" })).toBeVisible();
  });
}

test("Сетевая тема CIDR объясняет расчёт до проверки на новом адресе", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.addInitScript(() => localStorage.setItem(
    "cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Атлас", completed: ["dns"] }),
  ));
  await page.goto("/#cidr");
  await expect(page.getByRole("heading", { name: "IPv4 и границы подсети" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Четыре блока адресов" })).toContainText("Здесь .77");
  await page.getByRole("button", { name: "Перейти к практике" }).click();
  await page.getByRole("button", { name: "198.51.100.128/26", exact: true }).click();
  await expect(page.getByRole("heading", { name: /203.0.113.207\/26/ })).toBeFocused();
  await page.getByRole("button", { name: "203.0.113.210", exact: true }).click();
  await page.getByRole("textbox", { name: "Адрес сети с префиксом" }).fill("203.0.113.64/27");
  await page.getByRole("button", { name: "Сохранить ответ" }).click();
  await expect(page.getByText("+50 XP", { exact: true })).toBeVisible();
});

test("HTTP даёт скачиваемый стенд и отдельную задачу на корреляцию", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.999;
    localStorage.setItem("cyberrank.profile.v1", JSON.stringify({ version: 1, name: "Атлас", completed: ["tcp"] }));
  });
  await page.goto("/#http");
  const lab = page.getByRole("link", { name: "Скачать учебный HTTP-сервер" });
  const url = new URL((await lab.getAttribute("href"))!, page.url());
  expect((await page.request.get(url.href)).ok()).toBe(true);
  await page.getByRole("button", { name: "Перейти к практике" }).click();
  await page.getByRole("button", { name: "/cover.png", exact: true }).click();
  await page.getByRole("button", { name: "Обмен между прокси и вышестоящим сервером" }).click();
  await expect(page.getByText("+50 XP", { exact: true })).toHaveCount(0);
  await page.getByRole("textbox", { name: "Идентификатор запроса" }).fill("r28");
  await page.getByRole("button", { name: "Сохранить ответ" }).click();
  await expect(page.getByText("+50 XP", { exact: true })).toBeVisible();
});

test("Маршрут пентеста и три практикума с самостоятельным вводом", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem(
    "cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Атлас", completed: [] }),
  ));
  await page.goto("/#academy");
  await page.getByRole("button", { name: "Пентест и CTF" }).click();
  await expect(page.locator(".course-list button")).toHaveCount(17);
  await page.getByRole("link", { name: "лаборатории", exact: true }).click();

  await page.getByRole("button", { name: "Права Linux" }).click();
  const terminal = page.getByRole("textbox", { name: "Команда терминала" });
  await terminal.fill("ls -l incident.log");
  await terminal.press("Enter");
  await expect(page.locator(".practice-console pre")).toContainText("-rw-rw-rw-");
  await page.getByRole("button", { name: "Проверить результат" }).click();
  await expect(page.getByRole("status")).toContainText("Проверьте все три тройки");
  await terminal.fill("chmod 640 incident.log");
  await terminal.press("Enter");
  await page.getByRole("button", { name: "Проверить результат" }).click();
  await expect(page.getByText("Практикум зачтён · Права Linux")).toBeVisible();

  await page.getByRole("button", { name: "Подсеть IPv4" }).click();
  for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 720], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.getByRole("heading", { name: "Спланировать адреса для сегмента" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("subnet-" + width + ".png"), fullPage: true });
  }
  await page.getByRole("textbox", { name: "Сеть с префиксом" }).fill("198.51.100.128/27");
  await page.getByRole("textbox", { name: "Первый адрес узла" }).fill("198.51.100.129");
  await page.getByRole("textbox", { name: "Последний адрес узла" }).fill("198.51.100.158");
  const broadcast = page.getByRole("textbox", { name: "Широковещательный адрес" });
  await broadcast.fill("198.51.100.160");
  await broadcast.press("Enter");
  await expect(broadcast).toHaveAttribute("aria-invalid", "true");
  await broadcast.fill("198.51.100.159");
  await broadcast.press("Enter");
  await expect(page.getByText("Практикум зачтён", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Трассировка HTTP" }).click();
  await page.getByRole("textbox", { name: "Идентификатор запроса" }).fill("R12");
  await page.getByRole("textbox", { name: "Код ответа браузеру" }).fill("502");
  await page.getByRole("textbox", { name: "Вышестоящий узел" }).fill("pdf-worker");
  await page.getByRole("button", { name: "Проверить ответы" }).click();
  await expect(page.getByRole("status")).toContainText("подключении к pdf-worker");
  await page.reload();
  await page.getByRole("button", { name: "Трассировка HTTP ✓" }).click();
  await expect(page.getByText("Практикум зачтён", { exact: true })).toBeVisible();
});

test("Локальная практика: каталог, подсказки и файлы доступны с клавиатуры", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#local-practice");
  await expect(page.getByRole("heading", { name: "Локальные задания на Python" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("22");
  await page.getByLabel("Категория").selectOption("Составные сценарии");
  await expect(page.getByRole("status")).toContainText("4");
  await page.getByText("Сверить маршрут HTTP-доставки", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Скачать шаблон разбора" })).toHaveAttribute("href", /\/labs\/README\.md$/);
  await page.getByLabel("Категория").selectOption("Linux");
  await expect(page.getByRole("status")).toContainText("3");
  await page.getByLabel("Сложность").selectOption("Начальный");
  await expect(page.getByRole("status")).toContainText("2");
  const item = page.getByText("Найти лишнее право на запись", { exact: true });
  await item.locator("..").focus();
  await page.keyboard.press("Enter");
  const hint = item.locator("xpath=../..").getByText("Подсказка 1", { exact: true });
  await hint.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Разделите каждую строку по первому пробельному разделителю.")).toBeVisible();
  for (const link of await page.getByRole("list", { name: "Стартовые файлы Python" }).getByRole("link").all()) {
    const url = new URL((await link.getAttribute("href"))!, page.url());
    expect((await page.request.get(url.href)).ok()).toBe(true);
  }
  for (const [width, height] of [[360, 800], [390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("local-practice-" + width + ".png"), fullPage: true });
  }
  expect(errors).toEqual([]);
});

test("Ревью политики, регрессия, Python и расширенный урок", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem(
    "cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Атлас", completed: [] }),
  ));
  await page.goto("/#labs");
  await page.getByRole("button", { name: "Ревью прав документа" }).click();
  await page.getByRole("button", { name: "Запустить исходные проверки" }).click();
  await expect(page.getByRole("list", { name: "Исходные сценарии" })).toContainText("A2");
  await expect(page.getByText(/Ожидалось:/)).toHaveCount(0);
  const ids = page.getByRole("textbox", { name: "Идентификаторы всех нарушенных проверок" });
  await ids.fill("A2");
  await ids.press("Enter");
  await expect(page.getByRole("status")).toContainText("все несовпадения");
  await ids.fill("A2, A5");
  await ids.press("Enter");
  await page.getByRole("radio", { name: "Оставить чтение только владельцу" }).check();
  await page.getByRole("button", { name: "Прогнать регрессию" }).click();
  await expect(page.getByRole("list", { name: "Результаты проверок" })).toContainText("Расхождение");
  await page.getByRole("radio", { name: "Проверять владельца черновика" }).check();
  await page.getByRole("button", { name: "Прогнать регрессию" }).click();
  await expect(page.getByText("Практикум зачтён", { exact: true })).toBeVisible();
  for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 720], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath("review-" + width + ".png"), fullPage: true });
  }
  await page.getByRole("button", { name: "Ревью отказа публикации" }).click();
  await page.getByRole("button", { name: "Запустить исходные проверки" }).click();
  await page.getByRole("textbox", { name: "Идентификаторы всех нарушенных проверок" }).fill("B3");
  await page.getByRole("button", { name: "Подтвердить по журналу" }).click();
  await page.getByRole("radio", { name: "Публиковать только после явного разрешения" }).check();
  await page.getByRole("button", { name: "Прогнать регрессию" }).click();
  await expect(page.getByText("Практикум зачтён", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Python · журналы" }).click();
  const file = await page.getByRole("link", { name: "Шаблон Python" }).getAttribute("href");
  expect(file).toBeTruthy();
  expect((await page.request.get(new URL(file!, page.url()).href)).ok()).toBe(true);
  const report = page.getByRole("textbox", { name: "JSON-отчёт из терминала" });
  await report.fill('{"invalid_lines":2,"denied_total":3,"denied_by_user":{"lee":1,"ira":2}}');
  await report.press("Enter");
  await expect(page.getByText("Отчёт зачтён · код проверяется отдельно", { exact: true })).toBeVisible();

  await page.goto("/#knowledge");
  await page.getByLabel("Найти в материалах").fill("300 сотрудников");
  await page.locator(".reference-list summary").first().click();
  await expect(page.getByRole("heading", { name: "Типичные ошибки" })).toBeVisible();
});
