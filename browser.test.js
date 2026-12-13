import { chromium } from "playwright";
import assert from "node:assert/strict";
delete process.env.OPENAI_API_KEY;
const { server } = await import("./server.js");
const browser = await chromium.launch();
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 960 } });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.waitForSelector(".card:nth-child(6)");
    await page.waitForFunction(() =>
      document.querySelector("#mode").textContent.includes("локальный"),
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 1440 && process.env.SCREENSHOT)
      await page.screenshot({ path: "demo.png", fullPage: true });
    const click = (s) => page.locator(s).click();
    const count = (n) =>
      page.waitForFunction(
        (n) => document.querySelectorAll(".card").length === n,
        n,
      );
    await click(".ideas button:first-child");
    await count(2);
    await click(".ideas button:nth-child(2)");
    await count(1);
    assert.equal(await page.locator(".card h3").textContent(), "Cloud 02");
    await page.fill("input", "до 1000");
    await page.press("input", "Enter");
    await count(0);
    await click("#grid button");
    await count(6);
    await click('[data-pick="orbit"]');
    await click('[data-pick="dot"]');
    await click("#compare");
    assert.equal(await page.locator(".line").count(), 2);
    await click('#panel [data-add="dot"]');
    await click('#panel [data-add="dot"]');
    assert.match(await page.locator("#panel h3").innerText(), /9\s980/);
    await click('[data-sub="dot"]');
    await click("#checkout");
    assert.equal(await page.locator("#bag b").textContent(), "0");
    await click("#close");
    await click("#clear");
    await click(".ideas button:nth-child(3)");
    await count(2);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "chat, budget, reset, comparison, cart, checkout, classifier",
    );
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
