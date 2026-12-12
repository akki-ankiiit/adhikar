import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
await p.goto("http://localhost:5180/#/");
await p.waitForSelector(".auth-screen");
await p.fill('input[name="mobile"]', "9876500001");
await p.click('button[type="submit"]');
await p.waitForSelector(".otp input");
await p.fill(".otp input", "123456");
await p.waitForSelector(".bottom-nav");
await p.mouse.move(2, 2);
await p.evaluate(() => (location.hash = "/tours/tour-thailand"));
await p.waitForSelector(".tour-sheet");
await p.waitForTimeout(1500);
for (const [name, sel] of [["a-about", "#about-h"], ["b-included", "#inc-h"], ["c-stay", "#stay-h"], ["d-itinerary", "#it-h"], ["e-location", "#dest-h"]]) {
  await p.evaluate((s) => { const el = document.querySelector(s); const sc = document.querySelector(".app-scroll"); sc.scrollTop = el.closest("section").getBoundingClientRect().top + sc.scrollTop - 80; }, sel);
  await p.waitForTimeout(450);
  await p.screenshot({ path: `docs/tour-live/live3-${name}.png` });
}
console.log(await p.evaluate(() => { const s = document.querySelector("#stay-h").closest("section"); const h = s.querySelector(".td-hotel"); const m = document.querySelector("#dest-h").closest("section").querySelector(".td-map"); return { secPad: getComputedStyle(s).padding, hotelW: Math.round(h.getBoundingClientRect().width), secW: Math.round(s.getBoundingClientRect().width), mapW: Math.round(m.getBoundingClientRect().width) }; }));
console.log(errs.length ? "ERR " + errs : "ok");
await b.close();
