import React, { useState, useRef, useEffect } from "react";
import { Check } from "lucide-react";
import { SubHero, Button, Field, StickyBar, Notice, Sheet, Row } from "../components/ui.jsx";
import { useApp } from "../app/context.js";
import { newKey } from "../api/client.js";
import { request } from "./api.js";
import { customerFields, Fields, duplicate } from "./controls.jsx";
import { Services, asItem } from "./Services.jsx";
import { Branding } from "./Brand.jsx";
import { Items } from "./Items.jsx";
import { Viewer } from "./Viewer.jsx";
import { validate, customerCheck } from "./schema.js";
import { amount, money, price } from "./pricing.js";
const steps = [
  "Customer & site",
  "Select services",
  "Measurements & pricing",
  "Branding & terms",
  "Preview quotation",
];
function Client({ q, set, book, save, busy }) {
  const { toast } = useApp();
  const c = q.customer;
  const existing = duplicate(book.customers, c);
  const pick = (customer) => {
    const { internal, archived, ...contact } = customer;
    set({ ...q, customer: contact });
  };
  const saveCustomer = async () => {
    const customer = { ...c, id: c.id || newKey() };
    if (await save({ ...book, customers: [...book.customers, customer] })) {
      pick(customer);
      toast("Customer saved");
    }
  };
  return (
    <>
      <div className="q-stack">
        <Field
          as="select"
          label="Saved customer"
          value={c.id || ""}
          onChange={(e) => pick(book.customers.find((x) => x.id === e.target.value) || {})}
        >
          <option value="">New customer</option>
          {book.customers
            .filter((x) => !x.archived || x.id === c.id)
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} {x.mobile}
              </option>
            ))}
        </Field>
        <Fields data={c} spec={customerFields} set={(customer) => set({ ...q, customer })} />
        {existing ? (
          <Button variant="secondary" size="sm" onClick={() => pick(existing)}>
            Use existing: {existing.name}
          </Button>
        ) : (
          !c.id && (
            <Button variant="secondary" size="sm" loading={busy} onClick={saveCustomer}>
              Save customer
            </Button>
          )
        )}
      </div>
      <h2 className="q-group-title">Site details</h2>
      <div className="q-stack">
        <Fields
          data={q.site}
          set={(site) => set({ ...q, site })}
          spec={{
            name: "Project / site name",
            address: "Site address",
            city: "City",
            pin: "PIN code",
            type: "Project type",
            architect: "Architect / designer",
            notes: ["Project notes", "note"],
          }}
        />
      </div>
      <div className="q-pair q-dates">
        <Fields data={q} set={set} spec={{ date: ["Quotation date", "date"], valid: ["Valid until", "date"] }} />
      </div>
    </>
  );
}
// Serialise pending saves, coalescing keystrokes; never write an older response over local edits.
function writer(record, notify) {
  let saved = record.data,
    latest = saved,
    version = record.version,
    inflight,
    timer;
  async function flush() {
    clearTimeout(timer);
    if (inflight) await inflight;
    while (saved !== latest) {
      if (inflight) {
        await inflight;
        continue;
      }
      const data = latest;
      inflight = request("save", { id: record.id, data, version })
        .then((r) => {
          version = r.version;
          saved = data;
        })
        .catch((e) => {
          notify(e.message);
          throw e;
        })
        .finally(() => {
          inflight = null;
        });
      await inflight;
    }
    notify("Saved");
    return version;
  }
  return {
    flush,
    dirty: () => latest !== saved,
    change(data) {
      latest = data;
      notify("Saving…");
      clearTimeout(timer);
      timer = setTimeout(() => flush().catch(() => {}), 450);
    },
  };
}
export function Editor({ record, book, bookVersion, save, busy, exit, complete }) {
  const { toast } = useApp();
  const [q, update] = useState(record.data),
    [step, go] = useState(0),
    [jump, open] = useState(false),
    [review, setReview] = useState(false),
    [working, work] = useState(false),
    [status, notify] = useState("Saved"),
    [ready, enable] = useState(false),
    [preview, show] = useState(null);
  const [queue] = useState(() => writer(record, notify));
  const direction = useRef(1);
  const set = (x) => {
    enable(false);
    update(x);
    queue.change(x);
  };
  useEffect(() => {
    const warn = (e) => {
      if (queue.dirty()) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const flush = () => queue.flush().catch(() => {});
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", flush);
      if (queue.dirty()) flush();
    };
  }, [queue]);
  useEffect(() => {
    if (step === 4 && status === "Saved")
      queue
        .flush()
        .then((version) => show({ ...record, data: q, version }))
        .catch(() => {});
  }, [step, q, status]);
  const selected = q.pending || [];
  const select = (pending) => set({ ...q, pending });
  const chosen = book.services.filter((s) => selected.includes(s.id) && s.active);
  function add(services, clear = false) {
    const items = [...q.items, ...services.map(asItem)];
    if (items.length > 500) throw Error("Select at most 500 line items.");
    set({ ...q, items, pending: clear ? [] : selected });
  }
  async function next(target) {
    if (working || busy) return;
    work(true);
    try {
      if (target > step) {
        customerCheck(q);
        if (duplicate(book.customers, q.customer)) throw Error("Select the matching saved customer first.");

        if (step === 1) {
          if (!book.confirmed && chosen.some((s) => s.id.startsWith("ref-"))) {
            if (!review) return setReview(true);
            if (!(await save({ ...book, confirmed: true }))) return;
            setReview(false);
          }
          if (chosen.length) {
            add(chosen, true);
          } else if (!q.items.length) throw Error("Select at least one service.");
        }
        if (step === 2) {
          if (q.items.some((x) => !x.name?.trim() || !x.unit?.trim()))
            throw Error("Enter a name and unit for every service.");
          if (!q.items.length) throw Error("Go back and add services.");
          price(q);
        }
        if (target >= 4) validate(q);
      }
      const version = await queue.flush();
      if (target < 0) return await exit();
      if (target === 5) {
        const r = await request("issue", { id: record.id, version, bookVersion });
        return complete({ ...record, data: q, total: price(q).total, issued: true, version: r.version });
      }
      direction.current = target < step ? -1 : 1;
      go(target);
      open(false);
      document.getElementById("main")?.scrollTo(0, 0);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      work(false);
    }
  }
  const failed = !["Saved", "Saving…"].includes(status);
  return (
    <div className="screen qm rewards bz-sub has-sticky">
      <SubHero
        title={record.number}
        centerTitle
        onBack={() => next(-1)}
        actions={
          <Button variant="ghost" size="sm" className="q-exit" onClick={() => next(-1)}>
            Exit
          </Button>
        }
        footer={
          <div className="q-progress">
            <ol className="q-steps" aria-label={`Step ${step + 1} of ${steps.length}: ${steps[step]}`}>
              {steps.map((name, i) => (
                <li
                  key={name}
                  className={i < step ? "is-done" : i === step ? "is-current" : undefined}
                  aria-current={i === step ? "step" : undefined}
                >
                  <span className="q-dot" aria-hidden="true">
                    {i < step ? <Check size={12} strokeWidth={2.5} /> : null}
                  </span>
                  <span className="sr-only">
                    {name}
                    {i < step ? ", done" : ""}
                  </span>
                </li>
              ))}
            </ol>
            <div className="q-between">
              <span>{steps[step]}</span>
              <span role="status">{failed ? "Not saved" : status}</span>
            </div>
          </div>
        }
      />
      <div className="rewards-sheet q-content">
        {failed && (
          <>
            <Notice tone="error">{status}</Notice>
            <Button variant="secondary" onClick={() => queue.flush().catch(() => {})}>
              Retry save
            </Button>
          </>
        )}
        <div key={step} className={`q-stack q-enter ${direction.current < 0 ? "reverse" : ""}`} inert={working}>
          {step !== 1 && (
            <div className="q-between">
              <h2>{steps[step]}</h2>
              {step === 4 && (
                <Button variant="secondary" size="sm" onClick={() => open(true)}>
                  Edit
                </Button>
              )}
            </div>
          )}
          {step === 0 && <Client {...{ q, set, book, save, busy }} />}
          {step === 1 && (
            <Services
              {...{ book, save, busy, selected, select }}
              added={q.items}
              onAdd={(services) => {
                add(services);
                toast("Service added");
              }}
            />
          )}
          {step === 2 && <Items {...{ q, set, book, save }} />}
          {step === 3 && (
            <>
              <small>Changes here apply to this quotation only.</small>
              <Branding profile={q.profile} set={(profile) => set({ ...q, profile })} />
            </>
          )}
          {step === 4 && preview && (
            <Viewer
              record={preview}
              set={set}
              onReady={(v) => {
                if (preview.data === q) enable(v);
              }}
            />
          )}
        </div>
      </div>
      <StickyBar>
        {step > 0 && (
          <Button variant="secondary" disabled={working} onClick={() => next(step - 1)}>
            Back
          </Button>
        )}
        <Button
          block
          loading={working}
          disabled={
            busy ||
            (step === 1 && !chosen.length && !q.items.length) ||
            (step === 4 && (!ready || preview?.data !== q))
          }
          onClick={() => next(step + 1)}
        >
          {step === 4 ? (
            "Generate PDF"
          ) : step === 3 ? (
            "Preview PDF"
          ) : step === 1 ? (
            <span key={chosen.length} className="q-count">
              {chosen.length
                ? `Add selected (${chosen.length})`
                : q.items.length
                  ? `Continue (${q.items.length})`
                  : "Add selected"}
            </span>
          ) : (
            "Continue"
          )}
        </Button>
      </StickyBar>
      <Sheet
        open={review}
        title="Review reference rates"
        onClose={() => !working && setReview(false)}
        footer={
          <Button block loading={working} onClick={() => next(2)}>
            Confirm rates
          </Button>
        }
      >
        <p className="sheet-note">You can adjust these rates in the next step before creating your quotation.</p>
        {chosen.map((s) => (
          <Row
            key={s.id}
            title={s.name}
            subtitle={s.unit}
            meta={<strong className="tnum">{money(+amount(s.rate))}</strong>}
          />
        ))}
      </Sheet>
      <Sheet open={jump} title="Edit quotation" onClose={() => open(false)}>
        {steps.slice(0, 4).map((s, i) => (
          <Row key={s} title={s} onClick={() => next(i)} />
        ))}
      </Sheet>
    </div>
  );
}
