import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../api/client.js';
import { useApi, useApp } from '../../app/context.js';
import { useRouter } from '../../app/router.js';
import { Async, Button, Disclosure, Field, Img, Skeleton, StickyBar } from '../../components/ui.jsx';
import { useT } from '../../lib/i18n.js';
import { calculateGrout } from '../../lib/calculators/grout.ts';
import { buildGroutProducts, GENERAL_GROUT, isCalculable } from '../../lib/calculators/groutProducts.js';
import { parseDecimal, validateGroutForm } from '../../lib/calculators/groutValidation.js';
import { convertArea } from '../../lib/calculators/unitConversions.js';
import { deleteEstimate, loadEstimates } from '../../lib/estimates.js';
import { CalcShell, CALC_STEPS } from './CalcHero.jsx';
import { ProductGrid } from './calc/CalcKit.jsx';
import { PackSizeSelector, ResultBreakdown, ResultDetails, ResultSummary, SavedEstimateCard } from './grout/GroutParts.jsx';
import GroutMeasurements from './grout/GroutMeasurements.jsx';
import GroutApplication from '../../components/GroutApplication.jsx';
import TileDimensionIllustration from './grout/TileDimensionIllustration.jsx';
import './grout/calculator.css';

const selection = p => ({
  productId: p.id, packKg: p.packSizesKg[0] ?? null, colour: '',
  // Editable planning assumption, never stored as verified product data.
  density: '1.6',
});
const displayArea = n => n < 0.01 ? String(n) : String(Number(n.toFixed(2)));

export default function GroutCalculator({ query, catalogue }) {
  const state = useApi(() => api.products(), [], {enabled: !catalogue});
  if (catalogue) return <GroutForm products={buildGroutProducts(catalogue)} initial={query?.product} standalone />;
  return <Async state={state} skeleton={<Skeleton h={96} r={16} />}>
    {catalogue => <GroutForm products={buildGroutProducts(catalogue)} initial={query?.product} />}
  </Async>;
}

