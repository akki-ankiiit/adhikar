import React, { useEffect, useMemo, useRef, useState } from "react";
import { api, MOCK } from "../../api/client.js";
import { useApi, useApp, usePrefersReducedMotion } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, Img, Skeleton, StickyBar } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";
import { calculateGrout } from "../../lib/calculators/grout.js";
import { buildGroutProducts, isCalculable, packNoun } from "../../lib/calculators/groutProducts.js";
import { parseDecimal, validateGroutForm } from "../../lib/calculators/groutValidation.js";
import { convertArea } from "../../lib/calculators/unitConversions.js";
import { deleteEstimate, estimateText, loadEstimates, saveEstimate } from "../../lib/estimates.js";
import CalcHero from "./CalcHero.jsx";
import { Bookmark, BookmarkCheck, Package, Share2 } from "lucide-react";
import { CalcField, ProductGrid, ProductStage, ResultActionRow } from "./calc/CalcKit.jsx";
import TileDimensionIllustration from "./grout/TileDimensionIllustration.jsx";
import {
  AreaInput,
  PackSizeSelector,
  ResultDetails,
  ResultRows,
  ResultSummary,
  SavedEstimateCard,
  TileDimensionInputs,
} from "./grout/GroutParts.jsx";

/** Development builds start with the workbook's example tile so the page is easy to try. Production starts empty. */
const emptyForm = () => ({
  productId: null,
  area: "",
  unit: "sqft",
  tileLength: MOCK ? "600" : "",
  tileWidth: MOCK ? "300" : "",
  tileThickness: MOCK ? "8" : "",
  jointWidth: MOCK ? "2" : "",
  packKg: null,
});

// Wastage is not offered: every estimate is the theoretical quantity (0%)
const WASTAGE = 0;
const trimNumber = (n) => String(Number(n.toFixed(2)));

export default function GroutCalculator() {
  const state = useApi(() => api.products(), []);
  return (
    <Async
      state={state}
      skeleton={
        <div className="screen rd">
          <section className="rd-hero"><Skeleton h={96} r={16} /></section>
        </div>
      }
    >
      {(catalogue) => <GroutForm products={buildGroutProducts(catalogue)} />}
    </Async>
  );
}

