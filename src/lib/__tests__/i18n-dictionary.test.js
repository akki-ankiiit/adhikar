import { describe, it, expect } from "vitest";
import { getDictionary } from "../i18n.js";

const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("Hindi dictionary", () => {
  const hi = getDictionary("hi");
  const entries = Object.entries(hi);

  it("has entries", () => {
    expect(entries.length).toBeGreaterThan(500);
  });
  it("keeps the same {placeholders} as the English text", () => {
    const broken = entries.filter(([k, v]) => placeholders(k) !== placeholders(v)).map(([k, v]) => `${k}  =>  ${v}`);
    expect(broken).toEqual([]);
  });
  it("has no empty or untranslated values", () => {
    const empty = entries.filter(([, v]) => typeof v !== "string" || !v.trim()).map(([k]) => k);
    expect(empty).toEqual([]);
  });
  it("uses Devanagari for descriptive text", () => {
    const latinOnly = entries
      .filter(([k, v]) => /[A-Za-z]{4,}/.test(k) && !/[\u0900-\u097F]/.test(v) && k.split(" ").length > 2)
      .map(([k, v]) => `${k}  =>  ${v}`);
    expect(latinOnly).toEqual([]);
  });
});
