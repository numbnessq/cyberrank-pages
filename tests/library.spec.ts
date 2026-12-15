import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const file = "public/example-module.json";
test("Сброс прогресса подтверждается, сохраняет библиотеку и синхронизируется между вкладками", async ({ page, context }, info) => {
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Астра", completed: ["dns", "tcp", "http"] })));
  await page.goto("/#import");
  await page.getByLabel("Выбрать JSON").setInputFiles(file);
  await page.getByRole("button", { name: "Добавить занятия" }).click();
  await expect(page.getByRole("status")).toContainText("добавлены");
  const second = await context.newPage();
  await second.goto("/#academy");
  await second.getByRole("button", { name: "Все темы" }).click();
  const dns = second.getByRole("button", { name: /^NET Как работает DNS (Пройдено|Открыть)$/ });
  await expect(dns).toContainText("Пройдено");
  await page.goto("/#settings");
  const opener = page.getByRole("button", { name: "Сбросить прогресс", exact: true });
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Сбросить учебный прогресс?" });
  await expect(dialog.getByRole("button", { name: "Отмена" })).toBeFocused();
  for (const [width, height] of [[390, 844], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath("reset-" + width + ".png") });
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(dns).toContainText("Пройдено");
  await opener.click();
  await dialog.getByRole("button", { name: "Сбросить прогресс" }).click();
  await expect(page.getByRole("status")).toHaveText("Прогресс сброшен.");
  expect(await page.evaluate(() => localStorage.getItem("cyberrank.profile.v1"))).toBeNull();
  await expect(page.getByText("Локальный профиль · Астра")).toBeVisible();
  await expect(dns).toContainText("Открыть");
  await expect(second.getByRole("button", { name: /Сопоставление временных меток/ })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Локальный профиль · Астра")).toBeVisible();
  await page.goto("/#import");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать копию" }).click();
  const copy = JSON.parse(readFileSync((await (await downloading).path())!, "utf8"));
  expect(copy.profile).toEqual({ version: 1, name: "Астра", completed: [] });
  expect(copy.modules).toHaveLength(1);
  expect(copy).not.toHaveProperty("progressResetId");
});
test("Миграция, диагностика одной темы и пропуск ранее подтверждённого урока", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({ version: 1, name: "Север", completed: ["dns"] }),
    ),
  );
  await page.goto("/#exams");
  await expect(
    page.getByRole("button", { name: /Проверить только: Как работает DNS/ }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Проверить только: Чтение HTTP-ответа" })
    .click();
  await page
    .getByRole("button", { name: "GET /logo.svg", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Журналы прокси и вышестоящего сервера" })
    .click();
  const { placementBank } = await import("../src/placementSession");
  const { lessons } = await import("../src/course");
  const third = placementBank(lessons.find(({ id }) => id === "http")!)[2];
  await page.getByRole("button", { name: third.options.find(({ id }) => id === third.correct)!.text, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Результат диагностики" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Проверить только: Чтение HTTP-ответа" }),
  ).toHaveCount(0);
  await page.goto("/#academy");
  await page.getByRole("button", { name: "Все темы" }).click();
  await expect(
    page.getByRole("button", { name: /Чтение HTTP-ответа/ }),
  ).toBeEnabled();
  await page.getByRole("button", { name: /Чтение HTTP-ответа/ }).click();
  await expect(
    page.getByRole("heading", { name: "Чтение HTTP-ответа" }),
  ).toBeVisible();
});
test("Библиотека, граф, экзамен приватного урока и восстановление в новом браузере", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({ version: 1, name: "Астра", completed: ["logs"] }),
    ),
  );
  await page.goto("/#import");
  await page.getByLabel("Выбрать JSON").setInputFiles(file);
  await page.getByRole("button", { name: "Добавить занятия" }).click();
  await expect(page.getByRole("status")).toContainText("добавлены");
  await page.goto("/#tree");
  await page
    .getByLabel("Поиск", { exact: true })
    .fill("Сопоставление временных");
  await page.locator(".atlas-results button").click();
  await page.getByRole("button", { name: "Начать занятие" }).click();
  await page.getByRole("button", { name: "Перейти к практике" }).click();
  await page.getByRole("button", { name: "07:15" }).click();
  await page.getByRole("button", { name: "14:30" }).click();
  await page.getByRole("button", { name: "07:15" }).click();
  await expect(page.getByText("+50 XP", { exact: true })).toBeVisible();
  await page.goto("/#import");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать копию" }).click();
  const download = await event;
  const content = readFileSync((await download.path())!);
  const other = await browser.newContext({ baseURL });
  try {
    const tab = await other.newPage();
    await tab.goto("/#import");
    await tab.getByLabel("Выбрать JSON").setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer: content,
    });
    await tab
      .getByRole("button", { name: "Заменить профиль и библиотеку" })
      .click();
    await expect(tab.getByRole("status")).toContainText("восстановлена");
    await tab.reload();
    await tab.goto("/#academy");
    await tab.getByRole("button", { name: "Все темы" }).click();
    await expect(
      tab.getByRole("button", { name: /Сопоставление временных меток/ }),
    ).toContainText("Пройдено");
  } finally {
    await other.close();
  }
});
test("Виртуальный Linux и проверка конечного состояния", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({ version: 1, name: "Курсант", completed: [] }),
    ),
  );
  await page.goto("/#labs");
  await page.getByRole("button", { name: "Проверить результат" }).click();
  await expect(page.getByRole("status")).toContainText("ещё не найдена");
  for (const cmd of ["mkdir evidence", "cp /samples/event.log evidence"]) {
    await page.getByLabel("Команда терминала").fill(cmd);
    await page.getByLabel("Команда терминала").press("Enter");
  }
  await page.getByRole("button", { name: "Проверить результат" }).click();
  await expect(page.getByText("Практикум зачтён · Linux CLI")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Практикум зачтён · Linux CLI")).toBeVisible();
});
for (const [w, h] of [
  [390, 844],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
])
  test("Новые страницы " + w, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: h });
    for (const route of ["exams", "import", "labs"]) {
      await page.goto("/#" + route);
      await expect(page.locator("h1")).toBeVisible();
      await page.screenshot({
        path: info.outputPath(route + ".png"),
        fullPage: true,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(w);
    }
  });

