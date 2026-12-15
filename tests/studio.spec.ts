import { test, expect } from "@playwright/test";

for (const width of [390, 1366])
  test("Путь запроса · " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    const click = async (label: string) =>
      page.getByText(label, { exact: true }).first().click({ timeout: 5000 });
    const next = async () => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.locator(".cr-action").click({ timeout: 5000 });
    };
    await next();
    await click("Открыть сайт");
    await expect(page.locator(".cr-action")).toBeVisible();
    await page.reload();
    await click("К урокам");
    await click("Продолжить");
    await click("Отключить линию");
    await click("Открыть сайт");
    await next();
    async function solve(answer: number) {
      const choices = page.locator(".cr-options button");
      await choices.nth((answer + 1) % 3).click();
      await expect(page.locator(".cr-retry")).toBeVisible();
      await expect(page.locator(".cr-action")).toHaveCount(0);
      await choices.nth(answer).click();
      await next();
    }
    await solve(0);
    await click("Выбрать .154");
    await next();
    await click("Сменить маску на /26");
    await page.getByRole("slider").fill("84");
    await next();
    await solve(1);
    await click("Узнать адрес");
    await next();
    await click("Узнать адрес");
    await click("+ 60 секунд");
    await click("Узнать адрес");
    await expect(page.getByRole("status")).toContainText("192.0.2.90");
    await next();
    await solve(2);
    for (const n of [3, 5]) {
      for (let i = 0; i < n; i++)
        await page.locator(".cr-tools button").click();
      await next();
    }
    await solve(1);
    await click("Открыть страницу");
    await click("Запросить картинку");
    await next();
    await click("Включить HTTPS");
    await click("Запросить картинку");
    await next();
    const path = page.getByLabel("Путь к обложке");
    await path.fill("/images/cover.png");
    await click("Загрузить");
    await expect(page.getByRole("status")).toContainText("Папка верная");
    await path.fill("/images/cover.jpg");
    await click("Загрузить");
    await expect(
      page.getByRole("img", { name: "Обложка с закатом" }),
    ).toBeVisible();
    await next();
    await page.reload();
    await expect(page.getByText("5 из 5 пройдено")).toBeVisible();
    await click("Все разделы");
    await expect(
      page.getByRole("heading", { name: "Центр подготовки" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
