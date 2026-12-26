import React, { useState } from "react";
import { Ellipsis, FileText, SlidersHorizontal, UserPlus } from "lucide-react";
import { Button, Row, Sheet, IconButton, EmptyState } from "../components/ui.jsx";
import { newKey } from "../api/client.js";
import { money } from "./pricing.js";
import { Fields, Find, Toggle, customerFields, duplicate } from "./controls.jsx";
import { useApp } from "../app/context.js";
export const sum = (list) => money(list.reduce((n, q) => n + (q.total || 0), 0));
export function History({ quotes, action }) {
  const [query, search] = useState(""),
    [filter, set] = useState({ status: "All", from: "", to: "", view: "Current" }),
    [filters, show] = useState(false),
    [menu, open] = useState(null),
    [deleting, confirm] = useState(false);
  const items = quotes.filter(
    (q) =>
      (filter.view === "Templates" ? q.reusable : !!q.archived === (filter.view === "Archived")) &&
      (!filter.from || q.created >= filter.from) &&
      (!filter.to || q.created <= filter.to) &&
      (filter.status === "All" || q.status === filter.status) &&
      [q.name, q.number, q.project].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const close = () => {
    open(null);
    confirm(false);
  };
  const row = (title, name, danger = false) => (
    <Row
      title={title}
      danger={danger}
      onClick={() => {
        close();
        action(name, menu);
      }}
    />
  );
  return (
    <div className="q-stack q-history">
      <h2>Recent quotations</h2>
      <div className="tmt-search-row">
        <Find label="Search quotations" value={query} set={search} />
        <IconButton
          icon={SlidersHorizontal}
          className="tmt-filter"
          label="Filter quotations"
          onClick={() => show(true)}
        />
      </div>
      {(filter.view !== "Current" || filter.status !== "All" || filter.from || filter.to) && (
        <div className="q-between">
          <small>
            {filter.view} · {filter.status} {filter.from} – {filter.to}
          </small>
          <Button size="sm" variant="ghost" onClick={() => set({ status: "All", view: "Current" })}>
            Clear
          </Button>
        </div>
      )}
      {!items.length ? (
        <EmptyState
          icon={FileText}
          title={quotes.length ? "No matches" : "No quotations yet"}
          body={
            quotes.length
              ? "Try another search or filter."
              : "Create your first quotation or review your rate card."
          }
        />
      ) : (
        items.map((q) => (
          <div className="q-quote tnum" key={q.id}>
            <button onClick={() => action(q.issued ? "view" : "edit", q)}>
              <strong>{q.name || q.project || "Untitled draft"}</strong>
              <small>{[q.name && q.project, q.number].filter(Boolean).join(" · ")}</small>
              <span className="q-quote-foot">
                <span>
                  <span className={`q-status ${q.status}`}>{q.status}</span>
                  <small>{q.created}</small>
                </span>
                <b>{q.total == null ? "—" : money(q.total)}</b>
              </span>
            </button>
            <IconButton label={`Actions for ${q.number}`} icon={Ellipsis} onClick={() => open(q)} />
          </div>
        ))
      )}
      <Sheet open={filters} title="Filter quotations" onClose={() => show(false)}>
        <div className="q-stack">
          <Fields
            data={filter}
            set={set}
            spec={{
              view: ["Show", ["Current", "Archived", "Templates"]],
              status: ["Status", ["All", "Draft", "Shared", "Accepted", "Rejected", "Expired"]],
              from: ["Created from", "date"],
              to: ["Created through", "date"],
            }}
          />
          <Button onClick={() => show(false)}>Show {items.length} quotations</Button>
        </div>
      </Sheet>
      <Sheet open={!!menu} title={menu?.number} onClose={close}>
        {menu &&
          (deleting ? (
            <div className="q-stack">
              <p>Delete this quotation and its PDF permanently?</p>
              <Button
                variant="danger"
                onClick={() => {
                  close();
                  action("delete", menu);
                }}
              >
                Delete permanently
              </Button>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
            </div>
          ) : (
            <>
              {menu.issued ? (
                <>
                  {row("View PDF", "view")}
                  {row("Download PDF", "download")}
                  {row("Share PDF", "share")}
                </>
              ) : (
                row("Edit draft", "edit")
              )}
              {row(menu.reusable ? "Use template" : "Duplicate for another customer", "duplicate")}
              {row("Create revision", "revision")}
              {row(menu.reusable ? "Remove from templates" : "Save as template", "template")}
              {menu.issued && ["Draft", "Shared"].includes(menu.status) && (
                <>
                  {menu.status === "Draft" && row("Mark as shared", "Shared")}
                  {row("Mark as accepted", "Accepted")}
                  {row("Mark as rejected", "Rejected")}
                </>
              )}
              {row(menu.archived ? "Restore" : "Archive", "archive")}
              <Row title="Delete" danger onClick={() => confirm(true)} />
            </>
          ))}
      </Sheet>
    </div>
  );
}
export function Customers({ book, quotes, save, busy, action }) {
  const { toast } = useApp();
  const [query, search] = useState(""),
    [c, set] = useState(null),
    [archive, toggle] = useState(false);
  const items = book.customers.filter(
    (x) =>
      !!x.archived === archive &&
      [x.name, x.mobile, x.email].join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  const related = c?.id ? quotes.filter((q) => q.customerId === c.id) : [];
  const submit = async () => {
    if (duplicate(book.customers, c)) return toast("A matching customer already exists.", "error");
    if (
      await save({
        ...book,
        customers: c.id
          ? book.customers.map((x) => (x.id === c.id ? c : x))
          : [...book.customers, { ...c, id: newKey() }],
      })
    )
      set(null);
  };
  return (
    <div className="q-stack">
      <Find label="Search customers" value={query} set={search} />
      <Button variant="secondary" icon={UserPlus} onClick={() => set({})}>
        Add customer
      </Button>
      <Toggle label="Show archived" value={archive} set={toggle} />
      {items.length ? (
        <div className="list-card">
          {items.map((x) => (
            <Row key={x.id} title={x.name} subtitle={x.mobile || x.email} onClick={() => set(x)} />
          ))}
        </div>
      ) : (
        <EmptyState title="No customers found" />
      )}
      <Sheet open={!!c} onClose={() => set(null)} title="Customer profile">
        {c && (
          <div className="q-stack">
            <Fields
              data={c}
              set={set}
              spec={{ ...customerFields, internal: ["Private notes", "note"], archived: ["Archived", "toggle"] }}
            />
            <Button loading={busy} onClick={submit}>
              Save customer
            </Button>
            {!!c.id && (
              <>
                <h2>Projects & quotations</h2>
                <p>Accepted value: {sum(related.filter((q) => q.status === "Accepted"))}</p>
                {related.map((q) => (
                  <Row
                    key={q.id}
                    title={q.project || q.number}
                    subtitle={`${q.number} · ${q.status}`}
                    onClick={() => action(q.issued ? "view" : "edit", q)}
                  />
                ))}
              </>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
