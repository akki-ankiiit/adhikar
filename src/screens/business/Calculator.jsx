import React, { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, Disclosure, Field, Segmented, Skeleton, StickyBar, cx } from "../../components/ui.jsx";
import { BED_OPTIONS, TILE_SIZES, estimateBags, isValidArea } from "../../lib/calc.js";
import { formatNumber } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { Chips } from "./Chips.jsx";
import CalcHero from "./CalcHero.jsx";
import { Package, Share2 } from "lucide-react";
import { CalcField, ProductGrid, ProductStage, ResultActionRow } from "./calc/CalcKit.jsx";

const fmtArea = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
const fresh = (product = null) => ({ product, area: "", unit: "sqft", tile: "600x600", bed: 4 });

export default function Calculator({ query }) {
  const t = useT();
  const { back, navigate } = useRouter();
  const { user, toast } = useApp();
  const state = useApi(() => api.products(), []);
  const home = user.role === "mason" ? "/" : "/business";
  // Arriving from a product page means the product is already chosen
  const [step, setStep] = useState(query.product ? "size" : "product");
  const [f, setF] = useState(() => fresh(query.product || null));
  const [touched, setTouched] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    document.querySelector(".app-scroll")?.scrollTo({ top: 0 });
  }, [step]);

  return (
    <Async
      state={state}
      skeleton={
        <div className="screen rd ck">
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
        const est = product ? estimateBags({ area: f.area, unit: f.unit, bedMm: f.bed, wastagePct: 0, kgPerSqmPerMm: product.coverage.kgPerSqmPerMm, bagKg }) : null;
        const areaError = touched && !areaOk ? (Number(f.area) > 0 ? t("That's too large") : t("Enter an area")) : null;
        const tile = TILE_SIZES.find((x) => x.value === f.tile);
        const unitLabel = f.unit === "sqft" ? t("sq ft") : t("sq m");

        const share = async () => {
          const text = [
            t("Tile adhesive estimate (Adhikar)"),
            `${t(product.name)}: ${est.bags} ${est.bags === 1 ? t("bag") : t("bags")}, ${bagKg} kg each`,
            `${t("Area")}: ${fmtArea(Number(f.area))} ${unitLabel}, ${tile.label} mm, ${f.bed} mm`,
          ].join("\n");
          if (navigator.share) return navigator.share({ title: t("Tile adhesive"), text }).catch(() => {});
          try {
            await navigator.clipboard.writeText(text);
            toast(t("Copied"));
          } catch {
            toast(t("Couldn't copy"), "error");
          }
        };

        const goBack = () => {
          if (at === "product") back(home);
          else setStep(at === "result" ? "size" : "product");
        };
        const startOver = () => {
          setF(fresh());
          setTouched(false);
          setStep("product");
        };
        const calculate = () => {
          setTouched(true);
          if (areaOk) setStep("result");
        };

        return (
          <div className="screen has-sticky rd ck">
            <CalcHero title={t("Tile adhesive")} step={at} onBack={goBack}>
              {at === "product" ? (
                <div className="cl-head">
                  <h2>{t("Choose a product")}</h2>
                </div>
              ) : null}
              {at === "size" ? <ProductStage product={product} onChange={() => setStep("product")} /> : null}
              {at === "result" ? (
                <div className="ck-answer" aria-live="polite">
                  <ProductStage product={product} compact />
                  <p className="ck-answer-count tnum">
                    <strong>{formatNumber(est.bags)}</strong>
                    <span>{est.bags === 1 ? t("bag") : t("bags")}</span>
                  </p>
                  <p className="ck-answer-sub tnum">{t("of {name}, {kg} kg each", { name: t(product.name), kg: bagKg })}</p>
                </div>
              ) : null}
            </CalcHero>

            <div className={cx("rd-body ck-body cl-step", at === "result" && "is-result")} key={at}>
              {at === "product" ? (
                <ProductGrid products={usable} value={f.product} onChange={set("product")} sub={(p) => t(p.short)} label={t("Product")} />
              ) : null}

              {at === "size" ? (
                <>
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
                        onChange={(e) => set("area")(e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"))}
                        onBlur={() => f.area && setTouched(true)}
                      />
                      <Segmented label={t("Unit")} value={f.unit} onChange={set("unit")} options={[{ value: "sqft", label: t("sq ft") }, { value: "sqm", label: t("sq m") }]} />
                    </div>
                  </CalcField>
                  <CalcField label={t("Tile size (mm)")} id="ck-tile">
                    <Chips
                      label={t("Tile size (mm)")}
                      hideLabel
                      className="gr-presets"
                      options={TILE_SIZES}
                      value={f.tile}
                      onChange={(v) => setF((x) => ({ ...x, tile: v, bed: TILE_SIZES.find((s) => s.value === v).bed }))}
                    />
                  </CalcField>
                  <CalcField label={t("Adhesive bed (mm)")} id="ck-bed">
                    <Segmented label={t("Adhesive bed (mm)")} value={f.bed} onChange={set("bed")} options={BED_OPTIONS.map((n) => ({ value: n, label: String(n) }))} />
                  </CalcField>
                </>
              ) : null}

              {at === "result" ? (
                <>
                  <ResultActionRow
                    items={[
                      { key: "share", label: t("Share"), icon: Share2, onClick: share },
                      { key: "product", label: t("Product"), icon: Package, onClick: () => navigate(`/products/${product.id}`) },
                    ]}
                  />
                  <dl className="ck-rows">
                    <div><dt>{t("Area")}</dt><dd className="tnum">{fmtArea(Number(f.area))} {unitLabel}</dd></div>
                    <div><dt>{t("Tile size")}</dt><dd className="tnum">{tile.label} mm</dd></div>
                    <div><dt>{t("Material")}</dt><dd className="tnum">≈ {formatNumber(est.kg)} kg</dd></div>
                  </dl>
                  <Disclosure title={t("Details")}>
                    <dl className="ck-rows is-quiet">
                      <div><dt>{t("Adhesive bed")}</dt><dd className="tnum">{f.bed} mm</dd></div>
                      <div>
                        <dt>{t("Rate")}</dt>
                        <dd className="tnum">{product.coverage.kgPerSqmPerMm} kg/m²/mm{product.coverage.verified ? "" : ` · ${t("placeholder")}`}</dd>
                      </div>
                    </dl>
                  </Disclosure>
                </>
              ) : null}
            </div>

            <StickyBar className={cx(at === "result" && "cl-bar")}>
              {at === "product" ? (
                <Button block disabled={!product} onClick={() => setStep("size")}>{t("Continue")}</Button>
              ) : at === "size" ? (
                <Button block onClick={calculate}>{t("Calculate bags")}</Button>
              ) : (
                <>
                  <Button variant="secondary" onClick={() => setStep("size")}>{t("Edit")}</Button>
                  <Button onClick={startOver}>{t("New calculation")}</Button>
                </>
              )}
            </StickyBar>
          </div>
        );
      }}
    </Async>
  );
}
