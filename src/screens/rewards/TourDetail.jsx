import React, { useEffect, useRef, useState } from "react";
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
} from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, Disclosure, IconButton, Img, KeyValue, Section, Skeleton, StickyBar, Sheet, cx } from "../../components/ui.jsx";
import { RewardProgress, RewardStatus, RewardTiming } from "../../components/rewards.jsx";
import { formatDate, formatDateRange, formatNumber } from "../../lib/format.js";
import ClaimFlow from "./ClaimFlow.jsx";

const INCLUSIONS = {
  flights: { icon: Plane, label: "Return flights" },
  hotel: { icon: BedDouble, label: "Hotel accommodation" },
  transfers: { icon: Bus, label: "Airport transfers" },
  sightseeing: { icon: Camera, label: "Sightseeing" },
  meals: { icon: Utensils, label: "Selected meals" },
  guide: { icon: UserRound, label: "Guided activities" },
  assistance: { icon: Headphones, label: "Travel assistance" },
};

const mapsUrl = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export function DetailHero({ image, onShare, label }) {
  const { back } = useRouter();
  return (
    <div className="detail-hero">
      <Img src={image} className="detail-hero-img" eager alt={label} />
      <div className="detail-hero-bar">
        <IconButton icon={ArrowLeft} label="Back" className="on-image" onClick={() => back("/rewards")} />
        {onShare ? <IconButton icon={Share2} label="Share" className="on-image" onClick={onShare} /> : null}
      </div>
    </div>
  );
}

