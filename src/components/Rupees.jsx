import React from "react";
import { formatNumber } from "../lib/format.js";
import { useT } from "../lib/i18n.js";

/** Rupee amount with the sign set smaller than the digits so the two read as one figure */
export function Rupees({ value }) {
  const t = useT();
  return (
    <span className="money">
      <span className="money-sign" aria-hidden="true">₹</span>
      <span className="sr-only">{t("Rupees")} </span>
      {formatNumber(value)}
    </span>
  );
}
