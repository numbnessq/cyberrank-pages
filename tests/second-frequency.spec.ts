import { test, expect, type Page } from "@playwright/test";
import { otherHosts } from "../src/secondFrequency/network";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");
async function close(page: Page) {
  await button(page, "Закрыть").click();
}
async function walk(page: Page, name: string, touch = false) {
  const marker = page
    .getByRole("navigation", { name: "Места квартала" })
    .getByRole("button", { name, exact: true });
  if (touch) await marker.tap();
  else await marker.click();
  await expect(
    dialog(page).getByRole("heading", { name, exact: true }),
  ).toBeVisible({ timeout: 26000 });
}
async function start(page: Page, name: string, nick: string) {
  await page.goto("/");
  await page.getByRole("link", { name: /Войти в Северин/ }).click();
  await button(page, "Сесть в электричку").click();
  await button(page, "А что ты написал?").click();
  await page.getByLabel("Имя персонажа").fill(name);
  await page.getByLabel("Никнейм").fill(nick);
  await button(page, "Выйти на платформу").click();
  await expect(
    page.getByRole("heading", { name: "Последний поезд" }),
  ).toBeVisible();
}
async function fix(page: Page, nick: string, extended: boolean, touch = false) {
  await walk(page, "Служебная будка", touch);
  await expect(dialog(page).getByText(new RegExp(nick))).toBeVisible();
  for (const action of [
    "Разрешить имя · Север",
    "Разрешить имя · Восток",
    "GET · Север",
    "GET · Восток",
  ]) {
    await button(page, action).click();
    if (action.startsWith("GET")) {
      await expect(dialog(page).getByRole("status")).toContainText(
        /200 OK[\s\S]*X-Edition: (214|218)/,
      );
    }
  }
  if (extended) {
    await button(page, "Ведомость").click();
    await expect(dialog(page).getByRole("status")).toContainText(
      "Активный выпуск: 218",
    );
    await button(page, "Читать /etc/hosts").click();
    await expect(dialog(page).getByRole("status")).toContainText("временно");
    await button(page, "Повторить запрос к прежнему адресу без кэша").click();
    await expect(dialog(page).getByRole("status")).toContainText(
      "X-Edition: 214",
    );
  }
  await dialog(page)
    .getByText("Редактор северной панели", { exact: true })
    .click();
  await page.getByLabel("/etc/hosts", { exact: true }).fill(otherHosts);
  await button(page, "Сохранить /etc/hosts").click();
  await expect(dialog(page).getByRole("status")).toContainText("Файл сохранён");
  const cause = dialog(page).getByRole("radio", {
    name: /Локальная запись ведёт/,
  });
  await cause.click();
  await expect(cause).toBeChecked();
  await button(page, "Проверить состояние обеих панелей").click();
  await expect(dialog(page).getByText(/Ремонт подтверждён/)).toBeVisible();
  await close(page);
}
async function finish(page: Page, expectedInterview: RegExp, touch = false) {
  await walk(page, "Киоск с чаем", touch);
  await expect(dialog(page).getByText(/Наконец-то/)).toBeVisible();
  await close(page);
  await walk(page, "Ветклиника", touch);
  await button(page, "Зайти на кухню персонала").click();
  await expect(dialog(page).getByText(expectedInterview)).toBeVisible();
  await button(page, "Перед уходом проверить рабочий телефон").click();
  await expect(
    dialog(page).getByText(/подтверждение доставки выпуска 219/),
  ).toBeVisible();
}

test.describe.configure({ mode: "parallel" });
test("Метро сначала · клавиатура и мышь · старый профиль, чат и перезагрузка", async ({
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
  await button(page, "Пропуск").click();
  await expect(dialog(page).getByText("Марк", { exact: true })).toBeVisible();
  await close(page);
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(1250);
  await page.keyboard.up("ArrowUp");
  await expect(page.locator(".sf-pin.nearby")).toContainText("Северное табло");
  await expect(async () => {
    await page.keyboard.press("e");
    await expect(dialog(page)).toBeVisible({ timeout: 400 });
  }).toPass({ timeout: 4000 });
  await expect(dialog(page).getByText(/выпуск 214/)).toBeVisible();
  await close(page);
  await walk(page, "Восточное табло");
  await expect(dialog(page).getByText(/выпуск 218/)).toBeVisible();
  await close(page);
  await walk(page, "Дежурная по станции");
  await button(page, "Помочь перенаправить пассажиров").click();
  await close(page);
  await button(page, "Телефон").click();
  await button(page, "Дань, куда смотреть?").click();
  await expect(dialog(page).getByText(/подключены одинаково/)).toBeVisible();
  await page.getByLabel("Приложить свидетельство").selectOption("receipt");
  await button(page, "Вот что я нашёл").click();
  await expect(dialog(page).getByText(/снимаю версию/)).toBeVisible();
  await close(page);
  await walk(page, "Зелёные часы");
  await expect(dialog(page).getByText(/23:54/)).toBeVisible();
  await close(page);
  await fix(page, "sh1zuka", true);
  await page.reload();
  await walk(page, "Северное табло");
  await expect(dialog(page).getByText(/выпуск 218/)).toBeVisible();
  await close(page);
  await finish(page, /собеседование уже идёт/);
  await close(page);
  await page.reload();
  await expect(page.getByText("Глава пройдена")).toBeVisible();
  await page.goto("/#home");
  await expect(
    page.getByRole("heading", { name: "Старый профиль" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("Мобильная версия", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  test("Помощь сначала · касания · отдельный персонаж и короткое собеседование", async ({
    page,
  }) => {
    test.setTimeout(155000);
    await start(page, "Саша", "ночная_смена");
    await walk(page, "Женщина с переноской", true);
    await button(page, "Провожу вас к клинике").tap();
    await close(page);
    await walk(page, "Ветклиника", true);
    await button(page, "Помочь занести переноску").tap();
    await expect(
      dialog(page).getByText(/Саша, спасибо, что довёл/),
    ).toBeVisible();
    await close(page);
    await button(page, "Происхождения").tap();
    await page.getByRole("button", { name: /Деревня Ваня/ }).tap();
    await page.getByLabel("Имя персонажа").fill("Ваня");
    await page.getByLabel("Никнейм").fill("pump");
    await button(page, "Сохранить персонажа").tap();
    await expect(page.getByText("Персонаж сохранён.")).toBeVisible();
    await page.getByRole("button", { name: /Мегаполис Дима/ }).tap();
    await button(page, "Продолжить главу").tap();
    await fix(page, "ночная_смена", false, true);
    await finish(page, /успеваете повторить первую фразу/, true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  });
});
