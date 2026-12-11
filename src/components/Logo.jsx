import React from "react";

/** Flat mark: a gable roof over a foundation line, in the brand orange */
export function LogoMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <rect width="48" height="48" rx="12" fill="var(--brand)" />
      <path d="M12 32 24 15l12 17" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.5 25.5h13" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M11 37h26" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 40 }) {
  return (
    <span className="logo" aria-label="Adhikar">
      <LogoMark size={size} />
      <span className="logo-word" style={{ fontSize: size * 0.55 }}>Adhikar</span>
    </span>
  );
}
