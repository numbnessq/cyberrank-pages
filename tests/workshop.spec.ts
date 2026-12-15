import { test, expect } from "@playwright/test";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";

const tasks = {
  B1: [
    /^Ира(\d+) · GET .*владелец Ира\1$/,
    /^Ира\d+ · GET .*владелец Лев/,
    { identity: "session", access: "owner", methods: "all" },
  ],
  C1: [
    /Автор = O'Neil/,
    /Город = ТЕСТ-УСЛОВИЕ/,
    { author: "bind", city: "bind", index: "keep" },
  ],
  C4: [
    /Сохранить и прочитать · Спасибо/,
    /<mark>/,
    { output: "escape", bold: "yes", csp: "deny" },
  ],
  C8: [
    /Выдача · a\/paper/,
    /Соседняя папка/,
    { path: "canonical", root: "folder" },
  ],
  B5: [
    /Открыть профиль/,
    /после выхода/,
    { login: "renew", logout: "revoke", ttl: "short" },
  ],
} as const;

for (const width of [360, 1280])
  test("Мастерская · локальные отчёты " + width, async ({ page }, info) => {
    test.setTimeout(220000);
    page.setDefaultTimeout(4000);
    await page.setViewportSize({ width, height: 820 });
    const errors: string[] = [];
    let origin = "";
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("request", (r) => {
      if (
        r.url().startsWith("http") &&
        ![origin, "http://127.0.0.1:4187"].includes(new URL(r.url()).origin)
      )
        errors.push(r.url());
    });
    await page.goto("/#pentest");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    for (const name of ["lab.py", "check.py"]) {
      if (name === "check.py")
        await page.getByText("Проверка из терминала").click();
      const event = page.waitForEvent("download");
      await button("Скачать " + name).click();
      await (await event).saveAs(info.outputPath(name));
    }
    const cwd = info.outputDir;
    execFileSync("python3", ["check.py", "all"], { cwd });
    const server = spawn("python3", ["lab.py", "--port", "0"], { cwd });
    try {
      const [url] = await once(server.stdout, "data");
      origin = new URL(String(url).trim()).origin;
      const plan = JSON.parse(
        execFileSync(
          "python3",
          [
            "-B",
            "-c",
            `
import json
from lab import CATALOG
result={}
for code, cls in list(CATALOG.items())[5:]:
 c=cls()
 result[code]=[c.reference, getattr(c,"all_issues",False)]
print(json.dumps(result))`,
          ],
          { cwd, encoding: "utf8" },
        ),
      ) as Record<string, [Record<string, string>, boolean]>;
      for (const code of [...Object.keys(tasks), ...Object.keys(plan)]) {
        const known = tasks[code as keyof typeof tasks];
        await page.goto(origin + "/#" + code);
        await expect(page.locator("#meta")).toContainText(code + " · ");
        const select = page.locator("#probe");
        const record = async (re: RegExp, label: string) => {
          const id = (
            await select.locator("option").allTextContents()
          ).findIndex((s) => re.test(s));
          expect(id).toBeGreaterThanOrEqual(0);
          await select.selectOption(String(id));
          await page.locator("#send").click();
          const entry = page
            .locator(".entry")
            .filter({ has: page.locator("p").filter({ hasText: re }) });
          await entry.getByRole("button", { name: label }).click();
        };
        const policy = known ? known[2] : plan[code][0];
        if (known) {
          await record(known[0], "Штатный ответ");
          await record(known[1], "Нарушение");
        } else {
          const { seed } = await page.evaluate(
            async (code) => await (await fetch("/state/" + code)).json(),
            code,
          );
          const [normal, issue] = JSON.parse(
            execFileSync(
              "python3",
              [
                "-B",
                "-c",
                `
import sys,json
from lab import CATALOG
c=CATALOG[sys.argv[1]](sys.argv[2])
print(json.dumps([next(i for i,p in enumerate(c.probes) if p.normal),next(i for i,p in enumerate(c.probes) if c.run(p,c.initial)!=p.expected)]))`,
                code,
                seed,
              ],
              { cwd, encoding: "utf8" },
            ),
          );
          const count = await select.locator("option").count();
          const probes = plan[code][1]
            ? Array.from({ length: count }, (_, i) => i)
            : [normal, issue];
          for (const [idx, i] of probes.entries()) {
            await select.selectOption(String(i));
            await page.locator("#send").click();
            await expect(page.locator(".entry")).toHaveCount(idx + 1);
            if (i === normal || i === issue)
              await page
                .locator(".entry")
                .first()
                .getByRole("button", {
                  name: i === normal ? "Штатный ответ" : "Нарушение",
                })
                .click();
          }
        }
        for (let i = 1; i <= 3; i++) {
          await page.locator("#hint").click();
          await expect(page.locator("#hints p")).toHaveCount(i);
        }
        await page
          .locator("#finding")
          .fill("Приложен ошибочный ответ второй пробы");
        await page
          .locator("#impact")
          .fill("Нарушена изоляция данных участников");
        for (const [key, value] of Object.entries(policy))
          await page.locator('select[name="' + key + '"]').selectOption(value);
        const field = page.locator("#policy select").first();
        const original = await field.inputValue();
        await field.selectOption(
          (
            await field
              .locator("option")
              .evaluateAll((opts) =>
                opts.map((o) => (o as HTMLOptionElement).value),
              )
          ).find((t) => t && t !== original)!,
        );
        await page.locator("#submit").click();
        await expect(page.locator("#result")).toContainText(
          "Проверка не пройдена",
        );
        await field.selectOption(original);
        await page.locator("#submit").click();
        await expect(page.locator("#result")).toContainText(
          "Повторная проверка пройдена",
        );
        await expect(page.locator("#result")).toContainText("85/100");
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        if (code === "F5") {
          await button("Проверить подпись запуска").click();
          await expect(button("Подпись подтверждена")).toBeVisible();
        }
        const event = page.waitForEvent("download");
        await button("Скачать отчёт").click();
        const file = info.outputPath(code + ".json");
        await (await event).saveAs(file);
        execFileSync("python3", ["check.py", code, "--report"], {
          cwd,
          input: readFileSync(file),
        });
        await page.reload();
        await expect(page.locator("#result")).toContainText(
          "Повторная проверка пройдена",
        );
        await expect(page.locator("#tasks")).toBeEnabled();
        await button("Новый вариант").click();
        await button("Сбросить").click();
        await expect(page.locator("#log")).toContainText("Пока нет записей");
        await page.goto("/#pentest");
        await page.locator(".workshop input").setInputFiles(file);
        await expect(page.locator(".workshop [role=status]")).toContainText(
          "сохранён",
        );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
      await page.reload();
      await expect(page.locator(".workshop small").first()).toContainText(
        "45 из 45",
      );
      expect(errors).toEqual([]);
    } finally {
      server.kill();
    }
  });
