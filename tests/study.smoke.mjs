import { chromium } from "@playwright/test";
import { appLessons } from "../src/course.ts";
import { challenges } from "../src/studio/challenges.ts";
import { dials, trials } from "../src/studio/models.ts";
import { readableChoices } from "../src/distractors.ts";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 850 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(2500);
  page.on("pageerror", console.error);
  await page.goto(pathToFileURL("dist/CyberRank.html").href);
  const press = async (l) => l.evaluate((el) => el.click());
  const next = () => press(page.locator(".cr-action"));
  for (const l of appLessons) {
    const id = l.id;
    console.log(id);
    await page.evaluate((id) => (location.hash = "learn/" + id + "/1"), id);
    await page.getByRole("heading", { name: l.title, exact: true }).waitFor();
    const buttons = page.locator(".experiment button");
    await press(buttons.nth(1));
    await press(buttons.nth(2));
    await next();
    const d = dials[id];
    if (d) {
      const n = Array.from({ length: d.max + 1 }, (_, i) => i).find(
        (i) => d.run(i)[1],
      );
      await page.getByRole("slider").fill(String(n));
    } else {
      await press(
        page.getByText(trials[id][id.length % 2 === 0 ? 4 : 3], {
          exact: true,
        }),
      );
      await press(page.locator("button[role=switch][aria-checked=false]"));
    }
    await next();
    if (challenges[id]) {
      const input = page.getByLabel("Твой ответ");
      await input.fill("?");
      await input.press("Enter");
      await page.locator(".cr-retry").waitFor();
      await input.fill(challenges[id][2]);
      await input.press("Enter");
    } else
      await press(
        page
          .locator(".experiment")
          .getByText(readableChoices(l.answers, l.correct)[l.correct], {
            exact: true,
          }),
      );
    await page.locator(".cr-action").waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
      id,
    );
  }
  await page.reload();
  await page.locator(".cr-level").waitFor();
  assert.match(await page.locator(".cr-level").innerText(), /36/);
  console.log("All 100 course topics passed and saved.");
} finally {
  await b.close();
}
