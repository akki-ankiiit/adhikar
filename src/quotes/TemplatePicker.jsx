import React from "react";
import { Check } from "lucide-react";
import { TEMPLATES } from "./templates.js";

const ink = "#c9ced6";
const Lines = ({ x = 8, y, w = 44, n = 3, gap = 4 }) =>
  Array.from({ length: n }, (_, i) => (
    <rect key={i} x={x} y={y + i * gap} width={i === n - 1 ? w * 0.6 : w} height="1.6" rx=".8" fill={ink} />
  ));
const Rows = ({ y, n = 3, head, line = ink }) => (
  <>
    {head}
    {Array.from({ length: n }, (_, i) => (
      <rect key={i} x="8" y={y + 7 + i * 6} width="44" height="1.4" fill={line} />
    ))}
  </>
);

// Small drawings of each page so the choice is about layout, not a name.
const THUMBS = {
  Modern: (a) => (
    <>
      <rect x="8" y="6" width="44" height="2.4" fill={a} />
      <rect x="8" y="12" width="24" height="3.4" rx="1" fill="#2a3340" />
      <Lines y="18" w="24" n={2} />
      <rect x="8" y="30" width="44" height="5" rx="1" fill="#eef0f3" />
      <Rows y="35" n={3} />
      <rect x="26" y="64" width="26" height="7" rx="2" fill={a} />
    </>
  ),
  Corporate: () => (
    <>
      <rect x="6" y="6" width="48" height="16" rx="1" fill="#14263d" />
      <rect x="10" y="10" width="22" height="3" fill="#fff" />
      <rect x="10" y="16" width="14" height="1.6" fill="#8fa0b6" />
      <rect x="8" y="28" width="44" height="5" fill="#14263d" />
      <Rows y="33" n={3} />
      <rect x="26" y="64" width="26" height="7" fill="#14263d" />
    </>
  ),
  Bold: (a) => (
    <>
      <rect x="6" y="6" width="48" height="19" rx="4" fill={a} />
      <rect x="10" y="11" width="24" height="3.4" fill="#fff" />
      <rect x="10" y="17" width="14" height="1.6" fill="#fff" opacity=".7" />
      <rect x="8" y="30" width="30" height="5" fill="#2a3340" />
      <rect x="8" y="40" width="44" height="1.4" fill={a} />
      <Rows y="40" n={3} />
      <rect x="8" y="64" width="44" height="7" rx="1" fill={a} />
    </>
  ),
  Elegant: (a) => (
    <>
      <rect x="18" y="8" width="24" height="3.6" rx="1" fill="#2a3340" />
      <rect x="22" y="14" width="16" height="1.6" fill={ink} />
      <rect x="8" y="21" width="44" height=".8" fill={a} />
      <rect x="23" y="27" width="14" height="1.6" fill={a} />
      <Lines y="33" w="44" n={2} />
      <rect x="8" y="44" width="44" height=".8" fill={a} />
      <Rows y="44" n={2} />
      <rect x="8" y="62" width="44" height=".8" fill={a} />
      <rect x="30" y="65" width="22" height="3.6" fill="#2a3340" />
      <rect x="8" y="72" width="44" height=".8" fill={a} />
    </>
  ),
  Classic: () => (
    <>
      <rect x="7" y="6" width="46" height="16" fill="none" stroke="#333" strokeWidth="1.4" />
      <rect x="9" y="8" width="42" height="12" fill="none" stroke="#333" strokeWidth=".5" />
      <rect x="19" y="12" width="22" height="3" fill="#333" />
      <rect x="8" y="28" width="44" height="26" fill="none" stroke="#777" strokeWidth=".7" />
      <rect x="8" y="28" width="44" height="5" fill="#ece9e2" stroke="#777" strokeWidth=".7" />
      <path d="M8 40H52M8 47H52M24 28V54M36 28V54" stroke="#999" strokeWidth=".5" />
      <rect x="28" y="62" width="24" height="9" fill="none" stroke="#333" strokeWidth="1" />
    </>
  ),
  Marble: (a) => (
    <>
      <rect x="6" y="6" width="48" height="17" rx="4" fill="#eeeeea" />
      <rect x="6" y="6" width="3" height="17" rx="1.5" fill={a} />
      <rect x="13" y="11" width="22" height="3" fill="#2a3340" />
      <rect x="13" y="17" width="14" height="1.6" fill={ink} />
      <rect x="8" y="29" width="44" height="6" rx="2.5" fill="#f1f1ed" />
      <rect x="8" y="37" width="44" height="6" rx="2.5" fill="#f1f1ed" />
      <rect x="8" y="45" width="44" height="6" rx="2.5" fill="#f1f1ed" />
      <rect x="22" y="62" width="30" height="9" rx="3" fill={a} opacity=".2" />
    </>
  ),
  Compact: (a) => (
    <>
      <rect x="8" y="6" width="22" height="2.8" fill="#2a3340" />
      <rect x="8" y="11" width="44" height="1" fill={a} />
      <path
        d="M8 18H52V60H8ZM8 24H52M8 30H52M8 36H52M8 42H52M8 48H52M8 54H52M22 18V60M34 18V60M44 18V60"
        fill="none"
        stroke="#c4c9d0"
        strokeWidth=".6"
      />
      <rect x="8" y="18" width="44" height="6" fill="#eef0f3" />
      <rect x="30" y="65" width="22" height="5" fill="#eef0f3" />
      <rect x="30" y="65" width="22" height="1" fill={a} />
    </>
  ),
  Minimal: () => (
    <>
      <rect x="8" y="8" width="24" height="3" fill="#000" />
      <rect x="8" y="14" width="16" height="1.4" fill="#888" />
      <rect x="8" y="20" width="44" height=".8" fill="#000" />
      <rect x="8" y="30" width="44" height=".8" fill="#000" />
      <rect x="8" y="35" width="44" height=".8" fill="#000" />
      <Rows y="35" n={3} line="#ddd" />
      <rect x="28" y="62" width="24" height=".8" fill="#000" />
      <rect x="28" y="68" width="24" height=".8" fill="#000" />
    </>
  ),
};

export function TemplatePicker({ value, accent, onChange }) {
  const move = (e, i) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (i + step + TEMPLATES.length) % TEMPLATES.length;
    onChange(TEMPLATES[next].id);
    e.currentTarget.parentElement.children[next].focus();
  };
  return (
    <div className="q-templates" role="radiogroup" aria-label="Template">
      {TEMPLATES.map((t, i) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className="q-template"
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => move(e, i)}
          >
            <svg viewBox="0 0 60 78" aria-hidden="true">
              <rect width="60" height="78" fill="#fff" />
              {THUMBS[t.id](accent || "#f34312")}
            </svg>
            <strong>
              {t.id}
              {on && <Check size={16} strokeWidth={1.75} aria-hidden />}
            </strong>
            <small>{t.note}</small>
          </button>
        );
      })}
    </div>
  );
}
