/**
 * DEVELOPMENT MOCK SERVER
 *
 * The original Adhikar prototype had no backend. This module stands in for
 * one so every flow can be exercised end to end. It keeps the rules a real
 * service must enforce (role checks, idempotent mutations, server-side
 * eligibility, a ledger as the source of balances) so the UI never has to.
 *
 * Replace `handle()` with real HTTP calls in src/api/client.js when the
 * backend exists. Nothing here sends a real SMS, notification or payment.
 */
import {
  buildDatabase,
  CASH_RULES,
  DEV_OTP,
  IFSC_DIRECTORY,
  PRODUCTS,
  ASSETS,
  MEMORIES,
  LEADS,
  QR_CODES,
  RM,
} from "../data/seed.js";
import { rewardProgress, rewardStatus } from "../lib/rewards.js";
import { istDayKey } from "../lib/format.js";
import { IFSC_PATTERN, UPI_PATTERN, normaliseMobile, validateMobile } from "../lib/validation.js";

export class ApiError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.code = code;
    Object.assign(this, extra);
  }
}

const STORAGE_KEY = "adhikar.v2.db";
const OTP_TTL = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_AFTER = 30;

let memory = null;
let clock = () => Date.now();
let storage = typeof localStorage !== "undefined" ? localStorage : null;
export const devFlags = { offline: false, failNextRedemption: false, latency: true };

export function __setClock(fn) {
  clock = fn;
}
export function __setStorage(s) {
  storage = s;
  memory = null;
}

const WAITING = ["pending", "processing"];

function load() {
  if (memory) return memory;
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === 4) {
        memory = parsed;
        // Older saved demo data: seed profile updates for the mason
        const m = memory.users?.["u-mason"];
        if (m && m.city === "Pune") m.city = "Raipur";
        if (m && !m.photo) m.photo = "mason";
        const c = memory.users?.["u-contractor"];
        if (c && c.name === "Atul Yadav") c.name = "Manish Prajapati";
        const a = memory.users?.["u-architect"];
        if (a && a.name === "Kabir Malhotra") {
          a.name = "Swapnil Jaggi";
          a.city = "Raipur";
        }
        if (m && !memory.ledger?.some((t) => t.id === "t-mason-bonus-4000")) {
          memory.ledger.push({ id: "t-mason-bonus-4000", userId: "u-mason", kind: "earn", points: 4000, status: "completed", title: "Bonus points", date: new Date(clock() - 86400000).toISOString() });
        }
        // Demo tours added later: bring saved data up to date
        const fresh = buildDatabase(clock());
        for (const c of fresh.campaigns) if (!memory.campaigns.some((x) => x.id === c.id)) memory.campaigns.push(c);
        for (const c of fresh.claims) if (!memory.claims.some((x) => x.id === c.id)) memory.claims.push(c);
        // No pending stage for now: saved payments that were waiting are treated as paid
        for (const r of memory.redemptions || []) if (WAITING.includes(r.status)) r.status = "completed";
        for (const t of memory.ledger || []) if (WAITING.includes(t.status)) t.status = "completed";
      }
    }
  } catch {
    /* fall through to a fresh database */
  }
  if (!memory) {
    memory = buildDatabase(clock());
    save();
  }
  return memory;
}
function save() {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    /* quota or private mode; keep in memory */
  }
}
export function resetDatabase() {
  memory = buildDatabase(clock());
  save();
}

const now = () => clock();
const nowIso = () => new Date(now()).toISOString();
let counter = 0;
const uid = (p) => `${p}-${now().toString(36)}${(counter++).toString(36)}`;
const reference = (prefix) => {
  const n = String(Math.floor(1000 + ((now() / 7 + counter++ * 37) % 9000))).padStart(4, "0");
  return `${prefix}-${new Date(now()).getFullYear().toString().slice(2)}-${n}`;
};

/* ---------- auth helpers ---------- */

function sessionUser(db, token) {
  const s = token && db.sessions[token];
  if (!s) throw new ApiError("unauthenticated", "Your session has ended. Sign in again.");
  const user = db.users[s.userId];
  if (!user) throw new ApiError("unauthenticated", "Your session has ended. Sign in again.");
  return user;
}

function requireRole(user, roles) {
  if (!user.role) throw new ApiError("role_required", "Choose your profession to continue.");
  if (roles && !roles.includes(user.role)) {
    throw new ApiError("forbidden", "This isn't available for your account.");
  }
}

