import { describe, expect, it } from "vitest";
import { rewardProgress, rewardStatus, countdown, displayPercent } from "../rewards.js";
import { formatNumber, formatRupees, maskUpi, maskAccount } from "../format.js";
import { validateMobile, validateIfsc, validateUpi, validateRedeemAmount, validateAccountNumber } from "../validation.js";

const NOW = Date.parse("2026-12-11T12:00:00+05:30");
const campaign = {
  requiredPoints: 60000,
  qualificationStart: "2026-10-01T00:00:00+05:30",
  qualificationDeadline: "2027-01-04T23:59:59+05:30",
  claimDeadline: "2027-01-20T23:59:59+05:30",
  availableQuantity: 10,
};

describe("rewardProgress", () => {
  it("matches the Thailand example", () => {
    const p = rewardProgress(60000, 50000);
    expect(p.remaining).toBe(10000);
    expect(p.percent).toBeCloseTo(83.333, 2);
    expect(displayPercent(p.percent)).toBe(83);
  });
  it("caps at 100% and never goes below zero remaining", () => {
    expect(rewardProgress(40000, 50000)).toMatchObject({ percent: 100, remaining: 0 });
  });
  it("never rounds up to 100 before it is earned", () => {
    expect(displayPercent(rewardProgress(1000, 999).percent)).toBe(99);
  });
});

describe("rewardStatus", () => {
  it("in progress below required", () => expect(rewardStatus(campaign, 50000, null, NOW)).toBe("in_progress"));
  it("eligible at exactly required", () => expect(rewardStatus(campaign, 60000, null, NOW)).toBe("eligible"));
  it("eligible above required", () => expect(rewardStatus(campaign, 75000, null, NOW)).toBe("eligible"));
  it("expired after the deadline when not qualified", () =>
    expect(rewardStatus(campaign, 50000, null, Date.parse("2027-01-05T10:00:00+05:30"))).toBe("expired"));
  it("eligible users can still claim until the claim deadline", () =>
    expect(rewardStatus(campaign, 60000, null, Date.parse("2027-01-10T10:00:00+05:30"))).toBe("eligible"));
  it("upcoming before the window", () =>
    expect(rewardStatus(campaign, 0, null, Date.parse("2026-09-01T10:00:00+05:30"))).toBe("upcoming"));
  it("unavailable when stock is zero", () =>
    expect(rewardStatus({ ...campaign, availableQuantity: 0 }, 70000, null, NOW)).toBe("unavailable"));
  it("claim outranks timing", () =>
    expect(rewardStatus(campaign, 70000, { status: "submitted" }, NOW)).toBe("claimed"));
});

describe("countdown", () => {
  it("shows days for long windows", () => {
    expect(countdown("2027-01-04T23:59:59+05:30", NOW).label).toBe("24 days left to qualify");
  });
  it("shows hours on the last day", () => {
    expect(countdown("2026-12-11T18:00:00+05:30", NOW)).toMatchObject({ state: "urgent", label: "6 hours left to qualify" });
  });
  it("closes after the deadline", () => expect(countdown("2026-12-10T00:00:00+05:30", NOW).state).toBe("closed"));
});

describe("formatting", () => {
  it("uses Indian grouping", () => {
    expect(formatNumber(125000)).toBe("1,25,000");
    expect(formatRupees(150000)).toBe("₹1,50,000");
  });
  it("masks payment details", () => {
    expect(maskAccount("50100234418832")).toBe("•••• 8832");
    expect(maskUpi("suresh@okhdfc")).toBe("su••••@okhdfc");
  });
});

describe("validation", () => {
  it("mobile", () => {
    expect(validateMobile("98765")).toBeTruthy();
    expect(validateMobile("1234567890")).toBeTruthy();
    expect(validateMobile("+91 98765 00001")).toBeNull();
  });
  it("bank", () => {
    expect(validateIfsc("HDFC0001234")).toBeNull();
    expect(validateIfsc("HDFC1001234")).toBeTruthy();
    expect(validateAccountNumber("1234")).toBeTruthy();
  });
  it("upi", () => {
    expect(validateUpi("name@upi")).toBeNull();
    expect(validateUpi("name@")).toBeTruthy();
  });
  it("redemption amount", () => {
    expect(validateRedeemAmount("4000", { available: 5000 })).toBeNull();
    expect(validateRedeemAmount("6000", { available: 5000 })).toMatch(/more than/);
    expect(validateRedeemAmount("0", { available: 5000 })).toBeTruthy();
  });
});