function GroutForm({ products, initial, standalone }) {
  const t = useT();
  const { back } = useRouter();
  const { toast } = useApp();
  const choices = [...products].sort((a,b) => Number(b.id === 'grout') - Number(a.id === 'grout'));
  const find = id => choices.find(p => p.id === id);
  const fresh = product => ({
    ...selection(product ?? GENERAL_GROUT),
    unit: 'sqft', dimensionUnit: 'mm', area: '', tileLength: '600', tileWidth: '600', tileThickness: '8', jointWidth: '2', wastage: 10,
  });
  const [form, setForm] = useState(() => fresh(find(initial) || choices[0]));
  const [selecting, setSelecting] = useState(!find(initial));
  const [touched, setTouched] = useState({});
  const [focus, setFocus] = useState(null);
  const [snap, setSnap] = useState(null);
  const [saved, setSaved] = useState(loadEstimates);
  const screenRef = useRef(null);
  const formRef = useRef(null);
  const product = find(form.productId) ?? GENERAL_GROUT;
  const step = snap ? 'result' : selecting ? 'product' : 'size';
  const manual = isCalculable(product) ? null : {
    densityKgPerM3: parseDecimal(form.density) * 1000,
    packWeightKg: form.packKg,
  };
  const errors = validateGroutForm(form, product, manual);
  const show = key => (touched.all || touched[key]) && errors[key] ? t(errors[key]) : null;
  const touch = key => setTouched(prev => ({...prev, [key]: true}));
  const set = patch => {
    setSnap(null);
    setForm(prev => ({...prev, ...patch}));
  };
  const changeUnit = unit => {
    if (unit === form.unit) return;
    // Only the displayed text is rounded; retain the original quantity across toggles.
    const anchor = form.anchor || {unit: form.unit, text: form.area};
    const value = parseDecimal(anchor.text);
    if (!Number.isFinite(value)) return set({unit});
    const exactArea = convertArea(value, anchor.unit, unit);
    set({unit, anchor, exactArea, area: unit === anchor.unit ? anchor.text : displayArea(exactArea)});
  };
  useEffect(() => {
    screenRef.current.closest('.app-scroll')?.scrollTo({top:0});
    screenRef.current.focus({preventScroll:true});
  }, [step]);

  function calculate(e) {
    e.preventDefault();
    setTouched({all:true});
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => {
        const field = formRef.current?.querySelector('[aria-invalid=true]');
        const details = field?.closest('details');
        if (details) details.open = true;
        field?.focus();
        field?.scrollIntoView({block:'center'});
      });
      return;
    }
    const input = {
      area: form.exactArea ?? parseDecimal(form.area), areaUnit: form.unit,
      tileLengthMm: parseDecimal(form.tileLength), tileWidthMm: parseDecimal(form.tileWidth),
      tileThicknessMm: parseDecimal(form.tileThickness), jointWidthMm: parseDecimal(form.jointWidth),
      densityKgPerM3: manual?.densityKgPerM3 ?? product.densityKgPerM3,
      packWeightKg: manual?.packWeightKg ?? form.packKg, wastagePercent: form.wastage,
    };
    try {
      const result = calculateGrout(input);
      setSnap({ ...input, ...result, dimensionUnit: form.dimensionUnit, productId: product.id, productName: product.name,
        customWaste:form.customWaste,
        category: product.category, packagingLabel: product.packagingLabel, colour: form.colour,
        formulaVersion: product.formulaVersion, technicalDataSource: manual ? null : product.technicalDataSource,
        manual: !!manual, calculatedAt: new Date().toISOString() });
    } catch (err) { toast(t(err.message), 'error'); }
  }

  function open(record) {
    const p = find(record.productId);
    setForm({productId:record.productId, unit:record.areaUnit, area: String(record.area), packKg:p ? (p.packSizesKg.includes(record.packWeightKg) ? record.packWeightKg : p.packSizesKg[0]) : record.packWeightKg,
      density:String(record.densityKgPerM3 / 1000),
      dimensionUnit:record.dimensionUnit ?? 'mm', tileLength:String(record.tileLengthMm), tileWidth:String(record.tileWidthMm), tileThickness:String(record.tileThicknessMm),
      jointWidth:String(record.jointWidthMm), wastage:record.wastagePercent, customWaste:record.customWaste, colour:record.colour || ''});
    setTouched({});
    setSelecting(false);
    setSnap(record);
  }
  const history = saved.filter(e => e?.adjustedCoverageSqFt > 0 && (find(e.productId) || e.productId === GENERAL_GROUT.id));
  const goBack = () => {
    if (snap) setSnap(null);
    else if (!selecting) setSelecting(true);
    else back('/calculator');
  };
  const reset = () => {
    setForm(fresh(choices[0]));
    setTouched({});
    setSelecting(true);
    setSnap(null);
  };
  const actions = step === 'product' ? (
    <Button block disabled={!form.packKg || !find(form.productId)} onClick={() => setSelecting(false)}>{t('Continue')}</Button>
  ) : step === 'size' ? (
    <Button key="calculate" block type="submit" form="grout-form">{t('grout.calculate','Calculate grout')}</Button>
  ) : <>
    <Button variant="secondary" onClick={goBack}>{t('Edit')}</Button>
    <Button onClick={reset}>{t('New calculation')}</Button>
  </>;
  return <CalcShell ref={screenRef} tabIndex={-1} sheet={!standalone} className={`gr-page ck grout-page${standalone ? ' is-public' : ' has-sticky'}`}
    hero={{ title: t('Grout calculator'), step, steps: CALC_STEPS, onBack: standalone && selecting ? undefined : goBack,
      headline: step === 'product' ? t('Choose a grout') : step === 'size' ? t('Enter the job size') : t('Your estimate'),
      hint: step === 'product' ? t('Pick the product and pack size') : step === 'size' ? t(product.name) : undefined }}>
    {step === 'size' && <GroutApplication length={parseDecimal(form.tileLength)} width={parseDecimal(form.tileWidth)} thickness={parseDecimal(form.tileThickness)} joint={parseDecimal(form.jointWidth)}
      fallback={<TileDimensionIllustration length={form.tileLength} width={form.tileWidth} thickness={form.tileThickness} joint={form.jointWidth} unit={form.dimensionUnit} focus={focus} />} />}
    {snap && <div className="gr-purchase">
      {product.image && <Img src={product.image} eager />}
      <div><h2>{t(snap.productName)} {snap.colour}</h2><ResultSummary estimate={snap} /></div>
    </div>}
    {step === 'product' && <>
      <ProductGrid products={choices} value={form.productId} label={t('Grout')} sub={p => p.id === 'grout' ? t('1 kg bag') : p.packSizesKg.map(n => `${n} kg`).join(' · ')}
        onChange={id => {if (id !== form.productId) set(selection(find(id)));}} />
      {!choices.length && <p role="status">{t('No products available')}</p>}
      {product.packSizesKg.length > 1 && <section className="gr-card">
        <h2 className="gr-card-title">{t('Pack size')}</h2>
        <PackSizeSelector product={product} value={form.packKg} onChange={packKg => set({packKg})} error={show('pack')} />
        <p className="gr-hint">{t('Epoxy grout is supplied as a complete kit.')}</p>
      </section>}
    </>}
    {step === 'size' && <form id="grout-form" ref={formRef} onSubmit={calculate} noValidate>
      <div className="gr-selected">
        {product.image && <Img src={product.image} />}
        <span className="tnum">{t(product.name)} · {form.packKg} kg</span>
        <Button type="button" variant="ghost" size="md" onClick={goBack}>{t('Change')}</Button>
      </div>
      {!!product.colours?.length && <Field as="select" label={t('Colour')} value={form.colour} error={show('colour')} onChange={e => set({colour:e.target.value})}>
        <option value="">{t('Choose a colour.')}</option>{product.colours.map(c => <option key={c}>{c}</option>)}
      </Field>}
      <GroutMeasurements setFocus={setFocus} form={form} set={patch => set('area' in patch ? {...patch,anchor:null} : patch)}
        onUnit={changeUnit} touch={touch} show={show} />
      {manual && <Disclosure title={t('Estimated at {density} kg/L', {density: form.density || '—'})}>
        <Field label={t('Density')} suffix="kg/L" inputMode="decimal" value={form.density} error={show('density')}
          hint={t('Use the density from your product data sheet.')} onChange={e => set({density:e.target.value})} onBlur={() => touch('density')} />
      </Disclosure>}
    </form>}
    {snap && <section className="gr-result" aria-label={t('Grout estimate')}>
      <ResultBreakdown estimate={snap} />
      <div className="gr-card"><ResultDetails estimate={snap} /></div>
    </section>}
    {standalone ? <div className="calc-buttons">{actions}</div> : <StickyBar className="cl-bar">{actions}</StickyBar>}
    {step === 'product' && !!history.length && <section><h2>{t('Saved')}</h2>{history.map(e => <SavedEstimateCard key={e.id} estimate={e} available onOpen={() => open(e)} onDelete={() => {
      deleteEstimate(e.id); setSaved(loadEstimates()); if (snap?.id === e.id) setSnap(null);
    }} />)}</section>}
  </CalcShell>;
}
