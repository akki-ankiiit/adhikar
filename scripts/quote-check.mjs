import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const out = process.env.OUT || "docs/screenshots/after/quotes";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 320, height: 740 } });
p.setDefaultTimeout(5500);
p.on("pageerror", (e) => console.log("ERROR", e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 200));
});
const btn = (name) => p.getByRole("button", { name, exact: true }).first().click();
const fill = (name, text) => p.getByLabel(name, { exact: true }).first().fill(text);
async function shot(name) {
  await p.waitForTimeout(330);
  await p.screenshot({ path: `${out}/${name}.png` });
  const overflow = await p.evaluate(() =>
    [...document.querySelectorAll(".qm *")]
      .filter(
        (x) =>
          x.clientWidth &&
          x.scrollWidth > x.clientWidth + 2 &&
          !x.closest(".filters,.q-paper") &&
          !["INPUT", "SELECT"].includes(x.tagName),
      )
      .map((x) => x.className + ":" + x.scrollWidth + " / " + x.clientWidth),
  );
  if (overflow.length) console.log(name, overflow.slice(0, 6));
}
try {
  await p.goto((process.env.BASE || "http://localhost:5180") + "/#/");
  await p.fill('input[name="mobile"]', "9876500001");
  await p.click('button[type="submit"]');
  await p.fill(".otp input", "123456");
  await p.waitForSelector(".bottom-nav");
  await p.locator(".quote-shortcut .row").click();
  await p.waitForSelector(".q-metrics");
  await shot("dashboard");
  await btn("Create New Quotation");
  await fill("Customer name", "Mehta " + Date.now());
  await fill("Project / site name", "Marble floor");
  await shot("client");
  await btn("Continue");
  await p.waitForSelector(".q-service");
  await shot("services");
  await fill('Search services', 'Italian Marble Floor Fixing');
  await btn('Select all');
  await fill('Search services', '');
  await p.getByRole('tab', {name: /Selected/}).click();
  await p.locator('.q-service input:checked').waitFor();
  await p.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
  await shot('services-selected');
  await p.evaluate(() => (document.documentElement.dataset.theme = 'light'));
  await btn("Add selected (1)");
  await p.locator(".q-item, .sheet-foot .btn").first().waitFor();
  if (await p.getByText("Confirm rates").count()) await btn("Confirm rates");
  await p.getByLabel("Extra for upper floors").check();
  await p.getByLabel("Floor", { exact: true }).selectOption("1");
  await fill("Quantity (sq. ft.)", "500");
  await shot("items");
  await btn("Continue");
  await fill("Business name", "Shree Marble Works");
  await p.locator("summary").filter({ hasText: "Payment & bank" }).click();
  await fill("Advance (%)", "25");
  await btn("Preview PDF");
  await p.waitForSelector(".q-paper canvas", { timeout: 15000 });
  await p.waitForFunction(() => document.querySelector("canvas")?.width > 600);
  await shot("preview");
  await btn("Generate PDF");
  await p.getByText("Quotation ready").waitFor({ timeout: 15000 });
  await p.waitForSelector(".q-paper");
  await shot("success");
  const dl = p.waitForEvent("download");
  await btn("Download PDF");
  await (await dl).saveAs(out + "/quote.pdf");
  await btn("Back");
  await p.waitForSelector(".q-metrics");
  await shot("history");
  for (const width of [320, 768, 1366]) {
    await p.setViewportSize({ width, height: 844 });
    await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await shot("dark" + width);
  }
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(0, 550));
  await shot("failed");
  throw e;
} finally {
  await browser.close();
}
