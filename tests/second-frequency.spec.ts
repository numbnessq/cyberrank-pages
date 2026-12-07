import { test, expect, type Page } from "@playwright/test";
import { otherHosts } from "../src/secondFrequency/network";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");
const close = async (page: Page) => button(page, "Закрыть").click();
const map = (page: Page) =>
  page.getByRole("region", { name: "Карта Восьмого кольца" });
async function mark(page: Page, name: string, touch = false) {
  await page.locator(".sf-map-list summary").click();
  const choice = page
    .getByRole("navigation", { name: "Места квартала" })
    .getByRole("button", { name, exact: true });
  if (touch) await choice.tap();
  else await choice.click();
  const menu = page.locator(".sf-map-list[open] summary");
  if (await menu.isVisible()) await menu.click();
}
async function walk(page: Page, name: string, touch = false) {
  await mark(page, name, touch);
  await expect(
    dialog(page).getByRole("heading", { name, exact: true }),
  ).toBeVisible({ timeout: 30000 });
}
async function room(page: Page, door: string, target: string, touch = false) {
  await mark(page, door, touch);
  await expect(map(page)).toHaveAttribute("data-room", target, {
    timeout: 30000,
  });
}
async function start(page: Page, name: string, nick: string) {
  await page.goto("/");
  await page.getByRole("link", { name: "Игра", exact: true }).click();
  await button(page, "Начать историю").click();
  await button(page, "Сесть в электричку").click();
  await button(page, "А что ты написал?").click();
  await page.getByLabel("Имя персонажа").fill(name);
  await page.getByLabel("Никнейм").fill(nick);
  await button(page, "Выйти на платформу").click();
  await expect(map(page)).toHaveAttribute("data-render-ready", "true");
}
async function repair(
  page: Page,
  nick: string,
  extended: boolean,
  touch = false,
) {
  await room(page, "Дверь служебной будки", "office", touch);
  await walk(page, "Служебная будка", touch);
  await expect(dialog(page).getByText(new RegExp(nick))).toBeVisible();
  await expect(async () => {
    const area = await map(page).boundingBox();
    const panel = await dialog(page).boundingBox();
    expect(area && panel).toBeTruthy();
    if (!area || !panel) return;
    const viewport = page.viewportSize()!;
    expect(Math.abs(panel.x + panel.width / 2 - viewport.width / 2)).toBeLessThan(12);
    expect(Math.abs(panel.y + panel.height / 2 - viewport.height / 2)).toBeLessThan(12);
    expect(area.width).toBeGreaterThan(panel.width);
    if (!touch && viewport.width >= 1000) expect(panel.width).toBeGreaterThan(650);
  }).toPass();
  const command = dialog(page).getByLabel("Команда терминала");
  if (extended) {
    await command.fill("unknown");
    await command.press("Enter");
    await expect(dialog(page).getByRole("status")).toContainText(
      "не поддерживаются",
    );
    await button(page, "Спросить Даню").click();
    await button(page, "Скажи, что сделать сейчас").click();
    await button(page, "Подставить команду для этого шага").click();
  }
  for (const [text, output] of [
    ["getent hosts signs.severin.test", "192.0.2.14"],
    ["getent hosts signs.severin.test", "192.0.2.18"],
    ["curl -i http://signs.severin.test/current.json", "X-Edition: 214"],
    ["curl -i http://signs.severin.test/current.json", "X-Edition: 218"],
    ["cat /etc/hosts", "до замены контроллера"],
  ]) {
    await expect(command).toHaveValue(text);
    await button(page, "Выполнить").click();
    await expect(dialog(page).getByRole("status")).toContainText(output);
  }
  if (extended) {
    await button(page, "Спросить Даню").click();
    await button(page, "Скажи, что сделать сейчас").click();
    await expect(dialog(page).getByText(/Удали строку/)).toBeVisible();
    await dialog(page)
      .getByText("Дополнительные инструменты", { exact: true })
      .click();
    await button(page, "Поставить актуальный текст вручную").click();
    await button(page, "Обновить из источника").click();
    await expect(
      dialog(page).getByText("После обновления вернулся выпуск 214."),
    ).toBeVisible();
    await button(page, "Повторить запрос к прежнему адресу без кэша").click();
    await expect(dialog(page).getByRole("status")).toContainText(
      "X-Edition: 214",
    );
  }
  await dialog(page)
    .getByRole("textbox", { name: /Файл северной панели/ })
    .fill(otherHosts);
  await button(page, "Сохранить /etc/hosts").click();
  await expect(dialog(page).getByRole("status")).toContainText("Файл сохранён");
  const cause = dialog(page).getByRole("radio", {
    name: /Локальная запись ведёт/,
  });
  await cause.click();
  await expect(button(page, "Проверить состояние обеих панелей")).toBeVisible();
  await button(page, "Проверить состояние обеих панелей").click();
  await expect(dialog(page).getByText(/Ремонт подтверждён/)).toBeVisible();
  await close(page);
}
async function holdDoor(page: Page, touch = false) {
  await mark(page, "Внутренняя дверь клиники", touch);
  await expect(
    dialog(page).getByRole("heading", { name: "Лёха", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Лёха попросил придержать дверь")).toHaveCount(
    0,
    { timeout: 15000 },
  );
  await close(page);
}
async function finish(page: Page, expected: RegExp, touch = false) {
  await walk(page, "Кухня персонала", touch);
  await button(page, "Помочь с собеседованием").click();
  await expect(dialog(page).getByText(expected)).toBeVisible();
  await button(page, "Перед уходом проверить рабочий телефон").click();
  await expect(
    dialog(page).getByText(/подтверждение доставки выпуска 219/),
  ).toBeVisible();
  await expect(
    dialog(page).getByText("Конец первой главы", { exact: true }),
  ).toBeVisible();
}

test.describe.configure({ mode: "parallel" });
test("Восток сначала · пульт, перезагрузка внутри, чат, возврат из Академии", async ({
  page,
}) => {
  test.setTimeout(155000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberrank.profile.v1",
      JSON.stringify({
        version: 1,
        name: "Старый профиль",
        completed: ["dns"],
      }),
    ),
  );
  await start(page, "Марк", "sh1zuka");
  await page.keyboard.press("e");
  await expect(dialog(page).getByText(/выпуск 214/)).toBeVisible();
  const scene = await dialog(page).boundingBox();
  const screen = page.viewportSize()!;
  expect(Math.abs(scene!.x + scene!.width / 2 - screen.width / 2)).toBeLessThan(12);
  expect(scene!.y + scene!.height).toBeGreaterThan(screen.height - 44);
  await close(page);
  await expect(map(page)).toBeFocused();

  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(500);
  await page.keyboard.up("ArrowRight");
  await walk(page, "Восточное табло");
  await expect(dialog(page).getByText(/выпуск 218/)).toBeVisible();
  await expect(
    dialog(page).getByText(/На севере остался старый выпуск/),
  ).toBeVisible();
  await close(page);
  await expect(page.getByTestId("sf-objective")).toHaveText(
    "Узнать, откуда северная панель получает выпуск 214",
  );
  await page.reload();
  await button(page, "Продолжить — Северин, Восьмое кольцо").click();
  await expect(page.getByTestId("sf-objective")).toHaveText(
    "Узнать, откуда северная панель получает выпуск 214",
  );
  await walk(page, "Дежурная по станции");
  await button(page, "Помочь перенаправить пассажиров").click();
  await close(page);
  await button(page, "Телефон").click();
  await button(page, "Дань, куда смотреть?").click();
  await expect(
    dialog(page).getByText(/Ты видел закрытую решётку/),
  ).toBeVisible();
  await page.getByLabel("Приложить свидетельство").selectOption("gate");
  await button(page, "Вот что я нашёл").click();
  await page.getByLabel("Приложить свидетельство").selectOption("east");
  await button(page, "Вот что я нашёл").click();
  await expect(
    dialog(page).getByText(/На Севере 214, на Востоке 218/),
  ).toBeVisible();
  await page.getByLabel("Приложить свидетельство").selectOption("receipt");
  await button(page, "Вот что я нашёл").click();
  await expect(dialog(page).getByText(/снимаю версию/)).toBeVisible();
  await button(page, "Пропуск").click();
  await expect(dialog(page).getByText("Марк", { exact: true })).toBeVisible();
  await close(page);
  await walk(page, "Зелёные часы");
  await close(page);
  await repair(page, "sh1zuka", true);
  await page.reload();
  await button(page, "Продолжить — Северин, Восьмое кольцо").click();
  await expect(map(page)).toHaveAttribute("data-room", "office");
  await button(page, "Пауза").click();
  await button(page, "В CyberRank").click();
  await expect(page).toHaveURL(/#academy\/rooms/);
  await page.getByRole("link", { name: "Игра", exact: true }).click();
  await button(page, "Продолжить — Северин, Восьмое кольцо").click();
  await expect(map(page)).toHaveAttribute("data-room", "office");
  await button(page, "К выходу").click();
  await expect(map(page)).toHaveAttribute("data-room", "street", {
    timeout: 20000,
  });
  await walk(page, "Северное табло");
  await expect(dialog(page).getByText(/выпуск 218/)).toBeVisible();
  await close(page);
  await room(page, "Дверь ветклиники", "reception");
  await walk(page, "Лёха");
  await close(page);
  await holdDoor(page);
  await finish(page, /собеседование уже идёт/);
  expect(errors).toEqual([]);
});

test.describe("Мобильная версия", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  test("Женщина и клиника сначала · арка, касания, настройки и финал", async ({
    page,
  }) => {
    test.setTimeout(155000);
    await page.goto("/#second-frequency");
    await button(page, "Настройки").click();
    await dialog(page).getByLabel("Уменьшить движение").check();
    await expect(dialog(page).getByLabel("Звук")).not.toBeChecked();
    await close(page);
    await page.goto("/#home");
    await page.getByRole("button", { name: "Меню", exact: true }).tap();
    await page.getByRole("link", { name: "Игра", exact: true }).tap();
    await button(page, "Начать историю").tap();
    await button(page, "Сесть в электричку").tap();
    await button(page, "А что ты написал?").tap();
    await page.getByLabel("Имя персонажа").fill("Марк");
    await page.getByLabel("Никнейм").fill("sh1zuka");
    await button(page, "Выйти на платформу").tap();
    await button(page, "Отдалить").tap();
    await expect(button(page, "Приблизить")).toBeVisible();
    await button(page, "Приблизить").tap();
    await walk(page, "Женщина с переноской", true);
    await button(page, "Провожу вас к клинике").tap();
    await close(page);
    await walk(page, "Двор с аркой", true);
    await close(page);
    await room(page, "Дверь ветклиники", "reception", true);
    await walk(page, "Лёха", true);
    await expect(
      dialog(page).getByText(/Марк,.*подержи/),
    ).toBeVisible();
    await close(page);
    await holdDoor(page, true);
    await walk(page, "Лёха", true);
    await expect(
      dialog(page).getByText(/Марк, спасибо, что довёл/),
    ).toBeVisible();
    await close(page);
    await button(page, "К выходу").tap();
    await expect(map(page)).toHaveAttribute("data-room", "street", {
      timeout: 20000,
    });
    await repair(page, "sh1zuka", false, true);
    await room(page, "Выход из будки", "street", true);
    await walk(page, "Киоск с чаем", true);
    await expect(dialog(page).getByText(/Наконец-то/)).toBeVisible();
    await close(page);
    await room(page, "Дверь ветклиники", "reception", true);
    await finish(page, /успеваете повторить первую фразу/, true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  });
});
