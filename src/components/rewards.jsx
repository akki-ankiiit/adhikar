import React, { useEffect, useMemo, useState } from "react";
import {
  Clock,
  CircleCheck,
  CircleDashed,
  CircleSlash,
  Hourglass,
  BadgeCheck,
  PackageCheck,
  CalendarClock,
  Check,
  ChevronRight,
  X,
  CircleAlert,
} from "lucide-react";
import { countdown, displayPercent, STATUS_LABEL } from "../lib/rewards.js";
import { formatDate, formatDateRange, formatNumber, formatDateTime } from "../lib/format.js";
import { Img, cx } from "./ui.jsx";
import { useApp } from "../app/context.js";
import { useT, tr } from "../lib/i18n.js";

/**
 * Progress towards a reward. The fill animates with transform only, and only
 * when the value changes after mount, so returning to a screen stays calm.
 */
export function RewardProgress({ progress, status, compact, label = "Progress" }) {
  const t = useT();
  const pct = displayPercent(progress.percent);
  const [shown, setShown] = useState(progress.percent);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(progress.percent));
    return () => cancelAnimationFrame(id);
  }, [progress.percent]);
  const done = progress.remaining === 0;
  const claimedLike = ["claimed", "approved", "fulfilled"].includes(status);

  return (
    <div className={cx("rp", compact && "rp-compact", done && "is-done")}>
      {!compact ? (
        <div className="rp-head">
          <span>{t(label)}</span>
          <span className="rp-pct tnum">{pct}%</span>
        </div>
      ) : null}
      <div className="rp-figure tnum">
        <strong>{formatNumber(progress.qualifying)}</strong>
        <span> / {formatNumber(progress.required)}</span>
      </div>
      <div
        className="rp-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={t("{pct}% of {required} points", { pct, required: formatNumber(progress.required) })}
      >
        <span style={{ transform: `scaleX(${Math.min(100, shown) / 100})` }} />
      </div>
      <p className="rp-foot tnum">
        {claimedLike || done ? t("Goal reached") : t("{n} points to go", { n: formatNumber(progress.remaining) })}
        {compact && !done ? <span className="rp-foot-pct"> · {pct}%</span> : null}
      </p>
    </div>
  );
}

/** Countdown that re-checks eligibility with the server when the deadline passes */
export function RewardCountdown({ deadline, verb = "", quiet }) {
  const { invalidate } = useApp();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!deadline) return;
    const ms = Date.parse(deadline) - Date.now();
    // Hours matter only on the last day; otherwise a minute tick is plenty
    const step = ms < 86400000 ? 60000 : 3600000;
    const id = setInterval(() => setNow(Date.now()), step);
    let expire;
    if (ms > 0 && ms < 2 ** 31 - 1) expire = setTimeout(() => invalidate(), ms + 500);
    return () => {
      clearInterval(id);
      clearTimeout(expire);
    };
  }, [deadline, invalidate]);
  const c = countdown(deadline, now, { verb });
  if (!c) return null;
  if (c.state === "closed") return null;
  return (
    <span className={cx("countdown", `is-${c.state}`, quiet && "is-quiet")}>
      <Clock size={16} strokeWidth={1.75} aria-hidden />
      <span className="tnum">{c.label}</span>
    </span>
  );
}

const STATUS_ICON = {
  upcoming: CalendarClock,
  in_progress: CircleDashed,
  eligible: BadgeCheck,
  claimed: Hourglass,
  approved: CircleCheck,
  fulfilled: PackageCheck,
  expired: CircleSlash,
  unavailable: CircleSlash,
  closed: CircleSlash,
};

const STATUS_TONE = {
  eligible: "success",
  approved: "success",
  fulfilled: "success",
  claimed: "brand",
  expired: "muted",
  unavailable: "muted",
  closed: "muted",
  upcoming: "neutral",
  in_progress: "neutral",
};

export function RewardStatus({ status }) {
  const t = useT();
  const Icon = STATUS_ICON[status] || CircleDashed;
  return (
    <span className={cx("status", `tone-${STATUS_TONE[status]}`)}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      {t(STATUS_LABEL[status])}
    </span>
  );
}

/** Line under a reward that says what is true now and what happens next */
export function RewardTiming({ reward }) {
  const t = useT();
  const { status } = reward;
  if (status === "upcoming") {
    return <span className="countdown is-quiet"><CalendarClock size={16} aria-hidden /> {t("Opens {date}", { date: formatDate(reward.qualificationStart, { short: true }) })}</span>;
  }
  if (status === "eligible") return <RewardCountdown deadline={reward.claimDeadline || reward.qualificationDeadline} verb="to claim" />;
  if (status === "in_progress") return <RewardCountdown deadline={reward.qualificationDeadline} />;
  if (status === "expired") return <span className="countdown is-quiet"><CircleSlash size={16} aria-hidden /> {t("Ended {date}", { date: formatDate(reward.qualificationDeadline, { short: true }) })}</span>;
  return null;
}

