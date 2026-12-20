import React, { useEffect, useRef, useState } from "react";
import { Check, RotateCw, Search, Users, QrCode, Banknote, X, UserPlus, Clock, Phone, Inbox, Send, Repeat, Info, MessageCircle, MoreVertical, UserRound, UserMinus, History, Link2, SlidersHorizontal, Copy } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, EmptyState, IconButton, Row, Segmented, Section, Sheet, Skeleton, SubHero, ErrorState, cx } from "../../components/ui.jsx";
import { formatDate, formatNumber, maskMobile, relativeDay } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { ConfirmSheet, inviteUrl, useShare } from "./shared.jsx";
import { InviteOptionsSheet, MobileInviteSheet, QrSheet, ShareLinkSheet } from "./InviteSheets.jsx";

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "all", label: "All time" },
];
const PERIOD_TITLE = { today: "Today", week: "This week", month: "This month", all: "All time" };
const PERIOD_WORD = { today: "today", week: "this week", month: "this month", all: "all time" };
const PAGE = 20;
const STACK_SIZE = 5;

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function useCountUp(target, ms = 900) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (target == null) return undefined;
    if (prefersReducedMotion()) {
      from.current = target;
      setValue(target);
      return undefined;
    }
    const start = performance.now();
    const a = from.current;
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const val = Math.round(a + (target - a) * (1 - Math.pow(1 - p, 3)));
      from.current = val;
      setValue(val);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export function MistriStack({ members }) {
  return (
    <div className="tmt-ticker" aria-hidden>
      <div className="tmt-ticker-track">
        {members.slice(0, STACK_SIZE).map((m, i) => (
          <Avatar key={m.id} name={m.name} photo={m.photo} size={44} className="on-hero" style={{ "--i": i }} />
        ))}
      </div>
    </div>
  );
}

function TeamHeroStats({ total, members }) {
  const t = useT();
  const count = useCountUp(total, 1400);
  return (
    <div className="tmt-hero">
      <p className="tmt-hero-count tnum" aria-label={total != null ? t("{n} mistris", { n: formatNumber(total) }) : undefined}>
        <span aria-hidden>{total != null ? formatNumber(count) : "—"}</span>
      </p>
      <p className="tmt-hero-label">{t("Mistris in your team")}</p>
      {members?.length ? <MistriStack members={members} /> : <div className="tmt-ticker" />}
    </div>
  );
}

const TABS = ["active", "requests", "invited"];
const STATUS_OPTIONS = [
  { key: "active", label: "Active in this period" },
  { key: "inactive", label: "No activity in this period" },
  { key: "redeemed", label: "Redeemed cash in this period" },
  { key: "new", label: "Joined in the last 30 days" },
];

function FilterRow({ checked, onChange, label }) {
  return (
    <label className="flt-row">
      <Checkbox checked={checked} onChange={onChange} label={label} />
      <span>{label}</span>
    </label>
  );
}

function Checkbox({ checked, onChange, label }) {
  return (
    <label className="tmt-check">
      <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} />
      <span aria-hidden />
    </label>
  );
}

const SWIPE_AXIS_LOCK = 8;
const SWIPE_COMMIT = 0.4;
const SWIPE_FLICK = 0.5;

