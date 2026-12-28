// Run with npm run test:reader -w @feedyarder/web and a local Chrome installation.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { build } from "vite";

const origin = "http://reader.test";
const createdAt = "2026-01-01T00:00:00.000Z";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const stories = Array.from({ length: 300 }, (_, i) => ({
  id: id(i),
  feedId: id(1000),
  feedTitle: "Example",
  title: "A story with a title that wraps on mobile " + i,
  url: null,
  author: null,
  contentHtml: null,
  summaryText: "Article text. ".repeat(80),
  publishedAt: createdAt,
  createdAt,
  isRead: false,
  isStarred: false,
  media: {
    kind: null,
    durationSeconds: null,
    enclosureUrl: null,
    imageUrl: null,
    mimeType: null,
    playerUrl: null,
  },
}));

let browser;
const files = new Map();
before(async () => {
  const result = await build({
    logLevel: "error",
    define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify("/fixture") },
    build: { write: false },
  });
  for (const file of result.output) {
    files.set(
      "/" + file.fileName,
      file.type === "chunk" ? file.code : file.source
    );
  }
  browser = await chromium.launch({ channel: "chrome" });
});
after(async () => browser?.close());

for (const width of [1280, 390]) {
  test(
    "keyboard, accordion and endless scrolling at " + width + "px",
    async (t) => {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      t.after(() => page.close());
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const requests = [];
      // Fulfill every request locally, including the production bundle.
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        const path = url.pathname;
        if (path === "/reader")
          return route.fulfill({
            contentType: "text/html",
            body: files.get("/index.html"),
          });
        if (files.has(path))
          return route.fulfill({
            contentType: path.endsWith(".css")
              ? "text/css"
              : "application/javascript",
            body: files.get(path),
          });
        const json = (body) => route.fulfill({ json: body });
        if (path === "/fixture/setup/status")
          return json({ setupCompleted: true });
        if (path === "/fixture/me")
          return json({ id: id(500), username: "reader", createdAt });
        if (path === "/fixture/feeds" || path === "/fixture/folders")
          return json([]);
        if (path.endsWith("/similar"))
          return json({ status: "ready", count: 0, hasMore: false, items: [] });
        if (path === "/fixture/items") {
          const start = Number(url.searchParams.get("cursor"));
          requests.push(start);
          return json({
            items: stories.slice(start, start + 100),
            nextCursor: start < 200 ? String(start + 100) : null,
          });
        }
        return route.abort();
      });
      await page.goto(origin + "/reader");
      const key = (k) => page.keyboard.press(k);
      const row = (i) => page.locator('[data-index="' + i + '"]');
      const aligned = async (i) => {
        await page.waitForFunction((index) => {
          const current = document.querySelector(".story-slot-open");
          return (
            current?.dataset.index === String(index) &&
            Math.abs(current.getBoundingClientRect().top - 6) < 2
          );
        }, i);
        assert.equal(await page.locator(".story-expanded").count(), 1);
      };
      await row(0).locator(".story-row-active").waitFor();
      await key("/");
      assert.equal(await page.locator('input[type="search"]:focus').count(), 1);
      await key("Escape");
      await key("o");
      await aligned(0);
      await key("j");
      await aligned(1);
      await key("ArrowUp");
      await aligned(0);
      // Mimic a delayed media load; the next row must move below the body.
      await page.locator(".story-body").evaluate((el) => {
        el.style.height = "1500px";
      });
      await page.waitForFunction(() => {
        const first = document.querySelector('[data-index="0"]');
        const second = document.querySelector('[data-index="1"]');
        return (
          first.offsetHeight > 1500 &&
          Math.abs(
            first.getBoundingClientRect().bottom -
              second.getBoundingClientRect().top
          ) < 2
        );
      });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await row(99).waitFor({ state: "attached" });
      await row(100).waitFor({ state: "attached" });
      assert.equal(await row(0).locator(".story-expanded").count(), 1);
      await key("ArrowDown");
      await aligned(1);
      assert.deepEqual(requests, [0, 100]);
      await key("Enter");
      await page.locator(".story-expanded").waitFor({ state: "detached" });
      for (let i = 0; i < 45; i++) await key("j");
      await page.waitForFunction(() => {
        const rect = document
          .querySelector('[data-index="46"] .story-row-active')
          ?.getBoundingClientRect();
        return rect && rect.top >= 0 && rect.bottom <= innerHeight + 1;
      });
      assert.ok((await page.locator(".story-row").count()) < 80);
      await key("k");
      await row(45).locator(".story-row-active").waitFor();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.locator(".load-more-row").waitFor({ state: "detached" });
      assert.deepEqual(requests, [0, 100, 200]);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await row(299).locator("button").click();
      await aligned(299);
      assert.deepEqual(errors, []);
    }
  );
}
