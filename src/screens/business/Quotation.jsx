import React, { useEffect, useRef, useState } from "react";
import { BookOpen, Users, Building2, Settings2, Plus } from "lucide-react";
import { useRouter } from "../../app/router.js";
import { useApi, useApp } from "../../app/context.js";
import { Async, Button, Notice, StickyBar, SubHero } from "../../components/ui.jsx";
import { newKey, MOCK } from "../../api/client.js";
import { request } from "../../quotes/api.js";
import { newQuote, today, sampleCustomers, sampleQuotes } from "../../quotes/catalog.js";
import { price } from "../../quotes/pricing.js";
import { Services } from "../../quotes/Services.jsx";
import { History, Customers, sum } from "../../quotes/History.jsx";
import { Editor } from "../../quotes/Editor.jsx";
import { Viewer } from "../../quotes/Viewer.jsx";
import { Branding, Settings } from "../../quotes/Brand.jsx";
import { documentFile, download, message, sendFile } from "../../quotes/sharing.js";
import "../../quotes/quotes.css";
const sections = [
  ["My Rate Card", BookOpen],
  ["Customers", Users],
  ["Business Profile", Building2],
  ["Quotation Settings", Settings2],
];
export function Quotation({ query }) {
  const state = useApi(async () => {
    let data = await request("list");
    if (!MOCK) return data;
    try {
      if (!data.book.customers.length) {
        const book = { ...data.book, customers: sampleCustomers.map((c) => ({ ...c })) };
        const { version } = await request("book", { version: data.version, data: book });
        data = { ...data, book, version };
      }
      if (!data.quotes.length && sampleCustomers.every((c) => data.book.customers.some((x) => x.id === c.id))) {
        for (const q of sampleQuotes(data.book)) await request("new", { id: newKey(), data: q });
        data = { ...data, ...(await request("list")) };
      }
    } catch {
      /* Demo data is optional. */
    }
    return data;
  }, []);
  return <Async state={state}>{(data) => <Workspace initial={data} create={query.create === "1"} />}</Async>;
}
function Workspace({ initial, create }) {
  const { toast } = useApp();
  const [db, load] = useState(initial),
    [page, change] = useState("Quotations"),
    [record, open] = useState(null),
    [busy, work] = useState(false),
    [selected, select] = useState([]),
    [form, edit] = useState(null),
    [error, fail] = useState("");
  const { book, quotes, version } = db;
  const active = quotes.filter((q) => !q.archived);
  const lock = useRef(false);
  const navigate = (name, doc = null) => {
    change(name);
    open(doc);
    fail("");
    select([]);
    edit(name === "Business Profile" ? book.profile : book.settings);
    document.getElementById("main")?.scrollTo(0, 0);
  };
  async function run(fn) {
    if (lock.current) return false;
    lock.current = true;
    work(true);
    fail("");
    try {
      await fn();
      return true;
    } catch (e) {
      fail(e.message);
      toast(e.message, "error");
      return false;
    } finally {
      lock.current = false;
      work(false);
    }
  }
  const refresh = async () => load(await request("list"));
  const exit = () =>
    run(async () => {
      await refresh();
      navigate("Quotations");
    });
  const save = (next) =>
    run(async () => {
      const r = await request("book", { version, data: next });
      load({ ...db, book: next, version: r.version });
      toast("Saved");
    });
  const start = async (data) => {
    const id = newKey();
    const r = await request("new", { id, data });
    navigate("editor", { ...r, id, data });
  };
  const { navigate: route, query } = useRouter();
  const fromHome = query.from === "home";
  const launched = useRef(false);
  useEffect(() => {
    if (create && !launched.current) {
      launched.current = true;
      route(fromHome ? "/business/quotation?from=home" : "/business/quotation", { replace: true });
      run(() => start(newQuote(book)));
    }
  }, []);
  const action = (name, row) =>
    run(async () => {
      const { id, version } = row;
      if (["Shared", "Accepted", "Rejected", "archive", "template", "delete"].includes(name)) {
        await request(name, { id, version });
        await refresh();
        return;
      }
      const doc = { id, ...(await request("get", { id })) };
      const q = doc.data;
      if (name === "duplicate" || name === "revision") {
        const fresh = newQuote(book);
        const revision = name === "revision";
        return start({
          ...q,
          date: fresh.date,
          valid: fresh.valid,
          ...(revision
            ? { parent: doc.number, revision: (q.revision || 0) + 1 }
            : { customer: {}, site: {}, parent: undefined, revision: undefined }),
        });
      }
      if (name === "download" || name === "share") {
        const file = documentFile(await request("pdf", { id }), q, doc.number);
        if (name === "download") return download(file);
        const shared = await sendFile(file, message(q, doc.number, doc.total ?? price(q).total));
        if (shared && row.status === "Draft") {
          await request("Shared", { id, version });
          await refresh();
        } else if (shared === null) toast("PDF downloaded. Share it from your files.");
        return;
      }
      navigate(doc.issued ? "PDF" : "editor", doc);
    });
  const shared = () =>
    run(async () => {
      const row = quotes.find((x) => x.id === record.id);
      if ((!row || row.status === "Draft") && record.data.valid >= today()) {
        await request("Shared", { id: record.id, version: record.version });
        await refresh();
        toast("Marked as shared");
      }
    });
  if (page === "editor")
    return (
      <Editor
        {...{ record, book, save, busy, exit }}
        bookVersion={version}
        complete={(doc) => navigate("Completed", doc)}
      />
    );
  const home = page === "Quotations",
    profile = page === "Business Profile",
    settings = page === "Quotation Settings";
  const title = home ? "Quotations" : record ? record.number || "Service rate card" : settings ? "Settings" : page;
  const total = sum(active);
  const drafts = active.filter((q) => q.status === "Draft").length;
  const labels = ["Rate card", "Customers", "Profile", "Settings"];
  return (
    <div className={`screen qm rewards bz-sub${home || settings || profile ? " has-sticky" : ""}`}>
      <SubHero
        title={title}
        centerTitle
        fallback={fromHome ? "/" : "/business?tab=tools"}
        onBack={home ? undefined : exit}
        actions={<span className="mh-spacer" aria-hidden />}
        footer={
          home && (
            <div className="q-metrics tnum">
              <span>Total quotation value</span>
              <strong className={total.length > 10 ? "is-long" : ""}>{total}</strong>
              <span>Accepted {sum(active.filter((q) => q.status === "Accepted"))}</span>
              <div className="q-counts">
                <span>
                  {active.length} {active.length === 1 ? "quotation" : "quotations"}
                </span>
                <span>
                  {drafts} {drafts === 1 ? "draft" : "drafts"}
                </span>
              </div>
            </div>
          )
        }
      />
      <div className="rewards-sheet q-content q-stack" key={page}>
        {error && <Notice tone="error">{error}</Notice>}
        {home && (
          <>
            <nav className="tool-row" aria-label="Quotation tools">
              {sections.map(([name, Icon], i) => (
                <button className="tool-item" aria-label={name} key={name} onClick={() => navigate(name)}>
                  <span className="tool-item-icon">
                    <Icon size={24} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="tool-item-label">{labels[i]}</span>
                </button>
              ))}
            </nav>
            <History {...{ quotes, action }} />
          </>
        )}
        {page === "My Rate Card" && (
          <Services
            {...{ book, save, selected, select, busy }}
            exportPDF={(items) => {
              if (!items.length) return toast("Choose at least one service.", "error");
              if (!book.profile.business) return toast("Save a business name in Business Profile first.", "error");
              navigate("PDF", { data: { ...newQuote(book), items } });
            }}
          />
        )}
        {page === "Customers" && <Customers {...{ book, quotes, save, busy, action }} />}
        {profile && <Branding profile={form} set={edit} />}
        {settings && <Settings data={form} set={edit} />}
        {record && (
          <Viewer record={record} done={page === "Completed"} onShared={record.id ? shared : undefined} />
        )}
      </div>
      {home && (
        <StickyBar>
          <Button block icon={Plus} loading={busy} onClick={() => run(() => start(newQuote(book)))}>
            Create New Quotation
          </Button>
        </StickyBar>
      )}
      {(settings || profile) && (
        <StickyBar>
          <Button
            block
            loading={busy}
            onClick={async () => {
              if (await save({ ...book, [profile ? "profile" : "settings"]: form })) navigate("Quotations");
            }}
          >
            Save changes
          </Button>
        </StickyBar>
      )}
    </div>
  );
}
