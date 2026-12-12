import React from "react";
import { Plane } from "lucide-react";
import BoardingPass from "./kokonutui/boarding-pass.tsx";
import { formatDate, formatDateRange, formatTime } from "../lib/format.js";
import { useT } from "../lib/i18n.js";

// Airport codes for the pass. Illustrative: the tour data has no flight numbers or airports yet.
const CODES = { Phuket: "HKT", Bangkok: "BKK", Candolim: "GOI", Panaji: "GOI", Kochi: "COK", Alleppey: "COK", Paris: "CDG", Dubai: "DXB", Ubud: "DPS", Raipur: "RPR" };
const code = (city) => CODES[city] || String(city || "").slice(0, 3).toUpperCase();

/**
 * The tour's trip details as a boarding pass: where from and to, when it leaves and returns,
 * how long it is. Dates come from the tour. Tours without dates show "To be announced".
 */
export default function TourPass({ tour, traveller, homeCity }) {
  const t = useT();
  const dated = Boolean(tour.travelStart && tour.travelEnd);
  const nights = Number(String(tour.duration).match(/(\d+)\s*nights?/i)?.[1]) || 0;
  const days = Number(String(tour.duration).match(/(\d+)\s*days?/i)?.[1]) || nights + 1;
  const place = tour.cities[0];
  const short = (iso) => (iso ? formatDate(iso, { short: true }) : "–");

  const flight = {
    airline: t(tour.name),
    number: t(tour.country),
    from: { code: homeCity ? code(homeCity) : "HOME", city: homeCity ? t(homeCity) : t("Your city"), time: dated ? formatTime(tour.travelStart) : "" },
    to: { code: code(place), city: t(place), time: "" },
    date: dated ? formatDateRange(tour.travelStart, tour.travelEnd) : t("To be announced"),
    gate: short(tour.travelStart),
    boards: short(tour.travelEnd),
    seat: String(days),
    group: String(nights),
    passenger: traveller,
    status: dated ? "on-time" : "boarding",
    statusLabel: dated ? t("Dates set") : t("Dates soon"),
    labels: { gate: t("Leaves"), boards: t("Returns"), seat: t("Days"), group: t("Nights"), passenger: t("Traveller") },
    footnote: dated ? t("Flight times are shared after approval") : t("Dates are shared closer to departure"),
    icon: <Plane aria-hidden className="size-3.5 -rotate-45" />,
  };
  return <BoardingPass flight={flight} className="mx-auto" />;
}
