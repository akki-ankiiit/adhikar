import React from "react";
import { Check } from "lucide-react";
import { Field, Img, cx } from "../../../components/ui.jsx";
import ProductViewer from "../../../components/ProductViewer.jsx";
import { PRODUCT_MODELS, img } from "../../../data/media.js";
import { useT } from "../../../lib/i18n.js";

/**
 * Shared pieces for both calculators (tile adhesive and grout), so they look and
 * behave the same: big pack photos to choose from, the chosen bag in 3D, and one
 * label style for every input.
 */

/** Step 1. Two columns of pack photos. Name and one short line, nothing else. */
export function ProductGrid({ products, value, onChange, sub, label }) {
  const t = useT();
  return (
    <div className="ck-grid" role="radiogroup" aria-label={label}>
      {products.map((p) => {
        const on = value === p.id;
        const off = p.disabled;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={off}
            className={cx("ck-tile", on && "is-selected", off && "is-off")}
            onClick={() => onChange(p.id)}
          >
            <span className="ck-tile-img">
              <Img src={p.image} />
            </span>
            <span className="ck-tile-name">{t(p.name)}</span>
            {sub ? <span className="ck-tile-sub">{sub(p)}</span> : null}
            <span className="ck-tile-check" aria-hidden="true">
              <Check size={14} strokeWidth={3} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The chosen product at the top of steps 2 and 3. A 3D bag that turns on its own
 * (drag to spin) when a model exists, otherwise the pack photo.
 * `modelKey` is the catalogue id used to look up the model.
 */
export function ProductStage({ product, modelKey, compact, onChange }) {
  const t = useT();
  const model = PRODUCT_MODELS[modelKey ?? product.id];
  return (
    <div className={cx("ck-stage", compact && "is-compact")}>
      <div className="ck-stage-art">
        {model ? (
          <ProductViewer model={`/assets/products3d/${model}.glb`} fallback={img(product.image)} label={t(product.name)} hold />
        ) : (
          <Img src={product.image} className="ck-stage-flat" eager />
        )}
      </div>
      {onChange ? (
        <div className="ck-stage-row">
          <p className="ck-stage-name">{t(product.name)}</p>
          <button type="button" className="ck-change" onClick={onChange} aria-label={t("{name} selected. Change product", { name: t(product.name) })}>
            {t("Change")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** A label over one control. Every input on the measurement step uses this. */
export function CalcField({ label, children, id }) {
  return (
    <div className="ck-field" role="group" aria-labelledby={id}>
      <p className="ck-label" id={id}>{label}</p>
      {children}
    </div>
  );
}

export function DimensionUnit({ value, onChange }) {
  const t = useT();
  return <Field as="select" label={t('Unit')} aria-label={t('Dimension unit')} value={value} onChange={e => onChange(e.target.value)}>
    <option value="mm">mm</option><option value="in">{t('Inches')}</option><option value="ft">ft</option>
  </Field>;
}

// The slider uses the calculator's original units. Only direct entry
// uses the displayed unit, so rounded inch/foot labels never feed back into mm.
export function MeasurementSlider({ label, value, unit, display = value, min = 0, max, step = 1, onChange, onType, onFocus, onBlur, error }) {
  const t = useT();
  const id = React.useId();
  const current = Number.isFinite(value) ? value : min;
  const name = t(label);
  const formatted = `${display}${unit === '%' ? '' : ' '}${unit}`;
  return (
    <div className="measure-slider" role="group" aria-labelledby={id} onFocus={onFocus}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) onBlur?.(); }}>
      <div className="measure-caption">
        <span id={id}>{name}</span>
        {onType ? <span className="measure-value tnum">
          <input type="text" inputMode="decimal" autoComplete="off" aria-labelledby={id} value={display}
            aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : undefined}
            onFocus={e => e.target.select()} onChange={e => onType(e.target.value)} />
          {unit}
        </span> : <span className="tnum">{formatted}</span>}
      </div>
      <input className="measure-range" type="range" aria-labelledby={id} aria-valuetext={formatted} min={min} max={max} step={step}
        value={current} style={{ '--fill': `${max > min ? ((current - min) / (max - min)) * 100 : 0}%` }}
        onChange={e => onChange(e.target.valueAsNumber)} />
      {error && <p id={`${id}-error`} role="alert" className="field-msg is-error">{error}</p>}
    </div>
  );
}
