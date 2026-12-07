import { expect, test } from "@playwright/test";
import { localDay, puzzleForDay } from "../src/dailyModel";

test("Старые адреса мини-игр открывают центр подготовки", async ({ page }) => {
  for (const id of ["second-frequency", "first-shift", "first-win"]) {
    await page.goto("/#" + id);
    await expect(page.getByRole("heading", { name: "Центр подготовки" })).toBeVisible();
    await expect(page.locator('a[href="#second-frequency"], a[href="#first-shift"], a[href="#first-win"]')).toHaveCount(0);
  }
});

test("Пульт проверяет карту доступа, показывает три подсказки и журнал", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1", JSON.stringify({
    version: 1, name: "Кедр", completed: [],
  })));
  await page.goto("/#policy-studio");
  await page.getByRole("button", { name: "Подсказка", exact: true }).click();
  await page.getByRole("button", { name: "Конкретнее" }).click();
  await page.getByRole("button", { name: "Полный разбор" }).click();
  await expect(page.getByText(/Остальные строки оставьте пустыми/)).toBeVisible();
  await page.getByRole("checkbox", { name: "Гость Открыть отчёт" }).check();
  await page.getByRole("button", { name: "Проверить правила" }).click();
  await expect(page.getByRole("list", { name: "Журнал решений" })).toContainText("Нужно исправить · Гость");
  await page.getByRole("checkbox", { name: "Гость Открыть отчёт" }).uncheck();
  for (const name of ["Читатель Открыть опубликованный отчёт", "Редактор Редактировать свой черновик", "Владелец Опубликовать согласованный отчёт"]) {
    await page.getByRole("checkbox", { name }).check();
  }
  await page.getByRole("button", { name: "Проверить правила" }).click();
  await expect(page.getByRole("heading", { name: "Все проверки прошли" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Как закрыть лишний доступ" })).toBeVisible();
  await expect(page.getByText("Практика сохранена в профиле.")).toBeVisible();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`policy-studio-${width}.png`), fullPage: true });
  }
});

test("Ежедневный вызов хранится у гостя, переносится в профиль и допускает одну заморозку", async ({ page }, info) => {
  const start = new Date(2026, 11, 4, 12);
  await page.clock.setFixedTime(start);
  await page.goto("/#daily");
  await expect(page.getByText("Следующий через 12:00:00")).toBeVisible();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`daily-challenge-${width}.png`) });
  }
  const answer = page.getByRole("textbox", { name: "Ответ" });
  await answer.fill(puzzleForDay(localDay(start)).answer);
  await answer.press("Enter");
  await expect(page.getByRole("heading", { name: "Ответ принят" })).toBeVisible();
  await expect(page.getByText("Серия · 1 дн.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Ответ принят" })).toBeVisible();
  await page.goto("/#character");
  await page.getByRole("button", { name: "Позывной" }).click();
  await page.getByLabel("Позывной").fill("Кедр");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.goto("/#daily");
  await expect(page.getByRole("heading", { name: "Ответ принят" })).toBeVisible();
  const later = new Date(2026, 11, 6, 12);
  await page.clock.setFixedTime(later);
  await page.reload();
  const freeze = page.getByRole("button", { name: "Восстановить серию за один пропущенный день" });
  await freeze.click();
  await expect(page.getByText("Заморозка серии использована.")).toBeVisible();
  await answer.fill(puzzleForDay(localDay(later)).answer);
  await answer.press("Enter");
  await expect(page.getByText("Серия · 2 дн.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Серия · 2 дн.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Открыть карту навыков" })).toHaveAttribute("href", "#tree");
});
