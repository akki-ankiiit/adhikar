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
      if (parsed.version === 5) {
        memory = parsed;
        // Older saved demo data: seed profile updates for the mason
        const m = memory.users?.["u-mason"];
        if (m && m.city === "Pune") m.city = "Raipur";
        if (m && !m.photo) m.photo = "mason";
        memory.masons?.forEach((x) => {
          if (x.photo?.startsWith("/assets/mistri/")) x.photo = null;
        });
        const c = memory.users?.["u-contractor"];
        if (c && c.name === "Atul Yadav") c.name = "Manish Prajapati";
        if (c && c.city === "Pune") c.city = "Raipur";
        memory.membershipHistory?.forEach((h) => {
          if (h.contractorId === "u-contractor" && h.contractorCity === "Pune") h.contractorCity = "Raipur";
        });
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
        for (const c of fresh.campaigns) {
          const saved = memory.campaigns.find((x) => x.id === c.id);
          if (!saved) memory.campaigns.push(c);
          else if (c.type === "tour") {
            // Keep editorial content current without replacing saved inventory or dates.
            const { inclusions, exclusions, image, gallery, activities, dining } = c;
            Object.assign(saved, { inclusions, exclusions, image, gallery, activities, dining });
          }
        }
        for (const c of fresh.claims) if (!memory.claims.some((x) => x.id === c.id)) memory.claims.push(c);
        for (const r of fresh.joinRequests) {
          if (memory.joinRequests.some((x) => x.id === r.id)) continue;
          memory.joinRequests.push(r);
          memory.users[r.masonId] ??= fresh.users[r.masonId];
          if (!memory.masons.some((x) => x.id === r.masonId)) memory.masons.push(fresh.masons.find((x) => x.id === r.masonId));
          memory.campaignQualifying[r.masonId] ??= fresh.campaignQualifying[r.masonId];
        }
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
  const link = user.role === "mason" ? db.masons?.find((m) => m.id === user.id) : null;
  const boss = link?.contractorId ? db.users[link.contractorId] : null;
  const past = user.role === "mason"
    ? (db.membershipHistory || [])
        .filter((h) => h.masonId === user.id)
        .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt))
        .map((h) => ({ name: h.contractorName, city: h.contractorCity, from: h.joinedAt, to: h.endedAt, reason: h.reason }))
    : [];
  return {
    contractor: boss ? { name: boss.name, photo: boss.photo, title: "Contractor", phone: `+91 ${boss.mobile}` } : null,
    pastContractors: past,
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
    if (["reversed", "failed", "rejected"].includes(t.status) || t.kind === "cashRefund") continue;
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

/* ---------- team membership ---------- */

const REASONS = ["left", "removed", "switched"];
const nameOrMobile = (u, mobile) => (u?.name ? u.name : `+91 ${mobile ?? u?.mobile ?? ""}`.trim());

function masonRecord(db, user) {
  let m = db.masons.find((x) => x.id === user.id);
  if (!m) {
    m = { id: user.id, name: user.name || "Mistri", photo: user.photo || null, city: user.city || "", contractorId: null, linkedSince: null, mobile: user.mobile };
    db.masons.push(m);
  }
  return m;
}

/** Closes the active membership and keeps it in the history */
function endMembership(db, m, reason) {
  if (!m.contractorId) return null;
  const boss = db.users[m.contractorId];
  const h = {
    id: uid("mh"), masonId: m.id, masonName: db.users[m.id]?.name || m.name,
    contractorId: m.contractorId, contractorName: boss?.name || "Contractor", contractorCity: boss?.city || "",
    joinedAt: m.linkedSince, endedAt: nowIso(), reason,
  };
  db.membershipHistory.push(h);
  m.contractorId = null;
  m.linkedSince = null;
  return h;
}

/**
 * Activates a membership. A mistri has one active team, so a previous one is ended in the
 * same operation and its contractor is told.
 */
function startMembership(db, user, contractorId) {
  const m = masonRecord(db, user);
  m.name = user.name || m.name;
  m.mobile = user.mobile;
  if (m.contractorId === contractorId) throw new ApiError("conflict", "You are already in this team.");
  const boss = db.users[contractorId];
  const prev = m.contractorId;
  if (prev) {
    endMembership(db, m, "switched");
    notify(db, prev, { kind: "member_switched", title: `${nameOrMobile(user)} moved to another team`, body: `${nameOrMobile(user)} switched to ${boss?.name || "another contractor"}`, link: "/team/history" });
  }
  m.contractorId = contractorId;
  m.linkedSince = nowIso();
  // Any request that was waiting is now settled
  for (const r of db.joinRequests) if (r.masonId === user.id && ["pending", "reconfirm"].includes(r.status)) {
    r.status = r.contractorId === contractorId ? "approved" : "cancelled";
    r.respondedAt = nowIso();
  }
  return m;
}

function presentBoss(boss) {
  return { id: boss.id, name: boss.name, photo: boss.photo, city: boss.city, phone: `+91 ${boss.mobile}`, mobile: boss.mobile, mobileVerified: true };
}

function presentInvite(db, i) {
  const boss = db.users[i.contractorId];
  const known = Object.values(db.users).find((u) => u.mobile === i.mobile);
  return {
    id: i.id, name: known?.name || null, photo: known?.photo || null, mobile: i.mobile, registered: !!known?.role,
    status: i.status, createdAt: i.createdAt, respondedAt: i.respondedAt, lastSentAt: i.lastSentAt || i.createdAt, sentCount: i.sentCount || 1,
    contractor: boss ? presentBoss(boss) : null,
  };
}

function presentRequest(db, r) {
  const u = db.users[r.masonId];
  const m = db.masons.find((x) => x.id === r.masonId);
  const current = m?.contractorId ? db.users[m.contractorId] : null;
  return {
    id: r.id, status: r.status, createdAt: r.createdAt, respondedAt: r.respondedAt,
    mason: { id: r.masonId, name: u?.name || m?.name || "Mistri", photo: u?.photo || m?.photo || null, mobile: u?.mobile || m?.mobile, city: u?.city || m?.city || "" },
    switchingFrom: current && current.id !== r.contractorId ? current.name : null,
    contractor: db.users[r.contractorId] ? presentBoss(db.users[r.contractorId]) : null,
  };
}

function pendingInviteFor(db, user, id) {
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) throw new ApiError("not_found", "We couldn't find this invitation.");
  if (inv.mobile !== user.mobile) throw new ApiError("forbidden", "This invitation was sent to a different number.");
  if (inv.status !== "pending") throw new ApiError("conflict", inv.status === "cancelled" ? "The contractor withdrew this invitation." : "You have already answered this invitation.");
  return inv;
}

