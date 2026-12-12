import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Share2,
  Plane,
  BedDouble,
  Bus,
  Camera,
  Utensils,
  UserRound,
  Headphones,
  MapPin,
  CalendarDays,
  Clock,
  Phone,
  MessageCircle,
  Info,
  ExternalLink,
  Check,
  Ticket,
  Route,
  ChevronDown,
} from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, IconButton, Img, KeyValue, Skeleton, StickyBar, Sheet, cx } from "../../components/ui.jsx";
import { RewardProgress, RewardStatus, RewardTiming } from "../../components/rewards.jsx";
import { RewardClock } from "../../components/RewardClock.jsx";
import { formatDate, formatDateRange, formatNumber } from "../../lib/format.js";
import { useT, tr } from "../../lib/i18n.js";
import ClaimFlow from "./ClaimFlow.jsx";
import TourPass from "../../components/TourPass.jsx";
import { TdSection, HotelCard, PendingHotel, ActivityRail, FoodBlock, LocationBlock } from "./TourSections.jsx";

const INCLUSIONS = {
  flights: { icon: Plane, label: "Return flights" },
  hotel: { icon: BedDouble, label: "Hotel stay" },
  transfers: { icon: Bus, label: "Airport transfers" },
  sightseeing: { icon: Camera, label: "Sightseeing" },
  meals: { icon: Utensils, label: "Selected meals" },
  guide: { icon: UserRound, label: "Guided tours" },
  assistance: { icon: Headphones, label: "Trip support" },
};


export function DetailHero({ image, onShare, label }) {
  const t = useT();
  const { back } = useRouter();
  return (
    <div className="detail-hero">
      <Img src={image} className="detail-hero-img" eager alt={label} />
      <div className="detail-hero-bar">
        <IconButton icon={ArrowLeft} label={t("Back")} className="on-image" onClick={() => back("/rewards")} />
        {onShare ? <IconButton icon={Share2} label={t("Share")} className="on-image" onClick={onShare} /> : null}
      </div>
    </div>
  );
}