function publicUser(db, user) {
  return {
    id: user.id,
    mobile: user.mobile,
    role: user.role,
    name: user.name,
    photo: user.photo,
    city: user.city,
    memberSince: user.memberSince,
    language: user.language,
    appearance: user.appearance,
    prefs: user.prefs,
    rm: user.rmId ? { ...RM } : null,
    needsProfile: !user.name,
  };
}

/** Idempotency: same key returns the same result, never a second mutation */
function idempotent(db, userId, key, fn) {
  if (!key) throw new ApiError("bad_request", "Missing request key.");
  const k = `${userId}:${key}`;
  if (db.idempotency[k]) return db.idempotency[k];
  const result = fn();
  db.idempotency[k] = result;
  return result;
}

/* ---------- balances ---------- */

/**
 * Every figure comes from the ledger, so they always reconcile:
 *   lifetimeEarned - redeemed = available
 */
function balances(db, userId) {
  let available = 0;
  let redeemed = 0;
  let redeemedTotal = 0;
  let redeemedCash = 0;
  let earned = 0;
  for (const t of db.ledger) {
    if (t.userId !== userId) continue;
    if (t.status === "reversed" || t.status === "failed") continue;
    if (t.points > 0) {
      available += t.points;
      earned += t.points;
    } else {
      available += t.points;
      redeemedTotal += -t.points;
      if (t.status === "completed") {
        redeemed += -t.points;
        redeemedCash += t.cash ?? -t.points * CASH_RULES.rate;
      }
    }
  }
  return { available, redeemed, redeemedCash, redeemedTotal, lifetimeEarned: earned };
}

function qualifyingFor(db, userId, campaign) {
  if (campaign.pointBasis === "available") return balances(db, userId).available;
  const map = db.campaignQualifying[userId] || {};
  const base = map[campaign.id] ?? map.default ?? 0;
  // Points earned after seeding inside the window also qualify
  const start = campaign.qualificationStart ? Date.parse(campaign.qualificationStart) : 0;
  const end = campaign.qualificationDeadline ? Date.parse(campaign.qualificationDeadline) : Infinity;
  const extra = db.ledger
    .filter(
      (t) =>
        t.userId === userId &&
        t.points > 0 &&
        t.status === "completed" &&
        t.live &&
        Date.parse(t.date) >= start &&
        Date.parse(t.date) <= end,
    )
    .reduce((s, t) => s + t.points, 0);
  return base + extra;
}

const CAMPAIGN_ROLES = ["contractor", "architect"];

function presentCampaign(db, user, c, { full = false } = {}) {
  const claim = db.claims.find(
    (x) => x.userId === user.id && x.rewardId === c.id && !["rejected", "cancelled"].includes(x.status),
  );
  const qualifying = qualifyingFor(db, user.id, c);
  const status = rewardStatus(c, qualifying, claim, now());
  const progress = rewardProgress(c.requiredPoints, qualifying);
  const base = {
    id: c.id,
    type: c.type,
    name: c.name,
    image: c.image,
    requiredPoints: c.requiredPoints,
    pointBasis: c.pointBasis,
    deduction: c.deduction,
    qualificationStart: c.qualificationStart,
    qualificationDeadline: c.qualificationDeadline,
    claimDeadline: c.claimDeadline,
    availableQuantity: c.availableQuantity,
    status,
    progress,
    claim: claim ? { id: claim.id, status: claim.status, reference: claim.reference } : null,
  };
  if (c.type === "tour") {
    Object.assign(base, {
      destination: c.destination,
      country: c.country,
      cities: c.cities,
      duration: c.duration,
      travelStart: c.travelStart,
      travelEnd: c.travelEnd,
      summary: c.summary,
    });
  } else {
    Object.assign(base, { category: c.category, description: c.description });
  }
  return full ? { ...c, ...base } : base;
}

/* ---------- notifications ---------- */

function notify(db, userId, n) {
  const user = db.users[userId];
  const prefKey = { reward: "rewards", claim: "claims", lead: "leads", redemption: "redemptions", points: "rewards" }[n.kind];
  if (user?.prefs && prefKey && user.prefs[prefKey] === false) return;
  db.notifications.unshift({ id: uid("n"), userId, read: false, date: nowIso(), ...n });
}

/* ---------- handlers ---------- */

