/**
 * Conversion factors used by the grout calculator.
 * These match the reference workbook exactly (10.764 and 3.28), so results can
 * be checked cell by cell. They are intentionally NOT the exact factors
 * (10.7639 / 3.28084) used elsewhere in the app.
 */
export const SQFT_PER_SQM = 10.764;
export const FEET_PER_METRE = 3.28;

/** @typedef {"sqft" | "sqm"} AreaUnit */

/** Convert an area between units. Returns the value unchanged for the same unit. */
export function convertArea(value, from, to) {
  if (from === to) return value;
  return from === "sqft" ? value / SQFT_PER_SQM : value * SQFT_PER_SQM;
}
