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
  it("contractors see their 10 linked masons, without payment details", async () => {
    const token = await login("9876500001");
    const s = await handle("team.summary", { period: "all" }, token);
    expect(s.linked).toBe(10);
    const lb = await handle("team.leaderboard", { metric: "redeemed", period: "all", limit: 3 }, token);
    expect(lb.items.map((r) => [r.name, r.value])).toEqual([["Rajiv Singh", 156], ["Paramjit Gill", 70], ["Ravi Verma", 50]]);
    expect(lb.items[0].today).toBe(150);
    expect(JSON.stringify(lb)).not.toMatch(/account|ifsc|upi/i);
  });
});

describe("team filters", () => {
  const board = async (params) => handle("team.leaderboard", { period: "all", limit: 50, ...params }, await login("9876500001"));

  it("filters by activity in the period", async () => {
    const redeemed = await board({ status: ["redeemed"] });
    expect(redeemed.items.length).toBeGreaterThan(0);
    expect(redeemed.items.every((r) => r.periodRedeemed > 0)).toBe(true);
    const quiet = await board({ period: "today", status: ["inactive"] });
    expect(quiet.items.every((r) => r.periodEarned === 0 && r.periodRedeemed === 0)).toBe(true);
    const either = await board({ status: ["redeemed", "inactive"] });
    expect(either.total).toBeGreaterThanOrEqual(redeemed.total);
  });

  it("keeps each mistri's rank when filtered", async () => {
    const all = await board({});
    expect(all.total).toBe(10);
    const rankOf = Object.fromEntries(all.items.map((r) => [r.id, r.rank]));
    const filtered = await board({ status: ["redeemed"] });
    expect(filtered.total).toBeLessThan(10);
    expect(filtered.items.every((r) => r.rank === rankOf[r.id])).toBe(true);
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

describe("team membership", () => {
  const BOSS = "9876500001"; // Manish, 10 mistris
  const BOSS2 = "9876500004"; // Anil
  const SURESH = "9876500003"; // in Manish's team
  const NEW_MASON = "9811100001"; // Sanjay, no team, has a pending request to Manish

  it("starts with the demo numbers", async () => {
    const boss = await login(BOSS);
    expect(await handle("team.overview", {}, boss)).toEqual({ active: 10, requests: 8, invited: 2 });
  });

  describe("personal invitations", () => {
    it("validates the number and shows the profile of a registered mistri", async () => {
      const boss = await login(BOSS);
      await expect(handle("team.lookup", { mobile: "123" }, boss)).rejects.toMatchObject({ code: "invalid" });
      await expect(handle("team.lookup", { mobile: BOSS }, boss)).rejects.toMatchObject({ code: "invalid" });
      await expect(handle("team.lookup", { mobile: "9876500002" }, boss)).rejects.toMatchObject({ code: "invalid" });
      expect(await handle("team.lookup", { mobile: "9811100002" }, boss)).toMatchObject({ registered: true, name: "Mohd Irfan" });
      expect(await handle("team.lookup", { mobile: "9000011111" }, boss)).toMatchObject({ registered: false });
      expect(await handle("team.lookup", { mobile: SURESH }, boss)).toMatchObject({ inYourTeam: true });
    });

    it("needs the mistri's consent and no approval from the contractor afterwards", async () => {
      const boss = await login(BOSS);
      const inv = await handle("team.invite", { mobile: "9811100002", idempotencyKey: "a" }, boss);
      await expect(handle("team.invite", { mobile: "9811100002", idempotencyKey: "b" }, boss)).rejects.toMatchObject({ code: "invalid" });
      expect((await handle("team.summary", {}, boss)).linked).toBe(10);
      const mason = await login("9811100002");
      expect((await handle("notifications.list", {}, mason))[0]).toMatchObject({ kind: "invite_received", link: `/invitations/${inv.id}` });
      await handle("invites.respond", { id: inv.id, accept: true }, mason);
      expect((await handle("team.summary", {}, boss)).linked).toBe(11);
      expect((await handle("notifications.list", {}, boss))[0]).toMatchObject({ kind: "invite_accepted" });
    });

    it("is bound to the invited number", async () => {
      const boss = await login(BOSS);
      const inv = await handle("team.invite", { mobile: "9000011111", idempotencyKey: "a" }, boss);
      expect(inv.registered).toBe(false);
      const other = await login("9811100002");
      await expect(handle("invites.respond", { id: inv.id, accept: true }, other)).rejects.toMatchObject({ code: "forbidden" });
      await expect(handle("invites.get", { id: inv.id }, other)).rejects.toMatchObject({ code: "forbidden" });
      const mason = await login("9000011111");
      await handle("auth.setRole", { role: "mason" }, mason);
      expect((await handle("notifications.list", {}, mason))[0].link).toBe(`/invitations/${inv.id}`);
      await handle("invites.respond", { id: inv.id, accept: true }, mason);
      expect((await handle("team.summary", {}, boss)).linked).toBe(11);
    });

    it("declining changes nothing and tells the contractor", async () => {
      const boss = await login(BOSS);
      const inv = await handle("team.invite", { mobile: "9811100002", idempotencyKey: "a" }, boss);
      const mason = await login("9811100002");
      await handle("invites.respond", { id: inv.id, accept: false }, mason);
      expect((await handle("team.summary", {}, boss)).linked).toBe(10);
      expect((await handle("notifications.list", {}, boss))[0]).toMatchObject({ kind: "invite_declined" });
      await expect(handle("invites.respond", { id: inv.id, accept: true }, mason)).rejects.toMatchObject({ code: "conflict" });
    });

    it("can be resent after a short wait and cancelled", async () => {
      const boss = await login(BOSS);
      await expect(handle("team.resend", { id: "inv-1" }, boss)).resolves.toMatchObject({ sentCount: 2 });
      await expect(handle("team.resend", { id: "inv-1" }, boss)).rejects.toMatchObject({ code: "resend_too_soon" });
      await handle("team.cancelInvite", { id: "inv-2" }, boss);
      expect((await handle("team.overview", {}, boss)).invited).toBe(1);
      const mason = await login("9811100004");
      expect(await handle("invites.list", {}, mason)).toHaveLength(1);
    });

    it("a mistri in another team must confirm the switch, and the move is immediate", async () => {
      const boss2 = await login(BOSS2);
      const inv = await handle("team.invite", { mobile: SURESH, idempotencyKey: "a" }, boss2);
      const mason = await login(SURESH);
      await expect(handle("invites.respond", { id: inv.id, accept: true }, mason)).rejects.toMatchObject({ code: "switch_confirm", current: { name: "Manish Prajapati" } });
      const res = await handle("invites.respond", { id: inv.id, accept: true, confirmSwitch: true }, mason);
      expect(res.user.contractor.name).toBe("Anil Deshmukh");
      expect(res.user.pastContractors[0]).toMatchObject({ name: "Manish Prajapati", reason: "switched" });
      const old = await login(BOSS);
      expect((await handle("team.summary", {}, old)).linked).toBe(9);
      expect((await handle("notifications.list", {}, old))[0]).toMatchObject({ kind: "member_switched" });
    });
  });

  describe("shared link and QR", () => {
    it("a request never grants membership by itself", async () => {
      const boss = await login(BOSS);
      const { code } = await handle("team.link", {}, boss);
      const mason = await login(NEW_MASON);
      await handle("request.cancel", { id: "jr-1" }, mason);
      const req = await handle("join.request", { code }, mason);
      expect(req.status).toBe("pending");
      expect((await handle("team.summary", {}, boss)).linked).toBe(10);
      await expect(handle("join.request", { code }, mason)).rejects.toMatchObject({ code: "conflict" });
      expect((await handle("notifications.list", {}, boss))[0]).toMatchObject({ kind: "request_received" });
      await handle("team.approve", { ids: [req.id] }, boss);
      expect((await handle("team.summary", {}, boss)).linked).toBe(11);
      expect((await handle("notifications.list", {}, mason))[0]).toMatchObject({ kind: "request_approved" });
    });

    it("only the contractor of the team can approve", async () => {
      const boss2 = await login(BOSS2);
      expect((await handle("team.approve", { ids: ["jr-1"] }, boss2)).results[0]).toMatchObject({ ok: false, reason: "gone" });
      const mason = await login(NEW_MASON);
      await expect(handle("team.approve", { ids: ["jr-1"] }, mason)).rejects.toMatchObject({ code: "forbidden" });
    });

    it("the same link works for many mistris, and bulk approval takes the whole batch", async () => {
      const boss = await login(BOSS);
      const out = await handle("team.approve", { ids: ["jr-1", "jr-2", "jr-3"] }, boss);
      expect(out.approved).toBe(3);
      expect((await handle("team.summary", {}, boss)).linked).toBe(13);
      const boss2 = await login(BOSS2);
      expect((await handle("team.summary", {}, boss2)).linked).toBe(1);
      expect((await handle("notifications.list", {}, boss2))[0]).toMatchObject({ kind: "member_switched" });
    });

    it("a disabled, replaced or unknown link shows the right error", async () => {
      const boss = await login(BOSS);
      const mason = await login(NEW_MASON);
      await handle("team.linkSet", { action: "disable" }, boss);
      await expect(handle("join.get", { code: "manish-team" }, mason)).rejects.toMatchObject({ code: "link_disabled" });
      await handle("team.linkSet", { action: "enable" }, boss);
      const fresh = await handle("team.linkSet", { action: "regenerate" }, boss);
      expect(fresh.code).not.toBe("manish-team");
      await expect(handle("join.get", { code: "manish-team" }, mason)).rejects.toMatchObject({ code: "link_replaced" });
      await expect(handle("join.get", { code: "nope" }, mason)).rejects.toMatchObject({ code: "link_invalid" });
      await expect(handle("join.get", { code: fresh.code }, mason)).resolves.toMatchObject({ contractor: { name: "Manish Prajapati" } });
    });

    it("switching keeps the current team until the new contractor approves", async () => {
      const boss = await login(BOSS);
      const mason = await login(SURESH);
      const { code } = await handle("team.linkSet", { action: "regenerate" }, await login(BOSS2));
      await expect(handle("join.request", { code }, mason)).rejects.toMatchObject({ code: "switch_confirm" });
      const req = await handle("join.request", { code, confirmSwitch: true }, mason);
      expect(req.switchingFrom).toBe("Manish Prajapati");
      expect((await handle("contractor.get", {}, mason)).membership.contractor.name).toBe("Manish Prajapati");
      await handle("request.cancel", { id: req.id }, mason);
      expect((await handle("team.summary", {}, boss)).linked).toBe(10);
    });

    it("a stale request needs the mistri to confirm again", async () => {
      const boss = await login(BOSS);
      const kiran = await login("9811100003"); // in Anil's team, asking Manish
      await handle("team.leave", {}, kiran);
      const out = await handle("team.approve", { ids: ["jr-3"] }, boss);
      expect(out.results[0]).toMatchObject({ ok: false, reason: "stale" });
      expect((await handle("team.summary", {}, boss)).linked).toBe(10);
      expect((await handle("team.requests", {}, boss)).find((r) => r.id === "jr-3").status).toBe("reconfirm");
      expect((await handle("team.approve", { ids: ["jr-3"] }, boss)).results[0].reason).toBe("waiting");
      await handle("request.reconfirm", { id: "jr-3" }, kiran);
      expect((await handle("team.approve", { ids: ["jr-3"] }, boss)).approved).toBe(1);
    });

    it("declining leaves the mistri's team as it was", async () => {
      const boss = await login(BOSS);
      await handle("team.decline", { id: "jr-3" }, boss);
      const kiran = await login("9811100003");
      const c = await handle("contractor.get", {}, kiran);
      expect(c.request).toBeNull();
      expect(c.membership.contractor.name).toBe("Anil Deshmukh");
      expect((await handle("notifications.list", {}, kiran))[0]).toMatchObject({ kind: "request_declined" });
    });
  });

  describe("leaving and removing", () => {
    it("a mistri can leave on his own, and it stays in both histories", async () => {
      const mason = await login(SURESH);
      const res = await handle("team.leave", {}, mason);
      expect(res.user.contractor).toBeNull();
      expect(res.user.pastContractors[0]).toMatchObject({ name: "Manish Prajapati", reason: "left" });
      await expect(handle("team.leave", {}, mason)).rejects.toMatchObject({ code: "conflict" });
      const boss = await login(BOSS);
      expect((await handle("team.summary", {}, boss)).linked).toBe(9);
      expect((await handle("notifications.list", {}, boss))[0]).toMatchObject({ kind: "member_left" });
      expect((await handle("team.history", {}, boss)).find((h) => h.masonId === "u-mason")).toMatchObject({ status: "ended", reason: "left" });
    });

    it("a contractor can remove a mistri without approval", async () => {
      const boss = await login(BOSS);
      await handle("team.remove", { id: "u-mason" }, boss);
      await expect(handle("team.remove", { id: "u-mason" }, boss)).rejects.toMatchObject({ code: "not_found" });
      const mason = await login(SURESH);
      expect((await handle("notifications.list", {}, mason))[0]).toMatchObject({ kind: "member_removed" });
      const h = await handle("contractor.history", {}, mason);
      expect(h[0]).toMatchObject({ status: "ended", reason: "removed" });
      expect(h.filter((x) => x.status === "active")).toHaveLength(0);
    });

    it("a contractor cannot remove someone else's mistri", async () => {
      const boss2 = await login(BOSS2);
      await expect(handle("team.remove", { id: "u-mason" }, boss2)).rejects.toMatchObject({ code: "not_found" });
    });
  });
});
