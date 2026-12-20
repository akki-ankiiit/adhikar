import { initial, newQuote } from "../src/quotes/catalog.js";
import { render } from "../server/render.js";
import { validate } from "../src/quotes/schema.js";
import { TEMPLATE_IDS } from "../src/quotes/templates.js";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const out = process.env.OUT || "docs/screenshots/after/quotes";
mkdirSync(out, { recursive: true });
const book = initial({ name: "Rakesh Singh", mobile: "9876500001" });
const cases = [...TEMPLATE_IDS, "Large", "Rates"];
for (const [index, template] of cases.entries()) {
  const single = index < TEMPLATE_IDS.length;
  const q = newQuote(structuredClone(book));
  Object.assign(q.profile, {
    business: "Aarav Marble & Tiles",
    advance: "25",
    template: single ? template : template === "Large" ? "Bold" : "Elegant",
    tagline: "इटालियन मार्बल और टाइल्स",
    address: "Raipur, Chhattisgarh",
    footer: "Thank you for your business.",
  });
  q.customer.name = "Nisha Patel";
  q.site.name = "Granite Residency";
  q.settings.floors = true;
  q.items = Array.from({ length: template === "Large" ? 105 : template === "Rates" ? 50 : 1 }, (_, i) => ({
    ...book.services[i % 50],
    floor: "1",
    qty: "500",
    notes: i === 30 ? "Long text. ".repeat(110) + "Last part of notes." : "",
  }));
  const rate = template === "Rates";
  const totals = validate(q, rate);
  const file = out + "/" + template + ".pdf";
  writeFileSync(file, await render(q, rate ? null : "QT-2026-0001", totals));
  const text = execFileSync("pdftotext", ["-layout", file, "-"]).toString();
  const pages = text.split("\f").filter((x) => x.trim());
  console.log(template, pages.length);
  if (single) {
    assert.equal(pages.length, 1);
    for (const v of ["₹65,000", "₹6,500", "₹71,500", "₹17,875", "₹53,625"]) assert(text.includes(v), v);
  }
  if (template === "Large") {
    assert(text.includes("Last part of notes."));
    assert(text.includes("105 "));
  }
  if (rate) assert(!text.includes("Grand total"));
  for (const [i, page] of pages.entries()) {
    assert(page.includes(`Page ${i + 1} / ${pages.length}`));
    assert(page.trim().length > 80);
  }
  execFileSync("pdftoppm", ["-scale-to", "800", "-png", file, out + "/" + template]);
}
