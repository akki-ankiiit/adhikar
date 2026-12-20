import { decimal, requireValue } from "./pricing.js";
export function measure(rows, item) {
  const running = item.unit.startsWith("r.");
  const targetMetric = item.unit.endsWith(" m");
  const number = (n) => decimal(n ?? "0", "Measurement", 4);
  let total = number(0);
  for (const r of rows) {
    const metric = r.system === "m";
    const factor = number(metric ? "1" : "0.3048").div(targetMetric ? 1 : "0.3048");
    const size = (key) => number(r[key] || 0).plus(number(r[key + "Part"] || 0).div(metric ? 100 : 12));
    const length = size("length"),
      width = size("width"),
      count = number(r.count ?? 1);
    requireValue(
      length.gt(0) && count.gt(0) && count.isInteger() && (running || width.gt(0)),
      "Enter positive dimensions and a whole number of sections.",
    );
    const area = running
      ? length.times(count)
      : length
          .times(width)
          .times(count)
          .minus(number(r.doors || 0))
          .minus(number(r.windows || 0));
    requireValue(area.gt(0), "Openings must be smaller than the area.");
    total = total.plus(area.times(factor.pow(running ? 1 : 2)));
  }
  if (!item.labour)
    total = total.times(
      decimal(item.waste || 0, "Wastage", 2, 100)
        .div(100)
        .plus(1),
    );
  return total.toDecimalPlaces(4).toString();
}