const newTeamCode = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6);

function ensureLink(user) {
  user.teamLink ??= { code: newTeamCode(), status: "active", createdAt: nowIso() };
  user.oldCodes ??= [];
  return user.teamLink;
}

function contractorByCode(db, code) {
  const all = Object.values(db.users).filter((u) => u.role === "contractor");
  const boss = code ? all.find((u) => u.teamLink?.code === code) : null;
  if (!boss) {
    if (code && all.some((u) => u.oldCodes?.includes(code))) throw new ApiError("link_replaced", "This link was replaced with a new one. Ask your contractor for the latest link.");
    throw new ApiError("link_invalid", "This invitation link isn't valid.");
  }
  if (boss.teamLink.status !== "active") throw new ApiError("link_disabled", "This invitation link is turned off. Ask your contractor to turn it on.");
  return boss;
}

/* ---------- notifications ---------- */

const TEAM_KINDS = new Set(["invite_received", "request_received", "request_approved", "request_declined", "request_reconfirm", "invite_accepted", "invite_declined", "member_left", "member_removed", "member_switched"]);

function notify(db, userId, n) {
  const user = db.users[userId];
  const prefKey = { reward: "rewards", claim: "claims", lead: "leads", redemption: "redemptions", points: "rewards", team: "team" }[n.kind] || (TEAM_KINDS.has(n.kind) ? "team" : undefined);
  if (user?.prefs && prefKey && user.prefs[prefKey] === false) return;
  db.notifications.unshift({ id: uid("n"), userId, read: false, date: nowIso(), ...n });
}

