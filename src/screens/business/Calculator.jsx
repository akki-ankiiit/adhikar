import React, { useEffect, useState } from "react";
import { ArrowLeft, Check, Info } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, Field, IconButton, Img, Segmented, Skeleton, StickyBar, TextLink, cx } from "../../components/ui.jsx";
import { BED_OPTIONS, TILE_SIZES, WASTAGE_OPTIONS, estimateBags, isValidArea } from "../../lib/calc.js";
import { formatNumber } from "../../lib/format.js";

const STEPS = [
  ["product", "Product"],
  ["size", "Measurements"],
  ["result", "Bags"],
];

const fmtArea = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

function CalcHero({ step, onBack, children }) {
  const at = STEPS.findIndex(([k]) => k === step);
  return (
    <section className={cx("rd-hero", `is-${step}`)}>
      <header className="rd-bar">
        <IconButton icon={ArrowLeft} label="Back" onClick={onBack} />
        <h1>Calculator</h1>
        <ol className="rd-dots" aria-label={`Step ${at + 1} of ${STEPS.length}: ${STEPS[at][1]}`}>
          {STEPS.map(([k, label], i) => (
            <li key={k} className={cx(i === at && "is-current", i < at && "is-done")} aria-current={i === at ? "step" : undefined}>
              <span className="sr-only">{label}</span>
            </li>
          ))}
        </ol>
      </header>
      {children}
    </section>
  );
}

