import React from "react";
import { CalendarDays, Clock, Plane } from "lucide-react";
import { formatDateRange } from "../lib/format.js";
import { useT } from "../lib/i18n.js";

export default function TourPass({ tour, homeCity }) {
  const t = useT();
  const dates = tour.travelStart && tour.travelEnd
    ? formatDateRange(tour.travelStart, tour.travelEnd)
    : t("To be announced");
  return (
    <section className="trip-ticket" aria-label={t("Your trip")}>
      <div className="trip-route">
        <strong>{t(homeCity || "Your city")}</strong>
        <span aria-hidden><Plane size={20} strokeWidth={1.75} /></span>
        <strong>{t(tour.cities[0] || tour.destination)}</strong>
      </div>
      <div className="trip-dates tnum">
        <span><CalendarDays size={16} strokeWidth={1.75} aria-hidden />{dates}</span>
        <span><Clock size={16} strokeWidth={1.75} aria-hidden />{t(tour.duration)}</span>
      </div>
    </section>
  );
}
