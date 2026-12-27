import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";

for (const width of [1366, 390])
  test("Практические комнаты · " + width, async ({ page }, info) => {
    test.setTimeout(75000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    const el = (selector: string) => page.locator(selector);
    const next = el(".rr-end .rr-go");
    const capture = async (name: string) => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations === 1)
          .forEach((a) => a.finish()),
      );
      await page.screenshot({
        path: info.outputPath(name + width + ".png"),
        fullPage: true,
      });
    };
    await page.goto(
      (process.env.CYBERRANK_PREVIEW
        ? pathToFileURL("dist/CyberRank.html").href
        : "/") + "#studio",
    );
    await expect(el(".rr-links a")).toHaveCount(7);
    await capture("rooms");
    const input = el(".rr-console input");
    const send = async (line: string) => {
      await input.fill(line);
      await input.press("Enter");
    };
    await el('.rr-links a[href="#studio/office"]').click();
    await el(".rr-form button").click();
    await expect(el(".rr-hint")).toContainText("Конфликт");
    await expect(next).toHaveCount(0);
    for (const [i, n] of [15, 78, 71, 150].entries()) {
      if (i === 2) await page.reload();
      await page.getByLabel("Адрес ноутбука").fill(String(n));
      if (i > 1)
        await page
          .getByLabel("Шлюз", { exact: true })
          .fill(i === 2 ? "65" : "129");
      await el(".rr-form button").click();
      await expect(next).toBeVisible();
      if (i === 2) await capture("route");
      await next.click();
    }
    for (const [i, line] of [
      "pwd",
      "ls",
      "cd print",
      "cat jobs.log",
      "grep P-42 jobs.log",
      "cp jobs.log ../report/",
    ].entries()) {
      if (i === 4) {
        await send("grep P-41 jobs.log");
        await expect(next).toHaveCount(0);
      }
      await send(line);
      await expect(next).toBeVisible();
      if (i === 4) await capture("shell");
      await next.click();
    }
    for (const [i, path] of [
      "/api/jobs/P-42",
      "/api/jobs",
      "/api/jobs/P-44",
      "/api/jobs/P-44",
    ].entries()) {
      await el(".rx-browser button").click();
      const answer = el(".rx-http input");
      if (!i) {
        await el(".rx-request").filter({ hasText: "/logo.svg" }).click();
        await answer.fill("PAPER_EMPTY");
        await el(".rr-form button").click();
        await expect(el(".rr-hint")).toContainText("значок");
        await expect(next).toHaveCount(0);
      }
      await el(".rx-request")
        .filter({ has: page.getByText(path, { exact: true }) })
        .click();
      if (i === 0 || i === 3) await el(".rx-tabs button").last().click();
      const data = await el(".rx-payload pre").innerText();
      await answer.fill(
        [
          "PAPER_EMPTY",
          "/api/jobs/P-44",
          data.match(/R-\d+/)?.[0] ?? "",
          "09:20",
        ][i],
      );
      await el(".rr-form button").click();
      await expect(next).toBeVisible();
      if (i === 0) await capture("http");
      if (i === 2) await capture("headers");
      await next.click();
    }
    for (const [i, line] of [
      "cat jobs.log | grep PRINTED",
      "grep PRINTED jobs.log | wc -l",
      "grep P-42 jobs.log > report.txt",
      "grep P-45 jobs.log >> report.txt",
    ].entries()) {
      if (i === 3) {
        await page.reload();
        await send("grep P-45 jobs.log > report.txt");
        await expect(el(".rr-console pre")).toContainText("сотрёт");
        await expect(next).toHaveCount(0);
      }
      await send(line);
      await expect(next).toBeVisible();
      if (i === 3) {
        await send("cat report.txt");
        await expect(el(".rr-console pre")).toContainText("09:23");
        await capture("report");
      }
      await next.click();
    }
    const editor = el(".rx-edit textarea");
    const run = async (sql: string) => {
      await editor.fill(sql);
      await el(".rx-edit button").click();
    };
    await run("SELECT * FROM events");
    await expect(el(".rr-hint")).toContainText("столбцы");
    await expect(next).toHaveCount(0);
    for (const [i, sql] of [
      "SELECT job, state FROM events",
      "select time,state from events where job='P-42'",
      "select state from events where job='P-42' order by time desc limit 1",
      "SELECT job, COUNT(*) FROM events GROUP BY job",
      "SELECT e.job, j.room FROM events e JOIN jobs j ON e.job=j.job WHERE e.state='PAPER_EMPTY'",
    ].entries()) {
      if (i === 2) {
        await run("SELECT 'PRINTED' FROM events ORDER BY time LIMIT 1");
        await expect(el(".rr-hint")).toContainText("при смене записей");
        await expect(next).toHaveCount(0);
      }
      await run(sql);
      await expect(next).toBeVisible();
      if (i === 3) await capture("sql");
      await next.click();
    }
    for (const [i, count] of [2, 2, 3].entries()) {
      if (!i) {
        await el(".rx-controls button").click();
        await expect(el(".rr-hint")).toContainText("Ложных тревог 1");
        await expect(next).toHaveCount(0);
      }
      await page.getByLabel("Порог").fill(String(count));
      if (i) await page.getByLabel("Окно").fill("4");
      await el(".rx-controls button").click();
      await expect(next).toBeVisible();
      if (i === 2) await capture("alerts");
      await next.click();
    }
    await el(".rx-browser button").click();
    await el(".rx-request").filter({ hasText: "/desk/cancel" }).click();
    await el(".rx-http input").fill("R-807");
    await el(".rr-form button").click();
    await next.click();
    await send("grep 09:22:11 access.log");
    await expect(next).toHaveCount(0);
    await send("grep R-807 access.log");
    await expect(next).toBeVisible();
    await capture("audit");
    await next.click();
    await run(
      "SELECT time, state FROM events WHERE job='P-45' ORDER BY time DESC LIMIT 1",
    );
    await expect(el(".rr-ok")).toContainText("нет подтверждения отмены");
    await next.click();
    await page.reload();
    await expect(el(".rr-practice .cr-heading span")).toContainText("29 из 29");
    expect(errors).toEqual([]);
  });
