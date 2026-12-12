import { beforeEach, describe, expect, it } from "vitest";
import { handle, resetDatabase, devFlags, __setClock, __setStorage } from "../server.js";

const NOW = Date.parse("2026-12-11T12:00:00+05:30");
let t = NOW;

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
}

async function login(mobile) {
  await handle("auth.requestOtp", { mobile });
  const { token } = await handle("auth.verifyOtp", { mobile, code: "123456" });
  return token;
}

beforeEach(() => {
  devFlags.latency = false;
  devFlags.offline = false;
  t = NOW;
  __setClock(() => t);
  __setStorage(memoryStorage());
  resetDatabase();
});

describe("authentication", () => {
  it("rejects an incorrect OTP and counts attempts", async () => {
    await handle("auth.requestOtp", { mobile: "9876500001" });
    await expect(handle("auth.verifyOtp", { mobile: "9876500001", code: "000000" })).rejects.toMatchObject({ code: "otp_incorrect", left: 4 });
  });
  it("locks after five wrong attempts", async () => {
    await handle("auth.requestOtp", { mobile: "9876500001" });
    for (let i = 0; i < 4; i++) await handle("auth.verifyOtp", { mobile: "9876500001", code: "000000" }).catch(() => {});
    await expect(handle("auth.verifyOtp", { mobile: "9876500001", code: "000000" })).rejects.toMatchObject({ code: "too_many_attempts" });
    await expect(handle("auth.verifyOtp", { mobile: "9876500001", code: "123456" })).rejects.toMatchObject({ code: "too_many_attempts" });
  });
  it("expires codes after five minutes", async () => {
    await handle("auth.requestOtp", { mobile: "9876500001" });
    t += 6 * 60 * 1000;
    await expect(handle("auth.verifyOtp", { mobile: "9876500001", code: "123456" })).rejects.toMatchObject({ code: "otp_expired" });
  });
  it("rejects invalid numbers", async () => {
    await expect(handle("auth.requestOtp", { mobile: "12345" })).rejects.toMatchObject({ code: "invalid_mobile" });
  });
  it("new users pick a role once and cannot change it", async () => {
    const token = await login("9123456780");
    expect((await handle("auth.me", {}, token)).role).toBeNull();
    await handle("auth.setRole", { role: "mason" }, token);
    await expect(handle("auth.setRole", { role: "contractor" }, token)).rejects.toMatchObject({ code: "role_locked" });
  });
});

describe("role-based access", () => {
  it("architects cannot read the mason leaderboard", async () => {
    const token = await login("9876500002");
    await expect(handle("team.leaderboard", {}, token)).rejects.toMatchObject({ code: "forbidden" });
  });
  it("masons cannot read tours", async () => {
    const token = await login("9876500003");
    await expect(handle("rewards.list", { type: "tour" }, token)).rejects.toMatchObject({ code: "forbidden" });
  });
  it("contractors see their 50 linked masons, without payment details", async () => {
    const token = await login("9876500001");
    const s = await handle("team.summary", { period: "all" }, token);
    expect(s.linked).toBe(50);
    const lb = await handle("team.leaderboard", { metric: "redeemed", period: "all", limit: 3 }, token);
    expect(lb.items.map((r) => [r.name, r.value])).toEqual([["Rajiv Singh", 156], ["Paramjit Gill", 70], ["Ravi Verma", 50]]);
    expect(lb.items[0].today).toBe(150);
    expect(JSON.stringify(lb)).not.toMatch(/account|ifsc|upi/i);
  });
});