function SwipeRow({ enabled, busy, onRight, onLeft, RightIcon, LeftIcon, rightTone = "success", children }) {
  const card = useRef(null);
  const yes = useRef(null);
  const no = useRef(null);
  const drag = useRef(null);

  const paint = (dx, animate) => {
    const el = card.current;
    if (!el) return;
    el.style.transition = animate ? "transform 220ms var(--ease-out)" : "none";
    el.style.transform = dx ? `translate3d(${dx}px,0,0)` : "";
    const p = Math.min(1, Math.abs(dx) / 72);
    if (yes.current) yes.current.style.opacity = dx > 0 ? p : 0;
    if (no.current) no.current.style.opacity = dx < 0 ? p : 0;
  };

  const onDown = (e) => {
    if (!enabled || busy || (e.pointerType === "mouse" && e.button !== 0) || e.target.closest("button")) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, v: 0, on: false };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      const dy = e.clientY - d.y;
      if (Math.abs(dy) > SWIPE_AXIS_LOCK && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < SWIPE_AXIS_LOCK) return;
      d.on = true;
      card.current.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - d.lt;
    if (dt > 0) d.v = (e.clientX - d.lx) / dt;
    d.lx = e.clientX;
    d.lt = e.timeStamp;
    paint(dx, false);
  };
  const onUp = async (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.on) return;
    const w = card.current.offsetWidth;
    const dx = e.clientX - d.x;
    const dir = dx > 0 ? 1 : -1;
    const commit = Math.abs(dx) > w * SWIPE_COMMIT || (Math.abs(d.v) > SWIPE_FLICK && Math.sign(d.v) === dir);
    if (!commit) {
      paint(0, true);
      return;
    }
    paint(dir * w, true);
    const ok = await (dir > 0 ? onRight() : onLeft());
    if (ok !== true) paint(0, true);
  };
  const onCancel = () => {
    if (drag.current?.on) paint(0, true);
    drag.current = null;
  };

  return (
    <li className={cx("tmt-swipe", enabled && "is-swipeable")}>
      {enabled ? (
        <>
          <span ref={yes} className={cx("tmt-swipe-bg is-yes", rightTone === "neutral" && "is-neutral")} aria-hidden><RightIcon size={20} strokeWidth={1.75} /></span>
          <span ref={no} className="tmt-swipe-bg is-no" aria-hidden><LeftIcon size={20} strokeWidth={1.75} /></span>
        </>
      ) : null}
      <div ref={card} className="tmt-swipe-card" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}>
        {children}
      </div>
    </li>
  );
}

function RequestRow({ r, busy, onApprove, onDecline }) {
  const t = useT();
  const swipeable = r.status !== "reconfirm";
  return (
    <SwipeRow enabled={swipeable} busy={busy} onRight={onApprove} onLeft={onDecline} RightIcon={Check} LeftIcon={X}>
      <div className="tmt-req-top">
        <Avatar name={r.mason.name} photo={r.mason.photo} size={44} />
        <span className="tmt-body">
          <span className="tmt-name">{r.mason.name}</span>
          <span className="tmt-sub tnum" title={t("Requested {date}", { date: formatDate(r.createdAt, { short: true }) })}>{maskMobile(r.mason.mobile).replace("+91 ", "")} · {formatDate(r.createdAt, { short: true })}</span>
        </span>
        {swipeable ? (
          <span className="tmt-decide">
            <IconButton icon={X} label={t("Decline {name}", { name: r.mason.name })} className="tmt-no is-soft" disabled={!!busy} onClick={onDecline} />
            <IconButton icon={Check} label={t("Approve {name}", { name: r.mason.name })} className="tmt-yes" disabled={!!busy} onClick={onApprove} />
          </span>
        ) : null}
      </div>
      {r.switchingFrom ? <p className="tmt-flag"><Repeat size={14} strokeWidth={1.75} aria-hidden /> {t("Switching from {name}'s team", { name: r.switchingFrom })}</p> : null}
      {!swipeable ? <p className="tmt-flag is-wait"><Clock size={14} strokeWidth={1.75} aria-hidden /> {t("Waiting for them to confirm again")}</p> : null}
    </SwipeRow>
  );
}

