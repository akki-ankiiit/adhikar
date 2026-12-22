import React, { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { useApi } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, Disclosure, Field, Segmented, Skeleton } from "../../components/ui.jsx";
import { BED_OPTIONS, SQFT_TO_SQM, TILE_SIZES, estimateBags, isValidArea } from "../../lib/calc.js";
import { formatNumber } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { CalcShell } from "./CalcHero.jsx";
import { CalcField, DimensionUnit, MeasurementSlider } from "./calc/CalcKit.jsx";
import './grout/calculator.css';
import { dimensionText } from "../../lib/calculators/unitConversions.js";

const fmtArea = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
const brandOf = p => p.brand || (/^bondure\b/i.test(p.name) ? 'Bondure' : 'Kamdhenu');
const weights = p => (p.packSizes || []).filter(s => /^\d+(\.\d+)?\s*kg$/i.test(s)).map(parseFloat).filter(n => n > 0 && Number.isFinite(n));
const fresh = (product = null) => ({ product, area: "", unit: "sqft", tile: "600x600", bed: 4, dimensionUnit: "mm", wastage: 0 });

export default function Calculator({ query = {}, catalogue }) {
  const t = useT();
  const { back } = useRouter();
  const state = useApi(() => api.products(), [], { enabled: !catalogue });
  const [step, setStep] = useState("size");
  const [f, setF] = useState(() => fresh(query.product || null));
  const [touched, setTouched] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    document.querySelector(".app-scroll")?.scrollTo({ top: 0 });
  }, [step]);

  return (
    <Async
      state={catalogue ? { data: catalogue } : state}
      skeleton={
        <div className="screen rd ck">
          <header className="calc-hero"><Skeleton h={96} r={16} className="on-hero" /></header>
        </div>
      }
    >
      {(products) => {
        const usable = products.filter(p => !p.groutConfig && Number.isFinite(p.coverage?.kgPerSqmPerMm) && p.coverage.kgPerSqmPerMm > 0 && weights(p).length && (brandOf(p) !== 'Bondure' || p.coverage.verified));
        const product = usable.find((p) => p.id === f.product) || null;
        const brand = product ? brandOf(product) : f.brand || 'Kamdhenu';
        const brands = [...new Set(['Kamdhenu','Bondure', ...usable.map(brandOf)])];
        const choices = usable.filter(p => brandOf(p) === brand);
        const at = product ? step : "size";
        const bags = product ? weights(product) : [];
        const bagKg = bags.includes(f.bagKg) ? f.bagKg : bags[0];
        const areaOk = isValidArea(f.area);
        const est = product ? estimateBags({ area: f.exactArea ?? f.area, unit: f.unit, bedMm: f.bed, wastagePct: f.wastage, kgPerSqmPerMm: product.coverage.kgPerSqmPerMm, bagKg }) : null;
        const changeUnit = unit => {
          if (unit === f.unit || !areaOk) return set('unit')(unit);
          const value = f.exactArea ?? Number(f.area);
          const exactArea = unit === 'sqm' ? value * SQFT_TO_SQM : value / SQFT_TO_SQM;
          setF({...f, unit, exactArea, area: String(Number(exactArea.toFixed(5)) || exactArea)});
        };
        const areaError = touched && !areaOk ? (Number(f.area) > 0 ? t("That's too large") : t("Enter an area")) : null;
        const sizes = TILE_SIZES.map((size) => ({ ...size, label: size.value.split("x").map((mm) => dimensionText(mm, f.dimensionUnit, 2)).join(" × ") }));
        const tile = `${sizes.find((x) => x.value === f.tile).label} ${f.dimensionUnit}`;
        const bedLabel = (mm) => dimensionText(mm, f.dimensionUnit, 4);
        const bed = `${bedLabel(f.bed)} ${f.dimensionUnit}`;
        const unitLabel = f.unit === "sqft" ? t("sq ft") : t("sq m");

        const goBack = () => {
          if (at === "result") setStep("size");
          else back('/calculator');
        };
        const startOver = () => {
          setF(fresh());
          setTouched(false);
          setStep("size");
        };
        const calculate = (event) => {
          event.preventDefault();
          setTouched(true);
          if (areaOk && product) setStep("result");
        };

        return (
          <CalcShell
            sheet={!catalogue}
            className="gr-page ck"
            hero={!catalogue && {
              title: t("Tile adhesive"),
              onBack: goBack,
              headline: at === "result" ? t("Your estimate") : t("Enter the job size"),
              hint: at === "result" ? undefined : t("Estimate bags for fixing tiles"),
            }}
          >
              {at === "result" ? (
                <div className="gr-total" aria-live="polite">
                  <h2>{t(product.name)}</h2>
                  <p className="ck-answer-count tnum">
                    <strong>{formatNumber(est.bags)}</strong>
                    <span>{est.bags === 1 ? t("bag") : t("bags")}</span>
                  </p>
                  <p className="tnum">{t('{kg} kg each · {total} kg in total', {kg:bagKg,total:fmtArea(est.bags * bagKg)})}</p>
                </div>
              ) : null}
              {at === "size" ? (
                <form onSubmit={calculate}>
                  <div className="gr-pick">
                    <Field as="select" label={t('Brand')} value={brand} onChange={e => setF({...f,brand:e.target.value,product:null,bagKg:null})}>
                      {brands.map(b => <option key={b}>{b}</option>)}
                    </Field>
                    {choices.length ? <Field as="select" label={t('Product')} value={product?.id ?? ''} onChange={e => setF({...f,product:e.target.value,bagKg:null})}>
                      <option value="" disabled>{t('Choose a product')}</option>
                      {choices.map(p => <option key={p.id} value={p.id}>{t(p.name)} · {t(p.short)}</option>)}
                    </Field> : <p role="status">{t('No approved adhesive coverage or bag sizes are available for this brand yet.')}</p>}
                  </div>
                  <CalcField label={t("Area")} id="ck-area">
                    <div className="ck-area">
                      <Field
                        label={t("Area")}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0"
                        value={f.area}
                        maxLength={9}
                        error={areaError}
                        onChange={e => setF({...f, area:e.target.value, exactArea:null})}
                        onBlur={() => f.area && setTouched(true)}
                      />
                      <Segmented label={t("Unit")} value={f.unit} onChange={changeUnit} options={[{ value: "sqft", label: t("sq ft") }, { value: "sqm", label: t("sq m") }]} />
                    </div>
                  </CalcField>
                  <section className="gr-measure">
                    <div className="calc-size">
                    <Field as="select" label={t('Tile size')} value={f.tile} onChange={e => setF({...f,tile:e.target.value,bed:sizes.find(s => s.value === e.target.value).bed})}>
                      {sizes.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </Field>
                    <DimensionUnit value={f.dimensionUnit} onChange={set("dimensionUnit")} />
                    </div>
                    <div className="measure-group">
                      <MeasurementSlider label="Adhesive bed" unit={f.dimensionUnit} display={bedLabel(f.bed)}
                        value={BED_OPTIONS.indexOf(f.bed)} max={BED_OPTIONS.length - 1} onChange={i => set('bed')(BED_OPTIONS[i])} />
                      <MeasurementSlider label="Wastage" unit="%" value={f.wastage} max={15} onChange={set('wastage')} />
                    </div>
                  </section>
                  {bags.length > 1 && <CalcField label={t('Pack size')} id="adh-pack">
                    <Segmented label={t('Pack size')} value={bagKg} onChange={set('bagKg')} options={bags.map(value => ({value,label:`${value} kg`}))} />
                  </CalcField>}
                  <Button block type="submit" disabled={!product}>{t("Calculate bags")}</Button>
                </form>
              ) : null}

              {at === "result" ? (
                <>
                  <dl className="ck-rows">
                    {!product.coverage.verified && <div><dt>{t('Provisional estimate. Confirm the coverage rate before ordering.')}</dt></div>}
                    <div><dt>{t("Area")}</dt><dd className="tnum">{fmtArea(Number(f.area))} {unitLabel}</dd></div>
                    <div><dt>{t("Wastage")}</dt><dd className="tnum">{f.wastage}%</dd></div>
                    <div><dt>{t("Material")}</dt><dd className="tnum">≈ {formatNumber(est.kg)} kg</dd></div>
                  </dl>
                  <Disclosure title={t("Details")}>
                    <dl className="ck-rows is-quiet">
                      <div><dt>{t("Tile size")}</dt><dd className="tnum">{tile}</dd></div>
                      <div><dt>{t("Adhesive bed")}</dt><dd className="tnum">{bed}</dd></div>
                      <div>
                        <dt>{t("Rate")}</dt>
                        <dd className="tnum">{product.coverage.kgPerSqmPerMm} kg/m²/mm{product.coverage.verified ? "" : ` · ${t("placeholder")}`}</dd>
                      </div>
                    </dl>
                  </Disclosure>
                  <div className="calc-buttons">
                  <Button variant="secondary" onClick={() => setStep("size")}>{t("Edit")}</Button>
                  <Button onClick={startOver}>{t("New calculation")}</Button>
                  </div>
                </>
              ) : null}
          </CalcShell>
        );
      }}
    </Async>
  );
}