describe("tour claims", () => {
  it("Thailand is in progress at 50,000 of 60,000", async () => {
    const token = await login("9876500001");
    const r = await handle("rewards.get", { id: "tour-thailand" }, token);
    expect(r.status).toBe("in_progress");
    expect(r.progress.remaining).toBe(10000);
    await expect(handle("rewards.claim", { id: "tour-thailand", idempotencyKey: "k1" }, token)).rejects.toMatchObject({ code: "not_eligible" });
  });
  it("exactly the required points is eligible and the claim notifies the RM once", async () => {
    const token = await login("9876500001");
    const claim = await handle("rewards.claim", { id: "tour-goa", idempotencyKey: "k1", details: { fullName: "Manish Prajapati" } }, token);
    expect(claim.status).toBe("submitted");
    expect(claim.timeline.map((x) => x.status)).toEqual(["submitted", "rm_notified"]);
    // Same key replays the same result
    const replay = await handle("rewards.claim", { id: "tour-goa", idempotencyKey: "k1" }, token);
    expect(replay.id).toBe(claim.id);
    // A different key is a duplicate attempt
    await expect(handle("rewards.claim", { id: "tour-goa", idempotencyKey: "k2" }, token)).rejects.toMatchObject({ code: "already_claimed" });
    const inbox = await handle("dev.rmInbox");
    expect(inbox.notifications.filter((n) => n.claimId === claim.id)).toHaveLength(1);
    expect(inbox.notifications[0]).toMatchObject({ customerName: "Manish Prajapati", rewardName: "Goa by the sea", claimStatus: "submitted" });
  });
  it("more than the required points is eligible", async () => {
    const token = await login("9876500001");
    expect((await handle("rewards.get", { id: "tour-kerala" }, token)).status).toBe("eligible");
  });
  it("expired campaigns cannot be claimed", async () => {
    const token = await login("9876500001");
    expect((await handle("rewards.get", { id: "tour-dubai" }, token)).status).toBe("expired");
  });
  it("status changes reach the customer", async () => {
    const token = await login("9876500001");
    const claim = await handle("rewards.claim", { id: "tour-kerala", idempotencyKey: "k1" }, token);
    await handle("dev.updateClaim", { id: claim.id, status: "approved" });
    const c = await handle("claims.get", { id: claim.id }, token);
    expect(c.status).toBe("approved");
    expect((await handle("rewards.get", { id: "tour-kerala" }, token)).status).toBe("approved");
  });
});

describe("gift claims", () => {
  it("deducts points on claim and blocks unavailable gifts", async () => {
    const token = await login("9876500001");
    await expect(handle("rewards.claim", { id: "gift-tv", idempotencyKey: "a" }, token)).rejects.toMatchObject({ code: "unavailable" });
    await handle("rewards.claim", { id: "gift-headphones", idempotencyKey: "b", details: { variant: "Black" } }, token);
    expect((await handle("wallet.summary", {}, token)).available).toBe(20000);
  });
});

describe("mason earning and redemption", () => {
  it("credits a QR once and rejects duplicates", async () => {
    const token = await login("9876500003");
    const r = await handle("qr.redeem", { code: "ADH-K80-7Q2M", idempotencyKey: "s1" }, token);
    expect(r).toMatchObject({ points: 150, balance: 4955 });
    await expect(handle("qr.redeem", { code: "ADH-K80-7Q2M", idempotencyKey: "s2" }, token)).rejects.toMatchObject({ code: "qr_used" });
    await expect(handle("qr.redeem", { code: "ADH-K50-EXP1", idempotencyKey: "s3" }, token)).rejects.toMatchObject({ code: "qr_expired" });
    await expect(handle("qr.redeem", { code: "NOPE", idempotencyKey: "s4" }, token)).rejects.toMatchObject({ code: "qr_invalid" });
    expect((await handle("wallet.summary", {}, token)).available).toBe(4955);
  });
  it("redeems 4,000 of 4,805 and leaves 805", async () => {
    const token = await login("9876500003");
    expect((await handle("wallet.summary", {}, token)).available).toBe(4805);
    const r = await handle("redemption.create", { points: 4000, methodId: "pm-1", idempotencyKey: "r1" }, token);
    expect(r).toMatchObject({ cash: 4000, status: "completed", balance: 805 });
    await handle("redemption.create", { points: 4000, methodId: "pm-1", idempotencyKey: "r1" }, token);
    expect((await handle("wallet.summary", {}, token)).available).toBe(805);
  });
  it("reports the mason's lifetime points and cash paid out", async () => {
    const token = await login("9876500003");
    expect(await handle("wallet.summary", {}, token)).toMatchObject({ lifetimeEarned: 17590, redeemed: 12785, redeemedCash: 12785, available: 4805 });
  });
  it("rejects redemptions above the balance", async () => {
    const token = await login("9876500003");
    await expect(handle("redemption.create", { points: 10000, methodId: "pm-1", idempotencyKey: "r1" }, token)).rejects.toMatchObject({ code: "insufficient" });
  });
  it("restores points when a payment fails", async () => {
    const token = await login("9876500003");
    const r = await handle("redemption.create", { points: 4000, methodId: "pm-1", idempotencyKey: "r1" }, token);
    await handle("dev.settleRedemption", { id: r.id, outcome: "failed" });
    expect((await handle("wallet.summary", {}, token)).available).toBe(4805);
  });
  it("validates bank and UPI details", async () => {
    const token = await login("9876500003");
    await expect(handle("payment.lookupIfsc", { ifsc: "ABCD0123456" }, token)).rejects.toMatchObject({ code: "ifsc_not_found" });
    await expect(handle("payment.verifyUpi", { upi: "fail@upi" }, token)).rejects.toMatchObject({ code: "upi_not_found" });
    const pm = await handle("payment.addUpi", { upi: "suresh@okhdfc", idempotencyKey: "u1" }, token);
    expect(pm.subtitle).toBe("su••••@okhdfc");
  });
});