/* ---------- handlers ---------- */

export const handlers = {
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
    const token = crypto.randomUUID();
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
    else {
      for (const inv of db.invitations.filter((i) => i.mobile === user.mobile && i.status === "pending")) {
        notify(db, user.id, { kind: "invite_received", title: `${db.users[inv.contractorId]?.name || "A contractor"} invited you to their team`, body: "Accept or decline", link: `/invitations/${inv.id}` });
      }
    }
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
    // The reversed request already represents the release in the partner statement.
    let items = db.ledger.filter((t) => t.userId === user.id && t.kind !== "cashRefund");
    if (filter === "earned") items = items.filter((t) => t.points > 0);
    if (filter === "redemption") items = items.filter((t) => t.points < 0);
    items = [...items].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    return items.map((t) => {
      const red = t.redemptionId ? db.redemptions.find((r) => r.id === t.redemptionId) : null;
      const pm = db.paymentMethods.find((p) => p.id === (red?.methodId || t.methodId));
      return { ...t, destination: red?.destination ?? describeMethod(pm) };
    });
  },

  "wallet.transaction"(db, { id }, token) {
    const user = sessionUser(db, token);
    const t = db.ledger.find((x) => x.id === id && x.userId === user.id);
    if (!t) throw new ApiError("not_found", "We couldn't find this transaction.");
    const red = t.redemptionId ? db.redemptions.find((r) => r.id === t.redemptionId) : null;
    const pm = db.paymentMethods.find((p) => p.id === (red?.methodId || t.methodId));
    return { ...t, redemption: red, destination: red?.destination ?? describeMethod(pm) };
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

  "team.leaderboard"(db, { period = "month", metric = "earned", query = "", sort = "desc", offset = 0, limit = 20, status = [] } = {}, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const masons = db.masons.filter((m) => m.contractorId === user.id);
    const q = query.trim().toLowerCase();
    let rows = masons.map((m) => {
      const acts = db.masonActivity.filter((a) => a.masonId === m.id);
      const sum = (kind, p) => acts.filter((a) => a.kind === kind && inPeriod(a.date, p)).reduce((s, a) => s + a.points, 0);
      const last = acts.reduce((mx, a) => (Date.parse(a.date) > mx ? Date.parse(a.date) : mx), 0);
      const lastRedeem = acts.filter((a) => a.kind === "redeem").reduce((mx, a) => Math.max(mx, Date.parse(a.date)), 0);
      return {
        id: m.id,
        name: m.name,
        photo: m.photo || null,
        lastRedeemed: lastRedeem ? new Date(lastRedeem).toISOString() : null,
        city: m.city,
        value: sum(metric === "earned" ? "earn" : "redeem", period),
        today: sum(metric === "earned" ? "earn" : "redeem", "today"),
        totalEarned: sum("earn", "all"),
        totalRedeemed: sum("redeem", "all"),
        lastActive: last ? new Date(last).toISOString() : null,
        mobile: m.mobile || null,
        joinedAt: m.linkedSince,
        periodEarned: sum("earn", period),
        periodRedeemed: sum("redeem", period),
      };
    });
    rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    rows = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "asc") rows.reverse();
    const digits = q.replace(/\D/g, "");
    let filtered = q ? rows.filter((r) => r.name.toLowerCase().includes(q) || (digits && (r.mobile || "").includes(digits))) : rows;
    // Within a group any choice matches; the groups together all have to match
    const recent = now() - 30 * 86400000;
    const tests = {
      active: (r) => r.periodEarned > 0 || r.periodRedeemed > 0,
      inactive: (r) => r.periodEarned === 0 && r.periodRedeemed === 0,
      redeemed: (r) => r.periodRedeemed > 0,
      new: (r) => r.joinedAt && Date.parse(r.joinedAt) >= recent,
    };
    if (status.length) filtered = filtered.filter((r) => status.some((k) => tests[k]?.(r)));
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
      photo: m.photo || null,
      city: m.city,
      linkedSince: m.linkedSince,
      mobile: m.mobile || null,
      lastActive: acts[0]?.date || null,
      lifetime: { earned: sum("earn", "all"), redeemed: sum("redeem", "all") },
      period: { key: period, earned: sum("earn", period), redeemed: sum("redeem", period), series: periodSeries(acts, period) },
      activity: acts.slice(0, 30).map((a) => ({ id: a.id, kind: a.kind, points: a.points, date: a.date, note: a.note })),
    };
  },

  /* ---------- team membership ----------
   * Joining needs both sides to agree: a personal invitation is accepted by the mistri, a request made
   * through the shared link or QR is approved by the contractor. Leaving or removing needs only the
   * party who does it. Every ended membership stays in the history. */

  "team.overview"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    return {
      active: db.masons.filter((m) => m.contractorId === user.id).length,
      requests: db.joinRequests.filter((r) => r.contractorId === user.id && ["pending", "reconfirm"].includes(r.status)).length,
      invited: db.invitations.filter((i) => i.contractorId === user.id && i.status === "pending").length,
    };
  },

  "team.lookup"(db, { mobile }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const m = normaliseMobile(mobile);
    const err = validateMobile(m);
    if (err) throw new ApiError("invalid", err, { fields: { mobile: err } });
    if (m === user.mobile) throw new ApiError("invalid", "That's your own number.", { fields: { mobile: "That's your own number" } });
    const found = Object.values(db.users).find((u) => u.mobile === m);
    if (found?.role && found.role !== "mason") {
      throw new ApiError("invalid", "This number belongs to a contractor or architect account.", { fields: { mobile: "This number can't join a team" } });
    }
    if (!found?.role) return { registered: false, mobile: m };
    const rec = db.masons.find((x) => x.id === found.id);
    return {
      registered: true, mobile: m, name: found.name, photo: found.photo, city: found.city,
      inYourTeam: rec?.contractorId === user.id,
      alreadyInvited: db.invitations.some((i) => i.contractorId === user.id && i.mobile === m && i.status === "pending"),
    };
  },

  "team.invite"(db, p, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    return idempotent(db, user.id, p.idempotencyKey, () => {
      const info = handlers["team.lookup"](db, { mobile: p.mobile }, token);
      if (info.inYourTeam) throw new ApiError("invalid", "This mistri is already in your team.", { fields: { mobile: "Already in your team" } });
      if (info.alreadyInvited) throw new ApiError("invalid", "You have already invited this number.", { fields: { mobile: "Invitation already sent" } });
      const inv = { id: uid("inv"), contractorId: user.id, mobile: info.mobile, status: "pending", createdAt: nowIso(), respondedAt: null, lastSentAt: nowIso(), sentCount: 1 };
      db.invitations.unshift(inv);
      const target = Object.values(db.users).find((u) => u.mobile === info.mobile);
      if (target?.role === "mason") {
        notify(db, target.id, { kind: "invite_received", title: `${user.name} invited you to their team`, body: "Accept or decline", link: `/invitations/${inv.id}` });
      }
      return presentInvite(db, inv);
    });
  },

  "team.invites"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    return db.invitations
      .filter((i) => i.contractorId === user.id && ["pending", "declined"].includes(i.status))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((i) => presentInvite(db, i));
  },

  "team.resend"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const inv = db.invitations.find((i) => i.id === id && i.contractorId === user.id);
    if (!inv) throw new ApiError("not_found", "We couldn't find this invitation.");
    if (inv.status !== "pending") throw new ApiError("conflict", "This invitation has already been answered.");
    const since = now() - Date.parse(inv.lastSentAt || inv.createdAt);
    if (since < 30 * 1000) {
      const wait = Math.ceil((30 * 1000 - since) / 1000);
      throw new ApiError("resend_too_soon", `You can request a new code in ${wait} seconds.`, { wait });
    }
    inv.lastSentAt = nowIso();
    inv.sentCount = (inv.sentCount || 1) + 1;
    const target = Object.values(db.users).find((u) => u.mobile === inv.mobile);
    if (target?.role === "mason") {
      notify(db, target.id, { kind: "invite_received", title: `${user.name} invited you to their team`, body: "Reminder: accept or decline", link: `/invitations/${inv.id}` });
    }
    return presentInvite(db, inv);
  },

  "team.cancelInvite"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const inv = db.invitations.find((i) => i.id === id && i.contractorId === user.id);
    if (!inv) throw new ApiError("not_found", "We couldn't find this invitation.");
    if (inv.status !== "pending") throw new ApiError("conflict", "This invitation has already been answered.");
    inv.status = "cancelled";
    inv.respondedAt = nowIso();
    return { ok: true };
  },

  "team.requests"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    return db.joinRequests
      .filter((r) => r.contractorId === user.id && ["pending", "reconfirm"].includes(r.status))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((r) => presentRequest(db, r));
  },

  /** Approves one or many requests. Each is checked again, because the mistri's team may have changed since. */
  "team.approve"(db, { ids }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const results = [];
    for (const id of ids || []) {
      const r = db.joinRequests.find((x) => x.id === id && x.contractorId === user.id);
      if (!r || !["pending", "reconfirm"].includes(r.status)) {
        results.push({ id, ok: false, reason: "gone" });
        continue;
      }
      const mu = db.users[r.masonId];
      const m = db.masons.find((x) => x.id === r.masonId);
      if (!mu || mu.role !== "mason") {
        results.push({ id, ok: false, reason: "gone" });
        continue;
      }
      if (r.status === "reconfirm") {
        results.push({ id, ok: false, reason: "waiting" });
        continue;
      }
      if (m?.contractorId === user.id) {
        r.status = "cancelled";
        r.respondedAt = nowIso();
        results.push({ id, ok: false, reason: "member" });
        continue;
      }
      if ((m?.contractorId || null) !== (r.switchFrom || null)) {
        r.status = "reconfirm";
        notify(db, mu.id, { kind: "request_reconfirm", title: "Confirm again to join", body: `Your team changed while ${user.name} was reviewing`, link: "/contractor" });
        results.push({ id, ok: false, reason: "stale" });
        continue;
      }
      startMembership(db, mu, user.id);
      r.status = "approved";
      r.respondedAt = nowIso();
      notify(db, mu.id, { kind: "request_approved", title: `${user.name} approved your request`, body: "You are now in their team", link: "/contractor" });
      results.push({ id, ok: true });
    }
    return { results, approved: results.filter((x) => x.ok).length };
  },

  "team.decline"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const r = db.joinRequests.find((x) => x.id === id && x.contractorId === user.id);
    if (!r || !["pending", "reconfirm"].includes(r.status)) throw new ApiError("not_found", "We couldn't find this request.");
    r.status = "declined";
    r.respondedAt = nowIso();
    notify(db, r.masonId, { kind: "request_declined", title: `${user.name} declined your request`, body: "Your team has not changed", link: "/contractor" });
    return { ok: true };
  },

  "team.remove"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const m = db.masons.find((x) => x.id === id && x.contractorId === user.id);
    if (!m) throw new ApiError("not_found", "This mistri isn't linked to your account.");
    endMembership(db, m, "removed");
    notify(db, id, { kind: "member_removed", title: `${user.name} removed you from their team`, body: "Your points and history stay with you", link: "/contractor/history" });
    return { ok: true };
  },

  "team.history"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const active = db.masons
      .filter((m) => m.contractorId === user.id)
      .map((m) => ({ id: `a-${m.id}`, masonId: m.id, name: db.users[m.id]?.name || m.name, joinedAt: m.linkedSince, endedAt: null, status: "active", reason: null }));
    const ended = db.membershipHistory
      .filter((h) => h.contractorId === user.id)
      .map((h) => ({ id: h.id, masonId: h.masonId, name: db.users[h.masonId]?.name || h.masonName, joinedAt: h.joinedAt, endedAt: h.endedAt, status: "ended", reason: h.reason }));
    return [...active.sort((a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt)), ...ended.sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt))];
  },

  /* reusable link and QR */
  "team.link"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const l = ensureLink(user);
    return { code: l.code, status: l.status, createdAt: l.createdAt, contractor: presentBoss(user) };
  },

  "team.linkSet"(db, { action }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["contractor"]);
    const l = ensureLink(user);
    if (action === "regenerate") {
      user.oldCodes.push(l.code);
      user.teamLink = { code: newTeamCode(), status: "active", createdAt: nowIso() };
    } else if (action === "disable") l.status = "disabled";
    else if (action === "enable") l.status = "active";
    else throw new ApiError("bad_request", "Unknown action.");
    return handlers["team.link"](db, {}, token);
  },

  /* mistri: contractor, requests, invitations */
  "contractor.get"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const m = db.masons.find((x) => x.id === user.id);
    const boss = m?.contractorId ? db.users[m.contractorId] : null;
    const req = db.joinRequests.find((r) => r.masonId === user.id && ["pending", "reconfirm"].includes(r.status));
    return {
      membership: boss ? { contractor: presentBoss(boss), joinedAt: m.linkedSince } : null,
      request: req ? presentRequest(db, req) : null,
      invites: db.invitations.filter((i) => i.mobile === user.mobile && i.status === "pending").map((i) => presentInvite(db, i)),
      historyCount: db.membershipHistory.filter((h) => h.masonId === user.id).length,
    };
  },

  "contractor.history"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const m = db.masons.find((x) => x.id === user.id);
    const cur = m?.contractorId ? [{ id: "current", name: db.users[m.contractorId]?.name, city: db.users[m.contractorId]?.city, joinedAt: m.linkedSince, endedAt: null, status: "active", reason: null }] : [];
    const ended = db.membershipHistory
      .filter((h) => h.masonId === user.id)
      .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt))
      .map((h) => ({ id: h.id, name: h.contractorName, city: h.contractorCity, joinedAt: h.joinedAt, endedAt: h.endedAt, status: "ended", reason: h.reason }));
    return [...cur, ...ended];
  },

  "join.get"(db, { code }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const boss = contractorByCode(db, code);
    const m = db.masons.find((x) => x.id === user.id);
    const current = m?.contractorId ? db.users[m.contractorId] : null;
    const req = db.joinRequests.find((r) => r.masonId === user.id && ["pending", "reconfirm"].includes(r.status));
    return {
      contractor: presentBoss(boss),
      alreadyMember: m?.contractorId === boss.id,
      requested: req?.contractorId === boss.id ? req.id : null,
      otherRequest: req && req.contractorId !== boss.id ? { name: db.users[req.contractorId]?.name } : null,
      current: current && current.id !== boss.id ? { name: current.name } : null,
    };
  },

  "join.request"(db, { code, confirmSwitch }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const boss = contractorByCode(db, code);
    const m = db.masons.find((x) => x.id === user.id);
    if (m?.contractorId === boss.id) throw new ApiError("conflict", "You are already in this team.");
    const open = db.joinRequests.find((r) => r.masonId === user.id && ["pending", "reconfirm"].includes(r.status));
    if (open) {
      throw new ApiError("conflict", open.contractorId === boss.id ? "You have already asked to join this team." : "You already have a request waiting. Cancel it before asking another contractor.");
    }
    const current = m?.contractorId ? db.users[m.contractorId] : null;
    if (current && !confirmSwitch) {
      throw new ApiError("switch_confirm", `You are in ${current.name}'s team. Confirm that you want to switch.`, { current: { name: current.name } });
    }
    const r = { id: uid("jr"), contractorId: boss.id, masonId: user.id, status: "pending", switchFrom: m?.contractorId || null, createdAt: nowIso(), respondedAt: null };
    db.joinRequests.unshift(r);
    notify(db, boss.id, { kind: "request_received", title: `${nameOrMobile(user)} wants to join your team`, body: current ? "Switching from another team" : "Approve or decline", link: "/team?tab=requests" });
    return presentRequest(db, r);
  },

  "request.cancel"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const r = db.joinRequests.find((x) => x.id === id && x.masonId === user.id);
    if (!r || !["pending", "reconfirm"].includes(r.status)) throw new ApiError("not_found", "We couldn't find this request.");
    r.status = "cancelled";
    r.respondedAt = nowIso();
    return { ok: true };
  },

  /** The mistri's team changed while a request waited, so they confirm the switch again */
  "request.reconfirm"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const r = db.joinRequests.find((x) => x.id === id && x.masonId === user.id);
    if (!r || r.status !== "reconfirm") throw new ApiError("not_found", "We couldn't find this request.");
    const m = db.masons.find((x) => x.id === user.id);
    r.switchFrom = m?.contractorId || null;
    r.status = "pending";
    notify(db, r.contractorId, { kind: "request_received", title: `${nameOrMobile(user)} confirmed their request`, body: "Approve or decline", link: "/team?tab=requests" });
    return presentRequest(db, r);
  },

  "invites.list"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    return db.invitations
      .filter((i) => i.mobile === user.mobile && i.status === "pending")
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((i) => presentInvite(db, i));
  },

  "invites.get"(db, { id }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) throw new ApiError("not_found", "We couldn't find this invitation.");
    if (inv.mobile !== user.mobile) throw new ApiError("forbidden", "This invitation was sent to a different number.");
    const m = db.masons.find((x) => x.id === user.id);
    const current = m?.contractorId && m.contractorId !== inv.contractorId ? db.users[m.contractorId] : null;
    return { ...presentInvite(db, inv), current: current ? { name: current.name } : null, alreadyMember: m?.contractorId === inv.contractorId };
  },

  /** Accepting a personal invitation completes the membership straight away */
  "invites.respond"(db, { id, accept, confirmSwitch }, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const inv = pendingInviteFor(db, user, id);
    const boss = db.users[inv.contractorId];
    if (accept) {
      const m = db.masons.find((x) => x.id === user.id);
      const current = m?.contractorId && m.contractorId !== inv.contractorId ? db.users[m.contractorId] : null;
      if (current && !confirmSwitch) {
        throw new ApiError("switch_confirm", `You are in ${current.name}'s team. Confirm that you want to switch.`, { current: { name: current.name } });
      }
      startMembership(db, user, inv.contractorId);
      inv.status = "accepted";
      inv.respondedAt = nowIso();
      notify(db, inv.contractorId, { kind: "invite_accepted", title: `${nameOrMobile(user)} joined your team`, body: "Invitation accepted", link: `/team/${user.id}` });
    } else {
      inv.status = "declined";
      inv.respondedAt = nowIso();
      notify(db, inv.contractorId, { kind: "invite_declined", title: `${nameOrMobile(user)} declined your invitation`, body: "No changes to your team", link: "/team?tab=invited" });
    }
    return { status: inv.status, contractor: boss?.name, user: publicUser(db, user) };
  },

  "team.leave"(db, _, token) {
    const user = sessionUser(db, token);
    requireRole(user, ["mason"]);
    const m = db.masons.find((x) => x.id === user.id);
    if (!m?.contractorId) throw new ApiError("conflict", "You are not in a team.");
    const bossId = m.contractorId;
    endMembership(db, m, "left");
    notify(db, bossId, { kind: "member_left", title: `${nameOrMobile(user)} left your team`, body: "They ended the membership", link: "/team/history" });
    return { user: publicUser(db, user) };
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
  "dev.teamCodes"(db) {
    return Object.values(db.users).filter((u) => u.role === "contractor" && u.teamLink).map((u) => ({ name: u.name, city: u.city, code: u.teamLink.code, status: u.teamLink.status }));
  },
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

export function describeMethod(pm) {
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

const SERIES_SHAPE = {
  today: { n: 6, size: 4 * 3600000 },
  week: { n: 7, size: 86400000 },
  month: { n: 6, size: 5 * 86400000 },
  all: { n: 6, size: 30 * 86400000 },
};

/** Equal time buckets ending now, oldest first, with earned and redeemed points in each. */
function periodSeries(acts, period) {
  const { n, size } = SERIES_SHAPE[period] || SERIES_SHAPE.month;
  const end = now();
  const buckets = Array.from({ length: n }, (_, i) => ({ start: new Date(end - (n - i) * size).toISOString(), earned: 0, redeemed: 0 }));
  for (const a of acts) {
    const i = n - 1 - Math.floor((end - Date.parse(a.date)) / size);
    if (i < 0 || i >= n) continue;
    buckets[i][a.kind === "earn" ? "earned" : "redeemed"] += a.points;
  }
  return buckets;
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
  // The mock runs entirely in the browser, so navigator.onLine (unreliable in WebViews) must not block it.
  if (devFlags.offline) {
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
