import React from "react";
import { Trash2 } from "lucide-react";
import { Disclosure, Field, IconButton, Segmented } from "../../../components/ui.jsx";
import { packNoun } from "../../../lib/calculators/groutProducts.js";
import { formatDecimal, formatNumber } from "../../../lib/format.js";
import { savedDateLabel } from "../../../lib/estimates.js";
import { useT } from "../../../lib/i18n.js";
import { dimensionText } from "../../../lib/calculators/unitConversions.js";


const unitLabel = (t, u) => (u === "sqft" ? t("sq ft") : t("sq m"));
const num = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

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
        placeholder={t('Enter area')}
        value={area}
        error={error}
        onChange={(e) => onArea(e.target.value)}
        onBlur={onBlur}
        ref={inputRef}
      />
      <Segmented label={t("Area unit")} value={unit} onChange={onUnit} options={[{ value: "sqft", label: t("sq ft") }, { value: "sqm", label: t("sq m") }]} />
    </div>
  );
}

export function TileDimensionInputs({ values, unit, errors, onChange, onFocus, onBlur }) {
  const t = useT();
  const field = (key, name, label) => (
    <Field
      label={t(label)}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0"
      suffix={unit}
      value={values[name]}
      error={errors[key]}
      onChange={(e) => onChange(name, e.target.value)}
      onFocus={() => onFocus(key)}
      onBlur={() => onBlur(key, name)}
    />
  );
  return (
    <div className="gr-dim-row">
      {field("length", "tileLength", "Tile length")}
      {field("width", "tileWidth", "Tile width")}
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
export function ResultSummary({ estimate: result }) {
  const t = useT();
  const noun = t(packNoun(result, result.packsRequired));
  const sentence = t("You need approximately {count} {noun}, {kg} kilograms each, {total} kilograms in total.", { count: result.packsRequired, noun, kg: num(result.packWeightKg), total: num(result.purchaseQuantityKg) });
  return (
    <div className="rd-sum gr-sum">
      <p className="sr-only" role="status">{sentence}</p>
      <div className="gr-sum-vis" aria-hidden="true">
        <p className="rd-sum-label">{t("You need approximately")}</p>
        <p className="gr-sum-count tnum">
          <strong>{formatNumber(result.packsRequired)}</strong>
          <span>{noun}</span>
        </p>
        <p className="rd-sum-sub tnum">{t("{kg} kg each · {total} kg in total", { kg: num(result.packWeightKg), total: num(result.purchaseQuantityKg) })}</p>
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

export function ResultBreakdown({ estimate: r }) {
  const t = useT();
  const unit = r.dimensionUnit ?? 'mm';
  const dim = mm => dimensionText(mm, unit);
  const used = Math.min(1, r.requiredKg / r.purchaseQuantityKg);
  const needed = `${formatDecimal(r.requiredKg, 2)} kg`;
  return (
    <>
      <section className="gr-card">
        <h2 className="gr-card-title">{t('Your project')}</h2>
        <dl className="gr-facts">
          <Row k={t('Area')} v={`${num(r.area)} ${unitLabel(t, r.areaUnit)}`} />
          <Row k={t('Tile')} v={`${dim(r.tileLengthMm)} × ${dim(r.tileWidthMm)} ${unit}`} />
          <Row k={t('Joint width')} v={`${dim(r.jointWidthMm)} ${unit}`} />
          <Row k={t('Wastage')} v={`${r.wastagePercent}%`} />
        </dl>
      </section>
      <section className="gr-card">
        <h2 className="gr-card-title">{t('Quantity')}</h2>
        <div className="gr-qty tnum">
          <p><span>{t('Material needed')}</span><strong>{needed}</strong></p>
          <p><span>{t('You buy')}</span><strong>{num(r.purchaseQuantityKg)} kg</strong></p>
        </div>
        <div className="gr-meter" role="img" aria-label={t('{needed} of {bought} kg used', {needed: formatDecimal(r.requiredKg, 2), bought: num(r.purchaseQuantityKg)})}>
          <span style={{ width: `${used * 100}%` }} />
        </div>
        <p className="gr-hint tnum">{t('{kg} kg left over', {kg: formatDecimal(r.estimatedSurplusKg, 2)})}</p>
        {r.manual && <p className="gr-hint tnum">{t('Estimated at {density} kg/L', {density: r.densityKgPerM3 / 1000})}</p>}
      </section>
    </>
  );
}

export function ResultDetails({ estimate: result }) {
  const t = useT();
  const u = result.areaUnit;
  const cover = (sqm, sqft) => `${formatDecimal(u === 'sqft' ? sqft : sqm, 2)} ${unitLabel(t, u)}`;
  const unit = result.dimensionUnit ?? 'mm';
  return (
    <Disclosure title={t("Calculation details")}>
      <dl className="gr-tech">
        <Row k={t('Tile thickness')} v={`${dimensionText(result.tileThicknessMm, unit)} ${unit}`} />
        <Row k={t('Coverage per pack')} v={cover(result.theoreticalCoverageSqM, result.theoreticalCoverageSqFt)} />
        <Row k={t('After wastage')} v={cover(result.adjustedCoverageSqM, result.adjustedCoverageSqFt)} />
        <Row k={t('Without wastage')} v={`${formatDecimal(result.theoreticalRequiredKg, 2)} kg`} />
        <Row k={t("Grout used")} v={`${formatDecimal(result.consumptionKgPerSqM, 3)} kg/m² · ${formatDecimal(result.consumptionKgPerSqFt, 3)} kg/${t('sq ft')}`} />
        <Row k={t("Joint length per pack")} v={`${formatDecimal(result.theoreticalCoverageRunningMetres, 2)} m · ${formatDecimal(result.theoreticalCoverageRunningFeet, 2)} ft`} />
        <Row k={t("Density factor")} v={`${num(result.densityKgPerM3)} kg/m³`} />
        <Row k={t("Formula")} v={result.formulaVersion} />
        {result.technicalDataSource && <Row k={t('Product data')} v={result.technicalDataSource} />}
      </dl>
      <p>{t('Coverage is approximate. Actual use depends on tile dimensions, joint width and depth, site conditions, wastage and technique. Sufficient thin-set may reduce grout use.')}</p>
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