const handlers = {
  /* auth */
  "auth.requestOtp"(db, { mobile }) {
    const err = validateMobile(mobile);
    if (err) throw new ApiError("invalid_mobile", err);
    const m = normaliseMobile(mobile);
    const prev = db.otp[m];
    if (prev && now() - prev.sentAt < RESEND_AFTER * 1000) {
      const wait = Math.ceil((RESEND_AFTER * 1000 - (now() - prev.sentAt)) / 1000);
      throw new ApiError("resend_too_soon", `You can request a new code in ${wait} seconds.`, { wait });
    }
    if (prev && prev.locked && now() < prev.lockedUntil) {
      throw new ApiError("too_many_attempts", "Too many attempts. Try again in 15 minutes.");
    }
    db.otp[m] = { code: DEV_OTP, sentAt: now(), expiresAt: now() + OTP_TTL, attempts: 0 };
    return { length: 6, resendIn: RESEND_AFTER, expiresIn: OTP_TTL / 1000, devCode: DEV_OTP };
  },

  "auth.verifyOtp"(db, { mobile, code }) {
    const m = normaliseMobile(mobile);
    const o = db.otp[m];
    if (!o) throw new ApiError("otp_expired", "This code has expired. Request a new one.");
    if (o.locked && now() < o.lockedUntil) throw new ApiError("too_many_attempts", "Too many attempts. Try again in 15 minutes.");
    if (now() > o.expiresAt) throw new ApiError("otp_expired", "This code has expired. Request a new one.");
    if (String(code) !== o.code) {
      o.attempts += 1;
      if (o.attempts >= OTP_MAX_ATTEMPTS) {
        o.locked = true;
        o.lockedUntil = now() + 15 * 60 * 1000;
        throw new ApiError("too_many_attempts", "Too many attempts. Try again in 15 minutes.");
      }
      const left = OTP_MAX_ATTEMPTS - o.attempts;
      throw new ApiError("otp_incorrect", `That code is incorrect. ${left} ${left === 1 ? "attempt" : "attempts"} left.`, { left });
    }
    delete db.otp[m];
    let user = Object.values(db.users).find((u) => u.mobile === m);
    if (!user) {
      user = { id: uid("u"), mobile: m, role: null, name: "", photo: null, city: "", memberSince: nowIso().slice(0, 10), language: "en", appearance: "light", prefs: { rewards: true, claims: true, leads: true, team: true, redemptions: true }, rmId: null };
      db.users[user.id] = user;
      db.campaignQualifying[user.id] = { default: 0 };
    }
    const token = uid("s");
    db.sessions[token] = { userId: user.id, createdAt: now() };
    return { token, user: publicUser(db, user) };
  },

  "auth.me"(db, _, token) {
    return publicUser(db, sessionUser(db, token));
  },

  "auth.logout"(db, _, token) {
    delete db.sessions[token];
    return { ok: true };
  },

  /** A role can be chosen once. Changing it later requires verification by Adhikar. */
  "auth.setRole"(db, { role }, token) {
    const user = sessionUser(db, token);
    if (!["contractor", "architect", "mason"].includes(role)) throw new ApiError("bad_request", "Choose a profession.");
    if (user.role) throw new ApiError("role_locked", "Your profession is already set. Contact support to change it.");
    user.role = role;
    if (role !== "mason") user.rmId = RM.id;
    return publicUser(db, user);
  },

  "profile.update"(db, patch, token) {
    const user = sessionUser(db, token);
    const allowed = ["name", "city", "language", "appearance", "prefs", "photo"];
    for (const k of allowed) if (k in patch) user[k] = k === "name" ? String(patch[k]).trim().slice(0, 60) : patch[k];
    return publicUser(db, user);
  },

  /* wallet */
  "wallet.summary"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user);
    const b = balances(db, user.id);
    return {
      ...b,
      cash: user.role === "mason" ? { rate: CASH_RULES.rate, min: CASH_RULES.min, max: CASH_RULES.max } : null,
      expiring: user.role === "contractor" ? { points: 1500, date: "2027-03-31T23:59:59+05:30" } : null,
    };
  },

  "wallet.ledger"(db, { filter = "all" } = {}, token) {
    const user = sessionUser(db, token);
    requireRole(user);
    let items = db.ledger.filter((t) => t.userId === user.id);
    if (filter === "earned") items = items.filter((t) => t.points > 0);
    if (filter === "redemption") items = items.filter((t) => t.points < 0);
    items = [...items].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    return items.map((t) => {
      const red = t.redemptionId ? db.redemptions.find((r) => r.id === t.redemptionId) : null;
      const pm = db.paymentMethods.find((p) => p.id === (red?.methodId || t.methodId));
      return { ...t, destination: pm ? describeMethod(pm) : null };
    });
  },

  "wallet.transaction"(db, { id }, token) {
    const user = sessionUser(db, token);
    const t = db.ledger.find((x) => x.id === id && x.userId === user.id);
    if (!t) throw new ApiError("not_found", "We couldn't find this transaction.");
    const red = t.redemptionId ? db.redemptions.find((r) => r.id === t.redemptionId) : null;
    const pm = db.paymentMethods.find((p) => p.id === (red?.methodId || t.methodId));
    return { ...t, redemption: red, destination: pm ? describeMethod(pm) : null };
  },

  /* rewards */
  "rewards.list"(db, { type }, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    return db.campaigns.filter((c) => !type || c.type === type).map((c) => presentCampaign(db, user, c));
  },

  "rewards.get"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    const c = db.campaigns.find((x) => x.id === id);
    if (!c) throw new ApiError("not_found", "This reward is no longer available.");
    return presentCampaign(db, user, c, { full: true });
  },

  "rewards.claim"(db, { id, idempotencyKey, details = {} }, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    return idempotent(db, user.id, idempotencyKey, () => {
      const c = db.campaigns.find((x) => x.id === id);
      if (!c) throw new ApiError("not_found", "This reward is no longer available.");
      const existing = db.claims.find(
        (x) => x.userId === user.id && x.rewardId === id && !["rejected", "cancelled"].includes(x.status),
      );
      if (existing) throw new ApiError("already_claimed", "You've already submitted a claim for this reward.", { claimId: existing.id });
      const qualifying = qualifyingFor(db, user.id, c);
      const status = rewardStatus(c, qualifying, null, now());
      if (status === "unavailable") throw new ApiError("unavailable", "This reward is currently unavailable.");
      if (status === "expired") throw new ApiError("expired", "The eligibility period for this reward has ended.");
      if (status === "upcoming") throw new ApiError("not_started", "Eligibility for this reward hasn't started yet.");
      if (status !== "eligible") {
        const { remaining } = rewardProgress(c.requiredPoints, qualifying);
        throw new ApiError("not_eligible", `You need ${remaining.toLocaleString("en-IN")} more points to claim this reward.`);
      }
      if (c.variants?.length && !details.variant) throw new ApiError("bad_request", "Choose a colour or variant.");
      const claim = {
        id: uid("c"),
        userId: user.id,
        rewardId: c.id,
        rewardType: c.type,
        rewardName: c.name,
        image: c.image,
        reference: reference(c.type === "tour" ? "TCL" : "GCL"),
        status: "submitted",
        qualifyingPoints: qualifying,
        pointsDeducted: c.deduction === "on_claim" ? c.requiredPoints : 0,
        details: sanitiseDetails(details),
        createdAt: nowIso(),
        timeline: [{ status: "submitted", label: "Claim submitted", date: nowIso() }],
        notes: [],
      };
      if (claim.pointsDeducted) {
        db.ledger.push({
          id: uid("t"), userId: user.id, kind: "redeem", points: -claim.pointsDeducted, status: "completed",
          title: `${c.name} claimed`, date: nowIso(), claimId: claim.id, reference: claim.reference,
        });
      }
      if (c.availableQuantity != null) c.availableQuantity = Math.max(0, c.availableQuantity - 1);
      db.claims.push(claim);
      if (user.rmId) {
        db.rmNotifications.unshift({
          id: uid("rmn"), rmId: user.rmId, read: false, date: nowIso(),
          title: c.type === "tour" ? "New tour claim" : "New gift claim",
          body: `${user.name || "A partner"} has submitted a claim for ${c.name}.`,
          customerId: user.id, customerName: user.name, customerRole: user.role,
          rewardId: c.id, rewardName: c.name, rewardCategory: c.type,
          qualifyingPoints: qualifying, claimId: claim.id, claimReference: claim.reference,
          submittedAt: claim.createdAt, claimStatus: claim.status,
        });
        claim.timeline.push({ status: "rm_notified", label: "Relationship manager notified", date: nowIso() });
      }
      notify(db, user.id, {
        kind: "claim",
        title: "Claim submitted",
        body: c.name,
        link: `/claims/${claim.id}`,
      });
      return presentClaim(db, claim);
    });
  },

  "claims.list"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    return db.claims
      .filter((c) => c.userId === user.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((c) => presentClaim(db, c));
  },

  "claims.get"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    const c = db.claims.find((x) => x.id === id && x.userId === user.id);
    if (!c) throw new ApiError("not_found", "We couldn't find this claim.");
    return presentClaim(db, c);
  },

  /* team (contractor only, linked masons only, no payment details) */
  "team.summary"(db, { period = "today" } = {}, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const masons = db.masons.filter((m) => m.contractorId === user.id);
    const ids = new Set(masons.map((m) => m.id));
    const acts = db.masonActivity.filter((a) => ids.has(a.masonId) && inPeriod(a.date, period));
    const earned = acts.filter((a) => a.kind === "earn").reduce((s, a) => s + a.points, 0);
    const redeemed = acts.filter((a) => a.kind === "redeem").reduce((s, a) => s + a.points, 0);
    const active = new Set(acts.map((a) => a.masonId)).size;
    return { linked: masons.length, earned, redeemed, active, period };
  },

  "team.leaderboard"(db, { period = "month", metric = "earned", query = "", sort = "desc", offset = 0, limit = 20 } = {}, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const masons = db.masons.filter((m) => m.contractorId === user.id);
    const q = query.trim().toLowerCase();
    let rows = masons.map((m) => {
      const acts = db.masonActivity.filter((a) => a.masonId === m.id);
      const sum = (kind, p) => acts.filter((a) => a.kind === kind && inPeriod(a.date, p)).reduce((s, a) => s + a.points, 0);
      const last = acts.reduce((mx, a) => (Date.parse(a.date) > mx ? Date.parse(a.date) : mx), 0);
      return {
        id: m.id,
        name: m.name,
        city: m.city,
        value: sum(metric === "earned" ? "earn" : "redeem", period),
        today: sum(metric === "earned" ? "earn" : "redeem", "today"),
        totalEarned: sum("earn", "all"),
        totalRedeemed: sum("redeem", "all"),
        lastActive: last ? new Date(last).toISOString() : null,
      };
    });
    rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    rows = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "asc") rows.reverse();
    const filtered = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
    return { total: filtered.length, items: filtered.slice(offset, offset + limit), hasMore: offset + limit < filtered.length };
  },

  "team.mason"(db, { id, period = "month" }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const m = db.masons.find((x) => x.id === id && x.contractorId === user.id);
    if (!m) throw new ApiError("not_found", "This mistri isn't linked to your account.");
    const acts = db.masonActivity.filter((a) => a.masonId === m.id).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    const sum = (kind, p) => acts.filter((a) => a.kind === kind && inPeriod(a.date, p)).reduce((s, a) => s + a.points, 0);
    return {
      id: m.id,
      name: m.name,
      city: m.city,
      linkedSince: m.linkedSince,
      lastActive: acts[0]?.date || null,
      lifetime: { earned: sum("earn", "all"), redeemed: sum("redeem", "all") },
      period: { key: period, earned: sum("earn", period), redeemed: sum("redeem", period) },
      activity: acts.slice(0, 30).map((a) => ({ id: a.id, kind: a.kind, points: a.points, date: a.date, note: a.note })),
    };
  },

  /* mason earning */
  "qr.redeem"(db, { code, idempotencyKey }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    return idempotent(db, user.id, idempotencyKey, () => {
      const c = String(code || "").trim().toUpperCase();
      const used = db.usedQr[c];
      if (used) {
        throw new ApiError("qr_used", used.userId === user.id ? "You've already scanned this code." : "This code has already been redeemed.");
      }
      const info = QR_CODES[c];
      if (!info) throw new ApiError("qr_invalid", "This isn't an Adhikar product code.");
      if (info.expired) throw new ApiError("qr_expired", "This code has expired.");
      const product = PRODUCTS.find((p) => p.id === info.product);
      const ref = reference("SCN");
      const t = {
        id: uid("t"), userId: user.id, kind: "earn", points: info.points, status: "completed", live: true,
        title: `${product.name} scanned`, product: product.id, date: nowIso(), reference: ref,
      };
      db.ledger.push(t);
      db.usedQr[c] = { userId: user.id, date: nowIso() };
      const linked = db.masons.find((m) => m.id === user.id);
      if (linked) db.masonActivity.push({ id: uid("ma"), masonId: user.id, kind: "earn", points: info.points, date: nowIso(), note: "Product scan" });
      return { points: info.points, product: { id: product.id, name: product.fullName, image: product.image }, reference: ref, transactionId: t.id, balance: balances(db, user.id).available };
    });
  },

  /* payment methods */
  "payment.list"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    return db.paymentMethods.filter((p) => p.userId === user.id).map(describeMethod);
  },

  "payment.lookupIfsc"(db, { ifsc }, token) {
    sessionUser(db, token);
    const v = String(ifsc || "").toUpperCase();
    if (!IFSC_PATTERN.test(v)) throw new ApiError("ifsc_invalid", "IFSC has 11 characters, like HDFC0001234.");
    const bank = IFSC_DIRECTORY[v.slice(0, 4)];
    if (!bank) throw new ApiError("ifsc_not_found", "We couldn't find this IFSC. Check it with your bank.");
    return { bank, branch: `Branch ${v.slice(5)}`, ifsc: v };
  },

  "payment.addBank"(db, { holder, account, ifsc, idempotencyKey }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    return idempotent(db, user.id, idempotencyKey, () => {
      const v = String(ifsc || "").toUpperCase();
      const bank = IFSC_DIRECTORY[v.slice(0, 4)];
      if (!IFSC_PATTERN.test(v) || !bank) throw new ApiError("ifsc_invalid", "Check the IFSC code.");
      const acc = String(account || "").replace(/\s/g, "");
      if (!/^\d{9,18}$/.test(acc)) throw new ApiError("account_invalid", "Check the account number.");
      if (db.paymentMethods.some((p) => p.userId === user.id && p.account === acc)) throw new ApiError("duplicate", "This account is already saved.");
      const pm = { id: uid("pm"), userId: user.id, kind: "bank", holder: String(holder).trim(), account: acc, ifsc: v, bank, branch: `Branch ${v.slice(5)}`, verified: true, addedAt: nowIso() };
      db.paymentMethods.push(pm);
      return describeMethod(pm);
    });
  },

  "payment.verifyUpi"(db, { upi }, token) {
    sessionUser(db, token);
    const v = String(upi || "").trim().toLowerCase();
    if (!UPI_PATTERN.test(v)) throw new ApiError("upi_invalid", "UPI IDs look like name@bank.");
    if (v.startsWith("fail") || v.startsWith("invalid")) throw new ApiError("upi_not_found", "We couldn't verify this UPI ID. Check it in your UPI app.");
    const user = db.users[db.sessions[token].userId];
    return { upi: v, name: user.name || "Account holder" };
  },

  "payment.addUpi"(db, { upi, idempotencyKey }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    return idempotent(db, user.id, idempotencyKey, () => {
      const verified = handlers["payment.verifyUpi"](db, { upi }, token);
      if (db.paymentMethods.some((p) => p.userId === user.id && p.upi === verified.upi)) throw new ApiError("duplicate", "This UPI ID is already saved.");
      const pm = { id: uid("pm"), userId: user.id, kind: "upi", upi: verified.upi, holder: verified.name, verified: true, addedAt: nowIso() };
      db.paymentMethods.push(pm);
      return describeMethod(pm);
    });
  },

  "payment.remove"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    db.paymentMethods = db.paymentMethods.filter((p) => !(p.id === id && p.userId === user.id));
    return { ok: true };
  },

  /* cash redemption */
  "redemption.create"(db, { points, methodId, idempotencyKey }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    return idempotent(db, user.id, idempotencyKey, () => {
      const n = Number(points);
      const { available } = balances(db, user.id);
      if (!Number.isInteger(n) || n <= 0) throw new ApiError("bad_request", "Enter points to redeem.");
      if (n > available) throw new ApiError("insufficient", "That is more than your available points.");
      if (n < CASH_RULES.min) throw new ApiError("below_min", `Minimum redemption is ${CASH_RULES.min} points.`);
      if (n > CASH_RULES.max) throw new ApiError("above_max", `Maximum per request is ${CASH_RULES.max.toLocaleString("en-IN")} points.`);
      const pm = db.paymentMethods.find((p) => p.id === methodId && p.userId === user.id);
      if (!pm) throw new ApiError("no_method", "Choose where to receive the money.");
      const red = { id: uid("r"), userId: user.id, points: n, cash: n * CASH_RULES.rate, methodId: pm.id, status: "completed", reference: reference("RDM"), createdAt: nowIso(), updatedAt: nowIso() };
      const t = { id: uid("t"), userId: user.id, kind: "redeem", points: -n, status: "completed", title: "Cash redemption", date: nowIso(), cash: red.cash, redemptionId: red.id, reference: red.reference };
      red.ledgerId = t.id;
      db.redemptions.push(red);
      db.ledger.push(t);
      const linked = db.masons.find((m) => m.id === user.id);
      if (linked) db.masonActivity.push({ id: uid("ma"), masonId: user.id, kind: "redeem", points: n, date: nowIso(), note: "Cash redemption" });
      // No pending stage for now: a redemption is paid as soon as it is created
      if (devFlags.failNextRedemption) {
        devFlags.failNextRedemption = false;
        settle(db, red.id, "failed");
      } else {
        notify(db, user.id, { kind: "redemption", title: `₹${red.cash.toLocaleString("en-IN")} sent`, body: "To your bank", link: `/wallet/transactions/${t.id}` });
      }
      return { ...red, transactionId: t.id, destination: describeMethod(pm), balance: balances(db, user.id).available };
    });
  },

  /* catalog */
  "catalog.products"(db, _, token) {
    sessionUser(db, token);
    return PRODUCTS;
  },
  "catalog.product"(db, { id }, token) {
    sessionUser(db, token);
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p) throw new ApiError("not_found", "We couldn't find this product.");
    return p;
  },
  "catalog.assets"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user);
    return ASSETS.filter((a) => a.roles.includes(user.role));
  },
  "catalog.memories"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    return MEMORIES;
  },
  "leads.list"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    const statuses = db.leadStatus || {};
    return LEADS.map((l) => ({ ...l, status: statuses[l.id] || l.status }));
  },
  "leads.get"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    const l = LEADS.find((x) => x.id === id);
    if (!l) throw new ApiError("not_found", "This lead is no longer available.");
    return { ...l, status: db.leadStatus?.[id] || l.status, rm: RM, productDetails: PRODUCTS.filter((p) => l.products.includes(p.id)) };
  },
  "leads.updateStatus"(db, { id, status }, token) {
    const user = sessionUser(db, token);
    requireRole(user, CAMPAIGN_ROLES);
    if (!["new", "contacted", "in_progress", "won", "lost"].includes(status)) throw new ApiError("bad_request", "Unknown status.");
    db.leadStatus = { ...(db.leadStatus || {}), [id]: status };
    return { id, status };
  },

  /* notifications */
  "notifications.list"(db, _, token) {
    const user = sessionUser(db, token);
    return db.notifications.filter((n) => n.userId === user.id).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  },
  "notifications.read"(db, { id }, token) {
    const user = sessionUser(db, token);
    db.notifications.forEach((n) => {
      if (n.userId === user.id && (id === "all" || n.id === id)) n.read = true;
    });
    return { ok: true };
  },

  /* dev-only RM and operations console */
  "dev.rmInbox"(db) {
    return {
      notifications: db.rmNotifications,
      claims: [...db.claims].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map((c) => ({ ...presentClaim(db, c), customer: db.users[c.userId]?.name, role: db.users[c.userId]?.role, notes: c.notes })),
      redemptions: [...db.redemptions].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map((r) => ({ ...r, customer: db.users[r.userId]?.name, destination: describeMethod(db.paymentMethods.find((p) => p.id === r.methodId) || {}) })),
    };
  },
  "dev.updateClaim"(db, { id, status, note }) {
    const c = db.claims.find((x) => x.id === id);
    if (!c) throw new ApiError("not_found", "Claim not found.");
    const labels = { under_review: "Under review", awaiting_confirmation: "Awaiting confirmation", approved: "Approved", confirmed: "Confirmed", fulfilled: "Fulfilled", rejected: "Rejected", cancelled: "Cancelled", info_requested: "More information requested" };
    if (!labels[status]) throw new ApiError("bad_request", "Unknown status.");
    if (status !== "info_requested") c.status = status;
    c.timeline.push({ status, label: labels[status], date: nowIso(), note: note || undefined });
    if (note) c.notes.push({ text: note, date: nowIso() });
    if ((status === "rejected" || status === "cancelled") && c.pointsDeducted) {
      // Reverse the original deduction instead of adding a second "earned" entry,
      // so lifetime earned is not counted twice
      const debit = db.ledger.find((t) => t.claimId === c.id && t.points < 0 && t.status === "completed");
      if (debit) debit.status = "reversed";
    }
    db.rmNotifications.forEach((n) => {
      if (n.claimId === c.id) n.claimStatus = c.status;
    });
    notify(db, c.userId, { kind: "claim", title: `${c.rewardName}: ${labels[status].toLowerCase()}`, body: note || `Your claim ${c.reference} was updated.`, link: `/claims/${c.id}` });
    return presentClaim(db, c);
  },
  "dev.settleRedemption"(db, { id, outcome }) {
    settle(db, id, outcome);
    return { ok: true };
  },
  "dev.addPoints"(db, { userId, points }) {
    if (db.users[userId]?.role === "mason") throw new ApiError("forbidden", "Mistris earn points only by scanning coupons.");
    db.ledger.push({ id: uid("t"), userId, kind: "earn", points, status: "completed", live: true, title: "Purchase credited", date: nowIso() });
    notify(db, userId, { kind: "points", title: `+${points.toLocaleString("en-IN")} points`, body: "Purchase", link: "/wallet" });
    return balances(db, userId);
  },
  "dev.qrCodes"() {
    return Object.entries(QR_CODES).map(([code, v]) => ({ code, ...v })).concat([{ code: "ADH-K60-USED", product: "k60", used: true }]);
  },
};