test("Первый запуск диагностики и отрицательный ответ", async ({ page }) => {
  await page.goto("/#home");
  await page.getByRole("link", { name: /Пройти входной тест/ }).click();
  await page
    .getByRole("button", { name: "Проверить только: Как работает DNS" })
    .click();
  await page.getByLabel("Позывной").fill("Новый курсант");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await page
    .getByRole("button", { name: "HTTP-ответ с ожидаемым содержимым" })
    .click();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(page.getByText("Рекомендуем пройти урок")).toBeVisible();
  await expect(page.locator(".review-round p")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Рекомендуем пройти урок")).toBeVisible();
  await page.getByRole("button", { name: "Новая диагностика" }).click();
  await expect(
    page.getByRole("button", { name: "Проверить только: Как работает DNS" }),
  ).toBeDisabled();
});
test("Свидетельства SOC, достижение, база знаний и испытание", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({ version: 1, name: "Архив", completed: ["logs"] }),
    ),
  );
  await page.goto("/#labs");
  await page.getByRole("button", { name: "Журнал SOC" }).click();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("checkbox").nth(2).check();
  await page.getByLabel("Какой вывод подтверждён?").selectOption("1");
  await page.getByLabel("Что проверить дальше?").selectOption({
    label: "Сверить источник входа и действия сессии с ожидаемой активностью.",
  });
  await page.getByRole("button", { name: "Сдать разбор" }).click();
  await expect(
    page.getByText("Практикум зачтён", { exact: true }),
  ).toBeVisible();
  await page.goto("/#achievements");
  await expect(
    page.locator("section").filter({
      has: page.getByRole("heading", { name: "Практик", exact: true }),
    }),
  ).toContainText("Получено");
  await page.goto("/#knowledge");
  await page.getByLabel("Найти в материалах").fill("часовой");
  await page.locator("summary").first().click();
  await expect(page.locator("details[open]")).toContainText("часовой пояс");
  await page.goto("/#challenges");
  await page
    .getByRole("button", { name: "Запланировать повторение изученных тем" })
    .click();
  await expect(page.getByText(/Следующая проверка/)).toBeVisible();
});
test("Параллельный импорт одного пакета сохраняет одну копию", async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  await Promise.all([page.goto("/#import"), second.goto("/#import")]);
  await Promise.all(
    [page, second].map((tab) =>
      tab.getByLabel("Выбрать JSON").setInputFiles(file),
    ),
  );
  await Promise.all(
    [page, second].map((tab) =>
      tab.getByRole("button", { name: "Добавить занятия" }).click(),
    ),
  );
  await expect
    .poll(async () =>
      [
        await page.getByRole("status").innerText(),
        await second.getByRole("status").innerText(),
      ]
        .sort()
        .join("|"),
    )
    .toContain("ID занятия уже есть");
  await page.goto("/#academy");
  await page.getByRole("button", { name: "Все темы" }).click();
  await expect(
    page.getByRole("button", { name: /Сопоставление временных меток/ }),
  ).toHaveCount(1);
});
test("Повреждённое старое сохранение восстанавливается только после подтверждения копии", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("cyberrank.profile.v1", "{"),
  );
  await page.goto("/#home");
  await expect(
    page.getByRole("heading", { name: "Восстановление профиля" }),
  ).toBeVisible();
  const saved = {
    format: "cyberrank-backup",
    version: 1,
    modules: [],
    profile: { version: 1, name: "Маяк", completed: ["tcp"] },
  };
  await page.getByLabel("Файл резервной копии").setInputFiles({
    name: "recover.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(saved)),
  });
  await page.getByRole("button", { name: "Восстановить эту копию" }).click();
  await expect(page.getByRole("heading", { name: "Маяк" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Маяк" })).toBeVisible();
});
test("Полный входной тест засчитывает все темы без прохождения теории", async ({
  page,
}) => {
  const { lessons } = await import("../src/course");
  const { placementBank } = await import("../src/placementSession");
  await page.goto("/#exams");
  await page.getByRole("button", { name: "Начать диагностику" }).click();
  await page.getByLabel("Позывной").fill("Феникс");
  await page.getByRole("button", { name: "Сохранить" }).click();
  for (const l of lessons) {
    for (const q of placementBank(l).slice(0, 3)) {
      await expect(
        page.getByRole("heading", { name: q.prompt, exact: true }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: q.options.find(({ id }) => id === q.correct)!.text, exact: true })
        .click();
    }
  }
  await expect(
    page.getByRole("heading", { name: "Результат диагностики" }),
  ).toBeVisible();
  await expect(page.locator(".review-round")).toHaveCount(lessons.length);
  await page.reload();
  await expect(page.locator(".review-round")).toHaveCount(lessons.length);
  await page.getByRole("button", { name: "Новая диагностика" }).click();
  await expect(page.getByText("Все вводные темы зачтены.")).toBeVisible();
  await page.goto("/#stats");
  await expect(page.locator(".activity li")).toHaveCount(lessons.length);
});
test("Общая подготовка открывает обе команды, практикум выдаёт специализацию", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({
        version: 1,
        name: "Атлас",
        completed: [
          "dns",
          "tcp",
          "http",
          "linux",
          "logs",
          "events",
          "json",
          "scope",
          "report",
        ],
      }),
    ),
  );
  await page.goto("/#specialties");
  await expect(
    page
      .locator(".blue-team")
      .getByRole("button", { name: "Открыть практикум" }),
  ).toBeDisabled();
  await page.goto("/#labs");
  await page.getByRole("button", { name: "Сетевой трафик" }).click();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("checkbox").nth(2).check();
  await page.getByLabel("Какой вывод подтверждён?").selectOption("0");
  await page.getByLabel("Что проверить дальше?").selectOption({
    label:
      "Сопоставить захваты с обеих сторон и журнал сетевой службы за интервал.",
  });
  await page.getByRole("button", { name: "Сдать разбор" }).click();
  await expect(
    page.getByText("Практикум зачтён", { exact: true }),
  ).toBeVisible();
  await page.goto("/#specialties");
  await expect(page.getByText("6 из 6 требований")).toBeVisible();
  for (const [selector, name, indices, conclusion, follow] of [
    [
      ".blue-team",
      "Blue Team",
      [1, 2],
      "1",
      "Сверить телеметрию WS-14 и проверить, были ли другие соединения.",
    ],
    [
      ".red-team",
      "Red Team",
      [2, 3],
      "0",
      "Включить в отчёт ожидаемое и наблюдаемое поведение, а в регрессионный набор — обе роли.",
    ],
  ] as const) {
    const card = page.locator(selector);
    await card.getByRole("button", { name: "Открыть практикум" }).click();
    for (const i of indices) await card.getByRole("checkbox").nth(i).check();
    await card.getByLabel("Какой вывод подтверждён?").selectOption(conclusion);
    await card
      .getByLabel("Что проверить дальше?")
      .selectOption({ label: follow });
    await card.getByRole("button", { name: "Сдать разбор" }).click();
    await card.getByRole("button", { name: "Выбрать " + name }).click();
    await expect(card.getByText("На карточке")).toBeVisible();
  }
  await page.reload();
  await expect(
    page.locator(".red-team").getByText("На карточке"),
  ).toBeVisible();
});
for (const [width, height] of [
  [390, 844],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
])
  test("Карьерные ветки " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#specialties");
    await expect(
      page.getByRole("heading", { name: "Red Team", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: info.outputPath("career.png"),
      fullPage: true,
    });
  });

