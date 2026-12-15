import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test("Второй я · " + width, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.GAME_PREVIEW || "/");
    const el = (s: string) => page.locator(s);
    const click = (s: string) => el(s).first().click({ timeout: 5000 });
    const check = async (name: string) => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (!["street"].includes(name))
        await expect(el(".ii")).not.toHaveCSS("background-image", "none");
      if (await el(".ii-talk span").count())
        await expect(el(".ii-talk span")).not.toBeEmpty();
      if (process.env.GAME_PREVIEW)
        await page.screenshot({ path: "/tmp/ii" + width + name + ".jpg" });
    };
    await click('a[href="#game"]');
    await expect(el(".ii-poster")).toBeVisible();
    await check("start");
    await click(".ii-go");
    const talk = async (n: number) => {
      for (let i = 0; i < n; i++) await click(".ii-talk");
    };
    await talk(4);
    await check("street");
    await click(".ii-cut");
    await click(".ii-cut");
    await expect(el(".ii-talk span")).toContainText("машину");
    await el(".ii-talk").hover();
    await expect(el(".ii-talk")).toHaveCSS(
      "background-image",
      /linear-gradient/,
    );
    await check("bar");
    await talk(6);
    await click(".ii-phone button");
    const copy = width === 390;
    await check("choice");
    await click(
      copy ? ".ii-choice button:last-child" : ".ii-choice button:first-of-type",
    );
    await talk(copy ? 5 : 8);
    await talk(4);
    await check("pc");
    await click(".ii-chat>button");
    await click(".ii-tabs button:nth-child(2)");
    const answer = async (s: string) => {
      await el(".ii-chat input").fill(s);
      await click(".ii-chat form button");
    };
    await answer("S17");
    await expect(el(".ii-chat [role=status]")).not.toBeEmpty();
    await answer("S42");
    await page.reload();
    await click(".ii-poster .ii-go");
    await click(".ii-tabs button:nth-child(2)");
    await click("article:has-text('S42') button");
    await click(".ii-tabs button:nth-child(3)");
    await answer("21:16");
    await talk(copy ? 5 : 4);
    await check("yard");
    await talk(1);
    await expect(el(".ii h1")).toHaveText(copy ? "Отражение" : "Чужой голос");
    await expect(page.getByText("Изменить решение")).toHaveCount(0);
    await page.reload();
    await click(".ii-poster .ii-go");
    await talk(8);
    await talk(9);
    await check("archive");
    for (const n of ["01", "02", "03", "04"]) {
      await click("article button:has-text('Дубль " + n + "')");
      await click(".ii-add");
    }
    await click(".ii-chat .ii-go");
    await talk(5);
    await click(".ii-apps>button");
    await click("button:has-text('Проверить L07')");
    await click("button:has-text('Отключить L07')");
    await talk(9);
    await expect(el(".ii-phone")).toContainText("Алексей Сомов");
    if (copy) {
      await page.reload();
      await page.getByText("Начать третью главу").click();
    } else await click(".ii-phone button");
    const dialogue = async () => {
      await expect(el(".ii-talk")).toBeVisible();
      for (let i = 0; i < 36 && (await el(".ii-talk").count()); i++)
        await click(".ii-talk");
    };
    const hit = async (s: string) =>
      page.getByRole("button", { name: s }).first().click({ timeout: 4000 });
    const done = async () => {
      await click(".ii-apps .ii-go");
      await expect(el(".ii-apps small").first()).toHaveText("В блокнот Миши");
      await click(".ii-apps .ii-go");
    };
    const slide = async (i: number, v: string) => {
      await el("input[type=range]").nth(i).focus();
      await page.keyboard.press(v);
    };

    await click(".ii-talk");
    await click(".ii-prev");
    await dialogue();
    await check("mail");
    await hit("Спросить Даню");
    await hit("Покажи, где искать");
    for (const n of ["Акт передачи", "Профиль создан", "Мои продажи"])
      await hit(n);
    await done();
    await dialogue();
    await hit("показать весь день");
    await hit("21:16");
    await hit("21:22");
    await done();
    await check("kitchen");
    await dialogue();
    await check("pasha");
    await hit("Июнь · Оплата");
    await hit("Вчера · Съёмка");
    await hit("Указать профиль 908");
    await click(".ii-apps .ii-go");
    await dialogue();
    await hit("Карточка планшета");
    await click("article:has-text('T-04') button");
    await click(".ii-apps .ii-go");
    await dialogue();
    await check("editor");
    await slide(0, "End");
    await slide(1, "End");
    await check("editor-open");
    await done();
    await dialogue();
    await slide(0, "ArrowRight");
    await slide(0, "ArrowRight");
    await slide(0, "ArrowRight");
    await done();
    await dialogue();
    for (const n of ["Городской канал", "Отчёт Веры", "Наклейка Лёхи"])
      await hit(n);
    await click("article:has-text('d531') button:last-child");
    await click(".ii-apps .ii-go");
    await dialogue();
    await hit("Сохранить кадр");
    await slide(0, "End");
    await hit("Сохранить кадр");
    await el(
      ".ii-apps input[type=numeric],.ii-apps input[inputmode=numeric]",
    ).fill("7184");
    await done();
    await dialogue();
    for (const n of ["Голос Миши", "Коробка с ключом", "Зал кафе"])
      await hit(n);
    await done();
    await dialogue();
    for (const n of ["Адрес ·", "Зритель ·", "Костя ·"]) await hit(n);
    await check("privacy");
    await done();
    for (let i = 0; i < 3; i++) await click(".ii-apps .ii-go");
    await done();
    await dialogue();
    await hit("Журнал сообщений");
    await click("article:has-text('V13') button");
    await click(".ii-apps .ii-go");
    await dialogue();
    await check("snow");
    await click(".ii-camera button");
    await dialogue();
    await expect(el(".ii-credits")).toContainText("Конец истории");
    await check("ending");
    await page.reload();
    await click(".ii-poster .ii-go");
    await expect(el(".ii-credits")).toContainText("Конец истории");
    await click(".ii-top a");
    await expect(el(".game-link").first()).toBeVisible();
    expect(errors).toEqual([]);
  });
