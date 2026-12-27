import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { readings } from "../src/studio/reading/library";

for (const width of [1366, 390])
  test(
    "Теория · чтение, поиск и сохранение при ширине " + width,
    async ({ page }, info) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 900 });
      const el = (s: string) => page.locator(s);
      const snap = async (name: string) => {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: info.outputPath(name + width + ".png"),
          fullPage: true,
          animations: "disabled",
        });
      };
      await page.goto(
        (process.env.CYBERRANK_PREVIEW
          ? pathToFileURL("dist/CyberRank.html").href
          : "/") + "#studio",
      );
      await el(".rd-cover").waitFor();
      await snap("start");
      await el(".rd-cover").click();
      const all = el(".rd-index a"),
        input = el(".rd-search input");
      await expect(all).toHaveCount(41);
      await snap("catalog");
      await input.fill("DIVA");
      await expect(all).toHaveCount(1);
      await all.first().click();
      await expect(el(".rd-note")).toContainText("зашифрован");
      await el(".rd-back").click();
      await input.fill("volatility");
      await expect(all).toHaveCount(1);
      await all.first().click();
      await expect(el(".rd-note")).toContainText("неполный");
      await el(".rd-back").click();
      await input.fill("неизвестноеслово");
      await expect(all).toHaveCount(0);
      await el(".rd-search button").click();
      await expect(all).toHaveCount(41);
      await all.first().click();
      for (const [i, r] of readings.entries()) {
        await expect(el(".rd-reader h1")).toHaveText(r.title);
        await expect(
          el('.rd-reader nav [aria-current="page"]'),
        ).toBeInViewport();
        await expect(el(".rd-sample code")).toHaveText(r.views[0][1]);
        await el(".rd-switch button").last().click();
        await expect(el(".rd-sample code")).toHaveText(r.views[1][1]);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await el(".rd-mark button").click();
        await expect(el(".rd-mark button")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        if (r.id === "recovery" || r.id === "groups" || r.id === "memory")
          await snap(r.id);
        if (i === 2) {
          await page.reload();
          await expect(el(".rd-mark button")).toHaveAttribute(
            "aria-pressed",
            "true",
          );
          await el(".rd-mark button").click();
          await expect(el(".rd-mark button")).toHaveAttribute(
            "aria-pressed",
            "false",
          );
          await el(".rd-mark button").click();
          await expect(el(".rd-mark button")).toHaveAttribute(
            "aria-pressed",
            "true",
          );
        }
        await el(".rd-next .rd-primary").click();
      }
      await expect(el(".rd-intro .rd-brow")).toContainText("41 из 41");
      await page.reload();
      await expect(el(".rd-intro .rd-brow")).toContainText("41 из 41");
      await el('.rd-index a[href="#studio/theory/groups"]').click();
      await el(".rd-practice").click();
      await expect(el(".rx-sql")).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
