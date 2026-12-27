import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { chromium } from "@playwright/test";

const root = resolve("dist");
const scope = "/cyberrank/";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg" };
let revision = 1;
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1");
    if (!url.pathname.startsWith(scope)) return response.writeHead(404).end();
    const file = resolve(root, url.pathname.slice(scope.length) || "index.html");
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    let bytes = await readFile(file);
    if (file.endsWith(sep + "index.html")) {
      bytes = bytes.toString("utf8").replace("<head>", '<head><meta name="test-revision" content="' + revision + '">');
    }
    if (revision === 2 && file.endsWith(sep + "sw.js")) {
      bytes = bytes.toString("utf8").replace(/const version = "([a-f0-9]+)";/, 'const version = "$1-test";');
    }
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store", ...(url.pathname.includes("/assets/") && { Vary: "Origin" }) }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
let browser;
try {
  await new Promise((done, reject) => server.once("error", reject).listen(0, "127.0.0.1", done));
  const home = "http://127.0.0.1:" + server.address().port + scope;
  browser = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(home);
  const manifest = await (await page.request.get(home + "manifest.webmanifest")).json();
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.some(({ sizes }) => sizes === "512x512"));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.locator('a[href="#studio/queries"]').click();
  await page.getByLabel("Запрос SQL").fill("SELECT job, state FROM events");
  await page.getByRole("button", { name: "Выполнить", exact: true }).click();
  await page.locator(".rx-sql .rr-ok").waitFor();
  await page.getByRole("link", { name: "К урокам" }).click();
  await page.getByRole("link", { name: "Все разделы" }).click();
  await page.getByRole("heading", { name: "Центр подготовки" }).waitFor();
  assert.equal(await page.locator('meta[name="test-revision"]').getAttribute("content"), "1");
  await page.getByRole("link", { name: "Дерево навыков" }).click();
  await page.getByRole("region", { name: "Дополнительные направления" }).waitFor();
  await context.setOffline(false);
  revision = 2;
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      document.documentElement.dataset.workerUpdated = "yes";
    }, { once: true });
    await registration.update();
  });
  await page.waitForFunction(() => document.documentElement.dataset.workerUpdated === "yes");
  await context.setOffline(true);
  await page.reload();
  assert.equal(await page.locator('meta[name="test-revision"]').getAttribute("content"), "2");
  console.log("PWA: manifest, offline navigation and cache update verified.");
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
