import React from 'react';
import { Field, Segmented } from '../../../components/ui.jsx';
import { useT } from '../../../lib/i18n.js';
import { MeasurementSlider } from '../calc/CalcKit.jsx';
import { dimensionText, toMm } from '../../../lib/calculators/unitConversions.js';
import { LIMITS, parseDecimal } from '../../../lib/calculators/groutValidation.js';
import { AreaInput, TileDimensionInputs } from './GroutParts.jsx';

const sizes = ['300x300', '300x600', '600x600', '600x1200', '800x800', '800x1600', '1200x1200', '1200x2400'];

export default function GroutMeasurements({ setFocus, form, set, show, touch, onUnit }) {
  const t = useT();
  const unit = form.dimensionUnit ?? 'mm';
  // Keep the common range easy to drag. Extend it for larger typed values,
  // without changing the track scale under the user's finger during a drag.
  const [extended, setExtended] = React.useState(() => ({
    tileThickness: form.tileThickness > 20, jointWidth: form.jointWidth > 15,
  }));
  // The form stays in mm. Keep drafts so typing a decimal never reformats the active field.
  const drafts = form.drafts ?? {};
  const displayed = {};
  for (const key of ['tileWidth', 'tileLength', 'tileThickness', 'jointWidth']) {
    displayed[key] = drafts[key] ?? (form[key] ? dimensionText(form[key], unit) : '');
  }
  const edit = (key, text) => {
    const n = parseDecimal(text);
    const mm = toMm(n, unit);
    if (key === 'tileThickness' || key === 'jointWidth') {
      setExtended(prev => ({...prev, [key]: mm > (key === 'tileThickness' ? 20 : 15)}));
    }
    set({drafts: {...drafts, [key]: text}, [key]: Number.isFinite(mm) ? String(mm) : ''});
  };
  const dimension = (key, name, label, max) => (
    <MeasurementSlider label={label} unit={unit} display={displayed[name]} value={parseDecimal(form[name])}
      min={0.5} max={max} step={0.5} error={show(key)} onType={text => edit(name, text)}
      onChange={mm => set({[name]:String(mm), drafts:{...drafts, [name]:undefined}})}
      onFocus={() => setFocus(key)} onBlur={() => { setFocus(null); touch(key); }} />
  );
  const dims = `${form.tileLength}x${form.tileWidth}`;
  const preset = !form.customSize && sizes.includes(dims) ? dims : '';
  const chooseSize = e => {
    const [tileLength, tileWidth = ''] = e.target.value.split('x');
    set({tileWidth, tileLength, customSize: !tileLength, drafts: {...drafts, tileWidth: undefined, tileLength: undefined}});
  };
  return <>
    <section className="gr-card">
      <h2 className="gr-card-title">{t('Area')}</h2>
      <AreaInput area={form.area} unit={form.unit} onArea={area => set({area, exactArea: null})} onUnit={onUnit}
        error={show('area')} onBlur={() => touch('area')} />
    </section>
    <section className="gr-card">
      <div className="gr-card-head">
        <h2 className="gr-card-title">{t('Tile')}</h2>
        <Segmented size="sm" label={t('Dimension unit')} value={unit} onChange={dimensionUnit => set({dimensionUnit, drafts:{}})}
          options={[{value:'mm', label:'mm'}, {value:'in', label:t('in')}, {value:'ft', label:'ft'}]} />
      </div>
      <Field as="select" label={t('Tile size')} value={preset} onChange={chooseSize}>
        <option value="">{t('Custom size')}</option>
        {sizes.map(size => <option key={size} value={size}>{size.split('x').map(mm => dimensionText(mm, unit, 2)).join(' × ')}</option>)}
      </Field>
      {!preset && <TileDimensionInputs values={displayed} unit={unit} errors={{length: show('length'), width: show('width')}}
        onChange={edit} onFocus={setFocus} onBlur={key => {setFocus(null); touch(key);}} />}
      {dimension('thickness', 'tileThickness', 'Tile thickness', extended.tileThickness ? LIMITS.maxThicknessMm : 20)}
    </section>
    <section className="gr-card">
      <h2 className="gr-card-title">{t('Joint and wastage')}</h2>
      <div>
        {dimension('joint', 'jointWidth', 'Joint width', extended.jointWidth ? LIMITS.maxJointMm : 15)}
        <MeasurementSlider label="Wastage" unit="%" value={form.wastage} display={form.customWaste ?? form.wastage}
          max={LIMITS.maxWastagePercent} step={0.5} error={show('wastage')} onBlur={() => touch('wastage')}
          onChange={wastage => set({wastage, customWaste:null})}
          onType={text => set({customWaste:text, wastage:parseDecimal(text)})} />
      </div>
      <p className="gr-hint">{t('Wastage is extra grout for spills and cleanup.')}</p>
    </section>
  </>;
}