test("Веб-практика после ошибки даёт новый набор и сохраняет зачёт", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({
        version: 1,
        name: "Кедр",
        completed: ["dns", "tcp", "http", "linux", "logs", "off-http-evidence"],
      }),
    ),
  );
  await page.goto("/#specialties");
  const module = page
    .locator(".policy-module")
    .filter({ hasText: "Проверка HTTP-свидетельств" });
  await expect(
    module.getByRole("button", { name: "Открыть лабораторию" }),
  ).toBeDisabled();
  await page.goto("/#labs");
  await page.getByRole("button", { name: "Сетевой трафик" }).click();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("checkbox").nth(2).check();
  await page.getByLabel("Какой вывод подтверждён?").selectOption("0");
  await page.getByLabel("Что проверить дальше?").selectOption({
    label:
      "Сопоставить захваты с обеих сторон и журнал сетевой службы за интервал.",
  });
  await page.getByRole("button", { name: "Сдать разбор" }).click();
  await expect(
    page.getByText("Практикум зачтён", { exact: true }),
  ).toBeVisible();
  await page.goto("/#specialties");
  await module.getByRole("button", { name: "Открыть лабораторию" }).click();
  const rows = module.getByRole("combobox");
  for (const row of await rows.all()) await row.selectOption("deny");
  await module.getByRole("button", { name: "Запустить проверку" }).click();
  await expect(module.getByRole("status")).toContainText("Попытка не зачтена");
  await expect(module.getByText("Перепроверьте условие для этого случая.")).toHaveCount(0);
  await module.getByRole("button", { name: "Новый набор" }).click();
  await expect(module.getByText(/R51: HTTP 202/)).toHaveCount(0);
  await module.getByLabel(/R71: HTTP 202/).selectOption("deny");
  await module.getByLabel(/R72: HTTP 202/).selectOption("allow");
  await module.getByLabel(/R73: HTTP 200/).selectOption("deny");
  await module.getByLabel(/R74: HTTP 202/).selectOption("allow");
  await module.getByRole("button", { name: "Запустить проверку" }).click();
  await expect(
    module.getByText("Практикум зачтён", { exact: true }),
  ).toBeVisible();
  await module.getByRole("textbox", { name: "Личная заметка" }).fill("Проверил результат обработки по журналу.");
  await module.getByRole("button", { name: "Сохранить заметку" }).click();
  await expect(module.getByText("Заметка сохранена.")).toBeVisible();
  await page.reload();
  await expect(module.getByText("Зачтено", { exact: true })).toBeVisible();
  await module.getByRole("button", { name: "Открыть лабораторию" }).click();
  await expect(module.getByRole("textbox", { name: "Личная заметка" })).toHaveValue("Проверил результат обработки по журналу.");
});

