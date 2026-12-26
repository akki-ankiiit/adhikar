import React, { useState } from "react";
import {
  ChevronRight,
  ArrowUpDown,
  GripVertical,
  MapPin,
  ScanLine,
  SlidersHorizontal,
  Map as MapIcon,
  ChevronLeft,
} from "lucide-react";
import { IconButton, Segmented } from "../components/ui.jsx";
import { products, date, num, roles, Input, Select, Action, Status, Empty } from "./common.jsx";
import ScanMap from "./ScanMap.jsx";
const columns = {
  overview: "coupon product mason city points at status",
  scans: "coupon product batch points mason mobile contractor city area state at status review reason",
  inventory: "id product batch points bags created expiry status",
  users: "name role mobile city business status",
  transactions: "id name points title previous balance at status operator scan scheme",
  logs: "at operator action entity",
  schemes: "name roles start end reward participation achieved status",
  banners: "priority name placement start end impressions viewers clicks ctr status",
};
const labels = {
  coupon: "Coupon ID",
  mason: "Scanned by",
  city: "Location",
  at: "Date & time",
  roles: "Audience",
  title: "Reason",
  id: "ID",
  ctr: "CTR",
  bags: "Verified bags",
};
const targets = {
  overview: "detail",
  scans: "detail",
  inventory: "coupon",
  users: "profile",
  transactions: "transaction",
  logs: "audit",
  schemes: "scheme",
  banners: "banner",
};
function cell(k, r) {
  const v = r[k];
  if (k === "product") return products[v] || "—";
  if (k === "reward") return r.type === "Bonus points" ? num(r.milestones.at(-1).value) + " pts" : r.reward;
  if (k === "city")
    return (
      <span className="cc-flex">
        {v ? (
          <>
            <MapPin size={16} />
            {v}
          </>
        ) : (
          "Location unavailable"
        )}
      </span>
    );
  if (v == null || v === "") return "—";
  if (["at", "start", "end", "created", "expiry"].includes(k)) return date(v, k === "at");
  if (k === "status" || k === "review") return <Status value={v} />;
  if (k === "roles") return v.join(", ");
  if (k === "points")
    return (
      <b className={v > 0 ? "cc-positive" : ""}>
        {v > 0 ? "+" : ""}
        {num(v)}
      </b>
    );
  if (k === "mason")
    return (
      <span className="cc-flex">
        <span className={"cc-initials tone" + (v.charCodeAt(0) % 4)}>
          {v
            .split(" ")
            .slice(0, 2)
            .map((w) => w[0])
            .join("")}
        </span>
        {v}
      </span>
    );
  if (k === "coupon") return <b>{v}</b>;
  return String(v);
}
export function Grid({ view, rows, open, sort, reorder }) {
  const keys = columns[view].split(" ");
  if (!rows.length) return <Empty />;
  return (
    <div className="cc-overflow">
      <table>
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k}>
                <button disabled={!sort} onClick={() => sort(k)}>
                  {labels[k] || k}
                  {sort && <ArrowUpDown size={12} />}
                </button>
              </th>
            ))}
            <th>
              <span className="sr-only">Inspect</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.id}
              onClick={() => open(targets[view], r)}
              draggable={!!reorder}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", r.id)}
              onDragOver={(e) => reorder && e.preventDefault()}
              onDrop={(e) => reorder?.(e.dataTransfer.getData("text/plain"), r)}
            >
              {keys.map((k) => (
                <td key={k}>
                  {reorder && k === "priority" && <GripVertical size={16} />}
                  {cell(k, r)}
                </td>
              ))}
              <td>
                <IconButton icon={ChevronRight} label={"View " + r.id} size={16} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default function TableView({ query, data, update, open, mutate, can }) {
  const { view, filters: f = {}, page = 0 } = query;
  const [more, setMore] = useState(false),
    map = !!query.map;
  const setMap = (v) => update({ map: v, page: 0 });
  const filter = (k, v) => update({ filters: { ...f, [k]: v }, page: 0 });
  const options = {
    product: products,
    status: { Successful: "Successful", Flagged: "Flagged", Duplicate: "Duplicate", Rejected: "Rejected" },
    gps: { 1: "Available", 0: "Unavailable" },
    schemes: Object.fromEntries(data.schemes?.map((c) => [c.id, c.name]) || []),
    review: { Pending: "Pending", Approved: "Approved", Rejected: "Rejected" },
  };
  const pagination = ["scans", "inventory", "transactions", "logs", "users"].includes(view);
  const rows = pagination
    ? data.rows
    : data.rows.filter(
        (r) =>
          (!f.status || r.status === f.status) &&
          (!f.q || JSON.stringify(r).toLowerCase().includes(f.q.toLowerCase())),
      );
  const canSort = pagination && !map && view !== "users";
  return (
    <>
      {view === "users" && (
        <Segmented
          label="Profession"
          value={f.role || ""}
          onChange={(v) => filter("role", v)}
          options={Object.entries({ "": "All", ...roles }).map(([value, label]) => ({ value, label }))}
        />
      )}
      {view === "transactions" && data.pending.length > 0 && (
        <section className="cc-card">
          <h2>Pending rewards</h2>
          {data.pending.map((a) => (
            <button className="cc-list" key={a.id} onClick={() => open("award", a)}>
              {a.name} · {data.schemes.find((c) => c.id === a.scheme)?.name}
              <b>
                {a.value} <ChevronRight size={16} />
              </b>
            </button>
          ))}
        </section>
      )}
      <div className="cc-card cc-stack">
        <div className="cc-flex cc-wrap">
          <input
            aria-label="Search records"
            placeholder="Search records…"
            value={f.q || ""}
            onChange={(e) => filter("q", e.target.value)}
          />
          {view === "scans" && (
            <>
              <Action icon={SlidersHorizontal} onClick={() => setMore(!more)}>
                Filters
              </Action>
              <Action icon={map ? ScanLine : MapIcon} onClick={() => setMap(!map)}>
                {map ? "Table" : "Map"}
              </Action>
              <button
                className="cc-link"
                onClick={() => update({ filters: { review: "Pending" }, page: 0, from: "", to: "" })}
              >
                Review queue ({data.queue})
              </button>
            </>
          )}
          {view === "inventory" && (
            <Select
              label="Product"
              value={f.product || ""}
              options={{ "": "All products", ...products }}
              change={(v) => filter("product", v)}
            />
          )}
          {["banners", "schemes"].includes(view) && (
            <Select
              label="Status"
              value={f.status || ""}
              options={{
                "": "All statuses",
                ...Object.fromEntries(
                  ["Draft", "Active", "Scheduled", "Paused", "Completed", "Expired", "Archived"].map((v) => [
                    v,
                    v,
                  ]),
                ),
              }}
              change={(v) => filter("status", v)}
            />
          )}
          {(Object.values(f).some(Boolean) || query.from) && (
            <button className="cc-link" onClick={() => update({ filters: {}, page: 0, from: "", to: "" })}>
              Clear filters
            </button>
          )}
        </div>
        {more && view === "scans" && (
          <div className="cc-fields">
            {[
              "product",
              "batch",
              "coupon",
              "mason",
              "contractor",
              "mobile",
              "city",
              "state",
              "status",
              "min",
              "max",
              "schemes",
              "gps",
              "review",
            ].map((k) => (
              <Input
                key={k}
                label={
                  {
                    min: "Minimum points",
                    max: "Maximum points",
                    gps: "Location",
                    schemes: "Scheme",
                    mason: "Mason",
                    coupon: "Coupon ID",
                  }[k] || k
                }
                value={f[k] ?? ""}
                change={(v) => filter(k, v)}
                options={options[k] && { "": "All", ...options[k] }}
              />
            ))}
          </div>
        )}
        {map && view === "scans" ? (
          <ScanMap rows={rows} open={open} />
        ) : (
          <Grid
            view={view}
            rows={rows}
            open={open}
            sort={canSort ? (k) => update({ sort: k, asc: query.sort !== k || !query.asc, page: 0 }) : null}
            reorder={
              view === "banners" && can.campaign
                ? (id, target) => {
                    const a = rows.find((r) => r.id === id);
                    if (a && a !== target) mutate("reorder", { id, target: target.id });
                  }
                : null
            }
          />
        )}
        {pagination && (
          <div className="cc-between">
            <small>
              {data.total
                ? `${page * data.size + 1}–${Math.min(data.total, (page + 1) * data.size)} of ${num(data.total)}`
                : "0 records"}
            </small>
            <div className="cc-flex">
              <IconButton
                label="Previous page"
                icon={ChevronLeft}
                disabled={!page}
                onClick={() => update({ page: page - 1 })}
              />
              <IconButton
                label="Next page"
                icon={ChevronRight}
                disabled={(page + 1) * data.size >= data.total}
                onClick={() => update({ page: page + 1 })}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
