import React from "react";
import { Check, Layers, Trash2 } from "lucide-react";
import { Disclosure, Field, IconButton, Img, Segmented, cx } from "../../../components/ui.jsx";
import { packNoun } from "../../../lib/calculators/groutProducts.js";
import { parseDecimal } from "../../../lib/calculators/groutValidation.js";
import { formatDecimal, formatNumber } from "../../../lib/format.js";
import { savedDateLabel } from "../../../lib/estimates.js";
import { useT } from "../../../lib/i18n.js";


const unitLabel = (t, u) => (u === "sqft" ? t("sq ft") : t("sq m"));
const num = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
const decimalOnly = (v) => v.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");

const CATEGORY_SHORT = { cementitious: "Cementitious", epoxy: "Epoxy", other: "Grout" };

/** Step 1. A product without approved data is shown but can't be picked. */
export function GroutProductSelector({ products, value, onChange }) {
  const t = useT();
  return (
    <div className="rd-list" role="radiogroup" aria-label={t("Grout")}>
      {products.map((p) => {
        const ready = p.packSizesKg.length > 0 && p.densityKgPerM3 > 0;
        const on = value === p.id;
        const sub = !ready ? t("Coming soon") : [t(CATEGORY_SHORT[p.category]), ...p.packSizesKg.map((k) => `${k} kg`)].join(" · ");
        return (
          <button key={p.id} type="button" role="radio" aria-checked={on} disabled={!ready} className={cx("rd-opt", on && "is-selected", !ready && "is-off")} onClick={() => onChange(p.id)}>
            {p.image ? <Img src={p.image} className="cl-thumb" /> : <span className="cl-thumb gr-thumb-icon"><Layers size={20} strokeWidth={1.75} aria-hidden /></span>}
            <span className="rd-opt-body">
              <strong>{t(p.name)}</strong>
              <span>{sub}</span>
            </span>
            <span className="rd-radio" aria-hidden="true">{on ? <Check size={14} strokeWidth={3} /> : null}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Area plus unit on one line. The field's label is for screen readers; the group heading says it on screen. */
export function AreaInput({ area, unit, onArea, onUnit, error, onBlur, inputRef }) {
  const t = useT();
  return (
    <div className="cl-area gr-area-row">
      <Field
        label={t("Total surface area")}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={area}
        maxLength={10}
        error={error}
        onChange={(e) => onArea(decimalOnly(e.target.value))}
        onBlur={onBlur}
        ref={inputRef}
      />
      <Segmented label={t("Area unit")} value={unit} onChange={onUnit} options={[{ value: "sqft", label: t("sq ft") }, { value: "sqm", label: t("sq m") }]} />
    </div>
  );
}

/** Length x width on one line, then thickness and joint. All in millimetres, which the fields say themselves. */
export function TileDimensionInputs({ values, errors, onChange, onFocus, onBlur, refs }) {
  const t = useT();
  const field = (key, name, label) => (
    <Field
      label={t(label)}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0"
      suffix="mm"
      maxLength={8}
      value={values[name]}
      error={errors[key]}
      onChange={(e) => onChange(name, decimalOnly(e.target.value))}
      onFocus={() => onFocus(key)}
      onBlur={() => onBlur(key, name)}
      ref={refs?.[key]}
    />
  );
  return (
    <div className="gr-dims">
      <div className="gr-dim-row is-pair">
        {field("length", "tileLength", "Length")}
        <span className="gr-times" aria-hidden="true">×</span>
        {field("width", "tileWidth", "Width")}
      </div>
      <div className="gr-dim-row">
        {field("thickness", "tileThickness", "Thickness")}
        {field("joint", "jointWidth", "Joint")}
      </div>
    </div>
  );
}

export function PackSizeSelector({ product, value, onChange, error }) {
  const t = useT();
  return (
    <>
      <Segmented label={t("Pack size")} value={value} onChange={onChange} options={product.packSizesKg.map((k) => ({ value: k, label: `${k} kg` }))} />
      {error ? <p className="field-msg is-error gr-err" role="alert">{t(error)}</p> : null}
    </>
  );
}

/** The answer, inside the header. The visible figure is decorative; screen readers get one sentence. */
export function ResultSummary({ product, input, result }) {
  const t = useT();
  const noun = t(packNoun(product, result.packsRequired));
  const sentence = t("You need approximately {count} {noun}, {kg} kilograms each, {total} kilograms in total.", { count: result.packsRequired, noun, kg: num(input.packWeightKg), total: num(result.purchaseQuantityKg) });
  return (
    <div className="rd-sum gr-sum">
      <p className="sr-only" role="status">{sentence}</p>
      <div className="gr-sum-vis" aria-hidden="true">
        <p className="rd-sum-label">{t("You need")}</p>
        <p className="gr-sum-count tnum">
          <strong>{formatNumber(result.packsRequired)}</strong>
          <span>{noun}</span>
        </p>
        <p className="rd-sum-sub tnum">{t("{kg} kg each · {total} kg in total", { kg: num(input.packWeightKg), total: num(result.purchaseQuantityKg) })}</p>
      </div>
    </div>
  );
}

const Row = ({ k, v }) => (
  <div>
    <dt>{k}</dt>
    <dd className="tnum">{v}</dd>
  </div>
);

/** Four rows are enough to buy by. Everything else lives under Details. */
export function ResultRows({ product, input, result }) {
  const t = useT();
  return (
    <dl className="gr-rows">
      <Row k={t("Area")} v={`${num(input.area)} ${unitLabel(t, input.areaUnit)}`} />
      <Row k={t("Material needed")} v={`${formatDecimal(result.requiredKg, 2)} kg`} />
      <Row k={t("Extra left over")} v={`${formatDecimal(result.estimatedSurplusKg, 2)} kg`} />
    </dl>
  );
}

export function ResultDetails({ product, input, result }) {
  const t = useT();
  const u = input.areaUnit;
  const cover = (sqm, sqft) => `${formatDecimal(u === "sqft" ? sqft : sqm, 2)} ${unitLabel(t, u)}`;
  return (
    <Disclosure title={t("Details")}>
      <dl className="gr-tech">
        <Row k={t("Coverage per pack")} v={cover(result.theoreticalCoverageSqM, result.theoreticalCoverageSqFt)} />
        <Row k={t("Grout used")} v={t("{kg} kg per sq m", { kg: formatDecimal(result.consumptionKgPerSqM, 3) })} />
        <Row k={t("Joint length per pack")} v={`${formatDecimal(result.theoreticalCoverageRunningMetres, 2)} m`} />
        <Row k={t("Density factor")} v={`${formatNumber(input.densityKgPerM3)} kg/m³`} />
        <Row k={t("Formula")} v={product.formulaVersion} />
        {product.verificationStatus === "provisional" ? <Row k={t("Product data")} v={t("Placeholder")} /> : null}
      </dl>
    </Disclosure>
  );
}

export function SavedEstimateCard({ estimate, available, onOpen, onDelete }) {
  const t = useT();
  const noun = t(packNoun({ category: estimate.category, packagingLabel: estimate.packagingLabel }, estimate.packsRequired));
  return (
    <div className="gr-saved">
      <button type="button" className="gr-saved-main" onClick={onOpen} disabled={!available} aria-label={t("Open estimate for {name}", { name: t(estimate.productName) })}>
        <span className="gr-saved-title">{t(estimate.productName)}</span>
        <span className="gr-saved-sub tnum">{estimate.packsRequired} {noun} · {num(estimate.area)} {unitLabel(t, estimate.areaUnit)} · {savedDateLabel(estimate)}</span>
      </button>
      <IconButton icon={Trash2} label={t("Delete saved estimate")} onClick={onDelete} />
    </div>
  );
}
