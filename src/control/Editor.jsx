import React, { useState, useEffect } from "react";
import { Button } from "../components/ui.jsx";
import { PRODUCTS } from "../data/seed.js";
import { Action, Input, Facts, products, roles, call, ist, date, split } from "./common.jsx";
import { Promotion, SchemeCard } from "./Promotions.jsx";

const steps = [
  "Basic information",
  "Target audience",
  "Eligible products",
  "Qualification rules",
  "Reward configuration",
  "Banner design",
  "Preview and publish",
];
const defaults = {
  name: "",
  start: Date.now(),
  end: Date.now() + 30 * 86400000,
  roles: ["contractor"],
  cities: [],
  states: [],
  users: [],
  groups: [],
};
const scheme = {
  ...defaults,
  kind: "scheme",
  unit: "bags",
  monthly: false,
  repeat: false,
  limit: 1,
  cumulative: true,
  milestones: [{ target: 5000, value: 5000 }],
  automatic: true,
  type: "Bonus points",
  products: [],
  categories: [],
  batches: [],
};
const banner = {
  ...defaults,
  kind: "banner",
  placement: "Home",
  action: "Page",
  destination: "/rewards",
  priority: 1,
  align: "left",
  size: 24,
  crop: 50,
  color: "#a32e0c",
  cta: "View rewards",
  scheme: "",
};

