import React, { useState } from "react";
import { Button, IconButton, Notice, Row, Sheet, Field, Segmented } from "../components/ui.jsx";
import { SortHandle } from "./SortHandle.jsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Copy,
  Ellipsis,
  Percent,
  Plus,
  Receipt,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { newKey } from "../api/client.js";
import { attempt, Fields, Toggle, move, replaceAt } from "./controls.jsx";
import { extras, today, units } from "./catalog.js";
import { Settings } from "./Brand.jsx";
import { Unit } from "./Services.jsx";
import { line, price, summary, money } from "./pricing.js";
import { measure } from "./measure.js";
const dimension = (system = "ft", kind = "Floor") => ({ system, kind, count: "1" });
const numeric = { inputMode: "decimal", maxLength: 14, className: "tnum" };

/** Quantity from sizes. Only length, width and count are asked for; openings appear for walls. */
function CalculatorSheet({ item, open, onClose, apply }) {
  const [rows, set] = useState(() => (item.rows?.length ? item.rows : [dimension()]));
  const [waste, change] = useState(item.waste || "0");
  const running = item.unit.startsWith("r.");
  const { system, kind } = rows[0];
  const used = rows.filter((r) => r.length || r.width);
  const result = used.length ? attempt(() => measure(used, { ...item, waste })) : { error: "Enter the sizes" };
  const patch = (i, x) => set(replaceAt(rows, i, { ...rows[i], ...x }));
  const all = (x) => set(rows.map((r) => ({ ...r, ...x })));
  const second = kind === "Wall" ? "Height" : "Width";
  const filled = !result.error;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Calculate quantity"
      footer={
        <Button block disabled={!filled} onClick={() => apply({ ...item, rows: used, waste, qty: result.value })}>
          {filled ? `Use ${result.value} ${item.unit}` : "Enter sizes"}
        </Button>
      }
    >
      <div className="q-stack q-calc">
        <div className="q-calc-result tnum" role="status">
          <small>{item.name}</small>
          <strong key={result.value}>
            {filled ? result.value : "—"} <span>{item.unit}</span>
          </strong>
        </div>
        <div className="q-pair q-calc-modes">
          <Segmented
            label="Measure in"
            value={system}
            onChange={(v) => all({ system: v })}
            options={[
              { value: "ft", label: "Feet" },
              { value: "m", label: "Metres" },
            ]}
          />
          {!running && (
            <Segmented
              label="Surface"
              value={kind}
              onChange={(v) => all({ kind: v })}
              options={[
                { value: "Floor", label: "Floor" },
                { value: "Wall", label: "Wall" },
              ]}
            />
          )}
        </div>
        {rows.map((r, i) => (
          <div className="q-calc-row" key={i}>
            <div className="q-between">
              <b>{rows.length > 1 ? `Area ${i + 1}` : running ? "Length" : "Size"}</b>
              {rows.length > 1 && (
                <IconButton
                  icon={Trash2}
                  label="Remove area"
                  onClick={() => set(rows.filter((_, n) => n !== i))}
                />
              )}
            </div>
            <div className={running ? "q-calc-grid is-running" : "q-calc-grid"}>
              <Field
                label={`Length (${system})`}
                value={r.length ?? ""}
                onChange={(e) => patch(i, { length: e.target.value })}
                {...numeric}
              />
              {!running && (
                <Field
                  label={`${second} (${system})`}
                  value={r.width ?? ""}
                  onChange={(e) => patch(i, { width: e.target.value })}
                  {...numeric}
                />
              )}
              <Field
                label="Nos."
                value={r.count ?? ""}
                onChange={(e) => patch(i, { count: e.target.value.replace(/\D/g, "") })}
                inputMode="numeric"
                maxLength={4}
                className="tnum"
              />
            </div>
            {!running && kind === "Wall" && (
              <Field
                label={`Doors & windows to deduct (sq. ${system})`}
                value={r.doors ?? ""}
                onChange={(e) => patch(i, { doors: e.target.value })}
                {...numeric}
              />
            )}
          </div>
        ))}
        <Button variant="secondary" size="sm" icon={Plus} onClick={() => set([...rows, dimension(system, kind)])}>
          Add another area
        </Button>
        {!item.labour && (
          <Field
            label="Extra for wastage (%)"
            hint="Added to the material quantity only."
            value={waste}
            onChange={(e) => change(e.target.value)}
            {...numeric}
          />
        )}
        {used.length > 0 && result.error && <Notice>{result.error}</Notice>}
      </div>
    </Sheet>
  );
}
const floorName = (n) =>
  n < 0
    ? "Basement"
    : n === 0
      ? "Ground floor"
      : `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 4) % 4]} floor`;
