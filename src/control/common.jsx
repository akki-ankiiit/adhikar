import React, { useEffect, useState, useRef } from "react";
import { X, ChevronDown } from "lucide-react";
import { Button, IconButton } from "../components/ui.jsx";
import { PRODUCTS } from "../data/seed.js";
export const products = Object.fromEntries(PRODUCTS.map((p) => [p.id, p.name]));
export const num = (n) => Number(n).toLocaleString("en-IN");
export const ist = (t) => new Date(t + 19800000).toISOString().slice(0, 16);
export const date = (t, time = true) =>
  new Date(t).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(time ? { hour: "2-digit", minute: "2-digit", second: "2-digit" } : {}),
  });
export const split = (s) =>
  s
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
export const roles = { contractor: "Contractors", architect: "Architects & Engineers", mason: "Masons" };
export const tokenKey = "adhikar.control.session";
export async function rpc(method, payload, partner = false) {
  const token = partner ? localStorage.getItem("adhikar.v2.token") : sessionStorage.getItem(tokenKey);
  const response = await fetch("/api/rpc", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ method, payload }),
  });
  const result = await response.json().catch(() => ({ message: "Adhikar API unavailable." }));
  if (!response.ok) throw Object.assign(new Error(result.message), { status: response.status });
  return result;
}
export const call = (method, payload) => rpc("control." + method, payload);
export function useReport(query, revision = 0) {
  const [result, set] = useState({}),
    key = JSON.stringify(query);
  useEffect(() => {
    let active = true;
    const load = () =>
      call("report", query)
        .then((data) => active && set({ data, key }))
        .catch((error) => active && set({ error, key }));
    load();
    const timer = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [key, revision]);
  return result.key === key ? result : {};
}
export function download(name, rows) {
  if (!rows?.length) return;
  const keys = Object.keys(rows[0]);
  const quote = (value) => {
    const s = typeof value === "object" && value ? JSON.stringify(value) : String(value ?? "");
    return '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  };
  const url = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          [
            keys,
            ...rows.map((r) =>
              keys.map((k) => (["at", "created", "expiry"].includes(k) && r[k] ? date(r[k]) : r[k])),
            ),
          ]
            .map((row) => row.map(quote).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export function Drawer({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="cc-dialog"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left) close();
      }}
    >
      <div className="cc-between cc-sticky">
        <h2>{title}</h2>
        <IconButton icon={X} label="Close" onClick={close} />
      </div>
      <div className="cc-stack">{children}</div>
    </dialog>
  );
}
export function Select({ label, value, options, change, icon: Icon }) {
  return (
    <span className="cc-select">
      {Icon && <Icon size={16} />}
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {Object.entries(
          Array.isArray(options) ? Object.fromEntries(options.map((v) => [v, v])) : options,
        ).map(([v, l]) => (
          <option value={v} key={v}>
            {l}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </span>
  );
}
export function Input({ label, value, change, type = "text", options, ...rest }) {
  const props = {
    value: value ?? "",
    onChange: (e) => change(type === "number" && e.target.value !== "" ? +e.target.value : e.target.value),
    ...rest,
  };
  return (
    <label className="cc-field">
      {label}
      {options ? (
        <Select label={label} value={value} options={options} change={change} />
      ) : type === "textarea" ? (
        <textarea {...props} />
      ) : (
        <input type={type} {...props} />
      )}
    </label>
  );
}
export function Status({ value }) {
  return <span className={"cc-status " + (value?.split(" ")[0] || "")}>{value}</span>;
}
export function Facts({ items }) {
  return (
    <dl className="cc-facts">
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Empty({ children = "No matching records" }) {
  return <p className="cc-empty">{children}</p>;
}
export function Action({ children, ...props }) {
  return (
    <Button size="md" variant="secondary" {...props}>
      {children}
    </Button>
  );
}
