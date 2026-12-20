import React, { useLayoutEffect, useRef, useState } from "react";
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
  FileCheck,
  Ticket,
  MapPin,
  Phone,
  MessageCircle,
  Check,
} from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, IconButton, Img, Section, Skeleton, StickyBar, Sheet, cx } from "../../components/ui.jsx";
import { RewardStatus, RewardTiming } from "../../components/rewards.jsx";
import { formatDate, formatNumber } from "../../lib/format.js";
import TourPass from "../../components/TourPass.jsx";
import { useT, tr } from "../../lib/i18n.js";
import ClaimFlow from "./ClaimFlow.jsx";
import { Gallery, HotelStay, ActivityRail, FoodBlock, LocationBlock, Itinerary } from "./TourSections.jsx";
import "./tour-detail.css";

const INCLUSIONS = {
  flights: { icon: Plane, label: "Return flights" },
  hotel: { icon: BedDouble, label: "Hotel stay" },
  transfers: { icon: Bus, label: "Airport transfers" },
  sightseeing: { icon: Camera, label: "Sightseeing" },
  meals: { icon: Utensils, label: "Selected meals" },
  guide: { icon: UserRound, label: "Guided tours" },
  assistance: { icon: Headphones, label: "Trip support" },
  visa: { icon: FileCheck, label: "Visa fees" },
  optional: { icon: Ticket, label: "Optional activities" },
};


/** Crossfade the photo title into the navigation bar as the page scrolls. */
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
      const progress = Math.min(1, Math.max(0, scroller.scrollTop / dist)).toFixed(3);
      if (el.style.getPropertyValue("--p") !== progress) el.style.setProperty("--p", progress);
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
    ro.observe(el.querySelector(".tour-bar-inner"));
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

export function RmCard({ rm, flat, chat = true }) {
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
        {chat ? (
          <button className="icon-btn is-soft" onClick={() => navigate("/support")} aria-label={t("Get assistance")}>
            <MessageCircle size={20} strokeWidth={1.75} aria-hidden />
          </button>
        ) : null}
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
  const { user } = useApp();
  const title = t(tour.name);
  return (
    <DetailStage className="trip-page" image={tour.image} gallery={tour.gallery} title={title} fallback="/rewards"
      onShare={() => share(title, toast)} footer={footer}
      meta={<p><MapPin size={16} strokeWidth={1.75} aria-hidden />{[...tour.cities, tour.country].map((place) => t(place)).join(", ")}</p>}>
      <TourPass tour={tour} homeCity={user.city} />
      {children}
    </DetailStage>
  );
}

function TourEligibility({ tour }) {
  const t = useT();
  const earning = tour.status === "in_progress";
  const eligible = tour.status === "eligible";
  if (!earning && !eligible && tour.status !== "upcoming") return null;
  const deadline = eligible ? tour.claimDeadline || tour.qualificationDeadline : tour.qualificationDeadline;
  return (
    <section className="trip-progress tnum" aria-label={t("Eligibility")}>
      <div>
        <strong>{earning && `${formatNumber(tour.progress.qualifying)} / `}{t("{n} points", { n: formatNumber(tour.requiredPoints) })}</strong>
        {deadline && <span>{t(eligible ? "Claim by" : "Qualify by")} {formatDate(deadline, { short: true })}</span>}
      </div>
      {earning && (
        <span className="trip-meter" role="progressbar" aria-label={t("Progress")}
          aria-valuenow={tour.progress.qualifying} aria-valuemax={tour.requiredPoints}>
          <span style={{ "--offset": `${tour.progress.percent - 100}%` }} />
        </span>
      )}
    </section>
  );
}

