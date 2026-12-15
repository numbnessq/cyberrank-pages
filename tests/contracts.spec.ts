import { test, expect } from "@playwright/test";
test("Дежурный закрывает три контракта, возвращается к журналу после перезагрузки", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/#home");
  await page.getByRole("link", { name: /Дежурная смена · контракты/ }).click();
  for (const [index, title] of [
    "Потерянное соединение",
    "Подозрительный процесс",
    "Небезопасный портал",
  ].entries()) {
    await page
      .getByRole("link")
      .filter({ has: page.getByRole("heading", { name: title }) })
      .click();
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    if (index === 0) {
      await click("/mail/change.txt");
      await page.getByLabel(/Редактор/).fill("127.0.0.1 localhost");
      await click("Записать файл");
      await expect(page.getByRole("status").last()).toContainText("сохранена");
      await page.reload();
      await expect(page.getByLabel(/Редактор/)).toHaveValue(
        "127.0.0.1 localhost",
      );
      await click("curl -I http://status.ops.test/");
    } else if (index === 1) {
      for (const path of [
        "/mail/change.txt",
        "/proc-snapshot/ps.txt",
        "/var/log/collector.log",
      ])
        await click(path);
      for (const line of [
        "mkdir evidence",
        "cp /var/log/collector.log evidence",
        "chmod 640 evidence/collector.log",
      ]) {
        await page
          .getByRole("textbox", { name: "Команда", exact: true })
          .fill(line);
        await click("Выполнить");
      }
    } else {
      await click("/var/log/qa.log");
      await page
        .getByLabel(/Редактор/)
        .fill('{"export":["auditor"],"summary":["staff","auditor"]}');
      await click("Записать файл");
      await click("Проверить матрицу HTTP");
    }
    await page.getByRole("radio").nth(index).click();
    await expect(page.getByRole("radio").nth(index)).toBeChecked();
    await click("Сдать контракт");
    await expect(
      page.getByRole("heading", { name: "Контракт закрыт" }),
    ).toBeVisible();
    const inputs = page.locator(".panel form input");
    const values = [
      ["198.51.100.27", "TCP"],
      ["440", "640"],
      ["200", "403", "401"],
    ][index];
    for (const [i, value] of values.entries()) await inputs.nth(i).fill(value);
    await click("Проверить контрольный случай");
    await expect(
      page.getByText(/Практический навык подтверждён/),
    ).toBeVisible();
    await page.getByRole("link", { name: "К следующим контрактам →" }).click();
  }
  await expect(page.getByText(/3 \/ 4 закрыто/)).toContainText("150 XP");
  await page.getByText("Оформление терминала", { exact: true }).click();
  await page.getByRole("button", { name: /Кобальтовый терминал/ }).click();
  await expect(page.getByText(/3 \/ 4 закрыто/)).toContainText(
    "100 CyberCredits",
  );
  expect(errors).toEqual([]);
});

test("Альбом · запросы, доказательство, исправление и повторное открытие", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("response", (r) => {
    if (r.url().includes("/__album/"))
      calls.push(r.status() + ":" + new URL(r.url()).pathname);
  });
  await page.goto("/");
  await page.locator(".pentest-link").click();
  await page.reload();
  await page.getByText("Контракт атакующего · Чужой альбом").click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Отправить запрос").click();
  await button("Отметить нарушение").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Рисунок", exact: true })
    .selectOption("1");
  await button("Отправить запрос").click();
  await button("Отметить нарушение").nth(1).click();
  await expect(page.getByText(/Это IDOR/)).toBeVisible();
  await page.reload();
  await page.getByLabel("Кто может открыть рисунок?").selectOption("closed");
  await button("Применить и проверить").click();
  await expect(page.getByText("Проверка не пройдена")).toBeVisible();
  await page.getByLabel("Кто может открыть рисунок?").selectOption("owner");
  await button("Применить и проверить").click();
  await expect(page.getByText("Контракт закрыт")).toBeVisible();
  expect(calls).toEqual([
    "200:/__album/read/00",
    "200:/__album/read/01",
    "200:/__album/check/closed",
    "200:/__album/check/owner",
  ]);
  await page.reload();
  await expect(page.getByText("Контракт закрыт")).toBeVisible();
  await page.getByText("← Все контракты").click();
  await expect(page.getByText(/1 \/ 4 закрыто/)).toContainText("50 XP");
});
