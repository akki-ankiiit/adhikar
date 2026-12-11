import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:5180";
const OUT = process.env.OUT || "docs/screenshots/after";
const only = process.argv.slice(2);
const b = await chromium.launch();
const errors = [];

async function session(role, mobile, { dark = false, width = 390, height = 844 } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? "dark" : "light", hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${role}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !m.text().includes("favicon") && errors.push(`${role}: ${m.text()}`));
  await p.goto(BASE + "/#/");
  await p.waitForSelector(".auth-screen", { timeout: 5000 });
  await p.fill('input[name="mobile"]', mobile);
  await p.click('button[type="submit"]');
  await p.waitForSelector(".otp input");
  await p.fill(".otp input", "123456");
  await p.waitForSelector(".bottom-nav", { timeout: 6000 });
  await p.waitForTimeout(900);
  return p;
}
async function shot(p, name, { full = false, wait = 700 } = {}) {
  await p.waitForTimeout(wait);
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  if (full) {
    const h = await p.evaluate(() => document.querySelector(".app-scroll").scrollHeight);
    await p.setViewportSize({ width: p.viewportSize().width, height: Math.min(h, 6000) });
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/${name}-full.png` });
    await p.setViewportSize({ width: p.viewportSize().width, height: 844 });
  }
}
const go = async (p, path) => { await p.evaluate((x) => (location.hash = x), path); };

const run = (n) => !only.length || only.includes(n);

if (run("auth")) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`auth: ${e.message}`));
  await p.goto(BASE + "/#/");
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}/01-splash.png` });
  await p.waitForSelector(".auth-screen");
  await shot(p, "02-login");
  await p.fill('input[name="mobile"]', "12345");
  await p.click('button[type="submit"]');
  await shot(p, "02b-login-invalid", { wait: 300 });
  await p.fill('input[name="mobile"]', "9123456789");
  await p.click('button[type="submit"]');
  await p.waitForSelector(".otp input");
  await shot(p, "03-otp");
  await p.fill(".otp input", "111111");
  await shot(p, "03b-otp-wrong", { wait: 900 });
  await p.fill(".otp input", "123456");
  await p.waitForSelector(".role-list");
  await p.click(".role-option >> nth=0");
  await shot(p, "04-role");
}

if (run("contractor")) {
  const p = await session("contractor", "9876500001");
  await shot(p, "10-contractor-home", { full: true });
  await p.click(".bottom-nav-primary a >> nth=1"); await shot(p, "10b-dock-rewards", { wait: 650 });
  await p.click(".bottom-nav-more"); await shot(p, "10c-dock-more", { wait: 500 });
  await p.click(".more-list .row >> nth=0"); await shot(p, "10d-dock-team-active", { wait: 600 });
  await go(p, "/rewards"); await shot(p, "11-tours", { full: true });
  await go(p, "/tours/tour-thailand"); await shot(p, "12-tour-thailand", { full: true });
  await go(p, "/rewards?tab=gifts"); await shot(p, "13-gifts", { full: true });
  await go(p, "/gifts/gift-phone"); await shot(p, "14-gift-phone");
  await go(p, "/tours/tour-goa"); await p.waitForSelector(".sticky-bar .btn-primary");
  await p.click(".sticky-bar .btn-primary"); await shot(p, "15-claim-sheet", { wait: 600 });
  await p.check(".agree input"); await p.click(".sheet-foot .btn-primary");
  await p.waitForSelector(".success"); await shot(p, "16-claim-success");
  await p.click(".success-actions .btn-primary"); await shot(p, "17-claim-tracking");
  await go(p, "/team"); await shot(p, "18-leaderboard", { full: true });
  await p.click(".lb-row >> nth=0"); await shot(p, "19-mason-detail");
  await go(p, "/business"); await shot(p, "20-business");
  await go(p, "/business/leads"); await shot(p, "21-leads");
  await go(p, "/assets"); await shot(p, "22-assets");
  await go(p, "/coverage"); await p.fill('input[type="number"]', "1200"); await shot(p, "23-coverage");
  await go(p, "/notifications"); await shot(p, "24-notifications");
  await go(p, "/profile"); await shot(p, "25-profile");
  await go(p, "/memories"); await shot(p, "26-memories");
  await go(p, "/scan"); await shot(p, "27-contractor-blocked-scan");
}

if (run("architect")) {
  const p = await session("architect", "9876500002");
  await shot(p, "30-architect-home", { full: true });
  await go(p, "/team"); await shot(p, "31-architect-team-blocked");
}

if (run("mason")) {
  const p = await session("mason", "9876500003");
  await shot(p, "40-mason-home", { full: true });
  await go(p, "/wallet"); await shot(p, "40b-mason-dock-wallet", { wait: 650 });
  await go(p, "/");
  await go(p, "/scan"); await shot(p, "41-scan", { wait: 1200 });
  await p.click(".scanner-bottom .btn"); await p.fill(".sheet input", "ADH-K80-7Q2M");
  await p.click(".sheet-foot .btn"); await p.waitForSelector(".scan-result"); await shot(p, "42-scan-success");
  await p.click(".success-actions .btn-primary"); await p.waitForTimeout(500);
  await p.click(".scanner-bottom .btn"); await p.fill(".sheet input", "ADH-K80-7Q2M");
  await p.click(".sheet-foot .btn"); await p.waitForSelector(".scan-result"); await shot(p, "43-scan-duplicate");
  await go(p, "/wallet"); await shot(p, "44-wallet", { full: true });
  await go(p, "/redeem"); await p.waitForTimeout(500); await p.fill(".redeem-stage input", "4000"); await shot(p, "45-redeem-amount");
  await p.click(".sticky-bar .btn"); await shot(p, "46-redeem-method");
  await p.click(".sticky-bar .btn"); await shot(p, "47-redeem-confirm");
  await p.click(".sticky-bar .btn"); await p.waitForSelector(".success"); await shot(p, "48-redeem-done");
  await go(p, "/payment-methods/bank"); await p.fill("input >> nth=3", "SBIN0004567"); await shot(p, "49-add-bank", { wait: 900 });
  await go(p, "/products"); await shot(p, "50-products");
  await go(p, "/products/k80"); await shot(p, "51-product");
  await go(p, "/calculator"); await shot(p, "52-calculator");
}

if (run("dark")) {
  const p = await session("contractor-dark", "9876500001", { dark: true });
  await shot(p, "60-dark-home");
  await go(p, "/tours/tour-thailand"); await shot(p, "61-dark-tour");
  const m = await session("mason-dark", "9876500003", { dark: true });
  await shot(m, "62-dark-mason");
}

if (run("small")) {
  const p = await session("small", "9876500001", { width: 320, height: 640 });
  await shot(p, "70-320-home");
  await go(p, "/team"); await shot(p, "71-320-team");
  const m = await session("small-m", "9876500003", { width: 320, height: 640 });
  await shot(m, "72-320-mason");
  await go(m, "/wallet"); await shot(m, "73-320-wallet");
}

console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "No console errors");
await b.close();
