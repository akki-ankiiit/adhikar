import React from "react";
import { Check } from "lucide-react";
import { TEMPLATES } from "./templates.js";

const ink = "#c9ced6";
const dark = "#2a3340";
// Thumbnails are drawn on a 120 x 156 page. Helpers keep each template to its layout cues.
const Bar = ({ x, y, w, h = 2.4, fill = ink, r = 1 }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
);
const Text = ({ x, y, w, n = 2, fill = ink, gap = 4.4, h = 2 }) =>
  Array.from({ length: n }, (_, i) => (
    <Bar
      key={i}
      x={x}
      y={y + i * gap}
      w={i === n - 1 && n > 1 ? w * 0.6 : w}
      h={h}
      fill={fill}
    />
  ));
const Table = ({
  y,
  rows = 5,
  x = 12,
  w = 96,
  rowH = 9,
  head,
  headText = "#fff",
  line = "#e3e6ea",
  fill,
  cell = ink,
  gridLines,
}) => (
  <>
    {head && <rect x={x} y={y} width={w} height={rowH} fill={head} />}
    {head && (
      <Bar x={x + 4} y={y + rowH / 2 - 1} w={w * 0.3} h={2} fill={headText} />
    )}
    {head && (
      <Bar x={x + w - 20} y={y + rowH / 2 - 1} w={16} h={2} fill={headText} />
    )}
    {Array.from({ length: rows }, (_, i) => {
      const top = y + rowH * (i + 1);
      return (
        <g key={i}>
          {fill && (
            <rect
              x={x}
              y={top + 1}
              width={w}
              height={rowH - 2}
              rx="3"
              fill={fill}
            />
          )}
          {!fill && (
            <rect
              x={x}
              y={top + rowH - 0.5}
              width={w}
              height=".6"
              fill={line}
            />
          )}
          <Bar
            x={x + 4}
            y={top + 2.4}
            w={w * (0.34 + ((i * 7) % 3) * 0.08)}
            h={2}
            fill={cell}
          />
          <Bar x={x + 4} y={top + 5.6} w={w * 0.2} h={1.4} fill={line} />
          <Bar x={x + w - 20} y={top + rowH / 2 - 1} w={16} h={2} fill={cell} />
        </g>
      );
    })}
    {gridLines && (
      <path
        d={`M${x} ${y}H${x + w}V${y + rowH * (rows + 1)}H${x}ZM${x} ${y + rowH}H${x + w}${Array.from({ length: rows }, (_, i) => `M${x} ${y + rowH * (i + 2)}H${x + w}`).join("")}M${x + w * 0.5} ${y}V${y + rowH * (rows + 1)}M${x + w * 0.72} ${y}V${y + rowH * (rows + 1)}`}
        fill="none"
        stroke="#9aa1ab"
        strokeWidth=".5"
      />
    )}
  </>
);
const Parties = ({ y, x = 12, fill, stroke, accent, top }) => (
  <>
    {[0, 1].map((i) => (
      <g key={i}>
        {(fill || stroke) && (
          <rect
            x={x + i * 49}
            y={y}
            width="47"
            height="19"
            rx="2.5"
            fill={fill || "none"}
            stroke={stroke}
            strokeWidth=".6"
          />
        )}
        {top && (
          <rect x={x + i * 49} y={y} width="47" height="1.6" fill={accent} />
        )}
        <Bar
          x={x + 3 + i * 49}
          y={y + 3.5}
          w="12"
          h="1.6"
          fill={accent || ink}
        />
        <Bar x={x + 3 + i * 49} y={y + 8} w="26" h="2.6" fill={dark} />
        <Text x={x + 3 + i * 49} y={y + 13} w="34" n={2} gap={3.4} h="1.6" />
      </g>
    ))}
  </>
);
const Meta = ({ y, x = 12, w = 96, fill, align = "right", accent }) => {
  const x0 =
    align === "right" ? x + w - 52 : align === "center" ? x + w / 2 - 26 : x;
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          {fill && (
            <rect
              x={x0 + i * 18}
              y={y}
              width="16"
              height="9"
              rx="1.6"
              fill={fill}
            />
          )}
          <Bar x={x0 + 2 + i * 18} y={y + 2} w="8" h="1.3" fill={ink} />
          <Bar
            x={x0 + 2 + i * 18}
            y={y + 5}
            w="11"
            h="2"
            fill={accent || dark}
          />
        </g>
      ))}
    </>
  );
};
const Total = ({
  y,
  fill,
  color = dark,
  x = 58,
  w = 50,
  r = 2,
  stroke,
  h = 10,
}) => (
  <>
    <Text x={x} y={y - 15} w={w} n={3} gap={4.4} h="1.6" />
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={r}
      fill={fill || "none"}
      stroke={stroke}
      strokeWidth={stroke ? 0.7 : 0}
    />
    <Bar
      x={x + 4}
      y={y + h / 2 - 1.2}
      w="14"
      h="2.4"
      fill={fill ? "#fff" : color}
      opacity={fill ? 0.85 : 1}
    />
    <Bar
      x={x + w - 18}
      y={y + h / 2 - 1.8}
      w="14"
      h="3.6"
      fill={fill ? "#fff" : color}
    />
  </>
);
const Sign = ({ y }) => (
  <>
    <rect x="12" y={y} width="30" height=".6" fill={dark} />
    <Bar x="12" y={y + 3} w="22" h="1.6" />
    <rect x="78" y={y} width="30" height=".6" fill={dark} />
    <Bar x="82" y={y + 3} w="22" h="1.6" />
  </>
);
const Title = ({ x, y, w = 36, h = 4.6, fill = dark }) => (
  <Bar x={x} y={y} w={w} h={h} fill={fill} r={1.2} />
);

