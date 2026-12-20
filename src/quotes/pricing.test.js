import { describe, it, expect } from "vitest";
import { initial, newQuote, services } from "./catalog.js";
import { measure } from "./measure.js";
import { price } from "./pricing.js";
import { validate } from "./schema.js";
function sample() {
  const q = newQuote(structuredClone(initial({})));
  q.profile.business = "Stone";
  q.customer.name = "Customer";
  q.settings.floors = true;
  q.profile.advance = "25";
  q.items = [{ ...services[0], floor: "1", qty: "500" }];
  return q;
}
describe("contractor calculations (integer paise)", () => {
  it("keeps reference units intact", () => {
    expect(new Set(services.map((x) => x.name)).size).toBe(50);
    expect(services.filter((s) => s.unit === "per hole")).toHaveLength(1);
    expect(services[25].unit).toBe("r. ft.");
  });
  it("matches the marble fixing acceptance case", () => {
    expect(validate(sample())).toMatchObject({
      base: 6500000,
      extra: 650000,
      total: 7150000,
      advance: 1787500,
      balance: 5362500,
    });
  });
  it("applies individual, basement and fixed labour, never extras on materials", () => {
    const q = sample();
    q.settings.basement = "7";
    q.items = ["-1", "0", "1", "2", "3", "4", "5"].map((floor) => ({
      ...q.items[0],
      qty: "1",
      rate: "100",
      floor,
    }));
    q.items.push(
      { ...q.items[1], floor: "5", labour: false },
      { ...q.items[2], override: "15" },
      { ...q.items[3], exclude: true },
    );
    expect(price(q).lines.map((x) => x.extra)).toEqual([700, 0, 1000, 2000, 3000, 4000, 5000, 0, 1500, 0]);
    q.settings.fixed = true;
    q.items[2].qty = "5";
    expect(price(q).lines[2].extra).toBe(1000);
  });
  it("discounts taxable and exempt costs proportionally, then adds tax", () => {
    const q = sample();
    Object.assign(q.items[0], { qty: "1", rate: "100" });
    Object.assign(q, {
      charges: [{ name: "Delivery", amount: "90", taxable: false }],
      discount: "10",
      gst: "18",
      tax: "Exclusive",
    });
    expect(price(q)).toMatchObject({
      base: 10000,
      extra: 1000,
      charges: 9000,
      discount: 2000,
      tax: 1782,
      total: 19782,
      advance: 4946,
    });
    Object.assign(q, { tax: "Inclusive", round: "0", discountType: "₹", discount: "20" });
    expect(price(q)).toMatchObject({ tax: 1510, total: 18000 });
  });
  it("rounds half paise once and accepts explicit zero rates", () => {
    const q = sample();
    q.settings.floors = false;
    q.items = [
      { qty: "0.5", rate: "0.01" },
      { qty: "2", rate: "0" },
    ];
    expect(price(q).total).toBe(1);
  });
  it("rejects invalid numbers, rates and missing fields", () => {
    for (const patch of [{ qty: "0" }, { rate: "" }, { rate: "-1" }, { qty: "NaN" }]) {
      const q = sample();
      Object.assign(q.items[0], patch);
      expect(() => validate(q)).toThrow();
    }
    for (const patch of [
      { discount: "101" },
      { tax: "Inclusive", gst: "-1" },
      { customer: {} },
      { items: [] },
      { profile: { advance: "101", business: "Tiles" } },
    ])
      expect(() => validate({ ...sample(), ...patch })).toThrow();
  });
  it("converts mixed rooms, walls and openings, applying waste only to material", () => {
    const rows = [
      { system: "ft", length: "10", lengthPart: "6", width: "10", count: "2", doors: "10", windows: "5" },
      { system: "m", length: "3", lengthPart: "4.8", width: "3", widthPart: "4.8" },
    ];
    const item = { unit: "sq. ft.", labour: true, waste: "10" };
    expect(measure(rows, item)).toBe("295");
    expect(measure(rows, { ...item, labour: false })).toBe("324.5");
    expect(measure(rows, { ...item, unit: "r. ft." })).toBe("31");
    expect(measure([rows[1]], { unit: "sq. m" })).toBe("9.2903");
    expect(() => measure([{ length: "1", width: "1", doors: "3" }], item)).toThrow();
  });
});
