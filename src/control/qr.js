import QRCode from "qrcode";

export const classic = {
  pattern: "Square",
  frame: "Square",
  center: "Square",
  ink: "#000000",
  eyes: "#000000",
  paper: "#ffffff",
  margin: 4,
  correction: "Q",
  rotation: 0,
  logo: "",
  logoSize: 4,
};

export const presets = {
  Classic: classic,
  Adhikar: { ...classic, frame: "Rounded", pattern: "Rounded", ink: "#262329", eyes: "#ac2c09" },
  Ocean: {
    ...classic,
    pattern: "Dots",
    center: "Circle",
    frame: "Rounded",
    ink: "#133960",
    eyes: "#005d65",
    paper: "#f1fbff",
  },
  Forest: {
    ...classic,
    pattern: "Rounded",
    center: "Circle",
    ink: "#13463a",
    eyes: "#16362b",
    paper: "#f6f9eb",
  },
};

function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((value) => {
      const n = parseInt(value, 16) / 255;
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(style) {
  return (luminance(style.paper) + 0.05) / (Math.max(luminance(style.ink), luminance(style.eyes)) + 0.05);
}

export function moduleCount(style) {
  return (style.logo ? 25 : 21) + 2 * style.margin;
}

// Preserve the timing/alignment patterns and the 7:5:3 finder geometry.
// A larger symbol leaves room for a small logo without covering format data.
export function qrImage(code, style = classic, logo) {
  const { modules } = QRCode.create(code, {
    version: style.logo ? 2 : 1,
    errorCorrectionLevel: style.logo ? "H" : style.correction,
  });
  const image = document.createElement("canvas"),
    scale = 12;
  image.width = image.height = moduleCount(style) * scale;
  const ctx = image.getContext("2d");
  ctx.fillStyle = style.paper;
  ctx.fillRect(0, 0, image.width, image.height);
  ctx.translate(image.width / 2, image.height / 2);
  ctx.rotate((style.rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  const n = modules.size;
  ctx.translate(-n / 2, -n / 2);
  function square(x, y, size, radius) {
    if (!radius) return ctx.fillRect(x, y, size, size);
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.fill();
  }
  ctx.fillStyle = style.ink;
  const radius = style.pattern === "Dots" ? 0.5 : style.pattern === "Rounded" ? 0.25 : 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if ((x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)) continue;
      if (modules.get(y, x)) square(x, y, 1, modules.isReserved(y, x) ? 0 : radius);
    }
  for (const [x, y] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]) {
    const rounded = style.frame === "Rounded";
    ctx.fillStyle = style.eyes;
    square(x, y, 7, rounded ? 1.75 : 0);
    ctx.fillStyle = style.paper;
    square(x + 1, y + 1, 5, rounded ? 1 : 0);
    ctx.fillStyle = style.eyes;
    square(x + 2, y + 2, 3, style.center === "Circle" ? 1.5 : style.center === "Rounded" ? 0.7 : 0);
  }
  if (style.logo && logo) {
    const side = style.logoSize;
    ctx.setTransform(scale, 0, 0, scale, image.width / 2, image.height / 2);
    ctx.fillStyle = style.paper;
    square(-(side + 1) / 2, -(side + 1) / 2, side + 1, 0.5);
    ctx.drawImage(logo, -side / 2, -side / 2, side, side);
  }
  return image;
}

export async function scanSample(image, size, expected) {
  const { default: decode } = await import("jsqr");
  const canvas = document.createElement("canvas");
  // Match the PNG export's nearest-neighbour resize, capped for large artwork.
  const edge = Math.min(size, 600);
  canvas.width = canvas.height = edge;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, edge, edge);
  return (
    decode(ctx.getImageData(0, 0, edge, edge).data, edge, edge, { inversionAttempts: "dontInvert" })?.data ===
    expected
  );
}
