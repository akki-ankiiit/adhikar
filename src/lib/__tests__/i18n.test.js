import { describe, it, expect } from "vitest";
import { translate, setLanguage, tr } from "../i18n.js";

describe("i18n", () => {
  it("keeps older semantic keys working", () => {
    expect(translate("hi", "nav.home")).toBe("होम");
    expect(translate("en", "nav.home")).toBe("Home");
    expect(translate("hi", "missing.key", "Fallback")).toBe("Fallback");
  });
  it("looks phrases up by their English text", () => {
    expect(translate("hi", "Save")).toBe("सेव करें");
    expect(translate("en", "Save")).toBe("Save");
  });
  it("falls back to the English text when there is no entry", () => {
    expect(translate("hi", "A phrase nobody has translated")).toBe("A phrase nobody has translated");
  });
  it("fills placeholders in English and Hindi", () => {
    expect(translate("en", "{n} points left", { n: 1500 })).toBe("1500 points left");
  });
  it("matches strings that already have their values filled in", () => {
    expect(translate("hi", "{n} points", { n: 5 })).toBe("5 पॉइंट");
    expect(translate("hi", "1,500 points")).toBe("1,500 पॉइंट");
    expect(translate("hi", "₹4,000 sent")).toBe("₹4,000 भेजे गए");
    expect(translate("en", "₹4,000 sent")).toBe("₹4,000 sent");
  });
  it("follows the current language for code outside React", () => {
    setLanguage("hi");
    expect(tr("Back")).toBe("वापस");
    setLanguage("en");
    expect(tr("Back")).toBe("Back");
  });
});