function settle(db, id, outcome) {
  const r = db.redemptions.find((x) => x.id === id);
  if (!r) throw new ApiError("not_found", "Redemption not found.");
  const t = db.ledger.find((x) => x.id === r.ledgerId);
  const map = { processing: "completed", completed: "completed", failed: "failed", reversed: "reversed" };
  if (!map[outcome]) throw new ApiError("bad_request", "Unknown outcome.");
  r.status = map[outcome];
  r.updatedAt = nowIso();
  if (t) t.status = map[outcome];
  const msg = {
    processing: [`₹${r.cash.toLocaleString("en-IN")} sent`, "Paid"],
    completed: [`₹${r.cash.toLocaleString("en-IN")} sent`, "Paid"],
    failed: ["Payout failed", "Points are back"],
    reversed: ["Payout reversed", "Points are back"],
  }[outcome];
  notify(db, r.userId, { kind: "redemption", title: msg[0], body: msg[1], link: `/wallet/transactions/${r.ledgerId}` });
}

function sanitiseDetails(d) {
  const out = {};
  for (const k of ["fullName", "contact", "dietary", "notes", "variant", "fulfilment", "address", "travelWindow"]) {
    if (d[k]) out[k] = String(d[k]).slice(0, 500);
  }
  return out;
}

function presentClaim(db, c) {
  return { ...c, notes: undefined };
}

