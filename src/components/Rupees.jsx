import React from "react";
import { formatNumber } from "../lib/format.js";

/** Rupee amount with the sign set smaller than the digits so the two read as one figure */
export function Rupees({ value }) {
  return (
    <span className="money">
      <span className="money-sign" aria-hidden="true">₹</span>
      <span className="sr-only">Rupees </span>
      {formatNumber(value)}
    </span>
  );
}
