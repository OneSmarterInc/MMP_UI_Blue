import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { readFileSync, mkdirSync } from "node:fs";
const screens = JSON.parse(readFileSync("src/screens.json", "utf8"));
assert.equal(screens.length, 48);
assert.equal(new Set(screens.map((s) => s.file)).size, 48);
assert.deepEqual(
  screens.map((s) => s.number),
  Array.from({ length: 54 }, (_, i) => i + 30).filter(
    (n) => ![54, 55, 76, 77, 79, 80].includes(n),
  ),
);
mkdirSync(".review", { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1", port: 4185 } });
const base = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.MMP_BROWSER || "msedge",
  });
  const desktop = { width: 1367, height: 800 };
  const page = await browser.newPage({ viewport: desktop });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(5000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const input = (name) => page.getByLabel(name, { exact: true });
  const go = async (file) => {
    await page.goto(base + "?screen=" + file);
    await page.locator("main section").first().waitFor();
    await page
      .getByText("Loading records…")
      .first()
      .waitFor({ state: "hidden" });
  };
  const main = page.locator("main");
  const rows = main.locator("tbody tr");
  const btn = (label, loc = main) =>
    loc.getByRole("button", { name: label, exact: true }).first();
  const press = (label) => btn(label).click();
  const dialog = page.getByRole("dialog").last();
  const accept = (label) => btn(label, dialog).click();
  const find = async (term) => {
    await input("Search").fill(term);
    await press("Search");
    await page
      .getByText("Loading records…")
      .first()
      .waitFor({ state: "hidden" });
  };
  if (!process.argv.includes("--workflows")) {
    for (const s of screens) {
      await go(s.file);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page.locator(".path").innerText(),
        "Pension / " + s.file + ".aspx",
      );
      assert.equal(await main.locator("select:disabled").count(), 0, s.file);
      assert.doesNotMatch(
        await main.innerText(),
        /unavailable|could not be loaded|missing fixture|removed record|no matching records/i,
        s.file,
      );
      if (s.file.endsWith("SUB") || s.grids) await rows.first().waitFor();
      if (await main.locator("table").count())
        assert.ok((await rows.count()) > 0, s.file);
      for (const width of [1367, 1920, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 820 });
        const issues = await page.evaluate(() => {
          const issues = [];
          if (document.documentElement.scrollWidth > innerWidth)
            issues.push("window overflow");
          const controls = Array.from(
            document.querySelectorAll("button,.field,.choice,h1,h2,legend"),
          ).filter((e) => !e.closest(".scroll"));
          const boxes = controls.map((el) => el.getBoundingClientRect());
          controls.forEach((el, i) => {
            const a = boxes[i];
            if (a.left < -1 || a.right > innerWidth + 1)
              issues.push("clipped: " + el.textContent);
            boxes.slice(i + 1).forEach((b, j) => {
              if (
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
              )
                issues.push(
                  "overlap: " +
                    el.textContent +
                    " / " +
                    controls[i + j + 1].textContent,
                );
            });
          });
          return issues;
        });
        assert.deepEqual(
          issues,
          [],
          s.file + " at " + width + "px: " + issues.join(", "),
        );
        if (
          width === 1367 ||
          ([30, 37, 39, 44, 68].includes(s.number) && width === 390)
        )
          await page.screenshot({
            path: ".review/demo-" + s.number + "-" + width + ".png",
            fullPage: true,
          });
      }
    }
    console.log(
      "Verified all 48 screens at 6 widths, loaded grids and reports.",
    );
  }
  await page.setViewportSize(desktop);
  if (!process.argv.includes("--layout")) {
    await import("./workflows.mjs").then((m) =>
      m.verify({
        page,
        go,
        base,
        main,
        rows,
        btn,
        press,
        dialog,
        accept,
        find,
        input,
        click,
      }),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
