import React, { useState } from "react";
import {
  Star,
  Plus,
  Pencil,
  FileDown,
  Copy,
  HardHat,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Check,
} from "lucide-react";
import Decimal from "decimal.js";
import { Button, Field, Filters, IconButton, Sheet, EmptyState, Notice } from "../components/ui.jsx";
import { newKey } from "../api/client.js";
import { Fields, Find, Toggle } from "./controls.jsx";
import { money, decimal, amount } from "./pricing.js";
import { today, units } from "./catalog.js";
import { formatDate } from "../lib/format.js";
import { useApp } from "../app/context.js";
export function Unit({ data, set }) {
  const [custom, choose] = useState(!units.includes(data.unit));
  return (
    <>
      <Field
        as="select"
        label="Unit"
        value={custom ? "Custom" : data.unit}
        onChange={(e) => {
          const c = e.target.value === "Custom";
          choose(c);
          set({ ...data, unit: c ? "" : e.target.value });
        }}
      >
        {[...units, "Custom"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </Field>
      {custom && <Fields data={data} set={set} spec={{ unit: "Custom unit" }} />}
    </>
  );
}
function ServiceIllustration({ category }) {
  const moulding = category === "Moulding";
  const polish = category === "Polishing";
  return (
    <svg className="q-service-art" viewBox="0 0 96 82" aria-hidden="true">
      <path fill="currentColor" opacity=".1" d="M3 56 48 33 94 56 48 80Z" />
      <g stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round">
        <path fill="var(--surface)" d="M6 42 48 21 90 42v9L48 73 6 51Z" />
        <path fill="currentColor" opacity=".22" d="M48 64 90 42v9L48 73Z" />
        <path fill="none" d="m6 42 42 22 42-22M48 64v9" />
        {moulding ? (
          <>
            <path fill="var(--brand)" d="m10 38 42-22 15 8c0 7 5 10 13 10v6L38 62 10 48Z" />
            <path fill="var(--surface)" d="m10 38 15 8c0 7 5 10 13 10v6L10 48Z" />
            <path fill="none" d="m25 46 42-22M38 56l42-22" />
          </>
        ) : (
          <>
            <path fill="var(--surface)" d="M6 30 48 9 90 30v6L48 58 6 36Z" />
            <path fill="var(--selected)" d="M6 30 48 9 90 30 48 52Z" />
            <path fill="none" d="M48 52v6" />
            {polish ? (
              <path
                fill="var(--brand)"
                d="M47 13Q49 28 63 30 49 32 47 47 45 32 31 30 45 28 47 13ZM72 5Q73 13 81 14 73 15 72 23 71 15 63 14 71 13 72 5Z"
              />
            ) : (
              <>
                <path fill="var(--brand)" d="m48 31 21-11 21 10-21 11Z" />
                <path fill="none" d="m27 20 42 21v6m-42 0v-6l42-21" />
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}

function ServiceDetails({ service, set, categories, existing, oneTime, busy, onSave }) {
  const { toast } = useApp();
  const close = () => set(null);
  function submit() {
    try {
      decimal(service.rate, "Rate");
      if (!service.name.trim() || !service.unit.trim() || !service.category.trim())
        throw Error("Enter service name, category and unit.");
      onSave();
    } catch (e) {
      toast(e.message, "error");
    }
  }
  const footer = service && (
    <div className="q-service-footer">
      {existing && (
        <IconButton
          className="is-soft"
          icon={Copy}
          label="Duplicate service"
          disabled={busy}
          onClick={() =>
            set({ ...service, id: newKey(), name: `${service.name} copy`, updated: undefined, recent: undefined })
          }
        />
      )}
      <Button block loading={busy} onClick={submit}>
        {oneTime ? "Add to quotation" : "Save service"}
      </Button>
    </div>
  );
  return (
    <Sheet
      open={!!service}
      onClose={close}
      title={oneTime ? "One-time service" : existing ? "Service details" : "New service"}
      footer={footer}
    >
      {service && (
        <div className="q-stack q-service-editor" key={service.id}>
          <div className="q-service-card">
            <div className="q-service-heading">
              <div>
                <small>{service.category || "Custom service"}</small>
                <strong>{service.name || "New service"}</strong>
              </div>
              <ServiceIllustration category={service.category} />
            </div>
            <div className="q-pair">
              <Field
                label="Rate (₹)"
                prefix="₹"
                className="tnum"
                inputMode="decimal"
                placeholder="0.00"
                value={service.rate}
                onChange={(e) => set({ ...service, rate: e.target.value })}
              />
              <Unit data={service} set={set} />
            </div>
          </div>
          <details className="q-block" open={!existing}>
            <summary>
              <span>
                <Pencil size={20} strokeWidth={1.75} aria-hidden /> Service information
              </span>
            </summary>
            <div className="q-stack">
              <Fields data={service} set={set} spec={{ name: "Service name" }} />
              <Field
                label="Category"
                list="q-categories"
                hint="Choose a category or type a new one."
                value={service.category}
                onChange={(e) => set({ ...service, category: e.target.value })}
              />
              <datalist id="q-categories">
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </datalist>
              <Fields data={service} set={set} spec={{ description: ["Description (optional)", "note"] }} />
            </div>
          </details>
          <div className="q-service-options">
            <Toggle
              value={service.labour}
              set={(labour) => set({ ...service, labour })}
              label={
                <>
                  <HardHat size={20} strokeWidth={1.75} aria-hidden />
                  <span>
                    Labour service<small>Eligible for floor charges</small>
                  </span>
                </>
              }
            />
            {!oneTime && (
              <Toggle
                value={service.active}
                set={(active) => set({ ...service, active })}
                label={
                  <>
                    <BookOpen size={20} strokeWidth={1.75} aria-hidden />
                    <span>
                      Active<small>Show in new quotations</small>
                    </span>
                  </>
                }
              />
            )}
          </div>
          {service.updated && (
            <small className="q-service-date tnum">
              <CalendarDays size={16} strokeWidth={1.75} aria-hidden />
              Updated {formatDate(service.updated)}
            </small>
          )}
        </div>
      )}
    </Sheet>
  );
}

const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/molding/g, "moulding")
    .replace(/marbel/g, "marble")
    .replace(/graniet/g, "granite")
    .replace(/polishng/g, "polishing")
    .replace(/fixin(g)?/g, "fix")
    .replace(/[^\p{L}\d]/gu, "");
export const asItem = (s) => ({ ...s, key: newKey(), qty: "1", floor: "0", taxable: true, rows: [] });
export function Services({ book, save, onAdd, selected = [], select, exportPDF, busy, added = [] }) {
  const { toast } = useApp();
  const [query, search] = useState(""),
    [cat, filter] = useState("All"),
    [edit, setEdit] = useState(null),
    [bulk, setBulk] = useState(null);
  const services = book.services;
  const categories = [...new Set(services.map((s) => s.category))];
  const options = [
    "All",
    ...(onAdd ? ["Selected"] : []),
    "Favourites",
    "Recent",
    ...categories,
    ...(onAdd ? [] : ["Inactive"]),
  ];
  const searching = normalize(query);
  const matchingAdded = added.filter((item) => normalize(item.name + " " + item.category).includes(searching));
  const pickerTools = React.useRef(null);
  const resetList = () => {
    if (
      pickerTools.current?.getBoundingClientRect().top <=
      document.getElementById("main")?.getBoundingClientRect().top + 1
    ) {
      pickerTools.current.scrollIntoView({ block: "start" });
    }
  };
  const visible = services.filter(
    (s) =>
      (cat === "Inactive" ? !s.active : s.active) &&
      (cat === "All" ||
        cat === "Inactive" ||
        cat === s.category ||
        (cat === "Selected" && selected.includes(s.id)) ||
        (cat === "Recent" && s.recent) ||
        (cat === "Favourites" && s.favourite)) &&
      normalize(s.name + " " + s.category + " " + (s.description || "")).includes(searching),
  );
  if (cat === "Recent") visible.sort((a, b) => b.recent.localeCompare(a.recent));
  const update = async (changes) => {
    const next = services
      .map((s) => changes.find((c) => c.id === s.id) || s)
      .concat(changes.filter((c) => !services.some((s) => s.id === c.id)));
    if (await save({ ...book, services: next })) {
      setEdit(null);
      setBulk(null);
    }
  };
  const newService = () =>
    setEdit({
      id: newKey(),
      name: "",
      category: categories.includes(cat) ? cat : "Installation and Fixing",
      unit: units[0],
      rate: "",
      active: true,
      labour: true,
    });
  const chosen = services.filter((s) => selected.includes(s.id));
  function apply() {
    try {
      const diff = decimal(bulk.value, "Adjustment");
      const sign = bulk.direction === "Decrease" ? -1 : 1;
      update(
        chosen.map((s) => {
          const value = new Decimal(s.rate);
          const change = bulk.mode === "%" ? value.times(diff).div(100) : diff;
          return {
            ...s,
            rate: (bulk.mode === "Set rate" ? diff : value.plus(change.times(sign))).toFixed(2),
            updated: today(),
          };
        }),
      );
    } catch (e) {
      toast(e.message, "error");
    }
  }
  const toggle = (id) => select(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const allVisible = visible.length > 0 && visible.every((s) => selected.includes(s.id));
  const toggleVisible = () =>
    select(
      allVisible
        ? selected.filter((id) => !visible.some((s) => s.id === id))
        : [...new Set([...selected, ...visible.map((s) => s.id)])],
    );
  const groups = (cat === "Recent" ? ["Recently used"] : categories)
    .map((category) => ({
      category,
      rows: visible.filter((s) => cat === "Recent" || s.category === category),
    }))
    .filter((group) => group.rows.length);
  const controls = (
    <>
      <Find
        label="Search services"
        value={query}
        set={(text) => {
          resetList();
          search(text);
        }}
      />
      <Filters
        options={options.map((value) => ({
          value,
          label: value,
          count: value === "Selected" ? chosen.length + added.length : undefined,
        }))}
        label="Services"
        value={cat}
        onChange={(value) => {
          resetList();
          filter(value);
        }}
      />
    </>
  );
  if (onAdd)
    return (
      <div className="q-stack q-picker">
        <div className="q-between q-picker-title">
          <h2>Select services</h2>
          <Button size="sm" variant="secondary" icon={Plus} onClick={newService}>
            Custom
          </Button>
        </div>
        <div className="q-picker-search" ref={pickerTools}>
          {controls}
        </div>
        {cat === "Selected" && matchingAdded.length > 0 && (
          <section className="q-existing">
            <h3>Already added</h3>
            {matchingAdded.map((item) => (
              <div key={item.key}>
                <Check size={16} strokeWidth={1.75} aria-hidden />
                {item.name}
              </div>
            ))}
            <small>Edit or remove these in the next step.</small>
          </section>
        )}
        {visible.length > 0 ? (
          <div className="q-between q-picker-tools">
            <span className="tnum" role="status">
              {visible.length} {visible.length === 1 ? "service" : "services"}
            </span>
            <Button size="sm" variant="ghost" onClick={toggleVisible}>
              {allVisible ? "Clear selection" : "Select all"}
            </Button>
          </div>
        ) : (
          !(cat === "Selected" && matchingAdded.length) && (
            <EmptyState
              title={cat === "Selected" ? "No services selected" : "No matching services"}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    filter("All");
                    search("");
                  }}
                >
                  Show all services
                </Button>
              }
            />
          )
        )}
        {groups.map(({ category, rows }) => (
          <details key={cat + ":" + category + ":" + Boolean(searching)} className="q-picker-group" open>
            <summary>
              <ServiceIllustration category={category} />
              <span>{category}</span>
              <ChevronDown size={20} strokeWidth={1.75} aria-hidden />
            </summary>
            {rows.map((s) => (
              <div key={s.id} className="q-service" data-selected={selected.includes(s.id)}>
                <label>
                  <span className="tmt-check">
                    <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggle(s.id)} />
                    <span aria-hidden />
                  </span>
                  <span className="q-pick-name">
                    {s.name}
                    <small className="tnum">
                      <b>{money(+amount(s.rate))}</b> / {s.unit}
                    </small>
                    {s.description && <small>{s.description}</small>}
                  </span>
                </label>
                <IconButton
                  label={`Favourite ${s.name}`}
                  aria-pressed={!!s.favourite}
                  disabled={busy}
                  icon={Star}
                  onClick={() => update([{ ...s, favourite: !s.favourite }])}
                />
              </div>
            ))}
          </details>
        ))}
        <ServiceDetails
          service={edit}
          set={setEdit}
          categories={categories}
          oneTime
          busy={busy}
          onSave={() => {
            onAdd([edit]);
            setEdit(null);
          }}
        />
      </div>
    );
  return (
    <div className="q-stack q-catalog">
      {!book.confirmed && (
        <Notice>
          Review the reference rates before use.
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => save({ ...book, confirmed: true })}>
            Confirm rates
          </Button>
        </Notice>
      )}
      <div className="q-between q-create">
        <Button size="sm" variant="secondary" icon={Plus} onClick={newService}>
          Add service
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={FileDown}
          onClick={() => exportPDF(chosen.length ? chosen : services.filter((s) => s.active))}
        >
          PDF
        </Button>
      </div>
      {controls}
      <div className="q-between q-bulk">
        <Button size="sm" variant="ghost" onClick={toggleVisible}>
          {allVisible ? "Clear visible" : "Select visible"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!chosen.length}
          onClick={() => setBulk({ value: "", direction: "Increase", mode: "%" })}
        >
          Edit rates ({chosen.length})
        </Button>
      </div>
      {!visible.length && <EmptyState title="No matching services" />}
      {groups.map(({ category, rows: group }) => (
        <details key={category} className="q-rate-group" open>
          <summary>
            <span className="q-rate-title">{category}</span>
            <span className="q-rate-count tnum">{group.length}</span>
            <ChevronDown size={20} strokeWidth={1.75} aria-hidden />
          </summary>
          {group.map((s) => (
            <div className="q-rate-row" key={s.id} data-selected={selected.includes(s.id)}>
              <label>
                <span className="tmt-check">
                  <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggle(s.id)} />
                  <span aria-hidden />
                </span>
                <span className="q-pick-name">
                  {s.name}
                  <small className="tnum">
                    <b>{money(+amount(s.rate))}</b> / {s.unit}
                  </small>
                  {s.description && <small>{s.description}</small>}
                </span>
              </label>
              <div className="q-rate-actions">
                <IconButton
                  label={`Favourite ${s.name}`}
                  aria-pressed={!!s.favourite}
                  disabled={busy}
                  icon={Star}
                  onClick={() => update([{ ...s, favourite: !s.favourite }])}
                />
                <IconButton icon={Pencil} label={`Edit ${s.name}`} onClick={() => setEdit(s)} />
              </div>
            </div>
          ))}
        </details>
      ))}
      <ServiceDetails
        service={edit}
        set={setEdit}
        categories={categories}
        existing={services.some((s) => s.id === edit?.id)}
        busy={busy}
        onSave={() => update([{ ...edit, updated: today() }])}
      />
      <Sheet open={!!bulk} onClose={() => setBulk(null)} title="Adjust selected rates">
        {bulk && (
          <div className="q-stack">
            <Fields
              data={bulk}
              set={setBulk}
              spec={{
                mode: ["Adjustment", ["%", "₹", "Set rate"]],
                ...(bulk.mode !== "Set rate" && { direction: ["Direction", ["Increase", "Decrease"]] }),
                value: ["Value", "decimal"],
              }}
            />
            <Button loading={busy} onClick={apply}>
              Update {chosen.length} rates
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