function GroutForm({ products }) {
  const { back, navigate } = useRouter();
  const { toast } = useApp();
  const t = useT();
  const reduced = usePrefersReducedMotion();

  const [step, setStep] = useState("product");
  const [form, setForm] = useState(emptyForm);
  const [anchor, setAnchor] = useState(null); // what the user typed, so a unit toggle round-trips exactly
  const [touched, setTouched] = useState({});
  const [focus, setFocus] = useState(null);
  const [snap, setSnap] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [estimates, setEstimates] = useState(loadEstimates);
  const areaRef = useRef(null);
  const dimRefs = { length: useRef(null), width: useRef(null), thickness: useRef(null), joint: useRef(null) };

  const product = products.find((p) => p.id === form.productId) || null;
  const errors = useMemo(
    () => validateGroutForm({ area: form.area, tileLength: form.tileLength, tileWidth: form.tileWidth, tileThickness: form.tileThickness, jointWidth: form.jointWidth, wastage: WASTAGE, packKg: form.packKg }, product),
    [form, product],
  );
  const show = (k) => (touched.all || touched[k] ? (errors[k] ? t(errors[k]) : null) : null);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const touch = (k) => setTouched((x) => ({ ...x, [k]: true }));

  useEffect(() => {
    document.querySelector(".app-scroll")?.scrollTo({ top: 0 });
  }, [step]);

  const pickProduct = (id) => {
    const p = products.find((x) => x.id === id);
    const only = p.packSizesKg.length === 1 ? p.packSizesKg[0] : null;
    setForm((f) => ({ ...f, productId: id, packKg: only ?? (p.packSizesKg.includes(f.packKg) ? f.packKg : null) }));
  };
  const setArea = (text) => {
    set({ area: text });
    setAnchor({ text, unit: form.unit });
  };
  const setUnit = (unit) => {
    if (unit === form.unit) return;
    if (anchor && anchor.unit === unit) return set({ unit, area: anchor.text });
    const n = parseDecimal(form.area);
    set({ unit, area: Number.isFinite(n) ? trimNumber(convertArea(n, form.unit, unit)) : form.area });
  };

  const calculate = () => {
    setTouched({ all: true });
    if (Object.keys(errors).length) {
      setTimeout(() => {
        const el = document.querySelector('[aria-invalid="true"]') || document.querySelector(".gr-err");
        el?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
        el?.focus?.({ preventScroll: true });
      }, 30);
      return;
    }
    const input = {
      area: parseDecimal(form.area),
      areaUnit: form.unit,
      tileLengthMm: parseDecimal(form.tileLength),
      tileWidthMm: parseDecimal(form.tileWidth),
      tileThicknessMm: parseDecimal(form.tileThickness),
      jointWidthMm: parseDecimal(form.jointWidth),
      densityKgPerM3: product.densityKgPerM3,
      packWeightKg: form.packKg,
      wastagePercent: WASTAGE,
    };
    try {
      setSnap({ id: String(Date.now()), input, result: calculateGrout(input), product, calculatedAt: new Date().toISOString() });
      setSavedId(null);
      setStep("result");
    } catch (e) {
      toast(t(e.message), "error");
    }
  };

  const record = (s) => ({
    productId: s.product.id,
    productName: s.product.name,
    category: s.product.category,
    packagingLabel: s.product.packagingLabel,
    area: s.input.area,
    areaUnit: s.input.areaUnit,
    tileLengthMm: s.input.tileLengthMm,
    tileWidthMm: s.input.tileWidthMm,
    tileThicknessMm: s.input.tileThicknessMm,
    jointWidthMm: s.input.jointWidthMm,
    densityKgPerM3: s.input.densityKgPerM3,
    packWeightKg: s.input.packWeightKg,
    wastagePercent: s.input.wastagePercent,
    requiredKg: s.result.requiredKg,
    packsRequired: s.result.packsRequired,
    purchaseQuantityKg: s.result.purchaseQuantityKg,
    formulaVersion: s.product.formulaVersion,
    calculatedAt: s.calculatedAt,
  });
  const textOf = (s) => estimateText(record(s), packNoun(s.product, s.result.packsRequired));

  const save = () => {
    saveEstimate(record(snap));
    setEstimates(loadEstimates());
    setSavedId(snap.id);
    toast(t("Saved"));
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(textOf(snap));
      toast(t("Copied"));
    } catch {
      toast(t("Couldn't copy"), "error");
    }
  };
  const share = async () => {
    if (navigator.share) navigator.share({ title: t("Grout estimate"), text: textOf(snap) }).catch(() => {});
    else copy();
  };

  const open = (e) => {
    const p = products.find((x) => x.id === e.productId);
    if (!p) return;
    setForm({
      productId: e.productId,
      area: String(e.area),
      unit: e.areaUnit,
      tileLength: String(e.tileLengthMm),
      tileWidth: String(e.tileWidthMm),
      tileThickness: String(e.tileThicknessMm),
      jointWidth: String(e.jointWidthMm),
      packKg: e.packWeightKg,
    });
    setAnchor({ text: String(e.area), unit: e.areaUnit });
    setTouched({});
    // Recalculate from the saved parameters (not today's product data), so the saved answer is reproduced
    const input = {
      area: e.area, areaUnit: e.areaUnit, tileLengthMm: e.tileLengthMm, tileWidthMm: e.tileWidthMm, tileThicknessMm: e.tileThicknessMm,
      jointWidthMm: e.jointWidthMm, densityKgPerM3: e.densityKgPerM3, packWeightKg: e.packWeightKg, wastagePercent: e.wastagePercent,
    };
    setSnap({ id: String(Date.now()), input, result: calculateGrout(input), product: p, calculatedAt: e.calculatedAt });
    setSavedId(null);
    setStep("result");
  };
  const remove = (id) => {
    deleteEstimate(id);
    setEstimates(loadEstimates());
  };
  const startOver = () => {
    setForm(emptyForm());
    setAnchor(null);
    setTouched({});
    setSnap(null);
    setSavedId(null);
    setStep("product");
  };
  const goBack = () => {
    if (step === "product") back("/calculator");
    else setStep(step === "result" ? "size" : "product");
  };

  const multiPack = !!product && product.packSizesKg.length > 1;

  return (
    <div className="screen has-sticky rd gr ck">
      <CalcHero title={t("Grout")} step={step} onBack={goBack}>
        {step === "product" ? (
          <div className="cl-head">
            <h2>{t("Choose a grout")}</h2>
          </div>
        ) : null}
        {step === "size" ? <ProductStage product={product} modelKey={product.catalogueId} onChange={() => setStep("product")} /> : null}
        {step === "result" && snap ? (
          <div className="ck-answer">
            <ProductStage product={snap.product} modelKey={snap.product.catalogueId} compact />
            <ResultSummary product={snap.product} input={snap.input} result={snap.result} />
          </div>
        ) : null}
      </CalcHero>

      <div className={`rd-body gr-body ck-body cl-step${step === "result" ? " is-result" : ""}`} key={step}>
        {step === "product" ? (
          <>
            <ProductGrid
              label={t("Grout")}
              products={products.map((p) => ({ ...p, disabled: !(p.packSizesKg.length > 0 && p.densityKgPerM3 > 0) }))}
              value={form.productId}
              onChange={pickProduct}
              sub={(p) => (p.disabled ? t("Coming soon") : p.packSizesKg.map((k) => `${k} kg`).join(" · "))}
            />
            {estimates.length ? (
              <div className="gr-block">
                <h2 className="gr-label">{t("Saved")}</h2>
                {estimates.slice(0, 3).map((e) => (
                  <SavedEstimateCard key={e.id} estimate={e} available={products.some((p) => p.id === e.productId)} onOpen={() => open(e)} onDelete={() => remove(e.id)} />
                ))}
              </div>
            ) : null}
          </>
        ) : null}

        {step === "size" ? (
          <>
            <CalcField label={t("Area")} id="ck-area">
              <AreaInput area={form.area} unit={form.unit} onArea={setArea} onUnit={setUnit} error={show("area")} onBlur={() => form.area && touch("area")} inputRef={areaRef} />
            </CalcField>

            <CalcField label={t("Tile size")} id="ck-tile">
              <TileDimensionIllustration length={form.tileLength} width={form.tileWidth} thickness={form.tileThickness} joint={form.jointWidth} focus={focus} />
              <TileDimensionInputs
                values={form}
                errors={{ length: show("length"), width: show("width"), thickness: show("thickness"), joint: show("joint") }}
                onChange={(name, v) => set({ [name]: v })}
                onFocus={setFocus}
                onBlur={(key, name) => {
                  setFocus(null);
                  if (form[name]) touch(key);
                }}
                refs={dimRefs}
              />
            </CalcField>

            {multiPack ? (
              <CalcField label={t("Pack size")} id="ck-pack">
                <PackSizeSelector product={product} value={form.packKg} onChange={(packKg) => set({ packKg })} error={show("pack")} />
              </CalcField>
            ) : null}

          </>
        ) : null}

        {step === "result" && snap ? (
          <>
            <ResultActionRow
              items={[
                { key: "save", label: savedId === snap.id ? t("Saved") : t("Save"), icon: savedId === snap.id ? BookmarkCheck : Bookmark, onClick: save, disabled: savedId === snap.id },
                { key: "share", label: t("Share"), icon: Share2, onClick: share },
                ...(snap.product.catalogueId ? [{ key: "product", label: t("Product"), icon: Package, onClick: () => navigate(`/products/${snap.product.catalogueId}`) }] : []),
              ]}
            />
            <ResultRows product={snap.product} input={snap.input} result={snap.result} />
            <ResultDetails product={snap.product} input={snap.input} result={snap.result} />
          </>
        ) : null}
      </div>

      <StickyBar className={step === "result" ? "cl-bar" : undefined}>
        {step === "product" ? (
          <Button block disabled={!product} onClick={() => setStep("size")}>{t("Continue")}</Button>
        ) : step === "size" ? (
          <Button block onClick={calculate}>{t("grout.calculate", "Calculate grout")}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setStep("size")}>{t("Edit")}</Button>
            <Button onClick={startOver}>{t("New calculation")}</Button>
          </>
        )}
      </StickyBar>
    </div>
  );
}
