import { qrImage } from "./qr.js";

export function sheet(width, height, mm) {
  const h = (mm * height) / width;
  const columns = Math.floor(194 / (mm + 4)),
    rows = Math.floor(281 / (h + 4));
  return { columns, rows, perPage: columns * rows, height: h };
}

function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
export async function printPdf({ art, layout, mm, codes, progress, name, proof }) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const background = await pdf.embedPng(art.toDataURL());
  const font = await pdf.embedFont(StandardFonts.CourierBold);
  const { columns, rows, perPage, height } = sheet(art.width, art.height, mm);
  if (!perPage) throw Error("Reduce the print width to fit A4.");
  const pt = 72 / 25.4,
    scale = (mm * pt) / art.width;
  const { qr, code, color } = layout;
  let page;
  for (const [i, item] of codes.entries()) {
    if (i % perPage === 0) page = pdf.addPage([210 * pt, 297 * pt]);
    const x = ((210 - columns * (mm + 4) + 4) / 2 + (i % columns) * (mm + 4)) * pt;
    const top = (287 - Math.floor((i % perPage) / columns) * (height + 4)) * pt;
    const y = top - height * pt;
    page.drawImage(background, { x, y, width: mm * pt, height: height * pt });
    const image = await pdf.embedPng(qrImage(item.code, layout.style, layout.logo).toDataURL());
    page.drawImage(image, {
      x: x + qr.x * scale,
      y: top - (qr.y + qr.w) * scale,
      width: qr.w * scale,
      height: qr.w * scale,
    });
    page.drawText(item.code, {
      x: x + code.x * scale,
      y: top - (code.y + code.h * 0.79) * scale,
      size: code.h * scale,
      font,
      color: color === "white" ? rgb(1, 1, 1) : rgb(0, 0, 0),
    });
    page.drawRectangle({
      x,
      y,
      width: mm * pt,
      height: height * pt,
      borderColor: rgb(0.78, 0.78, 0.78),
      borderWidth: 0.25,
    });
    if (i % 10 === 0) {
      progress(i + 1);
      await tick();
    }
  }
  if (proof) page.drawText("SAMPLE - NOT REDEEMABLE", { x: 10 * pt, y: 5 * pt, font, size: 10 });
  progress(codes.length);
  save(new Blob([await pdf.save()], { type: "application/pdf" }), name + ".pdf");
}

export async function printPngs({ art, layout, codes, progress, name }) {
  const { Zip, ZipPassThrough } = await import("fflate");
  const output = document.createElement("canvas");
  output.width = art.width;
  output.height = art.height;
  const ctx = output.getContext("2d"),
    { qr, code, color } = layout;
  ctx.imageSmoothingEnabled = false;
  const parts = [];
  let first = 1,
    bytes = 0;
  function archive() {
    return new Zip((error, chunk) => {
      if (error) throw error;
      parts.push(chunk);
    });
  }
  let zip = archive();
  for (const [i, item] of codes.entries()) {
    ctx.clearRect(0, 0, art.width, art.height);
    ctx.drawImage(art, 0, 0);
    ctx.drawImage(qrImage(item.code, layout.style, layout.logo), qr.x, qr.y, qr.w, qr.w);
    ctx.fillStyle = color;
    ctx.font = `bold ${code.h}px "Courier New",monospace`;
    ctx.fillText(item.code, code.x, code.y + code.h * 0.79, code.w);
    const blob = await new Promise((resolve) => output.toBlob(resolve, "image/png"));
    if (!blob) throw Error("Could not encode this PNG. Try a smaller template.");
    const file = new ZipPassThrough(item.coupon + ".png");
    zip.add(file);
    file.push(new Uint8Array(await blob.arrayBuffer()), true);
    bytes += blob.size;
    progress(i + 1);
    if (bytes >= 64000000 || i === codes.length - 1) {
      zip.end();
      save(new Blob(parts, { type: "application/zip" }), `${name}-${first}-${i + 1}.zip`);
      parts.length = 0;
      first = i + 2;
      bytes = 0;
      zip = archive();
    }
  }
}
