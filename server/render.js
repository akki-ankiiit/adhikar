import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { documentHTML } from "./templates.js";
const face = (family, weight, file) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(new URL(`./fonts/${file}.woff2`, import.meta.url)).toString("base64")})}`;
let cached;
const fontCSS = () =>
  (cached ??= [
    ...[400, 700].map((w) => face("DM", w, `dm-sans-latin-${w}-normal`)),
    ...[400, 700].map((w) => face("Indic", w, `noto-sans-devanagari-devanagari-${w}-normal`)),
    face("Display", 400, "dm-serif-display-latin-400-normal"),
  ].join(""));
let running = 0;
export async function render(q, number, totals) {
  if (running >= 3) throw new Error("PDF service busy. Please retry shortly.");
  running++;
  let browser;
  try {
    if (process.env.VERCEL || process.env.RENDER === "true") {
      const { default: bundled } = await import("@sparticuz/chromium");
      browser = await chromium.launch({ executablePath: await bundled.executablePath(), args: bundled.args, headless: true });
    } else browser = await chromium.launch();
    const page = await browser.newPage({ javaScriptEnabled: false, offline: true });
    await page.setContent(documentHTML(q, number, totals, fontCSS()));
    await page.evaluate(() => document.fonts.ready);
    if (await page.evaluate(() => [...document.images].some((i) => !i.naturalWidth)))
      throw new Error("Invalid image. Replace your branding files.");
    return await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true });
  } finally {
    running--;
    await browser?.close();
  }
}
