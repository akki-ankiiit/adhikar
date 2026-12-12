import { tr } from "./i18n.js";

/**
 * Pure reward qualification logic shared by tours and gifts.
 * The server is the source of truth; these helpers only present its data.
 */

const DAY = 86400000;

export function rewardProgress(required, qualifying) {
  const req = Math.max(0, Number(required) || 0);
  const cur = Math.max(0, Number(qualifying) || 0);
  if (req === 0) return { percent: 100, remaining: 0, required: req, qualifying: cur };
  return {
    required: req,
    qualifying: cur,
    percent: Math.min(100, (cur / req) * 100),
    remaining: Math.max(0, req - cur),
  };
}

/** Rounds down so 99.6% never reads as 100% before it is earned */
export function displayPercent(percent) {
  if (percent >= 100) return 100;
  return Math.floor(percent);
}

/**
 * Status for a reward campaign as seen by one user.
 * Order matters: a claim outranks timing, availability outranks eligibility.
 */
export function rewardStatus(campaign, qualifying, claim, now = Date.now()) {
  if (claim) {
    if (["fulfilled"].includes(claim.status)) return "fulfilled";
    if (["approved", "confirmed"].includes(claim.status)) return "approved";
    if (["rejected", "cancelled"].includes(claim.status)) {
      // A rejected claim does not restore eligibility silently; treat as closed
      return "closed";
    }
    return "claimed";
  }
  const start = campaign.qualificationStart ? Date.parse(campaign.qualificationStart) : null;
  const deadline = campaign.qualificationDeadline ? Date.parse(campaign.qualificationDeadline) : null;
  const claimDeadline = campaign.claimDeadline ? Date.parse(campaign.claimDeadline) : deadline;
  if (start && now < start) return "upcoming";
  if (campaign.availableQuantity === 0) return "unavailable";
  const { remaining } = rewardProgress(campaign.requiredPoints, qualifying);
  if (remaining === 0) {
    if (claimDeadline && now > claimDeadline) return "expired";
    return "eligible";
  }
  if (deadline && now > deadline) return "expired";
  return "in_progress";
}

const STATUS_TEXT = {
  upcoming: "Starts soon",
  in_progress: "In progress",
  eligible: "Eligible",
  claimed: "Claim submitted",
  approved: "Approved",
  fulfilled: "Fulfilled",
  expired: "Closed",
  unavailable: "Unavailable",
  closed: "Closed",
};

/** Labels are translated when read, so they follow the current language */
export const STATUS_LABEL = Object.defineProperties(
  {},
  Object.fromEntries(Object.entries(STATUS_TEXT).map(([k, v]) => [k, { enumerable: true, get: () => tr(v) }])),
);

/** Filter bucket used by the tours and gifts filters */
export function statusBucket(status) {
  if (status === "in_progress") return "in_progress";
  if (status === "eligible") return "eligible";
  if (["claimed", "approved", "fulfilled"].includes(status)) return "claimed";
  if (status === "upcoming") return "upcoming";
  return "other";
}

/**
 * Countdown description. Days for long windows, hours near the end,
 * never seconds.
 */
export function countdown(deadlineIso, now = Date.now(), { verb = "" } = {}) {
  if (!deadlineIso) return null;
  const ms = Date.parse(deadlineIso) - now;
  if (ms <= 0) return { state: "closed", label: tr("Closed"), ms: 0 };
  const days = Math.floor(ms / DAY);
  const hours = Math.floor(ms / 3600000);
  if (hours < 24) {
    const h = Math.max(1, hours);
    return { state: "urgent", label: tr(`${h}h left${verb ? ` ${verb}` : ""}`), ms };
  }
  if (days <= 7) {
    const d = Math.ceil(ms / DAY);
    return { state: "near", label: tr(`${d} ${d === 1 ? "day" : "days"} left${verb ? ` ${verb}` : ""}`), ms };
  }
  return { state: "active", label: tr(`${days} days left${verb ? ` ${verb}` : ""}`), ms };
}

/** Sort so the reward closest to unlocking leads */
export function closestFirst(items) {
  const rank = { eligible: 0, in_progress: 1, upcoming: 2, claimed: 3, approved: 3, fulfilled: 4 };
  return [...items].sort((a, b) => {
    const ra = rank[a.status] ?? 5;
    const rb = rank[b.status] ?? 5;
    if (ra !== rb) return ra - rb;
    return b.progress.percent - a.progress.percent;
  });
}