const floorOptions = (current) => {
  const list = [-1, ...Array.from({ length: 13 }, (_, i) => i)];
  const n = Number(current);
  return Number.isInteger(n) && !list.includes(n) ? [...list, n] : list;
};

function ItemDetails({ item, patch, settings, onClose }) {
  const floors = settings.floors && item.labour;
  return (
    <Sheet
      open
      onClose={onClose}
      title="Item details"
      footer={
        <Button block onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="q-stack">
        <Fields
          data={item}
          set={patch}
          spec={{ name: "Service", description: ["Description (optional)", "note"] }}
        />
        <Unit data={item} set={patch} />
        <div className="q-pair">
          <Fields data={item} set={patch} spec={{ room: "Room (optional)", area: "Area (optional)" }} />
        </div>
        <Fields data={item} set={patch} spec={{ notes: ["Notes for customer", "note"] }} />
        <div className="q-options">
          <Toggle label="Labour work" value={item.labour} set={(labour) => patch({ ...item, labour })} />
          <Toggle label="Add GST" value={item.taxable !== false} set={(taxable) => patch({ ...item, taxable })} />
          {floors && (
            <Toggle
              label="No extra for upper floors"
              value={item.exclude}
              set={(exclude) => patch({ ...item, exclude })}
            />
          )}
        </div>
        {floors && !item.exclude && (
          <Fields
            data={item}
            set={patch}
            spec={{ override: [`Custom floor charge (${settings.fixed ? "₹" : "%"})`, "decimal"] }}
          />
        )}
      </div>
    </Sheet>
  );
}

function Item({ item, index, q, set, book, save, reduce }) {
  const [calculating, show] = useState(false);
  const [menu, setMenu] = useState(false);
  const [details, setDetails] = useState(false);
  const list = q.items;
  const patch = (x) => set(replaceAt(list, index, x));
  const result = attempt(() => line(item, q.settings));
  const ref = book.services.find((s) => s.id === item.id);
  const calculable = units.slice(0, 4).includes(item.unit);
  const floors = q.settings.floors && item.labour && !item.exclude;
  const act = (fn) => () => {
    setMenu(false);
    fn();
  };
  return (
    <motion.article
      className="list-card q-stack q-item"
      data-index={index}
      exit={reduce ? undefined : { opacity: 0, transform: "scale(.97)" }}
      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className="q-item-head">
        {list.length > 1 && <SortHandle index={index} onMove={(to) => set(move(list, index, to))} />}
        <div className="q-item-title">
          <strong>{item.name}</strong>
          {(item.room || item.area) && <small>{[item.room, item.area].filter(Boolean).join(" · ")}</small>}
        </div>
        <IconButton icon={Ellipsis} label={`Options for ${item.name}`} onClick={() => setMenu(true)} />
      </div>
      <div className="q-pair">
        <Field
          label={`Quantity (${item.unit})`}
          className="tnum"
          inputMode="decimal"
          maxLength={14}
          value={item.qty}
          onChange={(e) => patch({ ...item, qty: e.target.value })}
          suffix={
            calculable ? (
              <span className="q-qty-suffix">
                <IconButton icon={Calculator} label="Calculate quantity" onClick={() => show(true)} />
              </span>
            ) : undefined
          }
        />
        <Field
          label="Rate"
          prefix="₹"
          className="tnum"
          inputMode="decimal"
          maxLength={14}
          value={item.rate}
          onChange={(e) => patch({ ...item, rate: e.target.value })}
        />
      </div>
      {floors && (
        <Field
          as="select"
          label="Floor"
          value={String(item.floor ?? "0")}
          onChange={(e) => patch({ ...item, floor: e.target.value })}
        >
          {floorOptions(item.floor).map((n) => (
            <option key={n} value={n}>
              {floorName(n)}
            </option>
          ))}
        </Field>
      )}
      {ref && ref.rate !== item.rate && (
        <button
          type="button"
          className="q-link"
          onClick={() =>
            save({
              ...book,
              services: book.services.map((s) => (s === ref ? { ...s, rate: item.rate, updated: today() } : s)),
            })
          }
        >
          Save this rate to my rate card
        </button>
      )}
      {result.error ? (
        <Notice>{result.error}</Notice>
      ) : (
        <div className="q-item-total tnum">
          <small>
            {result.value.extra
              ? `${money(result.value.base)} + ${money(result.value.extra)} floor labour`
              : "Amount"}
          </small>
          <strong key={result.value.total}>{money(result.value.total)}</strong>
        </div>
      )}
      <Sheet open={menu} onClose={() => setMenu(false)} title={item.name}>
        <Row icon={SlidersHorizontal} title="Edit details" onClick={act(() => setDetails(true))} />
        <Row
          icon={Copy}
          title="Duplicate"
          onClick={act(() =>
            set([...list.slice(0, index + 1), { ...item, key: newKey() }, ...list.slice(index + 1)]),
          )}
        />
        {index > 0 && (
          <Row icon={ArrowUp} title="Move up" onClick={act(() => set(move(list, index, index - 1)))} />
        )}
        {index < list.length - 1 && (
          <Row icon={ArrowDown} title="Move down" onClick={act(() => set(move(list, index, index + 1)))} />
        )}
        <Row icon={Trash2} danger title="Remove" onClick={act(() => set(list.filter((_, i) => i !== index)))} />
      </Sheet>
      {details && (
        <ItemDetails item={item} patch={patch} settings={q.settings} onClose={() => setDetails(false)} />
      )}
      {calculating && (
        <CalculatorSheet
          open
          item={item}
          onClose={() => show(false)}
          apply={(x) => {
            patch(x);
            show(false);
          }}
        />
      )}
    </motion.article>
  );
}

const rupees = (v) => money(Math.round(Number(v || 0) * 100));
function Adjustments({ q, set }) {
  const [panel, open] = useState(null);
  const [charge, setCharge] = useState(null);
  const close = () => {
    open(null);
    setCharge(null);
  };
  const discount =
    Number(q.discount) > 0
      ? q.discountType === "%"
        ? `${q.discount}% off`
        : `${rupees(q.discount)} off`
      : "None";
  const tax = q.tax === "Off" ? "Off" : `${q.gst || 0}% ${q.tax === "Inclusive" ? "included" : "added"}`;
  const saveCharge = () => {
    const i = charge.index;
    const next = { name: charge.name, amount: charge.amount, taxable: charge.taxable };
    set({ ...q, charges: i < 0 ? [...q.charges, next] : replaceAt(q.charges, i, next) });
    close();
  };
  return (
    <section className="q-adjust" aria-labelledby="q-adjust-h">
      <h2 id="q-adjust-h">Adjustments</h2>
      <div className="list-card q-adjust-list">
        {q.charges.map((c, i) => (
          <Row
            key={i}
            title={c.name}
            meta={<strong className="tnum">{rupees(c.amount)}</strong>}
            onClick={() => {
              setCharge({ ...c, index: i });
              open("charge");
            }}
            chevron={false}
          />
        ))}
        <Row
          icon={Plus}
          title="Add extra charge"
          subtitle="Transport, scaffolding and others"
          onClick={() => {
            setCharge({ index: -1, name: extras[0], amount: "", taxable: true });
            open("charge");
          }}
        />
        <Row icon={Percent} title="Discount" meta={discount} onClick={() => open("discount")} />
        <Row icon={Receipt} title="GST" meta={tax} onClick={() => open("tax")} />
      </div>
      <Sheet
        open={panel === "charge"}
        onClose={close}
        title={charge?.index < 0 ? "Extra charge" : "Edit charge"}
        footer={
          <div className="q-service-footer">
            {charge?.index >= 0 && (
              <IconButton
                className="is-soft"
                icon={Trash2}
                label="Remove charge"
                onClick={() => {
                  set({ ...q, charges: q.charges.filter((_, n) => n !== charge.index) });
                  close();
                }}
              />
            )}
            <Button block disabled={!charge?.name?.trim() || charge?.amount === ""} onClick={saveCharge}>
              Save charge
            </Button>
          </div>
        }
      >
        {charge && (
          <div className="q-stack">
            <Field
              label="Charge"
              list="q-charge-names"
              value={charge.name}
              onChange={(e) => setCharge({ ...charge, name: e.target.value })}
            />
            <datalist id="q-charge-names">
              {extras.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </datalist>
            <Field
              label="Amount"
              prefix="₹"
              inputMode="decimal"
              className="tnum"
              maxLength={14}
              value={charge.amount}
              onChange={(e) => setCharge({ ...charge, amount: e.target.value })}
            />
            {q.tax !== "Off" && (
              <Toggle
                label="Add GST"
                value={charge.taxable}
                set={(taxable) => setCharge({ ...charge, taxable })}
              />
            )}
          </div>
        )}
      </Sheet>
      <Sheet
        open={panel === "discount"}
        onClose={close}
        title="Discount"
        footer={
          <Button block onClick={close}>
            Done
          </Button>
        }
      >
        <div className="q-stack">
          <Segmented
            label="Discount type"
            value={q.discountType}
            onChange={(discountType) => set({ ...q, discountType })}
            options={[
              { value: "%", label: "Percent" },
              { value: "₹", label: "Rupees" },
            ]}
          />
          <Field
            label={q.discountType === "%" ? "Discount (%)" : "Discount (₹)"}
            inputMode="decimal"
            className="tnum"
            maxLength={14}
            value={q.discount}
            onChange={(e) => set({ ...q, discount: e.target.value })}
          />
        </div>
      </Sheet>
      <Sheet
        open={panel === "tax"}
        onClose={close}
        title="GST"
        footer={
          <Button block onClick={close}>
            Done
          </Button>
        }
      >
        <div className="q-stack">
          <Segmented
            label="GST"
            value={q.tax}
            onChange={(tax) => set({ ...q, tax })}
            options={[
              { value: "Off", label: "None" },
              { value: "Exclusive", label: "Add" },
              { value: "Inclusive", label: "Included" },
            ]}
          />
          {q.tax !== "Off" && (
            <Field
              label="GST rate (%)"
              inputMode="decimal"
              className="tnum"
              maxLength={6}
              value={q.gst}
              onChange={(e) => set({ ...q, gst: e.target.value })}
              hint={
                q.tax === "Inclusive"
                  ? "Prices already include GST. It is shown separately."
                  : "GST is added on top of the total."
              }
            />
          )}
        </div>
      </Sheet>
    </section>
  );
}

function FloorCharges({ q, set }) {
  const [open, setOpen] = useState(false);
  const s = q.settings;
  const summary = s.floors ? `${s.fixed ? rupees(s.step) : `${s.step || 0}%`} more per floor` : "Off";
  return (
    <>
      <div className="list-card q-floor-card">
        <Toggle
          label={
            <>
              <span>Extra for upper floors</span>
              <small>{summary}</small>
            </>
          }
          value={s.floors}
          set={(floors) => set({ ...q, settings: { ...s, floors } })}
        />
        {s.floors && (
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            Change rates
          </Button>
        )}
      </div>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Floor charges"
        footer={
          <Button block onClick={() => setOpen(false)}>
            Done
          </Button>
        }
      >
        <Settings quote hideToggle data={s} set={(settings) => set({ ...q, settings })} />
      </Sheet>
    </>
  );
}

export function Items({ q, set, book, save }) {
  const reduce = useReducedMotion();
  const result = attempt(() => price(q));
  const lines = result.value
    ? summary(result.value, q).filter(
        ([label, value]) =>
          (value || label === "Grand total") && !(label === "Remaining balance" && !result.value.advance),
      )
    : [];
  return (
    <div className="q-stack q-items">
      <FloorCharges q={q} set={set} />
      <div className="q-stack q-item-list">
        <AnimatePresence>
          {q.items.map((item, index) => (
            <Item
              key={item.key}
              {...{ item, index, q, book, save, reduce }}
              set={(items) => set({ ...q, items })}
            />
          ))}
        </AnimatePresence>
      </div>
      <Adjustments q={q} set={set} />
      {result.error ? (
        <Notice tone="error">{result.error}</Notice>
      ) : (
        <section className="q-summary tnum" aria-label="Quotation total">
          {lines.map(([label, value]) =>
            label === "Grand total" ? (
              <div key={label} className="q-grand">
                <span>{label}</span>
                <strong key={value}>{money(value)}</strong>
              </div>
            ) : (
              <div key={label} className="q-between">
                <span>{label}</span>
                <b>{money(value)}</b>
              </div>
            ),
          )}
        </section>
      )}
    </div>
  );
}