// Small drawings of each page so the choice is about layout, not a name.
const THUMBS = {
  Modern: (a) => (
    <>
      <rect x="12" y="10" width="96" height="3.4" fill={a} />
      <Title x="12" y="18" w="40" />
      <Text x="12" y="26" w="36" n={2} />
      <Bar x="12" y="38" w="34" h="5" fill={a} r="1.4" />
      <Meta y="36" fill="#eef0f3" />
      <Parties y="52" accent={a} />
      <Table y="76" rows={4} head="#eef0f3" headText="#aab1bb" />
      <Total y="128" fill={a} />
      <Sign y="148" />
    </>
  ),
  Corporate: () => (
    <>
      <rect x="8" y="8" width="104" height="26" rx="2" fill="#14263d" />
      <rect x="8" y="31" width="104" height="3" fill="#e8663d" />
      <Title x="15" y="14" w="42" fill="#fff" />
      <Text x="15" y="23" w="34" n={2} fill="#8fa0b6" gap={3.6} h="1.6" />
      <Bar x="12" y="42" w="38" h="5" fill="#14263d" r="1" />
      <Meta y="40" fill="#eef0f3" />
      <Parties y="54" fill="#f1f3f6" accent="#14263d" />
      <Table y="78" rows={4} head="#14263d" />
      <Total y="128" fill="#14263d" r={1.5} />
      <Sign y="148" />
    </>
  ),
  Bold: (a) => (
    <>
      <rect x="8" y="8" width="104" height="30" rx="7" fill={a} />
      <Title x="16" y="15" w="44" h="5.4" fill="#fff" />
      <Text x="16" y="25" w="32" n={2} fill="#fff" gap={3.6} h="1.6" />
      <Title x="12" y="46" w="66" h="9" />
      <Meta y="60" align="left" />
      <Parties y="74" accent={a} />
      <Table y="98" rows={3} head={null} line={a} />
      <rect x="12" y="98" width="96" height="1.2" fill={a} />
      <Total y="132" fill={a} r={2} h={13} />
      <Sign y="152" />
    </>
  ),
  Elegant: (a) => (
    <>
      <Title x="34" y="11" w="52" h="5" />
      <Bar x="42" y="19" w="36" h="1.6" />
      <rect x="12" y="27" width="96" height=".7" fill={a} />
      <rect
        x="57"
        y="24.5"
        width="5"
        height="5"
        fill={a}
        transform="rotate(45 59.5 27)"
      />
      <Bar x="46" y="38" w="28" h="2.4" fill={a} />
      <Meta y="45" align="center" />
      <Parties y="60" accent={a} />
      <rect x="12" y="84" width="96" height=".7" fill={a} />
      <Table y="86" rows={4} head={null} line="#e8e2d8" />
      <rect x="12" y="130" width="96" height=".7" fill={a} />
      <Bar x="12" y="135" w="20" h="2" />
      <Bar x="72" y="134" w="36" h="4.6" fill={dark} />
      <rect x="12" y="143" width="96" height=".7" fill={a} />
    </>
  ),
  Classic: () => (
    <>
      <rect
        x="9"
        y="9"
        width="102"
        height="26"
        fill="none"
        stroke="#333"
        strokeWidth="1.6"
      />
      <rect
        x="12"
        y="12"
        width="96"
        height="20"
        fill="none"
        stroke="#333"
        strokeWidth=".5"
      />
      <Title x="34" y="16" w="52" h="5" fill="#333" />
      <Bar x="44" y="25" w="32" h="1.6" fill="#777" />
      <rect x="40" y="42" width="40" height=".7" fill="#333" />
      <Bar x="46" y="38" w="28" h="2.2" fill="#333" />
      <Meta y="48" align="center" />
      <Parties y="62" stroke="#333" />
      <rect x="12" y="86" width="96" height="9" fill="#ece9e2" />
      <Table y="86" rows={4} head={null} gridLines />
      <rect
        x="64"
        y="134"
        width="44"
        height="12"
        fill="none"
        stroke="#333"
        strokeWidth=".9"
      />
      <Bar x="68" y="139" w="14" h="2.4" fill="#333" />
      <Bar x="90" y="138.6" w="14" h="3.2" fill="#333" />
    </>
  ),
  Marble: (a) => (
    <>
      <rect
        x="8"
        y="8"
        width="104"
        height="28"
        rx="7"
        fill="#ececE6"
        stroke="#dcdcd5"
        strokeWidth=".6"
      />
      <path
        d="M20 8C40 20 60 14 80 36M60 8C75 20 95 14 112 28"
        stroke="#fff"
        strokeWidth="1.4"
        fill="none"
        opacity=".8"
      />
      <rect x="8" y="8" width="5" height="28" rx="2.5" fill={a} />
      <Title x="20" y="16" w="40" />
      <Text x="20" y="25" w="30" n={2} gap={3.6} h="1.6" />
      <Meta y="42" fill="#f3f3ef" />
      <Parties y="56" fill="#fff" stroke="#e1e1da" accent={a} />
      <Table y="80" rows={4} head={null} fill="#f3f3ef" />
      <rect
        x="58"
        y="128"
        width="50"
        height="13"
        rx="5"
        fill={a}
        opacity=".16"
      />
      <Bar x="92" y="133" w="12" h="3.4" fill={a} />
      <Sign y="150" />
    </>
  ),
  Compact: (a) => (
    <>
      <Title x="12" y="10" w="30" h="3.6" />
      <Text x="12" y="17" w="26" n={1} gap={3} h="1.6" />
      <rect x="12" y="22" width="96" height="1.4" fill={a} />
      <Bar x="12" y="27" w="26" h="2.6" fill={a} />
      <Meta y="26" w="96" />
      <Parties y="40" stroke="#d0d4da" accent={a} />
      <Table
        y="64"
        rows={10}
        rowH={6}
        head="#eef0f3"
        headText="#aab1bb"
        gridLines
      />
      <rect x="62" y="136" width="46" height="9" fill="#eef0f3" />
      <rect x="62" y="136" width="46" height="1.4" fill={a} />
      <Bar x="92" y="139.4" w="12" h="2.6" fill={dark} />
    </>
  ),
  Minimal: () => (
    <>
      <Title x="12" y="12" w="36" h="4" fill="#000" />
      <Bar x="12" y="20" w="24" h="1.4" fill="#888" />
      <rect x="12" y="28" width="96" height=".7" fill="#000" />
      <Bar x="12" y="36" w="26" h="2.6" fill="#000" />
      <Meta y="34" accent="#000" />
      <Parties y="52" accent="#666" />
      <rect x="12" y="78" width="96" height=".7" fill="#000" />
      <Table y="78" rows={4} head={null} line="#ddd" cell="#999" />
      <rect x="60" y="128" width="48" height=".7" fill="#000" />
      <Bar x="64" y="132" w="14" h="2.4" fill="#000" />
      <Bar x="90" y="131.6" w="14" h="3.2" fill="#000" />
      <rect x="60" y="140" width="48" height=".7" fill="#000" />
    </>
  ),
  Studio: (a) => (
    <>
      <Title x="12" y="10" w="30" h="3.6" fill="#000" />
      <Text x="12" y="17" w="24" n={1} gap={3} h="1.6" />
      <rect x="12" y="23" width="96" height="2.2" fill="#000" />
      <Title x="12" y="32" w="76" h="12" fill="#000" />
      <Meta y="50" align="left" accent="#000" />
      <rect x="12" y="66" width="46" height=".7" fill="#000" />
      <rect x="62" y="66" width="46" height=".7" fill="#000" />
      <Parties y="66" accent={a} />
      <rect x="12" y="90" width="96" height="1.4" fill="#000" />
      <Table y="90" rows={3} head={null} line="#e4e4e4" />
      <rect x="58" y="128" width="50" height="2" fill="#000" />
      <Bar x="58" y="136" w="14" h="2.4" fill="#000" />
      <Bar x="82" y="134" w="26" h="7" fill={a} />
    </>
  ),
  Sidebar: (a) => (
    <>
      <rect x="0" y="0" width="4" height="156" fill={a} />
      <Title x="16" y="12" w="40" />
      <Text x="16" y="20" w="34" n={2} />
      <rect x="16" y="32" width="92" height=".6" fill="#dfe3e8" />
      <Bar x="16" y="40" w="34" h="5" fill={a} r="1.4" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={58 + i * 18} y="38" width="1.6" height="9" fill={a} />
          <Bar x={61.5 + i * 18} y="39.6" w="8" h="1.3" />
          <Bar x={61.5 + i * 18} y="42.6" w="11" h="2" fill={dark} />
        </g>
      ))}
      <Parties y="54" x="16" fill="#f1f3f6" accent={a} />
      <rect x="16" y="78" width="92" height="1.6" fill={a} />
      <Table y="78" x="16" w="92" rows={4} head={null} />
      <rect x="58" y="128" width="50" height="11" rx="2" fill="#f1f3f6" />
      <rect x="58" y="128" width="2.6" height="11" fill={a} />
      <Bar x="92" y="132" w="12" h="3.2" fill={a} />
      <Sign y="150" />
    </>
  ),
  Ribbon: (a) => (
    <>
      <Title x="12" y="10" w="40" />
      <Text x="12" y="18" w="34" n={2} />
      <rect x="12" y="34" width="62" height="14" rx="7" fill={a} />
      <Bar x="20" y="39" w="34" h="3.4" fill="#fff" />
      <Meta y="54" align="left" />
      <rect
        x="12"
        y="68"
        width="47"
        height="19"
        rx="2.5"
        fill="none"
        stroke="#e1e4e8"
        strokeWidth=".6"
      />
      <rect
        x="61"
        y="68"
        width="47"
        height="19"
        rx="2.5"
        fill="none"
        stroke="#e1e4e8"
        strokeWidth=".6"
      />
      <rect x="12" y="68" width="47" height="2.4" fill={a} />
      <rect x="61" y="68" width="47" height="2.4" fill={a} />
      <Text x="16" y="75" w="30" n={2} gap={4.4} />
      <Text x="65" y="75" w="30" n={2} gap={4.4} />
      <rect x="12" y="94" width="96" height="8" rx="3" fill={a} />
      <Table y="94" rows={3} head={null} />
      <rect x="40" y="128" width="68" height="13" rx="6.5" fill={a} />
      <Bar x="48" y="133" w="14" h="2.4" fill="#fff" opacity=".85" />
      <Bar x="86" y="132.4" w="16" h="3.6" fill="#fff" />
    </>
  ),
  Luxe: () => (
    <>
      <rect x="8" y="8" width="104" height="30" rx="1.5" fill="#141414" />
      <rect x="8" y="35" width="104" height="3" fill="#c8a35a" />
      <Title x="16" y="15" w="44" h="5" fill="#c8a35a" />
      <Text x="16" y="25" w="32" n={2} fill="#7e7662" gap={3.6} h="1.6" />
      <Bar x="42" y="45" w="36" h="2.6" fill="#141414" />
      <Meta y="52" align="center" accent="#9a7b35" />
      <Parties y="68" fill="#faf7f0" stroke="#e9e1cf" accent="#9a7b35" />
      <Table y="92" rows={3} head="#141414" headText="#c8a35a" line="#e9e1cf" />
      <rect x="58" y="130" width="50" height="12" rx="1.5" fill="#141414" />
      <rect x="58" y="140" width="50" height="2" fill="#c8a35a" />
      <Bar x="62" y="134" w="14" h="2.4" fill="#7e7662" />
      <Bar x="90" y="133.4" w="14" h="3.6" fill="#c8a35a" />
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
            <svg viewBox="0 0 120 156" aria-hidden="true">
              <rect width="120" height="156" fill="#fff" />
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
