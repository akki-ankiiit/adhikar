import { formatDate } from "./format.js";
import { tr } from "./i18n.js";

/**
 * Saved grout estimates, kept on the device. Each record stores the exact
 * parameters used (including the density factor and formula version), so an
 * estimate stays reproducible even if the product's data changes later.
 */
const KEY = "adhikar.v2.groutEstimates";
const MAX = 20;

export function loadEstimates() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* storage full or unavailable: keep working without saving */
  }
}

export function saveEstimate(est) {
  const record = { ...est, id: `est-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` };
  write([record, ...loadEstimates()]);
  return record;
}

export function deleteEstimate(id) {
  write(loadEstimates().filter((e) => e.id !== id));
}

const num = (n, dp = 2) => new Intl.NumberFormat("en-IN", { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n);
const int = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

/** Plain-text summary for copy and share */
export function estimateText(e, noun) {
  return [
    tr("Grout estimate (Adhikar)"),
    tr("Grout: {name}", { name: e.productName }),
    tr("Area: {area} {unit}", { area: int(e.area), unit: e.areaUnit === "sqft" ? tr("sq ft") : tr("sq m") }),
    tr("Tile: {length} × {width} × {thickness} mm, joint {joint} mm", {
      length: int(e.tileLengthMm),
      width: int(e.tileWidthMm),
      thickness: int(e.tileThicknessMm),
      joint: int(e.jointWidthMm),
    }),
    tr("You need: {packs} {noun}, {weight} kg each ({total} kg in total)", {
      packs: e.packsRequired,
      noun: tr(noun),
      weight: int(e.packWeightKg),
      total: int(e.purchaseQuantityKg),
    }),
    tr("Material required: {kg} kg", { kg: num(e.requiredKg) }),
    tr("Estimate only. Actual use varies with tile size, joint depth, site conditions and application."),
  ].join("\n");
}

export const savedDateLabel = (e) => formatDate(e.calculatedAt, { short: true });