function Upload({ label, onChange, value }) {
  const [msg, set] = useState("");
  async function upload(file) {
    if (!file) return;
    if (file.size > 2800000) return set("Choose an image under 2.8 MB.");
    set("Uploading…");
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const { id } = await call("upload", { data: reader.result.split(",")[1] });
        onChange(id);
        set("");
      } catch (e) {
        set(e.message);
      }
    };
    reader.readAsDataURL(file);
  }
  return (
    <div className="cc-stack">
      <label className="cc-field">
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => upload(e.target.files[0])}
        />
      </label>
      {msg}
      {value && (
        <button className="cc-link" onClick={() => onChange("")}>
          Remove image
        </button>
      )}
    </div>
  );
}
function choices(c, set, k, options) {
  return (
    <div className="cc-flex cc-wrap">
      {Object.entries(options).map(([id, label]) => (
        <label className="cc-flex" key={id}>
          <input
            type="checkbox"
            checked={c[k].includes(id)}
            onChange={(e) =>
              set({ ...c, [k]: e.target.checked ? [...c[k], id] : c[k].filter((x) => x !== id) })
            }
          />
          {label}
        </label>
      ))}
    </div>
  );
}
function fields(c, set) {
  return (k, label, options, type, rest) => (
    <Input
      label={label}
      value={type === "datetime-local" ? ist(c[k]) : c[k]}
      options={options}
      type={type}
      change={(v) =>
        set((o) => ({ ...o, [k]: type === "datetime-local" ? (v ? Date.parse(v + ":00+05:30") : o[k]) : v }))
      }
      {...rest}
    />
  );
}
function Tags({ c, set, k, label }) {
  const [value, change] = useState(c[k].join(", "));
  return (
    <Input
      label={label + " (comma separated)"}
      value={value}
      change={(v) => {
        change(v);
        set({ ...c, [k]: split(v) });
      }}
    />
  );
}
function Design({ c, set, schemes, attached }) {
  const f = fields(c, set);
  return (
    <>
      <Promotion config={c} admin />
      {["image", "desktop", "logo"].map((k, i) => (
        <Upload
          key={k}
          label={["Mobile image or finished artwork", "Desktop image", "Logo"][i]}
          value={c[k]}
          onChange={(id) => set((o) => ({ ...o, [k]: id }))}
        />
      ))}
      {f("title", "Banner title")}
      {f("subtitle", "Subtitle")}
      {f("cta", "CTA label")}
      <div className="cc-fields">
        {f("color", "Background", null, "color")}
        {f("align", "Text position", ["left", "center", "right"])}
        {f("size", "Title size", null, "number", { min: 14, max: 36 })}
        {f("crop", "Image crop position", null, "range", { min: 0, max: 100 })}
        {f("placement", "Placement", ["Home", "Rewards", "Schemes", "Pop-up", "Campaign"])}
        {f("priority", "Priority (lowest first)", null, "number")}
      </div>
      {!attached && (
        <>
          {f("scheme", "Associated scheme", {
            "": "None",
            ...Object.fromEntries(schemes.map((s) => [s.id, s.name])),
          })}
          {f("action", "CTA action", ["Scheme", "Product", "Reward", "Page", "External"])}
          {c.action !== "Scheme" &&
            f(
              "destination",
              c.action === "External"
                ? "Approved HTTPS URL"
                : c.action === "Reward"
                  ? "Reward path (/tours/id or /gifts/id)"
                  : "Destination",
              c.action === "Page"
                ? ["/", "/wallet", "/products", "/rewards", "/business", "/claims"]
                : c.action === "Product"
                  ? products
                  : null,
            )}
        </>
      )}
    </>
  );
}
export default function Editor({ data, row, type, mutate, busy }) {
  const isScheme = type === "editScheme";
  const [c, set] = useState({ ...(isScheme ? scheme : banner), ...row }),
    [step, next] = useState(0),
    [ad, edit] = useState({ ...banner, action: "Scheme", cta: "View scheme" }),
    [attach, toggle] = useState(false),
    [count, estimate] = useState(0);
  const f = fields(c, set),
    last = isScheme ? 6 : 3;
  useEffect(() => {
    if (step === last)
      call("estimate", c)
        .then(estimate)
        .catch(() => estimate("Unavailable"));
  }, [step]);
  const check = (k, label) => (
    <label className="cc-flex">
      <input type="checkbox" checked={c[k]} onChange={(e) => set({ ...c, [k]: e.target.checked })} />
      {label}
    </label>
  );
  const save = (status) =>
    mutate(
      "campaign",
      { ...c, status, ...(attach && { ad }) },
      status === "Published"
        ? `Publish ${c.name} on ${date(c.start)}?${isScheme ? " Published qualification rules are locked." : ""}`
        : null,
    );
  return (
    <>
      <small>
        Step {step + 1} of {last + 1} · Asia/Kolkata
      </small>
      <h2>{isScheme ? steps[step] : [steps[0], steps[1], steps[5], steps[6]][step]}</h2>
      {step === 0 && (
        <>
          {f("name", isScheme ? "Scheme name" : "Banner name")}
          {isScheme && (
            <>
              {f("description", "Short description")}
              {f("details", "Detailed description", null, "textarea")}
              {f("terms", "Terms and conditions", null, "textarea")}
            </>
          )}
          <div className="cc-fields">
            {f("start", "Publish from", null, "datetime-local")}
            {f("end", "End date and time", null, "datetime-local")}
          </div>
        </>
      )}
      {step === 1 && (
        <>
          {choices(c, set, "roles", { ...roles, architect: "Architects", engineer: "Engineers" })}
          <small>
            Leave optional filters blank to include everyone in these roles. Geographic and group restrictions
            apply together.
          </small>
          <details>
            <summary>Restrict to selected users</summary>
            {choices(
              c,
              set,
              "users",
              Object.fromEntries(
                data.people
                  .filter((u) => c.roles.includes(u.profession || u.role))
                  .map((u) => [u.id, u.name + " · " + u.mobile]),
              ),
            )}
          </details>
          {["cities", "states", "groups"].map((k) => (
            <Tags key={k} {...{ c, set, k, label: k }} />
          ))}
        </>
      )}
      {isScheme && step === 2 && (
        <>
          <small>Leave selections empty for all products.</small>
          {choices(c, set, "products", products)}
          <b>Categories</b>
          {choices(c, set, "categories", Object.fromEntries(PRODUCTS.map((p) => [p.category, p.category])))}
          <Tags c={c} set={set} k="batches" label="Manufacturing batches" />
        </>
      )}
      {isScheme && step === 3 && (
        <>
          {f("unit", "Measure verified activity in", ["bags", "coupons", "points"])}
          {check("monthly", "Reset progress each calendar month")}
          {check("repeat", "Repeat after the final milestone")}
          {c.repeat && f("limit", "Maximum reward cycles per user", null, "number")}
          {check("cumulative", "Cumulative rewards (otherwise highest only)")}
          <small>Highest only credits the difference when a higher milestone is reached.</small>
          {c.milestones.map((m, i) => (
            <div key={i} className="cc-fields">
              {["target", "value"].map((k) => (
                <Input
                  key={k}
                  label={k === "target" ? "Target quantity" : "Reward amount"}
                  type="number"
                  min={1}
                  value={m[k]}
                  change={(v) =>
                    set({ ...c, milestones: c.milestones.map((x, j) => (j === i ? { ...x, [k]: v } : x)) })
                  }
                />
              ))}
              {i > 0 && (
                <button
                  className="cc-link"
                  onClick={() => set({ ...c, milestones: c.milestones.filter((x, j) => j !== i) })}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <Action
            onClick={() =>
              set({
                ...c,
                milestones: [
                  ...c.milestones,
                  { target: c.milestones.at(-1).target * 2, value: c.milestones.at(-1).value * 2 },
                ],
              })
            }
          >
            Add milestone
          </Action>
        </>
      )}
      {isScheme && step === 4 && (
        <>
          <Input
            label="Reward type"
            value={c.type}
            options={["Bonus points", "Gift", "Trip", "Voucher", "Physical reward", "Custom"]}
            change={(type) => set({ ...c, type, automatic: type === "Bonus points" })}
          />
          {f("reward", "Reward details")}
          {c.type === "Bonus points" && check("automatic", "Automatically credit points")}
          <p>{c.automatic ? "Automatic distribution" : "Requires finance approval"}</p>
        </>
      )}
      {isScheme && step === 5 && (
        <>
          <label className="cc-flex">
            <input type="checkbox" checked={attach} onChange={(e) => toggle(e.target.checked)} />
            Create an associated banner
          </label>
          {attach && <Design c={ad} set={edit} attached />}
        </>
      )}
      {!isScheme && step === 2 && <Design c={c} set={set} schemes={data.schemes} />}
      {step === last && (
        <>
          <Facts
            items={{
              Name: c.name,
              Start: date(c.start),
              End: date(c.end),
              Audience: c.roles.join(", "),
              "Estimated users": count,
              Filters: [...c.cities, ...c.states, ...c.groups, ...c.users].join(", ") || "All",
            }}
          />
          {isScheme ? (
            <>
              <SchemeCard
                c={{
                  ...c,
                  target: c.milestones[0].target,
                  current: 0,
                  percent: 0,
                  remaining: c.milestones[0].target,
                }}
              />
              <Facts
                items={{
                  Products: [...c.products, ...c.categories, ...c.batches].join(", ") || "All",
                  Qualification: c.monthly ? "Monthly" : "Campaign period",
                  Frequency: c.repeat ? `Up to ${c.limit}` : "Once",
                  Milestones: c.cumulative ? "Cumulative" : "Highest",
                  Distribution: c.automatic ? "Automatic" : "Manual",
                }}
              />
              {c.milestones.map((m) => (
                <b key={m.target}>
                  {m.target} {c.unit} → {m.value} {c.type}
                </b>
              ))}
              {attach && <Promotion config={ad} admin />}
            </>
          ) : (
            <Promotion config={c} admin />
          )}
        </>
      )}
      <div className="cc-between cc-wrap">
        {step > 0 && <Action onClick={() => next(step - 1)}>Back</Action>}
        {step < last ? (
          <Button
            disabled={!c.name.trim() || c.end <= c.start || !c.roles.length}
            onClick={() => next(step + 1)}
          >
            Continue
          </Button>
        ) : (
          <>
            {(!row.id || row.status === "Draft") && (
              <Action disabled={busy} onClick={() => save("Draft")}>
                Save draft
              </Action>
            )}
            <Button disabled={busy} onClick={() => save("Published")}>
              {c.start > Date.now() ? "Schedule" : "Publish"}
            </Button>
          </>
        )}
      </div>
    </>
  );
}