function RequestsTab({ state, q, onDone }) {
  const t = useT();
  const { toast } = useApp();
  const [busy, setBusy] = useState(null);
  const text = q.trim().toLowerCase();
  const digits = text.replace(/\D/g, "");
  const all = state.data || [];
  const items = all.filter((r) => !text || r.mason.name.toLowerCase().includes(text) || (digits && (r.mason.mobile || "").includes(digits)));

  const approve = async (ids) => {
    setBusy(ids[0]);
    try {
      const res = await api.approveRequests(ids);
      const stale = res.results.filter((x) => x.reason === "stale").length;
      if (res.approved) toast(t("{n} approved", { n: res.approved }));
      if (stale) toast(t("{n} need the mistri to confirm again", { n: stale }), "error");
      onDone();
      return true;
    } catch (e) {
      toast(t(e.message), "error");
      return false;
    } finally {
      setBusy(null);
    }
  };
  const decline = async (id) => {
    setBusy(id);
    try {
      await api.declineRequest(id);
      toast(t("Request declined"));
      onDone();
      return true;
    } catch (e) {
      toast(t(e.message), "error");
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (state.loading && !state.data) return <div className="pad" style={{ display: "grid", gap: 12 }}>{[1, 2, 3].map((i) => <Skeleton key={i} h={88} r={12} />)}</div>;
  if (state.error && !state.data) return <ErrorState error={state.error} onRetry={state.reload} compact />;
  if (!all.length) return <EmptyState icon={Inbox} title={t("No join requests")} body={t("When a mistri uses your link or QR code, their request shows here.")} />;
  if (!items.length) return <EmptyState icon={Search} title={t("No match")} />;

  return (
    <>
      <ul className="tmt-req">
        {items.map((r) => (
          <RequestRow key={r.id} r={r} busy={busy} onApprove={() => approve([r.id])} onDecline={() => decline(r.id)} />
        ))}
      </ul>
    </>
  );
}

function InvitedTab({ state, q, onDone }) {
  const t = useT();
  const { toast } = useApp();
  const { whatsapp } = useShare();
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(null);
  const text = q.trim().toLowerCase();
  const digits = text.replace(/\D/g, "");
  const all = state.data || [];
  const items = all.filter((i) => !text || (i.name || "").toLowerCase().includes(text) || (digits && i.mobile.includes(digits)));

  const resend = async (inv) => {
    setBusy(inv.id);
    try {
      await api.resendInvite(inv.id);
      toast(t("Invitation sent again"));
      onDone();
    } catch (e) {
      toast(e.wait ? t("Wait {n} seconds before sending again", { n: e.wait }) : t(e.message), "error");
    } finally {
      setBusy(null);
    }
  };
  const share = (inv) => whatsapp(t("I invited you to join my team on Adhikar. Open this link to sign up and accept: {url}", { url: inviteUrl(inv.id) }));
  const cancel = async () => {
    setBusy(confirm.id);
    try {
      await api.cancelInvite(confirm.id);
      toast(t("Invitation cancelled"));
      setConfirm(null);
      onDone();
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setBusy(null);
    }
  };

  if (state.loading && !state.data) return <div className="pad" style={{ display: "grid", gap: 12 }}>{[1, 2].map((i) => <Skeleton key={i} h={88} r={12} />)}</div>;
  if (state.error && !state.data) return <ErrorState error={state.error} onRetry={state.reload} compact />;
  if (!all.length) return <EmptyState icon={Send} title={t("No pending invitations")} body={t("Invitations you send by mobile number show here.")} />;
  if (!items.length) return <EmptyState icon={Search} title={t("No match")} />;

  return (
    <>
      <ul className="tmt-req">
        {items.map((inv) => {
          const label = inv.name || `+91 ${inv.mobile}`;
          const declined = inv.status === "declined";
          const sentOn = formatDate(inv.createdAt, { short: true });
          const again = async () => {
            if (inv.registered) await resend(inv);
            else share(inv);
            return false;
          };
          const ask = () => {
            setConfirm(inv);
            return false;
          };
          const AgainIcon = inv.registered ? RotateCw : MessageCircle;
          const againLabel = inv.registered ? t("Resend invitation to {name}", { name: label }) : t("Share invitation to {name} again", { name: label });
          return (
            <SwipeRow key={inv.id} enabled={!declined} busy={busy} onRight={again} onLeft={ask} RightIcon={AgainIcon} LeftIcon={X} rightTone="neutral">
              <div className="tmt-req-top">
                {inv.name ? <Avatar name={inv.name} photo={inv.photo} size={44} /> : <span className="tmt-phone" aria-hidden><Phone size={20} strokeWidth={1.75} /></span>}
                <span className="tmt-body">
                  <span className="tmt-name tnum">{label}</span>
                  <span className="tmt-sub tnum" title={declined ? undefined : t("Sent {date}", { date: sentOn })}>
                    {declined
                      ? <>{inv.name ? `${maskMobile(inv.mobile).replace("+91 ", "")} · ` : ""}{t("Declined {date}", { date: formatDate(inv.respondedAt, { short: true }) })}</>
                      : <>{inv.name ? `${maskMobile(inv.mobile).replace("+91 ", "")} · ` : ""}{sentOn}</>}
                  </span>
                </span>
                {!declined ? (
                  <span className="tmt-decide">
                    <IconButton icon={X} label={t("Cancel invitation to {name}", { name: label })} className="tmt-no is-soft" disabled={!!busy} onClick={ask} />
                    <IconButton icon={AgainIcon} label={againLabel} className="tmt-again" disabled={!!busy} onClick={again} />
                  </span>
                ) : null}
              </div>
              {!inv.registered && !declined ? <p className="tmt-flag"><Info size={14} strokeWidth={1.75} aria-hidden /> {t("Not on Adhikar yet")}</p> : null}
            </SwipeRow>
          );
        })}
      </ul>
      <ConfirmSheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={t("Cancel this invitation?")}
        body={t("{name} will no longer be able to accept it.", { name: confirm?.name || `+91 ${confirm?.mobile}` })}
        confirmLabel={t("Cancel invitation")}
        cancelLabel={t("Keep it")}
        loading={!!busy}
        onConfirm={cancel}
      />
    </>
  );
}

export function Team({ query }) {
  const t = useT();
  const { navigate } = useRouter();
  const { toast, invalidate } = useApp();
  const [tab, setTab] = useState(TABS.includes(query.tab) ? query.tab : "active");
  const [period, setPeriod] = useState(query.period || "month");
  const [metric, setMetric] = useState("earned");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [sheet, setSheet] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({ status: [] });
  const [row, setRow] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (TABS.includes(query.tab)) setTab(query.tab);
  }, [query.tab]);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 200);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => setLimit(PAGE), [period, metric, debounced, filters]);

  const overview = useApi(() => api.teamOverview(), []);
  const summary = useApi(() => api.teamSummary(period), [period]);
  const board = useApi(() => api.leaderboard({ period, metric, sort: "desc", query: debounced, limit, status: filters.status }), [period, metric, debounced, limit, filters]);
  const requests = useApi(() => api.teamRequests(), []);
  const invites = useApi(() => api.teamInvites(), []);
  const topToday = useApi(() => api.leaderboard({ period: "today", metric: "earned", sort: "desc", query: "", limit: STACK_SIZE }), []);
  const topMonth = useApi(() => api.leaderboard({ period: "month", metric: "earned", sort: "desc", query: "", limit: STACK_SIZE }), []);
  const todayList = topToday.data?.items.filter((m) => m.value > 0);
  const topList = todayList?.length ? todayList : topMonth.data?.items.filter((m) => m.value > 0);
  const s = summary.data;
  const o = overview.data;
  const filterCount = filters.status.length;
  const toggle = (group, key) =>
    setFilters((f) => ({ ...f, [group]: f[group].includes(key) ? f[group].filter((x) => x !== key) : [...f[group], key] }));
  const resetFilters = () => {
    setPeriod("month");
    setFilters({ status: [] });
  };
  const goSheet = (name) => setSheet(name);
  const sent = () => invalidate();

  const remove = async () => {
    setBusy(true);
    try {
      await api.removeMistri(removing.id);
      toast(t("{name} removed from your team", { name: removing.name }));
      setRemoving(null);
      invalidate();
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setBusy(false);
    }
  };

  const tabOptions = [
    { value: "active", label: `${t("Active")}${o ? ` ${o.active}` : ""}` },
    { value: "requests", label: `${t("Requests")}${o ? ` ${o.requests}` : ""}` },
    { value: "invited", label: `${t("Invited")}${o ? ` ${o.invited}` : ""}` },
  ];

  return (
    <div className="screen rewards bz-sub tmp tmt">
      <SubHero
        title={t("Team")}
        centerTitle
        fallback="/"
        footer={<TeamHeroStats total={s?.linked} members={topList} />}
        actions={<IconButton icon={UserPlus} label={t("Invite Mistri")} className="on-hero" onClick={() => setSheet("options")} />}
      />
      <div className="rewards-sheet tmt-sheet">
        <div className="pad tmt-tabs">
          <Segmented label={t("Team view")} value={tab} onChange={setTab} options={tabOptions} />
        </div>

        <div className="pad tmt-search-row">
          <label className="tmt-search">
            <Search size={20} strokeWidth={1.75} aria-hidden />
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder={t("Search name or number")}
              aria-label={t("Search mistris")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {q ? (
              <button type="button" className="tmt-clear" aria-label={t("Clear")} onClick={() => setQ("")}>
                <X size={16} strokeWidth={1.75} aria-hidden />
              </button>
            ) : null}
          </label>
          {tab === "active" ? (
            <IconButton icon={SlidersHorizontal} label={t("Filter")} className="tmt-filter" badge={filterCount > 0 || period !== "month"} onClick={() => setFilterOpen(true)} />
          ) : null}
        </div>

        {tab === "requests" ? <RequestsTab state={requests} q={q} onDone={invalidate} /> : null}
        {tab === "invited" ? <InvitedTab state={invites} q={q} onDone={invalidate} /> : null}

        {tab === "active" ? (
          <>
            {summary.error && !s ? (
              <ErrorState error={summary.error} onRetry={summary.reload} compact />
            ) : (
              <dl className="tmp-stats tmt-stats">
                <div><dt>{t("Earned")}</dt><dd className="tnum is-earn">{s ? `+${formatNumber(s.earned)}` : "—"}</dd></div>
                <div><dt>{t("Redeemed")}</dt><dd className="tnum">{s ? formatNumber(s.redeemed) : "—"}</dd></div>
                <div><dt>{t("Active")}</dt><dd className="tnum">{s ? formatNumber(s.active) : "—"}</dd></div>
              </dl>
            )}
            <div className="pad tmt-tools">
              <Segmented
                label={t("Metric")}
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "earned", label: t("Earned") },
                  { value: "redeemed", label: t("Redeemed") },
                ]}
              />
            </div>
            <p className="tmt-period-label">{t(PERIOD_TITLE[period])}{filterCount ? ` · ${t(filterCount === 1 ? "{n} filter" : "{n} filters", { n: filterCount })}` : ""}</p>
            <Async state={board} skeleton={<div className="pad" style={{ display: "grid", gap: 12 }}>{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} h={56} r={12} />)}</div>}>
              {(b) =>
                b.items.length === 0 ? (
                  debounced ? <EmptyState icon={Search} title={t("No match")} /> : <EmptyState icon={Users} title={t("No mistris yet")} body={t("Invite your first mistri to start your team.")} action={<Button variant="secondary" size="sm" icon={UserPlus} onClick={() => setSheet("options")}>{t("Invite Mistri")}</Button>} />
                ) : (
                  <>
                    <ol className="tmt-list">
                      {b.items.map((r) => (
                        <li key={r.id} className="tmt-item">
                          <button className="tmt-row" onClick={() => navigate(`/team/${r.id}`)}>
                            <span className={cx("tmt-rank tnum", r.rank <= 3 && r.value > 0 && "is-top")}>{r.rank}</span>
                            <Avatar name={r.name} photo={r.photo} size={44} />
                            <span className="tmt-body">
                              <span className="tmt-name">{r.name}</span>
                              <span className="tmt-sub tnum">{r.lastRedeemed ? t("Redeemed {date}", { date: formatDate(r.lastRedeemed, { short: true }) }) : t("Not redeemed yet")}</span>
                            </span>
                            <span className={cx("tmt-val tnum", metric === "earned" && r.value > 0 && "is-earn")}>{r.value ? formatNumber(r.value) : "—"}</span>
                          </button>
                          <IconButton icon={MoreVertical} label={t("Actions for {name}", { name: r.name })} className="tmt-more" onClick={() => setRow(r)} />
                        </li>
                      ))}
                    </ol>
                    {b.hasMore ? (
                      <div className="pad">
                        <Button variant="secondary" block loading={board.loading} onClick={() => setLimit((l) => l + PAGE)}>
                          {t("Show more")}
                        </Button>
                      </div>
                    ) : null}
                    <p className="caption pad tnum">{t("{shown} of {total}", { shown: b.items.length, total: b.total })}</p>
                  </>
                )
              }
            </Async>
          </>
        ) : null}

        <div className="tmt-more-links">
          <Row icon={History} title={t("Membership history")} onClick={() => navigate("/team/history")} />
          <Row icon={Link2} title={t("Invite link settings")} onClick={() => navigate("/team/link")} />
        </div>
      </div>

      <Sheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title={t("Filter")}
        footer={
          <div className="btn-row">
            <Button variant="secondary" disabled={!filterCount && period === "month"} onClick={resetFilters}>{t("Reset")}</Button>
            <Button block onClick={() => setFilterOpen(false)}>{board.data ? t("Show {n} mistris", { n: board.data.total }) : t("Done")}</Button>
          </div>
        }
      >
        <div className="flt">
          <fieldset className="flt-group">
            <legend>{t("Period")}</legend>
            {PERIODS.map((p) => (
              <FilterRow key={p.value} checked={period === p.value} onChange={() => setPeriod(p.value)} label={t(p.label)} />
            ))}
          </fieldset>
          <fieldset className="flt-group">
            <legend>{t("Show")}</legend>
            {STATUS_OPTIONS.map((o) => (
              <FilterRow key={o.key} checked={filters.status.includes(o.key)} onChange={() => toggle("status", o.key)} label={t(o.label)} />
            ))}
          </fieldset>
        </div>
      </Sheet>

      <InviteOptionsSheet open={sheet === "options"} onClose={() => setSheet(null)} go={goSheet} />
      <ShareLinkSheet open={sheet === "link"} onClose={() => setSheet(null)} />
      <QrSheet open={sheet === "qr"} onClose={() => setSheet(null)} />
      <MobileInviteSheet open={sheet === "mobile"} onClose={() => setSheet(null)} onSent={sent} />

      <Sheet open={!!row} onClose={() => setRow(null)} title={row?.name}>
        <div className="opt-list">
          <Row icon={UserRound} title={t("View profile")} onClick={() => { const id = row.id; setRow(null); navigate(`/team/${id}`); }} />
          <Row icon={Phone} title={t("Contact")} subtitle={row?.mobile ? `+91 ${row.mobile}` : undefined} onClick={() => { window.location.href = `tel:+91${row.mobile}`; }} />
          <Row icon={UserMinus} title={t("Remove from team")} danger onClick={() => { setRemoving(row); setRow(null); }} />
        </div>
      </Sheet>
      <ConfirmSheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t("Remove from team?")}
        body={t("Are you sure you want to remove {name} from your team?", { name: removing?.name })}
        confirmLabel={t("Remove")}
        loading={busy}
        onConfirm={remove}
      />
    </div>
  );
}

