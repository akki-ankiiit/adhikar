import React, { useState, useRef } from "react";
import { Button, Sheet, Notice } from "../components/ui.jsx";
import { Block, Fields, Order, Toggle, replaceAt } from "./controls.jsx";
import { useApp } from "../app/context.js";
import { TemplatePicker } from "./TemplatePicker.jsx";
function Asset({ label, value, set }) {
  const { toast } = useApp();
  const canvas = useRef();
  const [crop, change] = useState(null);
  async function select(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5242880)
        throw Error("Choose a PNG, JPG or WebP up to 5 MB.");
      const image = await createImageBitmap(file);
      change({ image, zoom: 100, x: 50, y: 50 });
    } catch (e) {
      toast(e.message, "error");
    }
  }
  const close = () => {
    crop?.image.close();
    change(null);
  };
  function draw(c) {
    canvas.current = c;
    if (!c || !crop) return;
    const { image, zoom, x, y } = crop;
    const ctx = c.getContext("2d");
    const scale = (Math.min(c.width / image.width, c.height / image.height) * zoom) / 100;
    const w = image.width * scale,
      h = image.height * scale;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(image, ((c.width - w) * x) / 100, ((c.height - h) * y) / 100, w, h);
  }
  return (
    <div className="q-stack">
      <label className="q-file">
        {value ? "Replace " : ""}
        {label}
        <input aria-label={label} type="file" accept="image/png,image/jpeg,image/webp" onChange={select} />
      </label>
      {value && (
        <div className="q-between">
          <img src={value} alt={label} />
          <Button size="sm" variant="ghost" onClick={() => set("")}>
            Remove
          </Button>
        </div>
      )}
      <Sheet open={!!crop} title={`Crop ${label}`} onClose={close}>
        {crop && (
          <div className="q-stack">
            <canvas
              style={{ width: "100%", background: "var(--surface-raised)" }}
              width="1000"
              height="650"
              ref={draw}
            />
            {["zoom", "x", "y"].map((k, i) => (
              <label key={k}>
                {["Zoom", "Horizontal position", "Vertical position"][i]}
                <input
                  type="range"
                  style={{ width: "100%", height: "var(--h-md)" }}
                  min={i ? 0 : 50}
                  max={i ? 100 : 350}
                  value={crop[k]}
                  onChange={(e) => change({ ...crop, [k]: +e.target.value })}
                />
              </label>
            ))}
            <Button
              onClick={() => {
                const result = canvas.current.toDataURL("image/webp", 0.9);
                if (result.length > 1400000) return toast("Try a smaller image.", "error");
                set(result);
                close();
              }}
            >
              Use image
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
export const templates = {
  accent: ["Accent colour", "color"],
};
export function Branding({ profile: p, set }) {
  const fields = (spec) => <Fields data={p} set={set} spec={spec} />;
  const asset = (k, label) => <Asset value={p[k]} label={label} set={(v) => set({ ...p, [k]: v })} />;
  const terms = p.terms;
  const save = (terms) => set({ ...p, terms });
  return (
    <div className="q-stack">
      <div className="q-stack">
        {fields({ business: "Business name", owner: "Contractor name", mobile: ["Mobile", "tel"] })}
        {asset("logo", "Business logo")}
      </div>
      <section className="q-template-section" aria-labelledby="q-template-h">
        <h2 id="q-template-h">Template</h2>
        <TemplatePicker value={p.template} accent={p.accent} onChange={(template) => set({ ...p, template })} />
      </section>
      <Block title="Contact & registration">
        {fields({
          tagline: "Tagline",
          address: "Business address",
          alternate: ["Alternate number", "tel"],
          whatsapp: ["WhatsApp", "tel"],
          email: ["Business email", "email"],
          website: "Website",
          gstin: "GSTIN",
          registration: "Registration details",
        })}
      </Block>
      <Block title="Payment & bank details">
        {fields({
          advance: ["Advance (%)", "decimal"],
          payment: "Payment terms",
          bank: "Bank name",
          account: "Account details",
          ifsc: "IFSC",
          upi: "UPI ID",
        })}
      </Block>
      <Block title={`Terms & conditions · ${terms.filter((x) => x.selected).length} selected`}>
        {terms.map((x, i) => {
          const patch = (term) => save(replaceAt(terms, i, term));
          return (
            <div key={i}>
              <Toggle
                label={x.text || "New condition"}
                value={x.selected}
                set={(selected) => patch({ ...x, selected })}
              />
              <details>
                <summary>Edit condition</summary>
                <Fields data={x} set={patch} spec={{ text: ["Condition", "note"] }} />
                <Order list={terms} index={i} set={save} />
              </details>
            </div>
          );
        })}
        <Button variant="secondary" onClick={() => save([...terms, { text: "", selected: false }])}>
          Add condition
        </Button>
      </Block>
      <Block title="Signature & stamp">
        {asset("signature", "Signature")}
        {asset("stamp", "Business stamp")}
        {fields({
          customerSign: ["Customer signature line", "toggle"],
          architectSign: ["Designer signature line", "toggle"],
        })}
      </Block>
      <Block title="Document style">
        {fields({
          ...templates,
          logoPosition: ["Logo position", ["Left", "Right"]],
          logoSize: ["Logo size", ["Medium", "Small", "Large"]],
          header: ["Header", ["Inline", "Stacked"]],
          table: ["Table", ["Default", "Grid", "Striped"]],
          group: ["Group by", ["None", "category", "floor", "room", "area"]],
          footer: "Footer",
          hideBusiness: ["Hide business details", "toggle"],
          hidePayment: ["Hide payment details", "toggle"],
          hideGST: ["Hide GSTIN", "toggle"],
          hideSignature: ["Hide contractor signature", "toggle"],
          hideTerms: ["Hide terms", "toggle"],
        })}
      </Block>
    </div>
  );
}
export function Settings({ data, set, quote = false, hideToggle = false }) {
  const [floor, choose] = useState("1");
  const fields = (spec) => <Fields spec={spec} data={data} set={set} />;
  return (
    <div className="q-stack">
      {!quote && fields({ prefix: "Quotation prefix", days: ["Default validity (days)", "decimal"] })}
      {!hideToggle && fields({ floors: ["Floor labour charges", "toggle"] })}
      {data.floors && (
        <>
          {fields({
            fixed: ["Fixed amount per item", "toggle"],
            step: [`Increase per floor (${data.fixed ? "₹" : "%"})`, "decimal"],
            basement: [`Basement (${data.fixed ? "₹" : "%"})`, "decimal"],
          })}
          <Notice>Ground floor starts at zero. Only labour items qualify. Override any floor below.</Notice>
          <Fields data={{ floor }} set={(v) => choose(v.floor)} spec={{ floor: ["Floor number", "decimal"] }} />
          {/^\d{1,3}$/.test(floor) &&
            fields({
              ["floor" + Number(floor)]: [
                `Override (default ${Number(floor) * Number(data.step || 0)})`,
                "decimal",
              ],
            })}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const copy = { ...data };
              delete copy["floor" + Number(floor)];
              set(copy);
            }}
          >
            Reset this floor
          </Button>
        </>
      )}
    </div>
  );
}
