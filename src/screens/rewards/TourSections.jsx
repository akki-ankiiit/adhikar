import React, { useRef, useState } from "react";
import { BedDouble, ChevronLeft, ChevronRight, Clock, MapPin, Plane, Star, Utensils, X } from "lucide-react";
import { Button, IconButton, Img, Row, Sheet, cx } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";

export const mapsUrl = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

/** Shared by the gift and project detail screens. */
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

export function Gallery({ images, name, children }) {
  const t = useT();
  const dialog = useRef(null);
  const strip = useRef(null);
  const viewer = useRef(null);
  const [at, setAt] = useState(0);
  const label = t("{name} photos", { name: t(name) });
  const onScroll = ({ currentTarget: el }) => {
    if (el.clientWidth) setAt(Math.max(0, Math.min(images.length - 1, Math.round(el.scrollLeft / el.clientWidth))));
  };
  const move = (i) => { viewer.current.scrollLeft = i * viewer.current.clientWidth; };
  const open = (i) => {
    dialog.current.showModal();
    move(i);
  };
  const restore = () => { strip.current.scrollLeft = at * strip.current.clientWidth; };
  const count = <span className="tnum">{at + 1} / {images.length}</span>;
  return (
    <div className="trip-gallery">
      <div className="trip-slides" ref={strip} onScroll={onScroll} role="group" aria-label={label}>
        {images.map((src, i) => (
          <button key={src + i} onClick={() => open(i)} aria-label={`${label} ${i + 1} / ${images.length}`} aria-haspopup="dialog">
            <Img src={src} eager={!children && i === 0} />
          </button>
        ))}
      </div>
      {images.length > 1 && <span className="trip-count" aria-hidden>{count}</span>}
      {children}
      <dialog ref={dialog} className="trip-viewer" aria-label={label} onClose={restore}
        onKeyDown={(event) => {
          if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
          event.preventDefault();
          move(at + (event.key === "ArrowRight" ? 1 : -1));
        }}>
        <header><strong>{t(name)}</strong><IconButton icon={X} label="Close" onClick={() => dialog.current.close()} /></header>
        <div ref={viewer} className="trip-slides" onScroll={onScroll}>
          {images.map((src, i) => <Img key={src + i} src={src} alt={`${t(name)} ${i + 1}`} />)}
        </div>
        {images.length > 1 && <footer>
          <IconButton icon={ChevronLeft} label="Previous photo" disabled={at === 0} onClick={() => move(at - 1)} />
          {count}
          <IconButton icon={ChevronRight} label="Next photo" disabled={at === images.length - 1} onClick={() => move(at + 1)} />
        </footer>}
      </dialog>
    </div>
  );
}

function Facts({ entries }) {
  const t = useT();
  return (
    <dl className="trip-facts tnum">
      {entries.map(([label, value]) => value && <div key={label}><dt>{t(label)}</dt><dd>{t(value)}</dd></div>)}
    </dl>
  );
}

export function HotelStay({ hotel: h }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const stay = t(h.nights === 1 ? "{city}, {n} night" : "{city}, {n} nights", { city: t(h.city), n: h.nights });
  if (!h.confirmed) return <Row icon={BedDouble} title={stay} subtitle="Hotel to be announced" />;
  return (
    <article className="trip-stay">
      <Gallery images={h.images} name={h.name}>
        <div className="trip-hotel-name">
          <h3>{t(h.name)}</h3>
          {h.rating && <span className="tnum" aria-label={t("Rated {n} out of 5", { n: h.rating })}>
            <Star size={16} strokeWidth={1.75} fill="currentColor" aria-hidden />{h.rating}
          </span>}
        </div>
      </Gallery>
      <div className="trip-stay-info">
        <div><strong className="tnum">{stay}</strong>{h.roomType && <p>{t(h.roomType)}</p>}</div>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Details</Button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={h.name}>
        <div className="trip-detail-content">
          <p>{t(h.location)}</p>
          <Facts entries={[["Room", h.roomType], ["Check-in", h.checkIn], ["Check-out", h.checkOut], ["Room size", h.roomSize], ["Meals", h.meals]]} />
          <strong>{t("Amenities")}</strong>
          <ul className="trip-facilities">{h.facilities.map((f) => <li key={f}>{t(f)}</li>)}</ul>
          <MapLink query={h.mapQuery} />
        </div>
      </Sheet>
    </article>
  );
}

