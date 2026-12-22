import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { documentHTML } from "./templates.js";
const require = createRequire(import.meta.url);
const fonts = ["dm-sans", "noto-sans-devanagari"]
  .flatMap((name, i) =>
    [400, 700].map((weight) => {
      const buffer = readFileSync(
        require.resolve(`@fontsource/${name}/files/${name}-${i ? "devanagari" : "latin"}-${weight}-normal.woff2`),
      );
      return `@font-face{font-family:${i ? "Indic" : "DM"};font-weight:${weight};src:url(data:font/woff2;base64,${buffer.toString("base64")})}`;
    }),
  )
  .join("");
const display = readFileSync(
  require.resolve("@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2"),
);
const serif = `@font-face{font-family:Display;font-weight:400;src:url(data:font/woff2;base64,${display.toString("base64")})}`;
let running = 0;
export async function render(q, number, totals) {
  if (running >= 3) throw new Error("PDF service busy. Please retry shortly.");
  running++;
  let browser;
  try {
    if (process.env.VERCEL) {
      const { default: bundled } = await import("@sparticuz/chromium");
      browser = await chromium.launch({ executablePath: await bundled.executablePath(), args: bundled.args, headless: true });
    } else browser = await chromium.launch();
    const page = await browser.newPage({ javaScriptEnabled: false, offline: true });
    await page.setContent(documentHTML(q, number, totals, fonts + serif));
    await page.evaluate(() => document.fonts.ready);
    if (await page.evaluate(() => [...document.images].some((i) => !i.naturalWidth)))
      throw new Error("Invalid image. Replace your branding files.");
    return await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true });
  } finally {
    running--;
    await browser?.close();
  }
}