describe("network", () => {
  it("fails cleanly when offline and leaves no writes", async () => {
    const token = await login("9876500003");
    devFlags.offline = true;
    await expect(handle("qr.redeem", { code: "ADH-K80-7Q2M", idempotencyKey: "x" }, token)).rejects.toMatchObject({ code: "network" });
    devFlags.offline = false;
    expect((await handle("wallet.summary", {}, token)).available).toBe(4805);
  });
});

describe("totals reconcile with the ledger", () => {
  const check = async (token) => {
    const w = await handle("wallet.summary", {}, token);
    expect(w.lifetimeEarned - w.redeemed).toBe(w.available);
    return w;
  };
  it("seed accounts: earned minus redeemed equals available", async () => {
    expect(await check(await login("9876500003"))).toMatchObject({ lifetimeEarned: 17590, redeemed: 12785, available: 4805 });
    expect(await check(await login("9876500001"))).toMatchObject({ lifetimeEarned: 54000, redeemed: 4000, available: 50000 });
    expect(await check(await login("9876500002"))).toMatchObject({ lifetimeEarned: 38250, redeemed: 0, available: 38250 });
  });
  it("a scan adds exactly its points to earned and available", async () => {
    const token = await login("9876500003");
    await handle("qr.redeem", { code: "ADH-K80-7Q2M", idempotencyKey: "s1" }, token);
    expect(await check(token)).toMatchObject({ lifetimeEarned: 17740, redeemed: 12785, available: 4955 });
  });
  it("a redemption adds exactly its points to redeemed", async () => {
    const token = await login("9876500003");
    await handle("redemption.create", { points: 1000, methodId: "pm-1", idempotencyKey: "r1" }, token);
    expect(await check(token)).toMatchObject({ lifetimeEarned: 17590, redeemed: 13785, available: 3805 });
  });
  it("a failed redemption leaves every total as it was", async () => {
    const token = await login("9876500003");
    const r = await handle("redemption.create", { points: 1000, methodId: "pm-1", idempotencyKey: "r1" }, token);
    await handle("dev.settleRedemption", { id: r.id, outcome: "failed" });
    expect(await check(token)).toMatchObject({ lifetimeEarned: 17590, redeemed: 12785, available: 4805 });
  });
  it("a rejected gift claim does not inflate lifetime earned", async () => {
    const token = await login("9876500001");
    const claim = await handle("rewards.claim", { id: "gift-headphones", idempotencyKey: "g1", details: { variant: "Black" } }, token);
    expect(await check(token)).toMatchObject({ lifetimeEarned: 54000, redeemed: 34000, available: 20000 });
    await handle("dev.updateClaim", { id: claim.id, status: "rejected" });
    expect(await check(token)).toMatchObject({ lifetimeEarned: 54000, redeemed: 4000, available: 50000 });
  });
});
