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

/**
 * Progress towards a reward. The fill animates with transform only, and only
 * when the value changes after mount, so returning to a screen stays calm.
 */
export function RewardProgress({ progress, status, basis = "qualifying", compact, label = "Your progress" }) {
  const pct = displayPercent(progress.percent);
  const [shown, setShown] = useState(progress.percent);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(progress.percent));
    return () => cancelAnimationFrame(id);
  }, [progress.percent]);
  const unit = basis === "available" ? "points" : "qualifying points";
  const done = progress.remaining === 0;
  const claimedLike = ["claimed", "approved", "fulfilled"].includes(status);

  return (
    <div className={cx("rp", compact && "rp-compact", done && "is-done")}>
      {!compact ? (
        <div className="rp-head">
          <span>{label}</span>
          <span className="rp-pct tnum">{pct}% complete</span>
        </div>
      ) : null}
      <div className="rp-figure tnum">
        <strong>{formatNumber(progress.qualifying)}</strong>
        <span> / {formatNumber(progress.required)} {compact ? "points" : unit}</span>
      </div>
      <div
        className="rp-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={`${pct}% of ${formatNumber(progress.required)} points`}
      >
        <span style={{ transform: `scaleX(${Math.min(100, shown) / 100})` }} />
      </div>
      <p className="rp-foot tnum">
        {claimedLike
          ? "Requirement met"
          : done
            ? "You've reached the requirement"
            : `${formatNumber(progress.remaining)} more points to unlock`}
        {compact && !done ? <span className="rp-foot-pct"> · {pct}%</span> : null}
      </p>
    </div>
  );
}