/** Writes 0..1 scroll progress to --p so the photo, title and top bar can respond to the card rising */
function useScrollProgress(ref, distance = 440) {
  useEffect(() => {
    const el = ref.current;
    const scroller = el?.closest(".app-scroll");
    if (!el || !scroller) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      el.style.setProperty("--p", Math.min(1, Math.max(0, scroller.scrollTop / distance)).toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref, distance]);
}

export function share(title, toast) {
  const url = window.location.href;
  if (navigator.share) navigator.share({ title, url }).catch(() => {});
  else navigator.clipboard?.writeText(url).then(() => toast("Link copied"), () => {});
}

export function RmCard({ rm }) {
  const { navigate } = useRouter();
  if (!rm) return null;
  return (
    <div className="rm-card">
      <Avatar name={rm.name} photo={rm.photo} size={48} />
      <div className="rm-text">
        <strong>{rm.name}</strong>
        <span>{rm.title}</span>
      </div>
      <div className="rm-actions">
        <a className="icon-btn is-soft" href={`tel:${rm.phone.replace(/\s/g, "")}`} aria-label={`Call ${rm.name}`}>
          <Phone size={20} strokeWidth={1.75} aria-hidden />
        </a>
        <button className="icon-btn is-soft" onClick={() => navigate("/support")} aria-label="Get assistance">
          <MessageCircle size={20} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function RewardAction({ reward, onClaim, onEarn, kind }) {
  const { navigate } = useRouter();
  const s = reward.status;
  if (s === "eligible") {
    return (
      <StickyBar>
        <div className="sticky-info">
          <strong>You qualify</strong>
          <RewardTiming reward={reward} />
        </div>
        <Button onClick={onClaim}>{kind === "tour" ? "Claim tour" : "Claim gift"}</Button>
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
        <Button variant="secondary" onClick={() => navigate(`/claims/${reward.claim.id}`)}>Track claim</Button>
      </StickyBar>
    );
  }
  if (s === "in_progress") {
    return (
      <StickyBar>
        <div className="sticky-info">
          <strong className="tnum">{formatNumber(reward.progress.remaining)} points to go</strong>
          <RewardTiming reward={reward} />
        </div>
        <Button variant="secondary" onClick={onEarn}>How to earn</Button>
      </StickyBar>
    );
  }
  const text = {
    upcoming: `Opens ${formatDate(reward.qualificationStart, { short: true })}`,
    expired: "Qualifying has ended",
    unavailable: "Out of stock",
    closed: "Ask your manager",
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
  const items =
    role === "contractor"
      ? ["Buy Adhikar products for your sites", "Only your own purchases count", "Ask your manager about bonus offers"]
      : ["Specify Adhikar products in projects", "Turn leads into orders", "Ask your manager about bonus offers"];
  return (
    <Sheet open={open} onClose={onClose} title="How to earn">
      <ul className="plain-list">
        {items.map((x) => (
          <li key={x}><Check size={18} aria-hidden /> <span>{x}</span></li>
        ))}
      </ul>
    </Sheet>
  );
}

function TourStage({ t, toast, children, footer }) {
  const { back } = useRouter();
  const ref = useRef(null);
  useScrollProgress(ref);
  return (
    <div className="screen detail tour-detail has-sticky" ref={ref}>
      <div className="tour-bar">
        <div className="tour-bar-inner">
          <IconButton icon={ArrowLeft} label="Back" className="tour-btn" onClick={() => back("/rewards")} />
          <span className="tour-bar-title">{t.name}</span>
          <IconButton icon={Share2} label="Share" className="tour-btn" onClick={() => share(t.name, toast)} />
        </div>
      </div>
      <div className="tour-bg">
        <Img src={t.image} className="tour-bg-img" eager alt={t.name} />
        <div className="tour-bg-scrim" />
        <div className="tour-bg-title">
          <span className="tour-chip">{t.country}</span>
          <h1>{t.name}</h1>
          <p><MapPin size={16} aria-hidden /> {t.cities.join(" and ")}</p>
        </div>
      </div>
      <div className="tour-sheet">
        <span className="tour-grab" aria-hidden />
        <div className="tour-facts">
          <div><span>Duration</span><strong className="tnum">{t.duration.replace(/(\d+) days?, (\d+) nights?/, "$1D · $2N")}</strong></div>
          <div><span>Travel</span><strong>{t.travelStart ? formatDateRange(t.travelStart, t.travelEnd) : "To be announced"}</strong></div>
          <div><span>Points</span><strong className="tnum">{formatNumber(t.requiredPoints)}</strong></div>
        </div>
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
          <Skeleton h={340} r={0} />
          <div className="pad" style={{ display: "grid", gap: 12, marginTop: 20 }}>
            <Skeleton w="40%" />
            <Skeleton h={28} w="75%" />
            <Skeleton h={120} r={16} />
          </div>
        </div>
      }
    >
      {(t) => (
        <TourStage
          t={t}
          toast={toast}
          footer={
            <>
              <RewardAction reward={t} kind="tour" onClaim={() => setClaimOpen(true)} onEarn={() => setEarnOpen(true)} />
              {t.status === "eligible" ? <ClaimFlow reward={t} open={claimOpen} onClose={() => setClaimOpen(false)} wallet={wallet.data} /> : null}
              <EarnSheet open={earnOpen} onClose={() => setEarnOpen(false)} role={user.role} />
            </>
          }
        >
          <Section title="Qualification" id="q-h" className="detail-section">
            <div className="qual-card">
              <div className="qual-top">
                <RewardStatus status={t.status} />
                <RewardTiming reward={t} />
              </div>
              <RewardProgress progress={t.progress} status={t.status} />
              <KeyValue
                items={[
                  ["Qualify by", formatDate(t.qualificationDeadline)],
                  t.claimDeadline ? ["Claim by", formatDate(t.claimDeadline)] : null,
                ]}
              />
              <p className="qual-note">
                <Info size={16} aria-hidden /> Points aren't deducted when you claim.
              </p>
            </div>
          </Section>

          {t.summary ? (
            <Section title="About" id="about-h" className="detail-section">
              <p className="prose">{t.summary}</p>
            </Section>
          ) : null}

          <Section title="What's included" id="inc-h" className="detail-section">
            <ul className="inclusions">
              {t.inclusions.map((k) => {
                const I = INCLUSIONS[k];
                return (
                  <li key={k}>
                    <I.icon size={20} strokeWidth={1.6} aria-hidden />
                    {I.label}
                  </li>
                );
              })}
            </ul>
            {t.exclusions?.length ? (
              <div className="exclusions">
                <p>Not included</p>
                <ul>
                  {t.exclusions.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            ) : null}
          </Section>

          <Section title="Where you'll stay" id="stay-h" className="detail-section">
            <div className="stays">
              {t.accommodation.map((h, i) =>
                h.confirmed ? (
                  <div className="hotel" key={i}>
                    <div className="hotel-gallery">
                      {h.images.map((im) => <Img key={im} src={im} className="hotel-img" />)}
                    </div>
                    <p className="eyebrow">{h.city} · {h.nights} nights</p>
                    <h3>{h.name}</h3>
                    <p className="hotel-loc"><MapPin size={16} aria-hidden /> {h.location}</p>
                    <KeyValue items={[["Room", h.roomType], h.checkIn ? ["Check-in", h.checkIn] : null, h.checkOut ? ["Check-out", h.checkOut] : null]} />
                    <ul className="facilities">
                      {h.facilities.map((f) => <li key={f}>{f}</li>)}
                    </ul>
                    <a className="text-link with-icon" href={mapsUrl(h.mapQuery)} target="_blank" rel="noreferrer">
                      View hotel location <ExternalLink size={14} aria-hidden />
                    </a>
                  </div>
                ) : (
                  <div className="hotel is-tba" key={i}>
                    <BedDouble size={20} strokeWidth={1.6} aria-hidden />
                    <div>
                      <strong>{h.city}, {h.nights} {h.nights === 1 ? "night" : "nights"}</strong>
                      <span>Hotel to be announced</span>
                    </div>
                  </div>
                ),
              )}
            </div>
            <p className="caption">Images are illustrative</p>
          </Section>

          {t.itinerary?.length ? (
            <Section title="Itinerary" id="it-h" className="detail-section">
              <div className="itinerary">
                {t.itinerary.map((d) => (
                  <Disclosure key={d.day} defaultOpen={d.day === 1} title={<><span className="day-num tnum">Day {d.day}</span><span className="day-title">{d.title}</span></>}>
                    {d.image ? <Img src={d.image} className="day-img" ratio="16 / 9" /> : null}
                    <p>{d.activities}</p>
                    <KeyValue
                      items={[
                        ["Place", d.place],
                        d.meals?.length ? ["Meals", d.meals.join(", ")] : null,
                        d.stay ? ["Stay", d.stay] : null,
                        d.travel ? ["Travel", d.travel] : null,
                      ]}
                    />
                  </Disclosure>
                ))}
              </div>
            </Section>
          ) : (
            <Section title="Itinerary" id="it-h" className="detail-section">
              <p className="muted">Shared closer to departure</p>
            </Section>
          )}

          {t.activities?.length ? (
            <Section title="Activities" id="act-h" className="detail-section">
              <div className="photo-rail">
                {t.activities.map((a) => (
                  <figure key={a.name}>
                    <Img src={a.image} ratio="3 / 4" />
                    <figcaption>
                      {a.name}
                      <span>{a.included ? "Included" : "Optional"}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </Section>
          ) : null}

          {t.dining ? (
            <Section title="Food" id="food-h" className="detail-section">
              <p className="prose">{t.dining.summary}</p>
              <div className="photo-rail is-short">
                {t.dining.images.map((im) => <Img key={im} src={im} ratio="1 / 1" />)}
              </div>
              <p className="caption">{t.dining.dietary}</p>
            </Section>
          ) : null}

          <Section title="Location" id="dest-h" className="detail-section">
            <a className="map-link" href={mapsUrl(t.mapQuery)} target="_blank" rel="noreferrer">
              <MapPin size={20} strokeWidth={1.6} aria-hidden />
              <span>
                <strong>View on map</strong>
                <span>{t.cities.join(", ")}</span>
              </span>
              <ExternalLink size={16} aria-hidden />
            </a>
          </Section>

          {t.important?.length ? (
            <Section title="Good to know" id="imp-h" className="detail-section">
              <div className="disclosures">
                {t.important.map((x) => (
                  <Disclosure key={x.title} title={x.title}>
                    <p>{x.body}</p>
                  </Disclosure>
                ))}
              </div>
            </Section>
          ) : null}

          <Section title="Need help?" id="rm-h" className="detail-section">
            <RmCard rm={user.rm} />
          </Section>

        </TourStage>
      )}
    </Async>
  );
}
