import React, { useRef, useState } from "react";
import {
  BedDouble,
  Car,
  Clock,
  Coffee,
  Compass,
  Dumbbell,
  ExternalLink,
  Banknote,
  Languages,
  Leaf,
  MapPin,
  Navigation,
  PlaneLanding,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Timer,
  Umbrella,
  Utensils,
  UtensilsCrossed,
  Waves,
  Wifi,
  Check,
  Sunrise,
  Soup,
} from "lucide-react";
import { Img, cx } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";

export const mapsUrl = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

/** One card per section: a round icon, the title, and a one-line hint */
export function TdSection({ icon: Icon, title, hint, id, children, className }) {
  return (
    <section className={cx("detail-section td-section", className)} aria-labelledby={id}>
      <header className="td-head">
        {Icon ? <span className="td-head-icon" aria-hidden><Icon size={20} strokeWidth={1.75} /></span> : null}
        <div>
          <h2 id={id}>{title}</h2>
          {hint ? <p>{hint}</p> : null}
        </div>
      </header>
      {children}
    </section>
  );
}

const FACILITY_ICON = [
  [/pool/i, Waves],
  [/beach|sea|river|skyline|view|deck/i, Umbrella],
  [/spa/i, Sparkles],
  [/wi-?fi/i, Wifi],
  [/air con|ac\b/i, Snowflake],
  [/pickup|transfer/i, Car],
  [/breakfast|meals|café|cafe|chef/i, Coffee],
  [/fitness|gym/i, Dumbbell],
  [/cruise|sunset/i, Sunrise],
];
const iconFor = (label) => (FACILITY_ICON.find(([re]) => re.test(label)) || [null, Check])[1];

function Stars({ n }) {
  return (
    <span className="td-stars" aria-hidden>
      {Array.from({ length: n }, (_, i) => <Star key={i} size={13} strokeWidth={0} fill="currentColor" />)}
    </span>
  );
}

/** Swipeable photos with a counter, so a hotel reads as a place and not a thumbnail */
function Gallery({ images, name }) {
  const t = useT();
  const ref = useRef(null);
  const [at, setAt] = useState(0);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setAt(Math.round(el.scrollLeft / (el.firstElementChild?.getBoundingClientRect().width + 8 || 1)));
  };
  return (
    <div className="td-gallery">
      <div className="td-gallery-track" ref={ref} onScroll={onScroll} role="group" aria-label={t("{name} photos", { name: t(name) })}>
        {images.map((im, i) => <Img key={im + i} src={im} className="td-gallery-img" ratio="16 / 10" alt={`${t(name)} ${i + 1}`} eager={i === 0} />)}
      </div>
      {images.length > 1 ? <span className="td-gallery-count tnum" aria-hidden>{Math.min(at + 1, images.length)} / {images.length}</span> : null}
    </div>
  );
}

export function HotelCard({ hotel: h }) {
  const t = useT();
  const stats = [
    h.roomType ? { k: "Room", v: h.roomType, wide: true } : null,
    h.checkIn ? { k: "Check-in", v: h.checkIn } : null,
    h.checkOut ? { k: "Check-out", v: h.checkOut } : null,
    h.roomSize ? { k: "Room size", v: h.roomSize } : null,
    h.meals ? { k: "Meals", v: h.meals } : null,
  ].filter(Boolean);
  return (
    <article className="td-hotel">
      <Gallery images={h.images} name={h.name} />
      <div className="td-hotel-body">
        <p className="td-eyebrow">{t("{city} · {n} nights", { city: t(h.city), n: h.nights })}</p>
        <div className="td-hotel-title">
          <h3>{t(h.name)}</h3>
          {h.rating ? (
            <span className="td-rating tnum" aria-label={t("Rated {n} out of 5", { n: h.rating })}>
              <Star size={13} strokeWidth={0} fill="currentColor" aria-hidden /> {h.rating}
            </span>
          ) : null}
        </div>
        <p className="td-hotel-sub">
          {h.stars ? <Stars n={h.stars} /> : null}
          {h.reviews ? <span className="tnum">{t("{n} reviews", { n: h.reviews.toLocaleString("en-IN") })}</span> : null}
        </p>
        <p className="td-hotel-loc"><MapPin size={16} aria-hidden /> {t(h.location)}</p>
        {h.distance ? <p className="td-hotel-near"><Navigation size={14} aria-hidden /> {t(h.distance)}</p> : null}
        {h.about ? <p className="td-hotel-about">{t(h.about)}</p> : null}
        <dl className="td-hotel-stats">
          {stats.map((s) => (
            <div key={s.k} className={cx(s.wide && "is-wide")}>
              <dt>{t(s.k)}</dt>
              <dd>{t(s.v)}</dd>
            </div>
          ))}
        </dl>
        <h4 className="td-sub">{t("Amenities")}</h4>
        <ul className="td-amenities">
          {h.facilities.map((f) => {
            const I = iconFor(f);
            return <li key={f}><I size={18} strokeWidth={1.75} aria-hidden /> <span>{t(f)}</span></li>;
          })}
        </ul>
        <a className="td-btn" href={mapsUrl(h.mapQuery)} target="_blank" rel="noreferrer">
          <MapPin size={18} strokeWidth={1.75} aria-hidden /> {t("View hotel location")} <ExternalLink size={14} aria-hidden />
        </a>
      </div>
    </article>
  );
}

