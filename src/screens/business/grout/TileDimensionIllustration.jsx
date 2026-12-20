import React from 'react';
import { useT } from '../../../lib/i18n.js';
import { dimensionText } from '../../../lib/calculators/unitConversions.js';

// Four tiles in one axonometric view. Exaggerate depth and gaps so even a 1 mm
// joint remains visible. Callouts stay outside the drawing as the aspect changes.
export default function TileDimensionIllustration({ length, width, thickness, joint, unit, focus }) {
  const t = useT();
  const aspect = length > 0 && width > 0 ? Math.max(0.5, Math.min(2, length / width)) : 1;
  const w = 176 / (1 + aspect);
  const l = 176 - w;
  const gap = Math.max(3, Math.min(9, Number(joint) + 2));
  const depth = Math.max(6, Math.min(16, Number(thickness) + 2));
  const x0 = 170 + (w - l) / 2;
  const point = (x, y, z = 0) => `${x0 + x - y},${30 + (x + y) * 0.55 + z}`;
  const side = (x, y, a, b) => [point(x,y), point(a,b), point(a,b,depth), point(x,y,depth)].join(' ');
  const fields = [
    ['width', 'Width', width, 70, 21, point(0, w / 4)],
    ['length', 'Length', length, 270, 21, point(l / 4, 0)],
    ['joint', 'Joint', joint, 70, 145, point(l / 2, w)],
    ['thickness', 'Thickness', thickness, 270, 145, point(l, w / 3, depth / 2)],
  ];
  const text = n => n > 0 ? `${dimensionText(n, unit, n < 100 ? 5 : 2)} ${unit}` : '—';
  return <figure className="gr-plan">
    <svg viewBox="0 0 340 174" role="img" aria-label={fields.map(([, label, n]) => `${t(label)} ${text(n)}`).join(', ')}>
      <polygon className="gr-face" points={side(0,w,l,w)} />
      <polygon className="gr-face is-shade" points={side(l,0,l,w)} />
      <polygon fill="var(--brand)" points={`${point(0,0)} ${point(l,0)} ${point(l,w)} ${point(0,w)}`} />
      {[0,1].flatMap(i => [0,1].map(j => {
        const x = i * (l + gap) / 2, y = j * (w + gap) / 2;
        const a = x + (l - gap) / 2, b = y + (w - gap) / 2;
        return <polygon key={`${i}-${j}`} className="gr-slab" points={`${point(x,y)} ${point(a,y)} ${point(a,b)} ${point(x,b)}`} />;
      }))}
      {fields.map(([key,label,n,x,y,target]) => {
        const right = x > 170;
        const elbow = right ? 264 : 76;
        const lineY = y < 100 ? 52 : 118;
        return <g key={key} className={focus === key ? 'is-focus' : undefined} textAnchor={right ? 'start' : 'end'}>
          <path d={`M${x} ${lineY}H${elbow}L${target}`} />
          <text x={x} y={y}>{t(label)}</text>
          <text x={x} y={y + 17} className="tnum">{text(n)}</text>
        </g>;
      })}
    </svg>
  </figure>;
}