export function Itinerary({ days }) {
  const t = useT();
  const [day, setDay] = useState(null);
  return (
    <>
      <ol className="trip-days">
        {days.map((d) => (
          <li key={d.day}>
            <Row leading={<span className="trip-day-number tnum">{d.day}</span>}
              title={d.title} subtitle={d.activities} onClick={() => setDay(d)} />
          </li>
        ))}
      </ol>
      <Sheet open={!!day} onClose={() => setDay(null)} title={day && `${t("Day {n}", { n: day.day })} · ${t(day.place)}`}>
        {day && <div className="trip-detail-content">
          {day.image && <Img src={day.image} ratio="16 / 9" />}
          <strong>{t(day.title)}</strong>
          <p>{t(day.activities)}</p>
          {day.travel && <p><Plane size={16} strokeWidth={1.75} aria-hidden />{t(day.travel)}</p>}
          {day.meals?.length > 0 && <p><Utensils size={16} strokeWidth={1.75} aria-hidden />{day.meals.map((m) => t(m)).join(", ")}</p>}
          {day.stay && <p><BedDouble size={16} strokeWidth={1.75} aria-hidden />{t(day.stay)}</p>}
        </div>}
      </Sheet>
    </>
  );
}

export function ActivityRail({ items, covered }) {
  const t = useT();
  const [selected, setSelected] = useState(null);
  return (
    <>
      <ul className="trip-rail" aria-label={t("Activities")}>
        {items.map((item) => (
          <li key={item.name}>
            <button className="trip-experience" onClick={() => setSelected(item)} aria-haspopup="dialog">
              <Img src={item.image} ratio="4 / 3" />
              <strong>{t(item.name)}</strong>
              <span className="trip-caption tnum">{t(item.duration)} · {t(item.included || covered ? "Included" : "Optional")}</span>
            </button>
          </li>
        ))}
      </ul>
      <Sheet open={!!selected} title={selected?.name} onClose={() => setSelected(null)}>
        {selected && <div className="trip-detail-content">
          <Img src={selected.image} ratio="4 / 3" />
          <p className="tnum"><Clock size={16} strokeWidth={1.75} aria-hidden />{t(selected.duration)} · {t(selected.included || covered ? "Included" : "Optional")}</p>
          <p>{t(selected.description)}</p>
        </div>}
      </Sheet>
    </>
  );
}

export function FoodBlock({ dining }) {
  const t = useT();
  return (
    <>
      <Facts entries={dining.meals.map((meal) => [meal.label, meal.count])} />
      <h3 className="trip-dishes-heading">{t("Dishes to try")}</h3>
      <ul className="trip-rail trip-food-rail">
        {dining.dishes.map((dish) => (
          <li key={dish.name}>
            <Img src={dish.image} ratio="1 / 1" />
            <strong><span className={cx("td-diet", dish.veg ? "is-veg" : "is-nonveg")} role="img" aria-label={t(dish.veg ? "Vegetarian" : "Non-vegetarian")} />{t(dish.name)}</strong>
          </li>
        ))}
      </ul>
      {dining.dietary && <p>{t(dining.dietary)}</p>}
    </>
  );
}

function MapLink({ query }) {
  const t = useT();
  return (
    <a className="btn btn-secondary btn-sm btn-block" href={mapsUrl(query)} target="_blank" rel="noreferrer">
      <MapPin size={20} strokeWidth={1.75} aria-hidden />{t("Open in Maps")}
    </a>
  );
}

export function LocationBlock({ tour }) {
  const t = useT();
  const loc = tour.location;
  return (
    <div className="trip-detail-content">
      <strong>{[...tour.cities, tour.country].map((place) => t(place)).join(", ")}</strong>
      {loc && <Facts entries={[["Nearest airport", loc.airport], ["Flight time", loc.flightTime], ["Time zone", loc.timezone], ["Currency", loc.currency], ["Best season", loc.season]]} />}
      <MapLink query={tour.mapQuery} />
    </div>
  );
}
