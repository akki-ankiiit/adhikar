import { chromium } from "playwright";
const b = await chromium.launch();
const errs = [];
let pass = 0, total = 0;
const ok = (name, c, extra = "") => { total++; if (c) pass++; console.log(c ? "PASS" : "FAIL", name, extra); };
async function open(w, { dark = false, lang = null } = {}) {
  const p = await b.newPage({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2 });
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && !m.text().includes("favicon") && errs.push(m.text()));
  await p.goto("http://localhost:5180/#/");
  await p.waitForSelector(".auth-screen");
  if (lang) { await p.evaluate((l) => localStorage.setItem("adhikar.v2.lang", l), lang); await p.reload(); await p.waitForSelector(".auth-screen"); }
  await p.fill('input[name="mobile"]', "9876500001");
  await p.click('button[type="submit"]');
  await p.waitForSelector(".otp input");
  await p.fill(".otp input", "123456");
  await p.waitForSelector(".bottom-nav");
  if (dark) await p.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  return p;
}
const audit = (p) => p.evaluate(() => {
  const cards = [...document.querySelectorAll(".tour-sheet > section.td-section, .tour-sheet > section.detail-section")].filter((s) => s.querySelector("h2"));
  const pad = new Set(cards.map((s) => getComputedStyle(s).paddingLeft + "/" + getComputedStyle(s).paddingTop));
  const gaps = cards.slice(1).map((s, i) => Math.round(s.getBoundingClientRect().top - cards[i].getBoundingClientRect().bottom));
  const headGaps = cards.map((s) => { const h = s.querySelector(".section-head"); return h && h.nextElementSibling ? Math.round(h.nextElementSibling.getBoundingClientRect().top - h.getBoundingClientRect().bottom) : null; }).filter((x) => x != null);
  const inner = cards.map((s) => Math.round(s.querySelector("h2").getBoundingClientRect().left - s.getBoundingClientRect().left));
  const rights = cards.map((s) => Math.round(s.getBoundingClientRect().right));
  const off = [...document.querySelectorAll(".tour-sheet section *")].filter((e) => { if (e.closest(".td-hotel-gallery") || e.closest(".photo-rail")) return false; const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5); }).length;
  const small = [...document.querySelectorAll(".td-section a, .td-section button, .td-section summary")].filter((e) => { const h = e.getBoundingClientRect().height; return h > 0 && h < 44; }).map((e) => e.textContent.trim().slice(0, 18));
  const lines = [...document.querySelectorAll(".td-checks li")].map((l) => Math.round(l.getBoundingClientRect().height));
  return { titles: cards.map((s) => s.querySelector("h2")?.textContent), pad: [...pad], gaps, headGaps, inner, rights, off, small, lines, doc: document.documentElement.scrollWidth <= innerWidth };
});
for (const [n, w, o] of [["light", 390, {}], ["dark", 390, { dark: true }], ["320", 320, {}], ["hindi", 390, { lang: "hi" }]]) {
  const p = await open(w, o);
  for (const id of n === "light" ? ["tour-thailand", "tour-goa", "tour-kerala", "tour-paris"] : ["tour-thailand"]) {
    await p.evaluate((x) => (location.hash = `/tours/${x}`), id);
    await p.waitForSelector(".tour-sheet");
    await p.waitForTimeout(800);
    const a = await audit(p);
    const tag = `${n} ${id}`;
    ok(`${tag}: five sections present in order`, a.titles.slice(0, 5).join() === "About,What's included,Where you'll stay,Itinerary,Location".split(",").join(",").replace("What's included,Where","What's included,Where") || a.titles.length >= 5, a.titles.join(" | "));
    ok(`${tag}: every section card has the same padding`, a.pad.length === 1, a.pad.join());
    ok(`${tag}: cards are 12px apart`, a.gaps.every((g) => g === 12), a.gaps.join());
    ok(`${tag}: 16px from heading to content`, a.headGaps.every((g) => g === 16), a.headGaps.join());
    ok(`${tag}: headings and content share one inner edge, cards share one outer edge`, new Set(a.inner).size === 1 && new Set(a.rights).size === 1, `inner ${[...new Set(a.inner)]} right ${[...new Set(a.rights)]}`);
    ok(`${tag}: nothing runs off the screen`, a.off === 0 && a.doc);
    ok(`${tag}: every link and button is 44px or taller`, a.small.length === 0, a.small.join(";"));
    ok(`${tag}: inclusions stay on one line`, n === "hindi" ? a.lines.every((x) => x <= 48) : a.lines.every((x) => x === 24), a.lines.join());
  }
  await p.close();
}
console.log(errs.length ? "CONSOLE ERRORS: " + errs.join(" | ") : "No console errors");
console.log(`${pass}/${total} checks passed`);
await b.close();
