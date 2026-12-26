import React, { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  ScanLine,
  Ticket,
  Users,
  Gift,
  PanelsTopLeft,
  Coins,
  Wallet,
  ChartNoAxesCombined,
  History,
  Settings,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  Bell,
  Search,
  CalendarDays,
  Download,
  Plus,
  ExternalLink,
  TicketPlus,
  X,
} from "lucide-react";
import { Logo } from "../components/Logo.jsx";
import { Button, IconButton } from "../components/ui.jsx";
import {
  Action,
  Drawer,
  Input,
  Select,
  call,
  rpc,
  useReport,
  download,
  roles,
  ist,
  tokenKey,
  Empty,
} from "./common.jsx";
import Overview from "./Overview.jsx";
import TableView from "./Grid.jsx";
import { Inspector, SettingsView } from "./Inspect.jsx";
import Editor from "./Editor.jsx";
import SearchModal from "./Search.jsx";
import "./control.css";
const Generator = React.lazy(() => import("./Generator.jsx"));
const Payouts = React.lazy(() => import("./Payouts.jsx"));

const menu = {
  overview: ["Overview", LayoutDashboard, "Workspace"],
  scans: ["Coupon Monitoring", ScanLine],
  inventory: ["Coupon Inventory", Ticket],
  generate: ["Generate Coupons", TicketPlus],
  users: ["Users", Users],
  schemes: ["Reward Schemes", Gift, "Campaigns"],
  banners: ["Banner Management", PanelsTopLeft],
  transactions: ["Points Transactions", Coins, "Insights"],
  payouts: ["Cash Redemptions", Wallet],
  reports: ["Reports & Analytics", ChartNoAxesCombined],
  logs: ["Activity Logs", History],
  settings: ["Settings", Settings, "System"],
};
const titles = {
  detail: "Scan details",
  profile: "User profile",
  coupon: "Coupon details",
  transaction: "Points transaction",
  audit: "Activity log",
  scheme: "Scheme performance",
  banner: "Banner details",
  adjust: "Adjust points",
  award: "Reward approval",
  editScheme: "Reward scheme",
  editBanner: "Banner editor",
  dates: "Date range",
  notifications: "Notifications",
  payoutAccept: "Accept redemption",
  payoutReject: "Reject redemption",
  payoutFund: "Add funds",
};
const range = (n) => ({
  from: ist(Date.now() - (n - 1) * 86400000).slice(0, 10),
  to: ist(Date.now()).slice(0, 10),
});
function Login({ retry }) {
  const [mobile, set] = useState(""),
    [code, setCode] = useState(""),
    [sent, send] = useState(false),
    [error, fail] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      const r = await rpc(sent ? "auth.verifyOtp" : "auth.requestOtp", { mobile, code });
      if (!sent) {
        send(true);
        fail("");
      } else {
        sessionStorage.setItem(tokenKey, r.token);
        retry();
      }
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <div className="cc-login">
      <form className="cc-card cc-stack" onSubmit={submit}>
        <Logo />
        <h1>Control Center</h1>
        <Input label="Operator mobile number" value={mobile} change={set} disabled={sent} required />
        {sent && <Input label="One-time password" value={code} change={setCode} required />}
        {error && <p role="alert">{error}</p>}
        <Button>{sent ? "Sign in" : "Send OTP"}</Button>
        {sent && (
          <Action type="button" onClick={() => send(false)}>
            Change number
          </Action>
        )}
        <a href="/app#/">Partner app</a>
      </form>
    </div>
  );
}
function Dates({ query, update, close }) {
  const [v, set] = useState(query);
  return (
    <>
      <div className="cc-fields">
        {["from", "to"].map((k) => (
          <Input key={k} type="date" label={k} value={v[k]} change={(x) => set({ ...v, [k]: x })} />
        ))}
      </div>
      <Button
        disabled={!v.from || !v.to || v.from > v.to}
        onClick={() => {
          update({ from: v.from, to: v.to, range: "custom", page: 0 });
          close();
        }}
      >
        Apply range
      </Button>
    </>
  );
}
export default function Control() {
  const [query, change] = useState({ view: "overview", range: "30", ...range(30) }),
    [revision, refresh] = useState(0),
    [panel, push] = useState(null),
    [small, collapse] = useState(false),
    [users, toggle] = useState(false),
    [theme, setTheme] = useState(localStorage.getItem("control.theme") || "light"),
    [message, notify] = useState(""),
    [busy, wait] = useState(false);
  const cache = useRef(null),
    { data: latest, error } = useReport(query, revision);
  if (latest) cache.current = { view: query.view, data: latest };
  const { view } = query,
    data = latest || (cache.current?.view === view ? cache.current.data : null),
    me = cache.current?.data;
  const admin = me?.role === "Super Admin",
    can = {
      admin,
      operations: admin || me?.role === "Operations Executive",
      campaign: admin || me?.role === "Campaign Manager",
      finance: admin || me?.role === "Finance and Rewards Manager",
    };
  const charts = ["overview", "reports"].includes(view);
  function open(type, row = {}) {
    push({ type, row });
    notify("");
  }
  const close = () => push(null),
    retry = () => refresh((v) => v + 1);
  const update = (patch) => change((q) => ({ ...q, ...patch }));
  function go(next, filters = {}, retain = false) {
    const dates =
      retain === true
        ? { from: query.from, to: query.to, range: query.range }
        : retain || (["overview", "reports"].includes(next) ? { ...range(30), range: "30" } : {});
    change({ view: next, filters, ...dates });
    close();
    if (innerWidth < 960) collapse(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    document.title = "Adhikar · Control Center";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("control.theme", theme);
  }, [theme]);
  useEffect(() => {
    function key(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        open("search");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (message && !panel) {
      const t = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(t);
    }
  }, [message, panel]);
  async function mutate(action, payload, confirmText) {
    if (busy || (confirmText && !window.confirm(confirmText))) return;
    wait(true);
    notify("");
    try {
      const result = await call(action, payload);
      close();
      notify(
        {
          payoutAccept:
            result.status === "processing"
              ? "Transfer processing"
              : result.status === "failed"
                ? "Transfer failed · Points returned"
                : "Redemption paid",
          payoutReject: "Request rejected · Points returned",
          payoutFund: "Wallet credited",
          payoutSync: `Transfer ${result.status}`,
        }[action] || "Changes saved",
      );
      retry();
      return result;
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  async function exportRows() {
    wait(true);
    try {
      let rows = data.rows;
      if (["overview", "reports", "scans", "transactions", "inventory", "logs", "users"].includes(view)) {
        rows = [];
        for (let page = 0; ; page++) {
          const r = await call("report", {
            ...query,
            map: false,
            view: charts ? "scans" : view,
            export: true,
            page,
          });
          rows.push(...r.rows);
          if (!r.rows.length || rows.length >= r.total) break;
        }
      } else {
        const { status, q } = query.filters || {};
        rows = rows.filter(
          (r) =>
            (!status || r.status === status) &&
            (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())),
        );
      }
      download("adhikar-" + view, rows);
      notify(rows.length ? `${rows.length} records exported` : "No matching records");
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  async function logout() {
    await rpc("auth.logout").catch(() => {});
    sessionStorage.removeItem(tokenKey);
    location.reload();
  }
  if (error?.status === 401)
    return (
      <main className="cc">
        <Login retry={retry} />
      </main>
    );
  if (error?.status === 403)
    return (
      <main className="cc cc-login">
        <div className="cc-stack">
          <h1>Operator access required</h1>
          <Button onClick={logout}>Sign out</Button>
        </div>
      </main>
    );
  const create = {
    inventory: can.operations && ["Generate coupons", "generate"],
    transactions: can.finance && ["Adjust points", "adjust"],
    schemes: can.campaign && ["Create scheme", "editScheme"],
    banners: can.campaign && ["Create banner", "editBanner"],
  }[view];
  const ctx = { data, can, open, close, go, mutate, busy, row: panel?.row, type: panel?.type, query, update };
  return (
    <div className={"cc " + (small ? "cc-small" : "")}>
      {small && <button className="cc-scrim" aria-label="Close navigation" onClick={() => collapse(false)} />}
      <aside className="cc-side">
        <div className="cc-brand">
          <Logo size={44} />
          <span>Control Center</span>
          <IconButton className="cc-close" icon={X} label="Close menu" onClick={() => collapse(false)} />
        </div>
        <nav>
          {Object.entries(menu)
            .filter(([k]) => (k !== "generate" || can.operations) && (k !== "payouts" || can.finance))
            .map(([k, [name, Icon, group]]) => (
              <React.Fragment key={k}>
                {group && <small>{group}</small>}
                <button
                  title={name}
                  className={view === k ? "selected" : ""}
                  onClick={() => {
                    if (k === "users") {
                      toggle(!users);
                      if (view !== k) go(k);
                    } else go(k);
                  }}
                >
                  <Icon size={20} />
                  <span>{name}</span>
                  {k === "users" && (users ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
                </button>
                {k === "users" &&
                  users &&
                  Object.entries(roles).map(([role, name]) => (
                    <button className="cc-sub" key={role} onClick={() => go("users", { role })}>
                      {name}
                    </button>
                  ))}
              </React.Fragment>
            ))}
        </nav>
        <a href="/app#/" target="_blank" rel="noreferrer">
          <ExternalLink size={20} />
          <span>Open partner app</span>
        </a>
      </aside>
      <div className="cc-body">
        <header className="cc-top">
          <IconButton label="Toggle navigation" icon={PanelLeft} onClick={() => collapse(!small)} />
          <div className="cc-path">
            Control Center <ChevronRight size={16} /> <b>{menu[view][0]}</b>
          </div>
          <button className="cc-search" onClick={() => open("search")} aria-label="Search">
            <Search size={16} />
            <span>Search…</span>
            <kbd>⌘ K</kbd>
          </button>
          <IconButton
            icon={theme === "light" ? Moon : Sun}
            label="Toggle theme"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          />
          <IconButton
            icon={Bell}
            label="Notifications"
            badge={(me?.queue || 0) + (me?.payoutQueue || 0)}
            onClick={() => open("notifications")}
          />
          <button className="cc-person" aria-label="Operator settings" onClick={() => go("settings")}>
            <span className="cc-initials">
              {(me?.name || "Adhikar Admin")
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")}
            </span>
            <span>
              {me?.name}
              <small>{me?.role}</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </header>
        <main className="cc-content">
          <div className="cc-between cc-wrap cc-heading">
            <div className="cc-flex">
              <h1>{menu[view][0]}</h1>
              {charts && latest && <span className="cc-live">Live</span>}
            </div>
            <div className="cc-flex cc-wrap">
              {(charts || ["scans", "inventory", "transactions", "logs", "users"].includes(view)) && (
                <Select
                  label="Date range"
                  icon={CalendarDays}
                  value={query.range || (query.from ? "custom" : "all")}
                  options={{
                    ...(!charts && { all: "All dates" }),
                    1: "Today",
                    7: "Last 7 days",
                    30: "Last 30 days",
                    90: "Last 90 days",
                    custom:
                      query.from && (!query.range || query.range === "custom")
                        ? `${query.from} – ${query.to}`
                        : "Custom range",
                    ...(query.from && { edit: "Choose dates…" }),
                  }}
                  change={(v) =>
                    ["custom", "edit"].includes(v)
                      ? open("dates")
                      : update({ ...(v === "all" ? { from: "", to: "" } : range(+v)), range: v, page: 0 })
                  }
                />
              )}
              {view === "generate" && (
                <Action icon={Ticket} onClick={() => go("inventory")}>
                  View inventory
                </Action>
              )}
              {view === "payouts" && <Action onClick={retry}>Refresh</Action>}
              {!["settings", "generate", "payouts"].includes(view) && (
                <Button
                  size="md"
                  icon={Download}
                  disabled={!latest || busy}
                  variant={create ? "secondary" : "primary"}
                  onClick={exportRows}
                >
                  Export
                </Button>
              )}
              {create && (
                <Button
                  size="md"
                  icon={Plus}
                  disabled={!data}
                  onClick={() => (create[1] === "generate" ? go("generate") : open(create[1]))}
                >
                  {create[0]}
                </Button>
              )}
            </div>
          </div>
          {error ? (
            <div role="alert">
              {error.message} <Action onClick={retry}>Retry</Action>
            </div>
          ) : !data ? (
            <Empty>Loading…</Empty>
          ) : view === "payouts" && can.finance ? (
            <React.Suspense fallback={<Empty>Loading wallet…</Empty>}>
              <Payouts {...ctx} />
            </React.Suspense>
          ) : view === "generate" && can.operations ? (
            <React.Suspense fallback={<Empty>Loading editor…</Empty>}>
              <Generator operator={data.operator} go={go} />
            </React.Suspense>
          ) : charts ? (
            <Overview key={view} data={data} go={go} open={open} reports={view === "reports"} />
          ) : view === "settings" ? (
            <SettingsView {...ctx} logout={logout} />
          ) : (
            <TableView key={view} {...ctx} />
          )}
        </main>
      </div>
      {panel?.type === "search" && (
        <SearchModal
          go={go}
          close={close}
          pages={Object.fromEntries(
            Object.entries(menu).filter(
              ([k]) => (k !== "generate" || can.operations) && (k !== "payouts" || can.finance),
            ),
          )}
        />
      )}
      {panel && panel.type !== "search" && (
        <Drawer key={panel.type + panel.row.id} title={titles[panel.type]} close={close}>
          {message && <p role="alert">{message}</p>}
          {panel.type.startsWith("payout") ? (
            <React.Suspense fallback={null}>
              <Payouts {...ctx} dialog />
            </React.Suspense>
          ) : panel.type === "dates" ? (
            <Dates {...ctx} />
          ) : panel.type === "notifications" ? (
            <>
              {can.finance && (
                <button className="cc-list" onClick={() => go("payouts")}>
                  {me?.payoutQueue || 0} cash requests awaiting review <ChevronRight size={16} />
                </button>
              )}
              <button className="cc-list" onClick={() => go("scans", { review: "Pending" })}>
                {me?.queue || 0} scans awaiting review <ChevronRight size={16} />
              </button>
            </>
          ) : panel.type.startsWith("edit") ? (
            <Editor {...ctx} />
          ) : (
            <Inspector {...ctx} />
          )}
        </Drawer>
      )}
      {message && !panel && (
        <div role="status" className="cc-toast">
          {message}
        </div>
      )}
    </div>
  );
}