for (const [width, height] of [
  [390, 844],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
])
  test("Карта MITRE ATT&CK " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#attack");
    await expect(
      page.getByRole("heading", { name: "MITRE ATT&CK", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".attack-cell")).toHaveCount(15);
    await expect(page.locator(".course-list button")).toHaveCount(10);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: info.outputPath("attack.png"),
      fullPage: true,
    });
    await page.getByLabel("Найти тактику").fill("TA0112");
    await expect(page.locator(".attack-cell")).toHaveCount(1);
    await page.locator(".attack-cell summary").click();
    await expect(page.getByText(/Состояние датчиков/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Карточка MITRE" }),
    ).toHaveAttribute("href", "https://attack.mitre.org/tactics/TA0112/");
  });
test("Входная диагностика сохраняет начатый вопрос и не принимает ответ из устаревшей вкладки", async ({ page, context }) => {
  const start = Date.now();
  await page.clock.setFixedTime(start);
  await page.addInitScript(() => localStorage.setItem(
    "cyberrank.profile.v1",
    JSON.stringify({ version: 1, name: "Атлас", completed: [] }),
  ));
  await page.goto("/#exams");
  await page.getByRole("button", { name: /Проверить только: Как работает DNS/ }).click();
  await expect(page.getByText(/Вопрос 1 из 3/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Вопрос 1 из 3/)).toBeVisible();
  const second = await context.newPage();
  await second.clock.setFixedTime(start);
  await second.addInitScript(() => window.addEventListener("storage", (e) => e.stopImmediatePropagation()));
  await second.goto("/#exams");
  await expect(second.getByText(/Вопрос 1 из 3/)).toBeVisible();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(page.getByText(/Вопрос 2 из 3/)).toBeVisible();
  await second.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(second.getByText(/Вопрос 2 из 3/)).toBeVisible();
  await expect(page.getByText(/Вопрос 2 из 3/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Вопрос 2 из 3/)).toBeVisible();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(page.getByText(/Вопрос 3 из 3/)).toBeVisible();
  await page.getByRole("button", { name: "Пока не знаю" }).click();
  await expect(page.getByRole("heading", { name: "Результат диагностики" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Результат диагностики" })).toBeVisible();
  await page.getByRole("button", { name: "Новая диагностика" }).click();
  await expect(page.getByRole("heading", { name: "Что вы уже знаете?" })).toBeVisible();
  const dns = page.getByRole("button", { name: "Проверить только: Как работает DNS" });
  await expect(dns).toBeDisabled();
  await second.reload();
  await expect(second.getByRole("button", { name: "Проверить только: Как работает DNS" })).toBeDisabled();
  await page.clock.setFixedTime(start + 600000);
  await expect(dns).toBeEnabled();
  await page.goto("/#route-exams");
  await expect(page.getByRole("button", { name: /Проверить только:/ })).toHaveCount(17);
  await page.getByRole("button", { name: "Начать диагностику" }).click();
  await expect(page.getByText(/Тема 1 из 17/)).toBeVisible();
});