function ItemFoot({ reward }) {
  const t = useT();
  const p = reward.progress;
  if (["in_progress", "eligible"].includes(reward.status)) {
    const done = reward.status === "eligible" || p.remaining === 0;
    return (
      <div className="rwl-progress tnum">
        <div className={cx("rwl-meter", done && "is-done")} aria-hidden>
          <span style={{ transform: `scaleX(${Math.min(100, p.percent || 0) / 100})` }} />
        </div>
        {done ? <span className="rwl-ready">{t("Ready to claim")}</span> : <span>{t("{n} to go", { n: formatNumber(p.remaining) })}</span>}
      </div>
    );
  }
  return (
    <p className="rwl-status">
      <RewardStatus status={reward.status} />
    </p>
  );
}

function ItemMedia({ src, chip, eligible }) {
  const t = useT();
  return (
    <div className="rwl-media">
      <Img src={src} alt="" />
      {chip ? <span className="rwl-chip">{chip}</span> : null}
      {eligible ? <span className="rwl-flag" role="img" aria-label={t("Eligible")}><BadgeCheck size={12} strokeWidth={2} aria-hidden /></span> : null}
    </div>
  );
}

/** Flat list item: photo, name, one line of facts, thin bar. No card. */
export function TourItem({ tour, onOpen }) {
  const t = useT();
  const place = tour.country === "India" ? tour.cities[0] : tour.country;
  return (
    <button className="rwl-item is-tour" onClick={onOpen} aria-label={t("View {name}", { name: t(tour.name) })}>
      <ItemMedia src={tour.image} eligible={tour.status === "eligible"} />
      <span className="rwl-body">
        <span className="rwl-title">{t(tour.name)}</span>
        <span className="rwl-meta">{t(tour.duration)}</span>
        <ItemFoot reward={tour} />
      </span>
    </button>
  );
}

export function GiftItem({ gift, onOpen }) {
  const t = useT();
  return (
    <button className={"rwl-item is-gift"} onClick={onOpen} aria-label={t("View {name}", { name: t(gift.name) })}>
      <ItemMedia src={gift.image} eligible={gift.status === "eligible"} />
      <span className="rwl-body">
        <span className="rwl-title">{t(gift.name)}</span>
        <ItemFoot reward={gift} />
      </span>
    </button>
  );
}

const CLAIM_STATUS = {
  submitted: { label: "Submitted", next: "Your manager will review it and call you." },
  under_review: { label: "Under review", next: "Your manager is checking it." },
  awaiting_confirmation: { label: "Awaiting confirmation", next: "We're confirming the details." },
  approved: { label: "Approved", next: "Approved. Your manager will share next steps." },
  confirmed: { label: "Confirmed", next: "All set. Details will follow." },
  fulfilled: { label: "Fulfilled", next: null },
  rejected: { label: "Rejected", next: "Ask your manager why." },
  cancelled: { label: "Cancelled", next: null },
};

export function claimStatusLabel(s) {
  return tr(CLAIM_STATUS[s]?.label || s);
}
export function claimNextStep(s) {
  const next = CLAIM_STATUS[s]?.next;
  return next ? tr(next) : next;
}

export function ClaimStatus({ status }) {
  const t = useT();
  const bad = ["rejected", "cancelled"].includes(status);
  const good = ["approved", "confirmed", "fulfilled"].includes(status);
  const Icon = bad ? X : good ? CircleCheck : Hourglass;
  return (
    <span className={cx("status", bad ? "tone-error" : good ? "tone-success" : "tone-brand")}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      {t(claimStatusLabel(status))}
    </span>
  );
}

/** Only real events, newest last */
export function ClaimTimeline({ events }) {
  const t = useT();
  return (
    <ol className="timeline">
      {events.map((e, i) => {
        const bad = ["rejected", "cancelled"].includes(e.status);
        const Icon = bad ? X : e.status === "info_requested" ? CircleAlert : Check;
        return (
          <li key={i} className={cx(i === events.length - 1 && "is-current", bad && "is-bad")}>
            <span className="timeline-icon"><Icon size={14} strokeWidth={2.25} aria-hidden /></span>
            <div>
              <strong>{t(e.label)}</strong>
              <time className="tnum">{formatDateTime(e.date)}</time>
              {e.note ? <p>{t(e.note)}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ClaimRow({ claim, onOpen }) {
  const t = useT();
  return (
    <button className="rwl-item is-claim" onClick={onOpen}>
      <span className="rwl-media">
        <Img src={claim.image} />
      </span>
      <span className="rwl-body">
        <span className="rwl-title">{t(claim.rewardName)}</span>
        <span className="rwl-meta tnum">{t(claim.rewardType === "tour" ? "Tour" : "Gift")} · {formatDate(claim.createdAt, { short: true })}</span>
        <span className="rwl-claim-foot">
          <ClaimStatus status={claim.status} />
          {claim.pointsDeducted ? <span className="rwl-pts tnum">−{formatNumber(claim.pointsDeducted)}</span> : null}
        </span>
      </span>
    </button>
  );
}

export function useRewardSort(items, filter) {
  return useMemo(() => {
    if (!items) return [];
    const order = { eligible: 0, in_progress: 1, upcoming: 2, claimed: 3, approved: 3, fulfilled: 4, unavailable: 5, expired: 6, closed: 6 };
    const sorted = [...items].sort((a, b) => (order[a.status] - order[b.status]) || (b.progress.percent - a.progress.percent));
    if (filter === "all") return sorted;
    if (filter === "claimed") return sorted.filter((x) => ["claimed", "approved", "fulfilled"].includes(x.status));
    return sorted.filter((x) => x.status === filter);
  }, [items, filter]);
}
