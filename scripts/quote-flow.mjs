import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "docs/screenshots/after/quotes";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 768, height: 940 }, hasTouch: true });
p.setDefaultTimeout(6000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 180));
});
const btn = (name) => p.getByRole("button", { name, exact: true }).first().click();
const fill = (name, text) => p.getByLabel(name, { exact: true }).first().fill(text);
const click = (text) => p.getByText(text, { exact: true }).first().click();
async function shot(name) {
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/${name}.png` });
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
const tag = Date.now();
const customer = "Asha " + tag;
try {
  await p.goto((process.env.BASE || "http://localhost:5180") + "/#/");
  await p.fill('input[name="mobile"]', "9876500004");
  await p.click('button[type="submit"]');
  await p.fill(".otp input", "123456");
  await p.waitForSelector(".bottom-nav");
  await p.locator(".quote-shortcut .row").click();
  await p.waitForSelector(".q-metrics");
  await btn("Business Profile");
  await fill("Business name", "Reliable Floors");
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: await p.locator(".rewards-top").screenshot() });
  await btn("Use image");
  await p.waitForSelector('img[alt="Business logo"]');
  await shot("business");
  await btn("Save changes");
  await btn("My Rate Card");
  await p.waitForSelector(".q-service");
  if (await p.getByText("Confirm rates").count()) await btn("Confirm rates");
  await btn("Edit Italian Marble Floor Fixing");
  await fill("Rate (₹)", "140");
  await btn("Save service");
  await p.waitForSelector(".sheet", { state: "hidden" });
  await p.locator(".q-service input").first().check();
  await btn("Edit rates (1)");
  await fill("Value", "10");
  await btn("Update 1 rates");
  await p.getByText("₹154 / sq. ft.").first().waitFor();
  await btn("PDF");
  await p.waitForSelector(".q-paper canvas", { timeout: 15000 });
  await p.waitForFunction(() => document.querySelector("canvas")?.width > 600);
  await shot("rate-preview");
  await btn("Back");
  await btn("Customers");
  await btn("Add customer");
  await fill("Customer name", customer);
  await btn("Save customer");
  await p.getByText(customer).waitFor();
  await btn("Back");
  await btn("Create New Quotation");
  await p.getByLabel("Saved customer").selectOption({ label: customer });
  await btn("Continue");
  await p.locator(".q-service input").first().check();
  await p.locator(".q-service input").nth(1).check();
  await btn("Add selected (2)");
  await btn("Calculate quantity");
  await fill("Length (ft)", "25");
  await fill("Width (ft)", "20");
  await btn("Use 500 sq. ft.");
  await shot("items");
  await btn("Continue");
  await btn("Preview PDF");
  await p.waitForSelector(".q-paper canvas", { timeout: 15000 });
  await btn("Generate PDF");
  await p.getByText("Quotation ready").waitFor({ timeout: 16000 });
  await btn("Back");
  await p.locator(".q-quote .icon-btn").first().click();
  await click("Mark as accepted");
  await p.locator(".q-status.Accepted").first().waitFor();
  await p.locator(".q-quote .icon-btn").first().click();
  await click("Duplicate for another customer");
  await p.getByLabel("Customer name").waitFor();
  assert.equal(await p.getByLabel("Customer name").inputValue(), "");
  await btn("Exit");
  await p.setViewportSize({ width: 1366, height: 940 });
  await shot("duplicate");
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, (await p.locator("body").innerText()).slice(0, 650));
  await shot("flow-fail");
  throw e;
} finally {
  await browser.close();
}
