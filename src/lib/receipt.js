/**
 * Draws a receipt to a canvas and saves it as a PNG. No dependencies:
 * the same data the on-screen receipt uses, so the file matches what the user saw.
 */
import { tr } from "./i18n.js";
import { LOGO_FIXED, LOGO_PATHS, LOGO_VIEWBOX } from "../components/Logo.jsx";

const W = 560;
const PAD = 40;
const LINE = 30;
const FONT = '"SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace';

export function drawReceipt({ merchant, order, date, items, details = [], total, currency = "₹", footer, formatMoney, logo = true, tone }) {
  const money = formatMoney || ((n) => n.toFixed(2));
  const rows = [];
  const add = (type, a, b) => rows.push({ type, a, b });
  if (logo) add("logo");
  else add("title", merchant.toUpperCase());
  add("muted-center", date);
  add("muted-center", tr("Order {order}", { order }));
  if (tone === "error") add("stamp", tr("Failed"));
  add("rule");
  items.forEach((i) => add("pair", `${i.quantity > 1 ? `${i.quantity} × ` : ""}${i.name}`, money(i.quantity * i.price)));
  add("rule");
  details.forEach(([k, v, t]) => rows.push({ type: "detail", a: tr(k), b: v, tone: t }));
  if (details.length) add("rule");
  rows.push({ type: "total", a: tr("Total"), b: `${currency}${money(total)}`, tone });
  if (footer) add("gap"), rows.push({ type: "muted-center", a: tr(footer), tone });

  const rowH = (row) => (row.type === "logo" ? 52 : LINE);
  const height = PAD * 2 + rows.reduce((n, row) => n + rowH(row), 0) + 24;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, height);
  ctx.textBaseline = "middle";

  let y = PAD;
  for (const row of rows) {
    const h = rowH(row);
    y += h / 2;
    if (row.type === "logo") {
      const lh = 32;
      const scaleLogo = lh / LOGO_VIEWBOX[1];
      ctx.save();
      ctx.translate(W / 2 - (LOGO_VIEWBOX[0] * scaleLogo) / 2, y - lh / 2);
      ctx.scale(scaleLogo, scaleLogo);
      ctx.fillStyle = LOGO_FIXED.brand;
      ctx.fill(new Path2D(LOGO_PATHS.brand));
      ctx.fillStyle = LOGO_FIXED.text;
      ctx.fill(new Path2D(LOGO_PATHS.text));
      ctx.restore();
    } else if (row.type === "rule") {
      ctx.fillStyle = "#a1a1aa";
      ctx.font = `20px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("- ".repeat(26).trim(), W / 2, y);
    } else if (row.type === "title") {
      ctx.fillStyle = "#27272a";
      ctx.font = `600 24px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(row.a, W / 2, y);
    } else if (row.type === "stamp") {
      ctx.font = `700 20px ${FONT}`;
      const label = row.a.toUpperCase().split("").join(" ");
      const tw = ctx.measureText(label).width + 28;
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - tw / 2, y - 14, tw, 28);
      ctx.fillStyle = "#dc2626";
      ctx.textAlign = "center";
      ctx.fillText(label, W / 2, y + 1);
    } else if (row.type === "muted-center") {
      ctx.fillStyle = row.tone === "error" ? "#dc2626" : "#71717a";
      if (row.tone === "error") ctx.font = `600 20px ${FONT}`;
      else ctx.font = `20px ${FONT}`;
      ctx.font = `20px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(row.a, W / 2, y);
    } else if (row.type === "gap") {
      /* spacing only */
    } else {
      const strong = row.type === "total";
      ctx.font = `${strong ? "600 26px" : "20px"} ${FONT}`;
      const red = row.tone === "error";
      ctx.fillStyle = row.type === "detail" ? "#71717a" : red ? "#dc2626" : "#27272a";
      ctx.textAlign = "left";
      ctx.fillText(row.a, PAD, y);
      ctx.fillStyle = red ? "#dc2626" : row.tone === "success" ? "#15803d" : "#27272a";
      if (row.type === "detail" && (red || row.tone === "success")) ctx.font = `600 20px ${FONT}`;
      ctx.textAlign = "right";
      ctx.fillText(row.b, W - PAD, y);
    }
    y += h / 2;
  }
  return canvas;
}

export function saveReceipt(data, filename) {
  return new Promise((resolve, reject) => {
    const canvas = drawReceipt(data);
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error(tr("Could not create the receipt image")));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}
