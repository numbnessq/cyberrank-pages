import { test, expect } from "@playwright/test";
import { cases } from "../src/casework";
import { courseRooms, roomHref } from "../src/courseRooms";

for (const [roomId, caseId] of [
  ["http", "web-gateway-trace"],
  ["access", "access-regression-evidence"],
  ["soc", "soc-export-timeline"],
  ["linux", "bash-auth-summary"],
  ["access", "asvs-report-authorization"],
  ["soc", "soc-detection-validation"],
] as const) {
  test("Практикум комнаты сохраняет зачёт · " + caseId, async ({ page }) => {
    const exercise = cases.find(({ id }) => id === caseId)!;
    const lab = courseRooms.find(({ id }) => id === roomId)!.labs.find(({ credit }) => credit === caseId)!;
    await page.addInitScript(() => localStorage.setItem("cyberrank.profile.v1",
      JSON.stringify({ version: 1, name: "Атлас", completed: [] })));
    await page.goto("/" + roomHref(roomId, "labs"));
    await page.getByRole("link", { name: lab.title }).click();
    await expect(page.getByRole("heading", { name: exercise.title })).toBeVisible();

    if (exercise.guide) {
      await page.getByText("Теория и локальное задание").click();
      for (const { name, label } of exercise.guide.files) {
        const response = await page.request.get("/bash-practice/" + name);
        expect(response.ok()).toBe(true);
        expect(await response.text()).not.toContain("<html");
        await expect(page.getByRole("link", { name: label })).toHaveAttribute("download", "");
      }
    }

    const events = page.getByRole("group", { name: "Журнал наблюдений" }).getByRole("checkbox");
    await events.nth(exercise.evidence[0]).check();
    await page.getByLabel("Какой вывод подтверждён?").selectOption(String(exercise.key));
    await page.getByLabel("Что проверить дальше?").selectOption(exercise.check);
    await page.getByRole("button", { name: "Сдать разбор" }).click();
    await expect(page.getByText("Проверьте выбранные записи", { exact: false })).toBeVisible();
    await expect(page.getByText("Практикум зачтён")).toHaveCount(0);

    for (const index of exercise.evidence.slice(1)) await events.nth(index).check();
    await page.getByRole("button", { name: "Сдать разбор" }).click();
    await expect(page.getByText("Практикум зачтён")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Практикум зачтён")).toBeVisible();
  });
}