export function PendingHotel({ hotel: h }) {
  const t = useT();
  return (
    <div className="td-hotel is-tba">
      <span className="td-tba-icon"><BedDouble size={20} strokeWidth={1.75} aria-hidden /></span>
      <div>
        <strong>{t(h.nights === 1 ? "{city}, {n} night" : "{city}, {n} nights", { city: t(h.city), n: h.nights })}</strong>
        <span>{t("Hotel to be announced")}</span>
      </div>
    </div>
  );
}

export function ActivityRail({ items }) {
  const t = useT();
  return (
    <ul className="td-acts" aria-label={t("Activities")}>
      {items.map((a) => (
        <li className="td-act" key={a.name}>
          <div className="td-act-media">
            <Img src={a.image} ratio="4 / 3" />
            <span className={cx("td-act-tag", a.included ? "is-in" : "is-opt")}>{t(a.included ? "Included" : "Optional")}</span>
          </div>
          <div className="td-act-body">
            <h3>{t(a.name)}</h3>
            {a.duration ? <p className="td-act-time"><Clock size={14} aria-hidden /> {t(a.duration)}</p> : null}
            {a.description ? <p className="td-act-text">{t(a.description)}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

const MEAL_ICON = [
  [/breakfast/i, Coffee],
  [/lunch/i, UtensilsCrossed],
  [/dinner/i, Soup],
];

export function FoodBlock({ dining }) {
  const t = useT();
  return (
    <>
      <p className="td-lead">{t(dining.summary)}</p>
      {dining.meals?.length ? (
        <ul className="td-meals">
          {dining.meals.map((m) => {
            const I = (MEAL_ICON.find(([re]) => re.test(m.label)) || [null, Utensils])[1];
            return (
              <li key={m.label}>
                <span className="td-meal-icon" aria-hidden><I size={18} strokeWidth={1.75} /></span>
                <span className="td-meal-text">
                  <strong>{t(m.label)}</strong>
                  <span>{t(m.where)}</span>
                </span>
                <span className="td-meal-count">{t(m.count)}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
      {dining.dishes?.length ? (
        <>
          <h4 className="td-sub">{t("Dishes to try")}</h4>
          <ul className="td-dishes">
            {dining.dishes.map((d) => (
              <li className="td-dish" key={d.name}>
                <Img src={d.image} ratio="1 / 1" />
                <div>
                  <h3>
                    <span className={cx("td-diet", d.veg ? "is-veg" : "is-nonveg")} role="img" aria-label={t(d.veg ? "Vegetarian" : "Non-vegetarian")} />
                    {t(d.name)}
                  </h3>
                  <p>{t(d.note)}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {dining.dietary ? <p className="td-note"><Leaf size={16} aria-hidden /> {t(dining.dietary)}</p> : null}
    </>
  );
}

export function LocationBlock({ tour }) {
  const t = useT();
  const loc = tour.location;
  const stays = (tour.accommodation || []).filter((h) => h.confirmed && h.images?.length);
  const facts = loc
    ? [
        ["Nearest airport", loc.airport],
        ["Flight time", loc.flightTime],
        ["Time zone", loc.timezone],
        ["Currency", loc.currency],
        ["Best season", loc.season],
      ]
    : [];
  const places = loc?.areas?.length ? loc.areas : tour.cities.map((c) => ({ name: c }));
  return (
    <>
      <p className="td-loc-title">
        {tour.cities.map((c) => t(c)).join(" · ")}
        <span>{t(tour.country)}</span>
      </p>

      {stays.length ? (
        <ul className="td-loc-stays">
          {stays.map((h) => (
            <li key={h.name}>
              <Img src={h.images[0]} ratio="1 / 1" className="td-loc-thumb" alt={t(h.name)} />
              <span className="td-loc-stay-text">
                <strong>{t(h.name)}</strong>
                <span>{t("{city} · {n} nights", { city: t(h.city), n: h.nights })}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="td-loc-places">
          {places.map((p) => (
            <li key={p.name}>
              <MapPin size={16} strokeWidth={1.75} aria-hidden />
              <span>{t(p.name)}</span>
            </li>
          ))}
        </ul>
      )}

      {facts.length ? (
        <dl className="td-loc-facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{t(k)}</dt>
              <dd>{t(v)}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <a className="td-link td-loc-link" href={mapsUrl(tour.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${t("Open in Maps")}: ${tour.cities.map((c) => t(c)).join(", ")}`}>
        {t("Open in Maps")} <ExternalLink size={14} aria-hidden />
      </a>
    </>
  );
}
