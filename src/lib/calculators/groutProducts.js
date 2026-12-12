import { REFERENCE_PRODUCTS } from "./groutFixtures.js";

/**
 * Grout product configuration.
 *
 * Production (Kamdhenu) products take their name and image from the Adhikar
 * catalogue. Their calculation inputs come from PRODUCTION_CONFIG below. A
 * product with no density or pack size cannot produce a result.
 *
 * @typedef {Object} GroutProductConfig
 * @property {string} id
 * @property {string} name
 * @property {string} brand
 * @property {"cementitious"|"epoxy"|"other"} category
 * @property {number|null} densityKgPerM3
 * @property {"mykl-reference"|"approved-product-formula"} calculationMethod
 * @property {number[]} packSizesKg
 * @property {"bag"|"pack"|"kit"} packagingLabel
 * @property {number} [minJointWidthMm]
 * @property {number} [maxJointWidthMm]
 * @property {string[]} [colours]
 * @property {string} [technicalDataSource]
 * @property {string} formulaVersion
 * @property {"verified"|"provisional"|"pending"|"reference"} verificationStatus  provisional = placeholder data in use; reference = workbook test product
 * @property {boolean} isReferenceProduct
 * @property {string} [image]       catalogue image key
 * @property {string} [catalogueId] id in the Adhikar catalogue
 */

export const GROUT_FORMULA_VERSION = "kamdhenu-june16-v1";

export const CATEGORY_LABEL = {
  cementitious: "Cementitious grout",
  epoxy: "Epoxy grout",
  other: "Grout",
};

/**
 * Calculation data per catalogue product.
 *
 * PLACEHOLDER VALUES: Kamdhenu has not supplied approved densities, so these are
 * generic figures to make the calculator usable. They are marked "provisional" and
 * the result says so. Replace each with the approved value from the technical data
 * sheet, then set `approved: true`.
 *  - Tile Grout pack size (1 kg) comes from the original design data.
 *  - INFINIA pack size is an assumption.
 */
const PRODUCTION_CONFIG = {
  grout: { category: "cementitious", packagingLabel: "pack", densityKgPerM3: 1600, packSizesKg: [1], approved: false },
  infinity: { category: "epoxy", packagingLabel: "kit", densityKgPerM3: 1700, packSizesKg: [5], approved: false },
};

/** @returns {GroutProductConfig[]} */
export function buildGroutProducts(catalogue = [], { includeReference = false } = {}) {
  const production = catalogue
    .filter((p) => PRODUCTION_CONFIG[p.id])
    .map((p) => {
      const c = PRODUCTION_CONFIG[p.id];
      const ready = c.densityKgPerM3 > 0 && c.packSizesKg.length > 0;
      const { approved, ...config } = c;
      return {
        id: p.id,
        catalogueId: p.id,
        name: `Kamdhenu ${p.name}`,
        brand: "Kamdhenu",
        image: p.image,
        calculationMethod: "approved-product-formula",
        formulaVersion: GROUT_FORMULA_VERSION,
        verificationStatus: !ready ? "pending" : approved ? "verified" : "provisional",
        isReferenceProduct: false,
        ...config,
      };
    });
  if (!includeReference) return production;
  const refs = REFERENCE_PRODUCTS.map((r) => ({
    id: r.id,
    name: r.name,
    brand: "Reference",
    category: r.category,
    densityKgPerM3: r.densityKgPerM3,
    calculationMethod: "mykl-reference",
    packSizesKg: [r.packWeightKg],
    packagingLabel: r.packagingLabel,
    technicalDataSource: "MYKL grout spread calculator, June 16",
    formulaVersion: GROUT_FORMULA_VERSION,
    verificationStatus: "reference",
    isReferenceProduct: true,
  }));
  return [...production, ...refs];
}

export const isCalculable = (p) => !!p && p.densityKgPerM3 > 0 && p.packSizesKg.length > 0;

/** "bag" → "bags", epoxy kits read as "epoxy kit(s)" */
export function packNoun(product, count) {
  const base = product.category === "epoxy" && product.packagingLabel === "kit" ? "epoxy kit" : product.packagingLabel;
  return count === 1 ? base : `${base}s`;
}