/** Countdown that re-checks eligibility with the server when the deadline passes */
export function RewardCountdown({ deadline, verb = "to qualify", quiet }) {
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
  const Icon = STATUS_ICON[status] || CircleDashed;
  return (
    <span className={cx("status", `tone-${STATUS_TONE[status]}`)}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Line under a reward that says what is true now and what happens next */
export function RewardTiming({ reward }) {
  const { status } = reward;
  if (status === "upcoming") {
    return <span className="countdown is-quiet"><CalendarClock size={16} aria-hidden /> Opens {formatDate(reward.qualificationStart)}</span>;
  }
  if (status === "eligible") return <RewardCountdown deadline={reward.claimDeadline || reward.qualificationDeadline} verb="to claim" />;
  if (status === "in_progress") return <RewardCountdown deadline={reward.qualificationDeadline} />;
  if (status === "expired") return <span className="countdown is-quiet"><CircleSlash size={16} aria-hidden /> Closed {formatDate(reward.qualificationDeadline)}</span>;
  return null;
}

export function TourCard({ tour, onOpen, featured }) {
  const travel = tour.travelStart ? formatDateRange(tour.travelStart, tour.travelEnd) : "Dates to be announced";
  return (
    <article className={cx("tour-card", featured && "is-featured")}>
      <button className="tour-card-hit" onClick={onOpen} aria-label={`View ${tour.name}`} />
      <Img src={tour.image} alt="" className="tour-card-img" ratio={featured ? "4 / 3" : "16 / 10"} eager={featured} />
      <div className="tour-card-body">
        <div className="tour-card-meta">
          <span>{tour.country === "India" ? tour.cities.join(", ") : tour.country}</span>
          <span aria-hidden>·</span>
          <span>{tour.duration}</span>
        </div>
        <h3>{tour.name}</h3>
        {featured && tour.summary ? <p className="tour-card-summary">{tour.summary}</p> : null}
        {["in_progress", "eligible"].includes(tour.status) ? (
          <RewardProgress progress={tour.progress} status={tour.status} basis={tour.pointBasis} compact />
        ) : (
          <p className="tour-card-req tnum">{formatNumber(tour.requiredPoints)} qualifying points</p>
        )}
        <div className="tour-card-foot">
          <div className="tour-card-foot-l">
            <RewardStatus status={tour.status} />
            <RewardTiming reward={tour} />
          </div>
        </div>
        <p className="tour-card-travel">
          <span>Travel</span> {travel}
        </p>
      </div>
    </article>
  );
}

export function GiftCard({ gift, onOpen, wide }) {
  return (
    <article className={cx("gift-card", wide && "is-wide")}>
      <button className="tour-card-hit" onClick={onOpen} aria-label={`View ${gift.name}`} />
      <Img src={gift.image} alt="" className="gift-card-img" ratio={wide ? "16 / 10" : "1 / 1"} />
      <div className="gift-card-body">
        <span className="gift-card-cat">{gift.category}</span>
        <h3>{gift.name}</h3>
        <p className="gift-card-pts tnum">{formatNumber(gift.requiredPoints)} points</p>
        {["in_progress", "eligible"].includes(gift.status) ? (
          <>
            <div className="mini-track" aria-hidden>
              <span style={{ transform: `scaleX(${gift.progress.percent / 100})` }} />
            </div>
            <p className="gift-card-rem tnum">
              {gift.progress.remaining ? `${formatNumber(gift.progress.remaining)} more to unlock` : "Ready to claim"}
            </p>
          </>
        ) : (
          <RewardStatus status={gift.status} />
        )}
        {wide ? <RewardTiming reward={gift} /> : null}
      </div>
    </article>
  );
}

const CLAIM_STATUS = {
  submitted: { label: "Submitted", next: "Your relationship manager will review your claim and contact you." },
  under_review: { label: "Under review", next: "Your relationship manager is checking eligibility and availability." },
  awaiting_confirmation: { label: "Awaiting confirmation", next: "We're confirming the details with our travel and fulfilment partners." },
  approved: { label: "Approved", next: "Your claim is approved. Your relationship manager will share the next steps." },
  confirmed: { label: "Confirmed", next: "Everything is confirmed. Details will be shared before the travel or delivery date." },
  fulfilled: { label: "Fulfilled", next: null },
  rejected: { label: "Rejected", next: "Contact your relationship manager to understand why." },
  cancelled: { label: "Cancelled", next: null },
};

export function claimStatusLabel(s) {
  return CLAIM_STATUS[s]?.label || s;
}
export function claimNextStep(s) {
  return CLAIM_STATUS[s]?.next;
}

export function ClaimStatus({ status }) {
  const bad = ["rejected", "cancelled"].includes(status);
  const good = ["approved", "confirmed", "fulfilled"].includes(status);
  const Icon = bad ? X : good ? CircleCheck : Hourglass;
  return (
    <span className={cx("status", bad ? "tone-error" : good ? "tone-success" : "tone-brand")}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      {claimStatusLabel(status)}
    </span>
  );
}

/** Only real events, newest last */
export function ClaimTimeline({ events }) {
  return (
    <ol className="timeline">
      {events.map((e, i) => {
        const bad = ["rejected", "cancelled"].includes(e.status);
        const Icon = bad ? X : e.status === "info_requested" ? CircleAlert : Check;
        return (
          <li key={i} className={cx(i === events.length - 1 && "is-current", bad && "is-bad")}>
            <span className="timeline-icon"><Icon size={14} strokeWidth={2.25} aria-hidden /></span>
            <div>
              <strong>{e.label}</strong>
              <time className="tnum">{formatDateTime(e.date)}</time>
              {e.note ? <p>{e.note}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ClaimRow({ claim, onOpen }) {
  return (
    <button className="claim-row" onClick={onOpen}>
      <Img src={claim.image} className="claim-row-img" />
      <span className="claim-row-body">
        <span className="claim-row-title">{claim.rewardName}</span>
        <span className="claim-row-sub tnum">{claim.reference} · {formatDate(claim.createdAt)}</span>
        <ClaimStatus status={claim.status} />
      </span>
      <ChevronRight size={18} className="row-chevron" aria-hidden />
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
