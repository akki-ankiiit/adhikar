import React, { useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Search } from "lucide-react";
import { Field, IconButton } from "../components/ui.jsx";
export const replaceAt = (list, index, x) => list.map((v, i) => (i === index ? x : v));
export function move(list, from, to) {
  const copy = list.slice();
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}
export function Order({ index, list, set }) {
  return (
    <div className="q-actions">
      <IconButton
        icon={ArrowUp}
        label="Move up"
        disabled={!index}
        onClick={() => set(move(list, index, index - 1))}
      />
      <IconButton
        icon={ArrowDown}
        label="Move down"
        disabled={index === list.length - 1}
        onClick={() => set(move(list, index, index + 1))}
      />
      <IconButton label="Remove" icon={Trash2} onClick={() => set(list.filter((_, i) => index !== i))} />
    </div>
  );
}
export function Toggle({ label, value, set }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
    </label>
  );
}
export function Find({ label, value, set }) {
  return (
    <label className="tmt-search">
      <Search size={20} strokeWidth={1.75} aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
const hexOf = (text) => {
  const h = text.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) return "#" + [...h].map((c) => c + c).join("").toLowerCase();
  return /^[0-9a-f]{6}$/i.test(h) ? "#" + h.toLowerCase() : null;
};
export function ColorField({ label, value, set }) {
  const [text, setText] = useState(value || "");
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setText(value || "");
  }
  const valid = !text || hexOf(text);
  return (
    <Field
      label={label}
      className="q-color tnum"
      prefix={
        <input
          type="color"
          aria-label={`${label} picker`}
          value={hexOf(value || "") || "#000000"}
          onChange={(e) => set(e.target.value)}
        />
      }
      error={valid ? undefined : "Enter a hex code like #f34312."}
      value={text}
      placeholder="#f34312"
      maxLength={7}
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      onChange={(e) => {
        setText(e.target.value);
        const hex = hexOf(e.target.value);
        if (hex) set(hex);
      }}
      onBlur={() => setText(hexOf(text) || value || "")}
    />
  );
}
export function Fields({ data, set, spec }) {
  return Object.entries(spec).map(([key, s]) => {
    const [label, type] = Array.isArray(s) ? s : [s];
    const update = (value) => set({ ...data, [key]: value });
    if (type === "toggle") return <Toggle key={key} label={label} value={data[key]} set={update} />;
    if (type === "color") return <ColorField key={key} label={label} value={data[key]} set={update} />;
    const select = Array.isArray(type);
    return (
      <Field
        key={key}
        label={label}
        value={data[key] ?? (select ? type[0] : "")}
        onChange={(e) => update(e.target.value)}
        {...(select
          ? { as: "select" }
          : type === "note"
            ? { as: "textarea", rows: 3, maxLength: 1400 }
            : type === "decimal"
              ? { inputMode: "decimal", className: "tnum", maxLength: 14 }
              : { type: type || "text", maxLength: 240 })}
      >
        {select
          ? type.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))
          : undefined}
      </Field>
    );
  });
}
export function Block({ title, children, open = false }) {
  return (
    <details className="q-block" open={open}>
      <summary>{title}</summary>
      <div className="q-stack">{children}</div>
    </details>
  );
}
export function attempt(fn) {
  try {
    return { value: fn() };
  } catch (e) {
    return { error: e.message };
  }
}
export const customerFields = {
  name: "Customer name",
  mobile: ["Mobile", "tel"],
  whatsapp: ["WhatsApp", "tel"],
  email: ["Email", "email"],
  address: "Customer address",
};
export function duplicate(list, c) {
  const phone = (v) => v?.replace(/\D/g, "").slice(-10);
  return list.find(
    (x) =>
      x.id !== c.id &&
      ((c.mobile && phone(x.mobile) === phone(c.mobile)) ||
        (c.email && x.email?.toLowerCase() === c.email.toLowerCase()) ||
        (!c.mobile && !c.email && x.name.toLowerCase() === c.name?.trim().toLowerCase())),
  );
}