const bucketLabel = (iso, period) => {
  const d = new Date(iso);
  if (period === "today") return d.toLocaleTimeString("en-IN", { hour: "numeric", hour12: true }).replace(" ", "").toLowerCase();
  if (period === "week") return d.toLocaleDateString("en-IN", { weekday: "short" });
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

/**
 * Earned and redeemed per time bucket. Bars stay mounted and scale from the baseline, so a period change
 * morphs the bars instead of replaying; new bars rise from zero with a short stagger. Totals count up from
 * their previous value. Transform only, and still when motion is reduced.
 */
function PerformanceChart({ period, data }) {
  const t = useT();
  const series = data.series || [];
  const max = Math.max(1, ...series.flatMap((b) => [b.earned, b.redeemed]));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const earned = useCountUp(data.earned, 600);
  const redeemed = useCountUp(data.redeemed, 600);
  const scale = (v) => (ready ? v / max : 0);
  return (
    <div className="tmd-chart">
      <dl className="tmd-chart-legend">
        <div><dt><i className="is-earn" />{t("Earned")}</dt><dd className="tnum is-earn">+{formatNumber(earned)}</dd></div>
        <div><dt><i />{t("Redeemed")}</dt><dd className="tnum">{formatNumber(redeemed)}</dd></div>
      </dl>
      <div
        className="tmd-chart-plot"
        role="img"
        aria-label={t("Earned {earned}, redeemed {redeemed}", { earned: formatNumber(data.earned), redeemed: formatNumber(data.redeemed) })}
      >
        {series.map((b, i) => (
          <div className="tmd-bars" key={i} style={{ "--i": i }}>
            <div className="tmd-bar-pair">
              <span className="tmd-bar is-earn" style={{ transform: `scaleY(${scale(b.earned)})` }} />
              <span className="tmd-bar" style={{ transform: `scaleY(${scale(b.redeemed)})` }} />
            </div>
            <span className="tmd-bar-label tnum">{bucketLabel(b.start, period)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MasonDetail({ params }) {
  const t = useT();
  const { navigate } = useRouter();
  const { toast, invalidate } = useApp();
  const [period, setPeriod] = useState("month");
  const [removing, setRemoving] = useState(false);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const copyMobile = async (mobile) => {
    setMenu(false);
    try {
      await navigator.clipboard.writeText(mobile);
      toast(t("Number copied"));
    } catch {
      toast(t("Couldn't copy the number"), "error");
    }
  };
  const remove = async (name) => {
    setBusy(true);
    try {
      await api.removeMistri(params.id);
      toast(t("{name} removed from your team", { name }));
      invalidate();
      navigate("/team", { replace: true });
    } catch (e) {
      toast(t(e.message), "error");
      setBusy(false);
    }
  };
  const state = useApi(() => api.mason(params.id, period), [params.id, period]);
  const member = state.data;
  return (
    <div className="screen rewards bz-sub tmp tmd">
      <SubHero title={member?.name || t("Team")} fallback="/team"
        actions={member ? <IconButton icon={MoreVertical} label={t("More options")} className="on-hero" onClick={() => setMenu(true)} /> : null}
        subtitle={member && t("{city} · active {when}", { city: t(member.city), when: member.lastActive ? relativeDay(member.lastActive).toLowerCase() : t("never") })}
        footer={member?.mobile ? (
          <div className="tmd-hero-actions">
            <button type="button" className="tmd-call" onClick={() => { window.location.href = `tel:+91${member.mobile}`; }}>
              <Phone size={20} strokeWidth={1.75} aria-hidden />
              <span>{t("Contact")}</span>
            </button>
          </div>
        ) : null}>
        {member && <Avatar name={member.name} photo={member.photo} size={96} />}
      </SubHero>
      <Sheet open={menu && !!member} onClose={() => setMenu(false)} title={member?.name}>
        <div className="opt-list">
          {member?.mobile ? <Row icon={Phone} title={t("Contact")} subtitle={`+91 ${member.mobile}`} onClick={() => { window.location.href = `tel:+91${member.mobile}`; }} /> : null}
          {member?.mobile ? <Row icon={Copy} title={t("Copy number")} onClick={() => copyMobile(member.mobile)} /> : null}
          <Row icon={UserMinus} title={t("Remove from team")} danger onClick={() => { setMenu(false); setRemoving(true); }} />
        </div>
      </Sheet>
      <div className="rewards-sheet">
      <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 12 }}><Skeleton h={120} r={16} /><Skeleton h={120} r={16} /></div>}>
        {(m) => (
          <>
            <dl className="tmp-stats">
              <div><dt>{t("Total earned")}</dt><dd className="tnum is-earn">{formatNumber(m.lifetime.earned)}</dd></div>
              <div><dt>{t("Total redeemed")}</dt><dd className="tnum">{formatNumber(m.lifetime.redeemed)}</dd></div>
            </dl>

            <Section title={t("Profile")} id="mpr">
              <dl className="rd-card tmd-card">
                {m.mobile ? <div><dt>{t("Mobile")}</dt><dd className="tnum">+91 {m.mobile}</dd></div> : null}
                {m.city ? <div><dt>{t("City")}</dt><dd>{t(m.city)}</dd></div> : null}
                {m.trade ? <div><dt>{t("Trade")}</dt><dd>{t(m.trade)}</dd></div> : null}
                {m.experience != null ? <div><dt>{t("Experience")}</dt><dd className="tnum">{t("{n} years", { n: m.experience })}</dd></div> : null}
                <div><dt>{t("In your team since")}</dt><dd>{formatDate(m.linkedSince)}</dd></div>
              </dl>
            </Section>

            <Section title={t("Performance")} id="mp">
              <Segmented label={t("Period")} size="sm" value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ ...p, label: t(p.label) }))} />
              <PerformanceChart period={period} data={m.period} />
            </Section>

            <Section title={t("Activity")} id="ma">
              {m.activity.length ? (
                <ul className="tmd-activity">
                  {m.activity.map((a) => (
                    <li key={a.id}>
                      <span className="tmd-act-icon">
                        {a.kind === "earn" ? <QrCode size={18} strokeWidth={1.75} aria-hidden /> : <Banknote size={18} strokeWidth={1.75} aria-hidden />}
                      </span>
                      <span className="tmd-act-body">
                        <strong>{a.kind === "earn" ? t("Earned") : t("Redeemed")}</strong>
                        <span>{relativeDay(a.date)}</span>
                      </span>
                      <span className={cx("tmd-act-val tnum", a.kind === "earn" && "is-earn")}>{a.kind === "earn" ? "+" : "−"}{formatNumber(a.points)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted pad">{t("No activity yet")}</p>
              )}
            </Section>

            <div className="tmd-footer">
              <Button variant="secondary" icon={UserMinus} block className="tmd-remove" onClick={() => setRemoving(true)}>{t("Remove from team")}</Button>
            </div>
            <ConfirmSheet
              open={removing}
              onClose={() => setRemoving(false)}
              title={t("Remove from team?")}
              body={t("Are you sure you want to remove {name} from your team?", { name: m.name })}
              confirmLabel={t("Remove")}
              loading={busy}
              onConfirm={() => remove(m.name)}
            />
          </>
        )}
      </Async>
      </div>
    </div>
  );
}