/** Writes 0..1 scroll progress to --p so the photo, title and top bar can respond to the card rising */
function useScrollProgress(ref) {
  useLayoutEffect(() => {
    const el = ref.current;
    const scroller = el?.closest(".app-scroll");
    if (!el || !scroller) return undefined;
    let raf = 0;
    let dist = 1;
    // How far the photo can collapse: its height minus the top bar and the sheet's overlap
    const measure = () => {
      const bg = el.querySelector(".tour-bg");
      const bar = el.querySelector(".tour-bar-inner");
      const overlap = parseFloat(getComputedStyle(el).getPropertyValue("--tour-overlap")) || 0;
      if (!bg || !bar) return;
      dist = Math.max(1, bg.offsetHeight - bar.offsetHeight - overlap);
      el.style.setProperty("--dist", `${dist}px`);
    };
    const update = () => {
      raf = 0;
      el.style.setProperty("--p", Math.min(1, Math.max(0, scroller.scrollTop / dist)).toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    measure();
    update();
    const ro = new ResizeObserver(() => {
      measure();
      update();
    });
    ro.observe(el);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

export function share(title, toast) {
  const url = window.location.href;
  if (navigator.share) navigator.share({ title, url }).catch(() => {});
  else navigator.clipboard?.writeText(url).then(() => toast(tr("Link copied")), () => {});
}

export function RmCard({ rm, flat }) {
  const t = useT();
  const { navigate } = useRouter();
  if (!rm) return null;
  return (
    <div className={cx("rm-card", flat && "is-flat")}>
      <Avatar name={rm.name} photo={rm.photo} size={flat ? 40 : 48} />
      <div className="rm-text">
        <strong>{rm.name}</strong>
        <span>{t(rm.title)}</span>
      </div>
      <div className="rm-actions">
        <a className="icon-btn is-soft" href={`tel:${rm.phone.replace(/\s/g, "")}`} aria-label={t("Call {name}", { name: rm.name })}>
          <Phone size={20} strokeWidth={1.75} aria-hidden />
        </a>
        <button className="icon-btn is-soft" onClick={() => navigate("/support")} aria-label={t("Get assistance")}>
          <MessageCircle size={20} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function RewardAction({ reward, onClaim, onEarn, kind }) {
  const t = useT();
  const { navigate } = useRouter();
  const s = reward.status;
  if (s === "eligible") {
    return (
      <StickyBar>
        <div className="sticky-info">
          <strong>{t("You're eligible")}</strong>
          <RewardTiming reward={reward} />
        </div>
        <Button onClick={onClaim}>{t(kind === "tour" ? "Claim tour" : "Claim gift")}</Button>
      </StickyBar>
    );
  }
  if (["claimed", "approved", "fulfilled"].includes(s)) {
    return (
      <StickyBar>
        <div className="sticky-info">
          <RewardStatus status={s} />
          <span className="tnum">{reward.claim?.reference}</span>
        </div>
        <Button variant="secondary" onClick={() => navigate(`/claims/${reward.claim.id}`)}>{t("Track claim")}</Button>
      </StickyBar>
    );
  }
  if (s === "in_progress") {
    return (
      <StickyBar>
        <div className="sticky-info">
          <strong className="tnum">{t("{n} points to go", { n: formatNumber(reward.progress.remaining) })}</strong>
          <RewardTiming reward={reward} />
        </div>
        <Button variant="secondary" onClick={onEarn}>{t("How to earn")}</Button>
      </StickyBar>
    );
  }
  const text = {
    upcoming: t("Opens {date}", { date: formatDate(reward.qualificationStart, { short: true }) }),
    expired: t("Eligibility has ended"),
    unavailable: t("Out of stock"),
    closed: t("Ask your manager"),
  }[s];
  return (
    <StickyBar className="is-passive">
      <div className="sticky-info">
        <RewardStatus status={s} />
        <span>{text}</span>
      </div>
    </StickyBar>
  );
}

export function EarnSheet({ open, onClose, role }) {
  const t = useT();
  const items =
    role === "contractor"
      ? ["Buy Adhikar products for your sites", "Only your own purchases count", "Ask your manager about bonus offers"]
      : ["Specify Adhikar products in projects", "Turn leads into orders", "Ask your manager about bonus offers"];
  return (
    <Sheet open={open} onClose={onClose} title={t("How to earn")}>
      <ul className="plain-list">
        {items.map((x) => (
          <li key={x}><Check size={18} aria-hidden /> <span>{t(x)}</span></li>
        ))}
      </ul>
    </Sheet>
  );
}

function TourStage({ tour, toast, children, footer }) {
  const t = useT();
  const { back } = useRouter();
  const ref = useRef(null);
  useScrollProgress(ref);
  return (
    <div className="screen detail tour-detail has-sticky" ref={ref}>
      <div className="tour-bar">
        <div className="tour-bar-inner">
          <IconButton icon={ArrowLeft} label={t("Back")} className="tour-btn" onClick={() => back("/rewards")} />
          <span className="tour-bar-text">
            <span className="tour-bar-title">{t(tour.name)}</span>
            <span className="tour-bar-sub">{t(tour.duration)} · {tour.travelStart ? formatDateRange(tour.travelStart, tour.travelEnd) : t("To be announced")}</span>
          </span>
          <IconButton icon={Share2} label={t("Share")} className="tour-btn" onClick={() => share(t(tour.name), toast)} />
        </div>
      </div>
      <div className="tour-bg">
        <Img src={tour.image} className="tour-bg-img" eager alt={t(tour.name)} />
        <div className="tour-bg-scrim" />
        <div className="tour-bg-title">
          <span className="tour-chip">{t(tour.country)}</span>
          <h1>{t(tour.name)}</h1>
          <p><MapPin size={16} aria-hidden /> {tour.cities.map((c) => t(c)).join(t(" and "))}</p>
          <p className="tour-bg-meta">
            <span><Clock size={16} strokeWidth={1.75} aria-hidden />{t(tour.duration)}</span>
            <span><CalendarDays size={16} strokeWidth={1.75} aria-hidden />{tour.travelStart ? formatDateRange(tour.travelStart, tour.travelEnd) : t("To be announced")}</span>
          </p>
        </div>
      </div>
      <div className="tour-sheet">
        <span className="tour-grab" aria-hidden />
        {children}
      </div>
      {footer}
    </div>
  );
}

export default function TourDetail({ params }) {
  const t = useT();
  const state = useApi(() => api.reward(params.id), [params.id]);
  const wallet = useApi(() => api.wallet(), []);
  const { user, toast } = useApp();
  const [claimOpen, setClaimOpen] = useState(false);
  const [earnOpen, setEarnOpen] = useState(false);

  return (
    <Async
      state={state}
      skeleton={
        <div aria-busy>
          <Skeleton h={340} r={0} />
          <div className="pad" style={{ display: "grid", gap: 12, marginTop: 20 }}>
            <Skeleton w="40%" />
            <Skeleton h={28} w="75%" />
            <Skeleton h={120} r={16} />
          </div>
        </div>
      }
    >
      {(tour) => {
        // In progress counts down to the end of eligibility; once eligible, to the claim deadline
        const clockDeadline =
          tour.status === "eligible" ? tour.claimDeadline || tour.qualificationDeadline : tour.status === "in_progress" ? tour.qualificationDeadline : null;
        return (
        <TourStage
          tour={tour}
          toast={toast}
          footer={
            <>
              <RewardAction reward={tour} kind="tour" onClaim={() => setClaimOpen(true)} onEarn={() => setEarnOpen(true)} />
              {tour.status === "eligible" ? <ClaimFlow reward={tour} open={claimOpen} onClose={() => setClaimOpen(false)} wallet={wallet.data} /> : null}
              <EarnSheet open={earnOpen} onClose={() => setEarnOpen(false)} role={user.role} />
            </>
          }
        >
          {clockDeadline ? (
            <div className="te-clock-card">
              <RewardClock
                deadline={clockDeadline}
                label={t(tour.status === "eligible" ? "Time left to claim" : "Time left to qualify")}
              />
            </div>
          ) : null}
          <section className={cx("te-card", `is-${tour.status}`)} aria-label={t("Eligibility")}>
            <div className="te-top">
              <RewardStatus status={tour.status} />
              {clockDeadline ? null : <RewardTiming reward={tour} />}
            </div>
            <p className="te-points tnum">
              <strong>{formatNumber(tour.progress.qualifying)}</strong>
              <span>/ {formatNumber(tour.requiredPoints)} {t("PTS")}</span>
            </p>
            <div className="te-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(tour.progress.percent)} aria-label={t("Progress")}>
              <span style={{ transform: `scaleX(${Math.min(100, tour.progress.percent) / 100})` }} />
            </div>
            <p className="te-note tnum">
              {tour.progress.remaining > 0
                ? t("{n} more points to become eligible", { n: formatNumber(tour.progress.remaining) })
                : t("You've reached the points needed")}
            </p>
            <dl className="te-dates">
              <div><dt>{t("Eligible until")}</dt><dd>{formatDate(tour.qualificationDeadline)}</dd></div>
              {tour.claimDeadline ? <div><dt>{t("Claim by")}</dt><dd>{formatDate(tour.claimDeadline)}</dd></div> : null}
            </dl>
            <p className="te-foot"><Info size={16} aria-hidden /> {t("Points aren't deducted when you claim.")}</p>
          </section>

          <TdSection icon={Ticket} title={t("Your trip")} hint={t("Your boarding pass for this tour")} id="trip-h">
            <TourPass tour={tour} traveller={user.name} homeCity={user.city} />
          </TdSection>

          {tour.summary ? (
            <TdSection icon={Info} title={t("About")} id="about-h">
              <p className="td-lead">{t(tour.summary)}</p>
              <dl className="td-facts">
                <div><dt>{t("Duration")}</dt><dd>{t(tour.duration)}</dd></div>
                <div><dt>{t("Destination")}</dt><dd>{tour.cities.map((c) => t(c)).join(", ")}</dd></div>
                <div><dt>{t("Travel")}</dt><dd>{tour.travelStart ? formatDateRange(tour.travelStart, tour.travelEnd) : t("To be announced")}</dd></div>
              </dl>
            </TdSection>
          ) : null}

          <TdSection icon={Check} title={t("What's included")} id="inc-h">
            <ul className="td-checks">
              {tour.inclusions.map((k) => {
                const I = INCLUSIONS[k];
                return (
                  <li key={k}>
                    <span className="td-check" aria-hidden><I.icon size={16} strokeWidth={1.75} /></span>
                    {t(I.label)}
                  </li>
                );
              })}
            </ul>
            {tour.exclusions?.length ? (
              <div className="td-excl">
                <h3>{t("Not included")}</h3>
                <ul>
                  {tour.exclusions.map((x) => <li key={x}>{t(x)}</li>)}
                </ul>
              </div>
            ) : null}
          </TdSection>

          <TdSection
            icon={BedDouble}
            title={t("Where you'll stay")}
            hint={t(tour.accommodation.length === 1 ? "{n} hotel, {m} nights" : "{n} hotels, {m} nights", { n: tour.accommodation.length, m: tour.accommodation.reduce((a, h) => a + h.nights, 0) })}
            id="stay-h"
          >
            <div className="td-stays">
              {tour.accommodation.map((h, i) => (h.confirmed ? <HotelCard hotel={h} key={i} /> : <PendingHotel hotel={h} key={i} />))}
            </div>
          </TdSection>

          <TdSection icon={Route} title={t("Itinerary")} hint={tour.itinerary?.length ? t("{n} days, day by day", { n: tour.itinerary.length }) : undefined} id="it-h">
            {tour.itinerary?.length ? (
              <div className="td-days">
                {tour.itinerary.map((d, i) => (
                  <details className="td-day" key={d.day} open={i === 0}>
                    <summary>
                      <span className="td-day-node tnum" aria-hidden>{d.day}</span>
                      <span className="td-day-head">
                        <span className="td-eyebrow">{t("Day {n}", { n: d.day })} · {t(d.place)}</span>
                        <strong>{t(d.title)}</strong>
                      </span>
                      <ChevronDown className="td-day-chev" size={20} strokeWidth={1.75} aria-hidden />
                    </summary>
                    <div className="td-day-body">
                      {d.image ? <Img src={d.image} className="td-day-img" ratio="16 / 9" /> : null}
                      <p className="td-day-text">{t(d.activities)}</p>
                      <ul className="td-day-meta">
                        {d.travel ? <li><Plane size={16} strokeWidth={1.75} aria-hidden />{t(d.travel)}</li> : null}
                        {d.meals?.length ? <li><Utensils size={16} strokeWidth={1.75} aria-hidden />{d.meals.map((m) => t(m)).join(", ")}</li> : null}
                        {d.stay ? <li><BedDouble size={16} strokeWidth={1.75} aria-hidden />{t(d.stay)}</li> : null}
                      </ul>
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <p className="td-quiet">{t("Shared closer to departure")}</p>
            )}
          </TdSection>

          {tour.activities?.length ? (
            <TdSection
              icon={Camera}
              title={t("Activities")}
              hint={t("{n} included, {m} optional", { n: tour.activities.filter((a) => a.included).length, m: tour.activities.filter((a) => !a.included).length })}
              id="act-h"
              className="is-bleed"
            >
              <ActivityRail items={tour.activities} />
            </TdSection>
          ) : null}

          {tour.dining ? (
            <TdSection icon={Utensils} title={t("Food")} hint={t("What you'll eat on this trip")} id="food-h">
              <FoodBlock dining={tour.dining} />
            </TdSection>
          ) : null}

          <TdSection icon={MapPin} title={t("Location")} hint={t("Where this trip takes you")} id="dest-h">
            <LocationBlock tour={tour} />
          </TdSection>

          <TdSection icon={Headphones} title={t("Need help?")} hint={t("Your relationship manager")} id="rm-h">
            <RmCard rm={user.rm} />
          </TdSection>

        </TourStage>
        );
      }}
    </Async>
  );
}
