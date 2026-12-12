import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const dist = fileURLToPath(new URL("../../dist/", import.meta.url));
const origin = "https://panda-docs.test";
const pages = globSync("**/*.html", { cwd: dist }).sort();
assert.ok(
  pages.includes("sessions/index.html"),
  "Build the site with pnpm build first",
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  // Exercise the built pages and stylesheet without a web server or external requests.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = url.pathname.endsWith("/")
      ? url.pathname + "index.html"
      : url.pathname;
    return route.fulfill({ path: join(dist, path) });
  });
});
after(async () => {
  await browser?.close();
});

for (const width of [320, 834, 1440]) {
  test(`published pages keep their content readable at ${width}px`, async () => {
    await page.setViewportSize({ width, height: 900 });
    for (const file of pages) {
      await page.goto(`${origin}/${file}`);
      const problems = await page.locator("main").evaluate((main) => {
        const problems = [];
        const viewport = document.documentElement.clientWidth;
        for (const element of main.querySelectorAll(
          "h1, h2, h3, pre, video, .table-scroll, table, .command",
        )) {
          if (element.matches(".table-scroll table")) continue;
          const { left, right } = element.getBoundingClientRect();
          if (left < -1 || right > viewport + 1) {
            problems.push(`${element.tagName} extends beyond the viewport`);
          }
        }

        // Row labels and column headings must never break inside a word.
        for (const table of main.querySelectorAll("table")) {
          const labels = new Set([...table.tHead.rows[0].cells]);
          for (const row of table.rows) labels.add(row.cells[0]);
          for (const label of labels) {
            const text = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            for (let node = text.nextNode(); node; node = text.nextNode()) {
              for (const word of node.data.matchAll(/\S+/g)) {
                range.setStart(node, word.index);
                range.setEnd(node, word.index + word[0].length);
                if (range.getClientRects().length > 1) {
                  problems.push(
                    `Table label wraps inside “${word[0]}” in “${label.textContent}”`,
                  );
                }
              }
            }
          }
        }

        if (document.documentElement.scrollWidth > viewport + 1)
          problems.push("Page scrolls horizontally");
        if (main.querySelector("[data-panda-desk]"))
          problems.push("Retired desk controls");
        return problems;
      });
      assert.deepEqual(problems, [], file);
    }
  });
}

test("wide provider tables can be scrolled with a keyboard on mobile", async () => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(`${origin}/model-providers/`);
  const regions = page
    .getByRole("region")
    .filter({ has: page.getByRole("table") });
  const count = await regions.count();
  assert.ok(count > 0, "Expected at least one named table region");
  for (const region of await regions.all()) {
    await region.focus();
    assert.ok(
      await region.evaluate((element) => document.activeElement === element),
    );
    await region.press("ArrowRight");
    await page.waitForFunction(
      (element) => element.scrollLeft > 0,
      await region.elementHandle(),
      { timeout: 2000 },
    );
  }
});

test("cover interactions work on repeated use", async () => {
  await page.setViewportSize({ width: 881, height: 824 });
  await page.goto(origin + "/");
  const nose = page.getByRole("button", { name: "Boop Panda’s nose" });
  await nose.click();
  assert.equal(
    await page.locator(".portrait").getByRole("status").innerText(),
    "Boop!",
  );
  await nose.press("Enter");
  assert.equal(
    await page.locator(".portrait").getByRole("status").innerText(),
    "Prrrrr.",
  );
  const toggle = page.locator(".compact");
  await toggle.click();
  assert.equal(await toggle.innerText(), "Compact view");
  await toggle.click();
  assert.equal(await toggle.innerText(), "Expand video");
  await page.locator(".film summary").click();
  assert.match(
    await page.locator(".film details p").innerText(),
    /empty basket/i,
  );
  await page.getByText("Set up your first session").click();
  await page.locator(".outline summary").click();
  await page.locator(".outline a").first().click();
  assert.ok(await page.locator("h2:target").count());
});

test("chapter controls follow the film and public pages omit production credits", async () => {
  await page.goto(origin + "/");
  assert.deepEqual(
    await page
      .locator("[data-time]")
      .evaluateAll((nodes) => nodes.map((n) => Number(n.dataset.time))),
    [0, 8.76, 28.32, 39.24, 45.16],
  );
  for (const file of pages) {
    await page.goto(origin + "/" + file);
    assert.doesNotMatch(await page.content(), /\b(?:Lucy|Penny)\b|↗/i);
    const links = page.locator(".outline a");
    assert.equal(await links.count(), await page.locator("article h2").count());
    assert.equal(await links.locator("*").count(), 0);
    for (const link of await links.all()) {
      assert.ok(
        await link.evaluate(
          (a) => document.getElementById(a.hash.slice(1)) !== null,
        ),
      );
    }
  }
});

test("install feedback is announced separately and the reset is silent", async () => {
  await page.goto(origin + "/getting-started/");
  const command = page.locator(".command");
  const button = command.getByRole("button", { name: "Copy", exact: true });
  const status = command.getByRole("status");
  await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await button.click();
  assert.equal(await button.getAttribute("aria-live"), null);
  await status
    .filter({ hasText: "Copied" })
    .waitFor({ state: "attached", timeout: 3000 });
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    "brew install matt-riley/tools/panda",
  );
  await page.waitForFunction(
    () => document.querySelector("[data-copy]").textContent === "Copy",
    null,
    { timeout: 4000 },
  );
  assert.equal(await status.textContent(), "");

  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new Error("Denied");
    };
  });
  await button.press("Enter");
  assert.equal(await status.textContent(), "Selected");
  assert.equal(
    await page.evaluate(() => window.getSelection().toString()),
    "brew install matt-riley/tools/panda",
  );
});