function Chips({ label, options, value, onChange }) {
  return (
    <div className="cl-group" role="group" aria-label={label}>
      <p className="cl-group-label">{label}</p>
      <div className="cl-chips">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} className={cx("cl-chip", value === o.value && "is-selected")} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Calculator({ query }) {
  const { navigate, back } = useRouter();
  const { user } = useApp();
  const state = useApi(() => api.products(), []);
  const home = user.role === "mason" ? "/" : "/business";
  // Arriving from a product page means the product is already chosen
  const [step, setStep] = useState(query.product ? "size" : "product");
  const [f, setF] = useState({ product: query.product || null, area: "", unit: "sqft", tile: "600x600", bed: 4, wastage: 5 });
  const [touched, setTouched] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    document.querySelector(".app-scroll")?.scrollTo({ top: 0 });
  }, [step]);

  return (
    <Async
      state={state}
      skeleton={
        <div className="screen rd">
          <section className="rd-hero"><Skeleton h={120} r={16} /></section>
        </div>
      }
    >
      {(products) => {
        const usable = products.filter((p) => p.coverage);
        const product = usable.find((p) => p.id === f.product) || null;
        const at = product ? step : "product";
        const bagKg = product ? parseInt(product.packSizes[0], 10) || 20 : 20;
        const areaOk = isValidArea(f.area);
        const est = product ? estimateBags({ area: f.area, unit: f.unit, bedMm: f.bed, wastagePct: f.wastage, kgPerSqmPerMm: product.coverage.kgPerSqmPerMm, bagKg }) : null;
        const areaError = touched && !areaOk ? (Number(f.area) > 0 ? "That's too large" : "Enter an area") : null;
        const tile = TILE_SIZES.find((t) => t.value === f.tile);

        const goBack = () => {
          if (at === "product") back(home);
          else setStep(at === "result" ? "size" : "product");
        };
        const startOver = () => {
          setF({ product: null, area: "", unit: "sqft", tile: "600x600", bed: 4, wastage: 5 });
          setTouched(false);
          setStep("product");
        };
        const calculate = () => {
          setTouched(true);
          if (areaOk) setStep("result");
        };

        return (
          <div className="screen has-sticky rd">
            <CalcHero step={at} onBack={goBack}>
              {at === "product" ? (
                <div className="cl-head">
                  <h2>Choose a product</h2>
                  <p>Which adhesive are you using?</p>
                </div>
              ) : null}
              {at === "size" ? (
                <div className="cl-head">
                  <h2>Add measurements</h2>
                  <button type="button" className="cl-picked" onClick={() => setStep("product")} aria-label={`${product.name} selected. Change product`}>
                    <Img src={product.image} className="cl-thumb is-small" />
                    <span className="cl-picked-name">{product.name}</span>
                    <span className="cl-picked-change">Change</span>
                  </button>
                </div>
              ) : null}
              {at === "result" ? (
                <div className="rd-sum" aria-live="polite">
                  <p className="rd-sum-label">You need</p>
                  <p className="rd-sum-value cl-bags tnum">{formatNumber(est.bags)} {est.bags === 1 ? "bag" : "bags"}</p>
                  <p className="rd-sum-sub tnum">of {product.name}, {bagKg} kg each</p>
                </div>
              ) : null}
            </CalcHero>

            <div className="rd-body cl-step" key={at}>
              {at === "product" ? (
                <div className="rd-list" role="radiogroup" aria-label="Product">
                  {usable.map((p) => {
                    const on = f.product === p.id;
                    return (
                      <button key={p.id} type="button" role="radio" aria-checked={on} className={cx("rd-opt", on && "is-selected")} onClick={() => set("product")(p.id)}>
                        <Img src={p.image} className="cl-thumb" />
                        <span className="rd-opt-body">
                          <strong>{p.name}</strong>
                          <span>{p.short}</span>
                        </span>
                        <span className="rd-radio" aria-hidden="true">{on ? <Check size={14} strokeWidth={3} /> : null}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {at === "size" ? (
                <>
                  <div className="cl-area">
                    <Field
                      label="Area"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      value={f.area}
                      maxLength={9}
                      error={areaError}
                      onChange={(e) => {
                        const v = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
                        set("area")(v);
                      }}
                      onBlur={() => f.area && setTouched(true)}
                    />
                    <div className="field">
                      <span className="field-label">Unit</span>
                      <Segmented label="Unit" value={f.unit} onChange={set("unit")} options={[{ value: "sqft", label: "sq ft" }, { value: "sqm", label: "sq m" }]} />
                    </div>
                  </div>
                  <Chips
                    label="Tile size (mm)"
                    options={TILE_SIZES}
                    value={f.tile}
                    onChange={(v) => setF((x) => ({ ...x, tile: v, bed: TILE_SIZES.find((t) => t.value === v).bed }))}
                  />
                  <Chips label="Adhesive bed" options={BED_OPTIONS.map((n) => ({ value: n, label: `${n} mm` }))} value={f.bed} onChange={set("bed")} />
                  <Chips label="Wastage" options={WASTAGE_OPTIONS.map((n) => ({ value: n, label: `${n}%` }))} value={f.wastage} onChange={set("wastage")} />
                </>
              ) : null}

              {at === "result" ? (
                <>
                  <dl className="rd-card">
                    <div><dt>Product</dt><dd>{product.name}</dd></div>
                    <div><dt>Area</dt><dd className="tnum">{fmtArea(Number(f.area))} {f.unit === "sqft" ? "sq ft" : "sq m"}</dd></div>
                    <div><dt>Tile size</dt><dd className="tnum">{tile.label} mm</dd></div>
                    <div><dt>Adhesive bed</dt><dd className="tnum">{f.bed} mm</dd></div>
                    <div><dt>Wastage</dt><dd className="tnum">{f.wastage}%</dd></div>
                    <div><dt>Material</dt><dd className="tnum">≈ {formatNumber(est.kg)} kg</dd></div>
                  </dl>
                  <p className="cl-note">
                    <Info size={16} strokeWidth={1.75} aria-hidden />
                    <span>
                      Estimate at {product.coverage.kgPerSqmPerMm} kg/m²/mm{product.coverage.verified ? "" : " (placeholder rate)"}
                    </span>
                  </p>
                  <TextLink to={`/products/${product.id}`}>View {product.name}</TextLink>
                </>
              ) : null}
            </div>

            <StickyBar className={cx(at === "result" && "cl-bar")}>
              {at === "product" ? (
                <Button block disabled={!product} onClick={() => setStep("size")}>Continue</Button>
              ) : at === "size" ? (
                <Button block onClick={calculate}>Calculate bags</Button>
              ) : (
                <>
                  <Button variant="secondary" onClick={() => setStep("size")}>Edit</Button>
                  <Button onClick={startOver}>New calculation</Button>
                </>
              )}
            </StickyBar>
          </div>
        );
      }}
    </Async>
  );
}
