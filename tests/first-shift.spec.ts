import { test, expect } from "@playwright/test";
test("Гость выпускает утренний эфир и продолжает в первом контракте", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("link", { name: "Ответить Мире" }).click();
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Запросить адрес студии");
  await click("192.0.2.17");
  await expect(page.getByText(/Опять вчерашняя музыка/)).toBeVisible();
  await click("192.0.2.41");
  await click("Открыть ведомость служб");
  await click("TCP 8001");
  await expect(page.getByRole("heading", { name: "Забрать выпуск" })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Забрать выпуск" }),
  ).toBeVisible();
  await click("Прочитать записку Аси");
  await page.getByLabel("Путь на студии").fill("/releases/morning.txt");
  await page.getByLabel("Метод").selectOption("HEAD");
  await click("Отправить запрос");
  await expect(page.getByText(/Вижу заголовки/)).toBeVisible();
  await page.getByLabel("Метод").selectOption("GET");
  await click("Отправить запрос");
  await click("Осмотреть рабочую папку");
  for (const token of ["cp", "inbox/morning.txt", "air/live.txt"])
    await click(token);
  await click("Выполнить");
  await expect(page.getByRole("heading", { name: "Вы в эфире" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page
    .getByRole("link", { name: "Принять первый сетевой контракт" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Потерянное соединение" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