function describeMethod(pm) {
  if (!pm || !pm.kind) return null;
  if (pm.kind === "bank") {
    return { id: pm.id, kind: "bank", title: pm.bank, subtitle: `A/c •••• ${pm.account.slice(-4)}`, holder: pm.holder, ifsc: pm.ifsc, branch: pm.branch, verified: pm.verified };
  }
  const [name, handle] = pm.upi.split("@");
  return { id: pm.id, kind: "upi", title: "UPI", subtitle: `${name.slice(0, 2)}${"•".repeat(Math.max(2, name.length - 2))}@${handle}`, holder: pm.holder, verified: pm.verified };
}

function inPeriod(iso, period) {
  const t = Date.parse(iso);
  const n = now();
  if (period === "all") return true;
  if (period === "today") return istDayKey(t) === istDayKey(n);
  if (period === "week") return n - t <= 7 * 86400000;
  if (period === "month") return n - t <= 30 * 86400000;
  return true;
}

/* ---------- transport ---------- */

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function handle(method, payload = {}, token) {
  const fn = handlers[method];
  if (!fn) throw new ApiError("not_found", `Unknown endpoint ${method}`);
  if (method.startsWith("dev.") && !import.meta.env?.DEV && import.meta.env?.MODE !== "test" && import.meta.env?.VITE_USE_MOCK_API !== "true") {
    throw new ApiError("forbidden", "Developer tools are disabled.");
  }
  if (devFlags.latency) await delay(method.startsWith("dev.") ? 60 : 180 + Math.random() * 220);
  if (devFlags.offline || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    throw new ApiError("network", "You're offline. Check your connection and try again.");
  }
  const db = load();
  // Run against a copy so a thrown error never leaves half-applied writes
  const snapshot = JSON.stringify(db);
  try {
    const result = fn(db, payload, token);
    save();
    return structuredClone(result);
  } catch (e) {
    memory = JSON.parse(snapshot);
    if (e.code === "too_many_attempts" || e.code === "otp_incorrect") {
      // Attempt counters must persist even though the call failed
      const m = normaliseMobile(payload.mobile);
      if (db.otp[m]) memory.otp[m] = db.otp[m];
      save();
    }
    throw e;
  }
}