export function DetailStage({ image, gallery, title, chip, subtitle, meta, fallback, onShare, children, footer, className }) {
  const t = useT();
  const { back } = useRouter();
  const ref = useRef(null);
  useScrollProgress(ref);
  return (
    <div className={cx("screen detail tour-detail has-sticky", className)} ref={ref}>
      <div className="tour-bar">
        <div className="tour-bar-inner">
          <IconButton icon={ArrowLeft} label={t("Back")} className="tour-btn" onClick={() => back(fallback)} />
          <span className="tour-bar-text" aria-hidden>
            <span className="tour-bar-title">{title}</span>
            {subtitle && <span className="tour-bar-sub">{subtitle}</span>}
          </span>
          {onShare && <IconButton icon={Share2} label={t("Share")} className="tour-btn" onClick={onShare} />}
        </div>
      </div>
      <div className="tour-bg">
        {gallery?.length ? <Gallery images={gallery} name={title} /> : <Img src={image} className="tour-bg-img" eager alt="" />}
        <div className="tour-bg-scrim" />
        <div className="tour-bg-title">
          {chip && <span className="tour-chip">{chip}</span>}
          <h1>{title}</h1>
          {meta || <p className="tnum">{subtitle}</p>}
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
          <Skeleton h={220} r={0} />
          <div className="pad" style={{ display: "grid", gap: 12, marginTop: 20 }}>
            <Skeleton w="40%" />
            <Skeleton h={28} w="75%" />
            <Skeleton h={120} r={16} />
          </div>
        </div>
      }
    >
      {(tour) => (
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
          <TourEligibility tour={tour} />
          <TourGuide key={tour.id} tour={tour} rm={user.rm} />
        </TourStage>
      )}
    </Async>
  );
}

function TourGuide({ tour, rm }) {
  const t = useT();
  return (
    <div className="trip-guide">
      {tour.activities?.length > 0 ? (
        <Section id="trip-highlights" title="Trip highlights">
          <ActivityRail items={tour.activities} covered={tour.inclusions.includes("optional")} />
        </Section>
      ) : tour.summary && (
        <Section id="trip-about" title="About"><p className="trip-summary">{t(tour.summary)}</p></Section>
      )}
      {tour.itinerary?.length > 0 && (
        <Section id="trip-plan" title="Itinerary"><Itinerary days={tour.itinerary} /></Section>
      )}
      <Section id="trip-included" title="What's included"><Inclusions tour={tour} /></Section>
      {tour.accommodation.length > 0 && (
        <Section id="trip-stay" title="Where you'll stay">
          {tour.accommodation.map((h, i) => <HotelStay hotel={h} key={i} />)}
        </Section>
      )}
      {tour.dining && <Section id="trip-food" title="Food"><FoodBlock dining={tour.dining} /></Section>}
      <Section id="trip-location" title="Location"><LocationBlock tour={tour} /></Section>
      {rm && <Section id="trip-help" title="Need help?"><TripHelp rm={rm} /></Section>}
    </div>
  );
}

function TripHelp({ rm }) {
  const t = useT();
  const { navigate } = useRouter();
  return (
    <div className="trip-help">
      <Avatar name={rm.name} photo={rm.photo} size={48} />
      <div className="trip-help-text">
        <strong>{rm.name}</strong>
        <p>{t(rm.title)}</p>
      </div>
      <a className="icon-btn is-soft" href={`tel:${rm.phone.replace(/\s/g, "")}`} aria-label={t("Call {name}", { name: rm.name })}>
        <Phone size={20} strokeWidth={1.75} aria-hidden />
      </a>
      <IconButton className="is-soft" icon={MessageCircle} label="Get assistance" onClick={() => navigate("/support")} />
    </div>
  );
}

function Inclusions({ tour }) {
  const t = useT();
  return (
    <>
      <ul className="trip-inclusions">
        {tour.inclusions.map((key) => {
          const { icon: Icon, label } = INCLUSIONS[key];
          return <li key={key}><Icon size={20} strokeWidth={1.75} aria-hidden />{t(label)}</li>;
        })}
      </ul>
      {tour.exclusions?.length > 0 && <p>{t("Not included")}: {tour.exclusions.map((x) => t(x)).join(", ")}</p>}
      {tour.deduction === "none" && <p>{t("Points aren't deducted when you claim.")}</p>}
    </>
  );
}
