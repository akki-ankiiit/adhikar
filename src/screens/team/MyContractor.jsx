import React, { useState } from "react";
import { CalendarDays, CircleAlert, Clock, Hourglass, History, Info, Keyboard, Phone, QrCode, Repeat, ScanLine, Users, LogOut, Check, UserMinus, BadgeCheck, UserCheck, Wallet, Send } from "lucide-react";
import { api, MOCK } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, EmptyState, ErrorState, Field, Notice, Row, Segmented, Sheet, Skeleton, StickyBar, SubHero, TopBar } from "../../components/ui.jsx";
import { formatDate, formatNumber, maskMobile } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { InviteMotion } from "./InviteMotion.jsx";
import { MistriStack, useCountUp } from "./Team.jsx";
import { ConfirmSheet, LinkErrorState, PersonHeader, StatusChip, VerifyNote, parseJoinCode, reasonText, spanText } from "./shared.jsx";

const Bar = ({ children }) => <div className="mcx-skel">{children}</div>;

/** Scan a QR code or paste a link to start joining a contractor */
export function JoinSheet({ open, onClose }) {
  const t = useT();
  const { navigate } = useRouter();
  const [view, setView] = useState("menu");
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const codes = useApi(() => api.dev.teamCodes(), [], { enabled: MOCK && open && view === "scan" });

  const close = () => {
    onClose();
    setTimeout(() => {
      setView("menu");
      setText("");
      setError(null);
    }, 300);
  };
  const go = (code) => {
    close();
    navigate(`/join/${code}`);
  };
  const submit = () => {
    const code = parseJoinCode(text);
    if (!code) return setError(t("That doesn't look like an invite link. Paste the full link your contractor sent."));
    go(code);
  };

  return (
    <Sheet open={open} onClose={close} title={view === "scan" ? t("Scan QR code") : view === "enter" ? t("Enter invite link") : t("Join a Contractor")}>
      {view === "menu" ? (
        <div className="opt-list">
          <button type="button" className="opt" onClick={() => setView("scan")}>
            <span className="opt-icon"><QrCode size={24} strokeWidth={1.75} aria-hidden /></span>
            <span className="opt-text"><strong>{t("Scan QR code")}</strong><span>{t("Scan the code your contractor shows you.")}</span></span>
          </button>
          <button type="button" className="opt" onClick={() => setView("enter")}>
            <span className="opt-icon"><Keyboard size={24} strokeWidth={1.75} aria-hidden /></span>
            <span className="opt-text"><strong>{t("Enter invite link")}</strong><span>{t("Paste the link from WhatsApp.")}</span></span>
          </button>
        </div>
      ) : null}
      {view === "scan" ? (
        <div className="scan">
          <div className="scan-frame" aria-hidden>
            <ScanLine size={56} strokeWidth={1.25} />
          </div>
          <p className="ams-lead shr-center">{t("Point your camera at the QR code.")}</p>
          {MOCK ? (
            <div className="scan-demo">
              <p className="shr-note">{t("Demo: camera scanning is simulated. Pick a code to scan.")}</p>
              {codes.data?.map((c) => (
                <Button key={c.code} variant="secondary" block onClick={() => go(c.code)}>
                  {t("Scan {name}'s code", { name: c.name })}{c.status !== "active" ? ` (${t("off")})` : ""}
                </Button>
              ))}
              <Button variant="secondary" block onClick={() => go("old-link-demo")}>{t("Scan an old code")}</Button>
            </div>
          ) : null}
          <button type="button" className="text-link shr-reset" onClick={() => setView("menu")}>{t("Back")}</button>
        </div>
      ) : null}
      {view === "enter" ? (
        <form className="ams" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          <Field label={t("Invite link")} autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="https://…/#/join/…" value={text} onChange={(e) => { setText(e.target.value); setError(null); }} error={error} />
          <Button type="submit" block size="lg" disabled={!text.trim()}>{t("Continue")}</Button>
          <button type="button" className="text-link shr-reset" onClick={() => setView("menu")}>{t("Back")}</button>
        </form>
      ) : null}
    </Sheet>
  );
}

function RequestBlock({ request, current, onChange }) {
  const t = useT();
  const { toast, invalidate } = useApp();
  const [busy, setBusy] = useState(null);
  const run = async (kind, fn, message) => {
    setBusy(kind);
    try {
      await fn();
      toast(message);
      invalidate();
      onChange?.();
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setBusy(null);
    }
  };
  const boss = request.contractor;
  const reconfirm = request.status === "reconfirm";
  return (
    <section className="mcx-section" aria-labelledby="mc-req">
      <h2 id="mc-req">{t("Your request")}</h2>
      <PersonHeader name={boss.name} photo={boss.photo} city={boss.city} mobile={boss.mobile} role="Contractor" />
      {reconfirm ? (
        <Notice tone="warning" icon={CircleAlert}>{t("Your team changed while {name} was reviewing. Confirm again to keep going.", { name: boss.name })}</Notice>
      ) : (
        <Notice tone="neutral" icon={Clock}>
          {current
            ? t("Waiting for contractor approval. You stay in {current}'s team until {name} approves.", { current: current.name, name: boss.name })
            : t("Waiting for contractor approval.")}
        </Notice>
      )}
      <div className="mc-actions">
        {reconfirm ? (
          <Button loading={busy === "again"} disabled={!!busy} onClick={() => run("again", () => api.reconfirmRequest(request.id), t("Request confirmed"))}>{t("Confirm again")}</Button>
        ) : null}
        <Button variant="secondary" block={!reconfirm} loading={busy === "cancel"} disabled={!!busy} onClick={() => run("cancel", () => api.cancelRequest(request.id), t("Request cancelled"))}>{t("Cancel request")}</Button>
      </div>
    </section>
  );
}

/** Mistri: the current team, a pending request, invitations, and how to leave or switch */
export function MyContractor() {
  const t = useT();
  const { navigate } = useRouter();
  const { toast, invalidate, setUser } = useApp();
  const state = useApi(() => api.myContractor(), []);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);

  const leave = async () => {
    setBusy(true);
    try {
      const res = await api.leaveTeam();
      setUser(res.user);
      invalidate();
      toast(t("You left the team"));
      setLeaving(false);
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setBusy(false);
    }
  };

  const boss = state.data?.membership?.contractor;
  const subtitle = !state.data ? "\u00a0" : boss ? t("In {name}'s team", { name: boss.name }) : state.data.request ? t("Request sent") : t("Not in a team yet");

  return (
    <div className="screen rewards bz-sub tmp mcx-page">
      <SubHero title={t("My contractor")} fallback="/profile" subtitle={subtitle} />
      <div className="rewards-sheet tmt-sheet">
        <Async state={state} skeleton={<Bar><Skeleton h={132} r={20} /><Skeleton h={80} r={16} /><Skeleton h={52} r={26} /></Bar>}>
          {(d) => {
            const m = d.membership;
            return (
              <div className="mcx-body">
                {boss ? (
                  <>
                    <section className="mcx-card" aria-label={t("Your contractor")}>
                      <Avatar name={boss.name} photo={boss.photo} size={72} />
                      <div className="mcx-card-text">
                        <strong>{boss.name}</strong>
                        <span>{[t("Contractor"), boss.city && t(boss.city)].filter(Boolean).join(" · ")}</span>
                        <span className="tnum">{boss.phone}</span>
                        <StatusChip tone="success">{t("Active member")}</StatusChip>
                      </div>
                    </section>

                    <dl className="tmp-stats mcx-stats">
                      <div><dt><CalendarDays size={16} strokeWidth={1.75} aria-hidden /> {t("Joined")}</dt><dd>{formatDate(m.joinedAt, { short: true })}</dd></div>
                      <div><dt><Hourglass size={16} strokeWidth={1.75} aria-hidden /> {t("With team")}</dt><dd>{spanText(t, m.joinedAt)}</dd></div>
                    </dl>

                    <div className="mcx-actions">
                      <Button block size="lg" icon={Phone} onClick={() => { window.location.href = `tel:${boss.phone.replace(/\s/g, "")}`; }}>{t("Contact Contractor")}</Button>
                    </div>
                  </>
                ) : !d.request ? (
                  <EmptyState
                    icon={Users}
                    title={t("You're not in a team yet")}
                    body={t("Join a contractor to be part of their team. Scan their QR code or open the link they send you.")}
                    action={<Button size="lg" onClick={() => setJoining(true)}>{t("Join a Contractor")}</Button>}
                  />
                ) : null}

                {d.request ? <RequestBlock request={d.request} current={boss ? { name: boss.name } : null} /> : null}

                {d.invites.length ? (
                  <section className="mcx-section" aria-labelledby="mc-inv">
                    <h2 id="mc-inv">{t("Invitations for you")}</h2>
                    <ul className="mc-invites">
                      {d.invites.map((inv) => (
                        <li key={inv.id}>
                          <Avatar name={inv.contractor?.name} photo={inv.contractor?.photo} size={44} />
                          <span className="tmt-body">
                            <span className="tmt-name">{inv.contractor?.name}</span>
                            <span className="tmt-sub">{t("Invited you · {date}", { date: formatDate(inv.createdAt, { short: true }) })}</span>
                          </span>
                          <Button size="sm" onClick={() => navigate(`/invitations/${inv.id}`)}>{t("Review")}</Button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                <div className="mcx-links">
                  {boss ? <Row icon={Repeat} title={t("Switch Contractor")} onClick={() => setJoining(true)} /> : null}
                  {boss ? <Row icon={LogOut} title={t("Leave Team")} danger onClick={() => setLeaving(true)} /> : null}
                  <Row icon={History} title={t("Membership history")} meta={d.historyCount + (boss ? 1 : 0) || undefined} onClick={() => navigate("/contractor/history")} />
                  {boss || d.request ? null : <Row icon={Keyboard} title={t("Enter invite link")} onClick={() => setJoining(true)} />}
                </div>
              </div>
            );
          }}
        </Async>
      </div>
      <JoinSheet open={joining} onClose={() => setJoining(false)} />
      <ConfirmSheet
        open={leaving}
        onClose={() => setLeaving(false)}
        title={t("Leave this team?")}
        body={t("Are you sure you want to leave {name}'s team?", { name: boss?.name })}
        confirmLabel={t("Leave")}
        loading={busy}
        onConfirm={leave}
      />
    </div>
  );
}

/** Opened from a shared link or QR. Sends a request that the contractor approves. */
export function JoinTeam({ params }) {
  const t = useT();
  const { navigate } = useRouter();
  const { invalidate, toast } = useApp();
  const state = useApi(() => api.joinInfo(params.code), [params.code]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(null);

  const request = async (confirmSwitch) => {
    setBusy(true);
    setError(null);
    try {
      await api.joinRequest(params.code, confirmSwitch);
      invalidate();
      toast(t("Request sent"));
      navigate("/contractor", { replace: true });
    } catch (e) {
      if (e.code === "switch_confirm") setConfirm(true);
      else setError(t(e.message));
      setBusy(false);
    }
  };
  const start = (info) => (info.current ? setConfirm(true) : request(false));

  return (
    <div className="screen rewards bz-sub tmp has-sticky mcx-page">
      <SubHero title={t("Join a team")} fallback="/" subtitle={state.data ? t("From {name}", { name: state.data.contractor.name }) : "\u00a0"} />
      <div className="rewards-sheet tmt-sheet">
        {state.error && !state.data ? (
          <LinkErrorState error={state.error} onHome={() => navigate("/", { replace: true })} />
        ) : (
          <Async state={state} skeleton={<Bar><Skeleton h={132} r={20} /><Skeleton h={160} r={16} /></Bar>}>
            {(info) => {
              const boss = info.contractor;
              const blocked = info.alreadyMember || info.requested || info.otherRequest;
              const steps = [
                { icon: Send, title: t("You send a request"), body: t("It goes to {name}.", { name: boss.name }) },
                { icon: UserCheck, title: t("{name} reviews it", { name: boss.name }), body: t("They can approve or decline.") },
                { icon: Users, title: t("You join the team"), body: info.current ? t("You leave {name}'s team at that moment.", { name: info.current.name }) : t("Your points stay with you.") },
              ];
              return (
                <>
                  <div className="mcx-body">
                    <section className="mcx-card is-center" aria-label={t("Contractor")}>
                      <Avatar name={boss.name} photo={boss.photo} size={80} />
                      <div className="mcx-card-text">
                        <strong>{boss.name}</strong>
                        <span>{[t("Contractor"), boss.city && t(boss.city)].filter(Boolean).join(" · ")}</span>
                        <span className="tnum">{maskMobile(boss.mobile)}</span>
                      </div>
                      <span className="person-verified"><BadgeCheck size={16} strokeWidth={1.75} aria-hidden /> {t("Mobile verified")}</span>
                    </section>

                    {info.alreadyMember ? (
                      <Notice tone="neutral" icon={Check}>{t("You are already in this team.")}</Notice>
                    ) : info.requested ? (
                      <Notice tone="neutral" icon={Clock}>{t("You have already asked to join. Waiting for contractor approval.")}</Notice>
                    ) : info.otherRequest ? (
                      <Notice tone="warning" icon={CircleAlert}>{t("You already have a request waiting for {name}. Cancel it before asking another contractor.", { name: info.otherRequest.name })}</Notice>
                    ) : (
                      <section className="mcx-section" aria-labelledby="jn-next">
                        <h2 id="jn-next">{t("What happens next")}</h2>
                        <ol className="mcx-steps">
                          {steps.map((x) => (
                            <li key={x.title}>
                              <span className="mcx-step"><x.icon size={20} strokeWidth={1.75} aria-hidden /></span>
                              <span className="mcx-step-text"><strong>{x.title}</strong><span>{x.body}</span></span>
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}
                    {error ? <Notice tone="error" icon={CircleAlert}>{error}</Notice> : null}
                    <VerifyNote />
                  </div>
                  <StickyBar>
                    {blocked ? (
                      <Button block onClick={() => navigate("/contractor", { replace: true })}>{t("Go to My contractor")}</Button>
                    ) : (
                      <>
                        <Button variant="secondary" disabled={busy} onClick={() => navigate("/", { replace: true })}>{t("Not now")}</Button>
                        <Button block loading={busy} onClick={() => start(info)}>{t("Request to Join")}</Button>
                      </>
                    )}
                  </StickyBar>
                  <ConfirmSheet
                    open={confirm}
                    onClose={() => setConfirm(false)}
                    title={t("Switch contractor?")}
                    body={t("You are currently part of {current}'s team. Once {name} approves your request, you will automatically leave your current team.", { current: info.current?.name, name: boss.name })}
                    confirmLabel={t("Continue")}
                    tone="primary"
                    loading={busy}
                    onConfirm={() => { setConfirm(false); request(true); }}
                  />
                </>
              );
            }}
          </Async>
        )}
      </div>
    </div>
  );
}

/** A personal invitation: only the invited number can open it. Accepting finishes the join. */
export function Invitation({ params }) {
  const t = useT();
  const { navigate } = useRouter();
  const { invalidate, toast, setUser, user } = useApp();
  const state = useApi(() => api.invite(params.id), [params.id]);
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(null);

  const respond = async (accept, confirmSwitch) => {
    setBusy(accept ? "accept" : "decline");
    setError(null);
    try {
      const res = await api.respondInvite(params.id, accept, confirmSwitch);
      setUser(res.user);
      invalidate();
      toast(accept ? t("You joined {name}'s team", { name: res.contractor }) : t("Invitation declined"));
      navigate(accept ? "/contractor" : "/", { replace: true });
    } catch (e) {
      if (e.code === "switch_confirm") setConfirm(true);
      else {
        setError(t(e.message));
        state.reload?.();
      }
      setBusy(null);
    }
  };

  const boss = state.data?.contractor;
  return (
    <div className="screen rewards bz-sub tmp has-sticky ivp-page">
      <SubHero
        title={t("Team invitation")}
        fallback="/"
        subtitle={boss ? t("From {name}", { name: boss.name }) : "\u00a0"}
        footer={boss ? <InviteMotion from={boss} to={user} /> : null}
      />
      <div className="rewards-sheet tmt-sheet">
        {state.error && !state.data ? (
          <EmptyState icon={CircleAlert} title={t("Can't open this invitation")} body={t(state.error.message)} action={<Button variant="secondary" size="sm" onClick={() => navigate("/", { replace: true })}>{t("Go home")}</Button>} />
        ) : (
          <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 16 }}><Skeleton h={72} r={12} /><Skeleton h={96} r={12} /></div>}>
            {(inv) => {
              const c = inv.contractor;
              const pending = inv.status === "pending";
              return (
                <div className="ivp-body">
                  <PersonHeader name={c?.name} photo={c?.photo} city={c?.city} mobile={c?.mobile} role="Contractor" />
                  <p className="ivp-lead">{t("{name} has invited you to join their team on Adhikar.", { name: c?.name })}</p>
                  {pending ? (
                    <Notice tone="neutral" icon={Info}>
                      {inv.current
                        ? t("You are in {current}'s team. If you accept, you leave that team right away and join {name}'s team.", { current: inv.current.name, name: c?.name })
                        : t("If you accept, {name} becomes your contractor. They don't need to approve again.", { name: c?.name })}
                    </Notice>
                  ) : (
                    <Notice tone="neutral" icon={inv.status === "accepted" ? Check : Info}>
                      {t({ accepted: "You accepted this invitation.", declined: "You declined this invitation.", cancelled: "The contractor withdrew this invitation." }[inv.status] || "This invitation is closed.")}
                    </Notice>
                  )}
                  <VerifyNote />
                  {error ? <Notice tone="error" icon={CircleAlert}>{error}</Notice> : null}
                </div>
              );
            }}
          </Async>
        )}
      </div>
      {state.data?.status === "pending" ? (
        <StickyBar>
          <Button variant="secondary" loading={busy === "decline"} disabled={!!busy} onClick={() => respond(false)}>{t("Decline")}</Button>
          <Button block loading={busy === "accept"} disabled={!!busy} onClick={() => (state.data.current ? setConfirm(true) : respond(true))}>{t("Accept Invitation")}</Button>
        </StickyBar>
      ) : null}
      <ConfirmSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t("Switch contractor?")}
        body={t("You are currently part of {current}'s team. When you accept, you leave that team right away and join {name}'s team.", { current: state.data?.current?.name, name: boss?.name })}
        confirmLabel={t("Continue")}
        tone="primary"
        loading={busy === "accept"}
        onConfirm={() => { setConfirm(false); respond(true, true); }}
      />
    </div>
  );
}

const REASON_ICON = { left: LogOut, removed: UserMinus, switched: Repeat };
const HISTORY_FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "ended", label: "Ended" },
];

function HistoryHero({ total, active, past, members }) {
  const t = useT();
  const count = useCountUp(total, 1400);
  return (
    <div className="tmt-hero">
      <p className="tmt-hero-count tnum" aria-label={total != null ? t(total === 1 ? "{n} membership" : "{n} memberships", { n: formatNumber(total) }) : undefined}>
        <span aria-hidden>{total != null ? formatNumber(count) : "—"}</span>
      </p>
      <p className="tmt-hero-label">{t("Memberships")}</p>
      {total != null ? <p className="mh-hero-split tnum">{active} {t("Active")} · {past} {t("Past")}</p> : null}
      {members?.length ? <MistriStack members={members} /> : <div className="tmt-ticker" />}
    </div>
  );
}

function HistoryList({ role, load, fallback, empty }) {
  const t = useT();
  const state = useApi(load, []);
  const [filter, setFilter] = useState("all");
  const items = state.data || [];
  const shown = items.filter((h) => filter === "all" || h.status === filter);
  const active = items.filter((h) => h.status === "active").length;
  const people = items.filter((h, i) => items.findIndex((x) => x.name === h.name) === i);

  // Now first, then the year each membership ended
  const groups = [];
  shown.forEach((h) => {
    const label = h.status === "active" ? t("Now") : String(new Date(h.endedAt).getFullYear());
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(h);
    else groups.push({ label, items: [h] });
  });

  return (
    <div className="screen rewards bz-sub tmp mh">
      <SubHero
        title={t("Membership history")}
        centerTitle
        fallback={fallback}
        actions={<span className="mh-spacer" aria-hidden />}
        footer={<HistoryHero total={state.data ? items.length : null} active={active} past={items.length - active} members={people} />}
      />
      <div className="rewards-sheet tmt-sheet">
        {state.error && !state.data ? (
          <ErrorState error={state.error} onRetry={state.reload} compact />
        ) : !state.data ? (
          <div className="pad" style={{ display: "grid", gap: 12 }}>{[1, 2, 3].map((i) => <Skeleton key={i} h={72} r={12} />)}</div>
        ) : !items.length ? (
          <EmptyState icon={History} title={t("No history yet")} body={empty} />
        ) : (
          <>
            <div className="mh-filter">
              <Segmented label={t("Show")} value={filter} onChange={setFilter} options={HISTORY_FILTERS.map((f) => ({ ...f, label: t(f.label) }))} />
            </div>
            {shown.length ? (
              groups.map((g) => (
                <section key={g.label} className="mh-group" aria-label={g.label}>
                  <h2>{g.label}</h2>
                  <ol className="mh-list-flat">
                    {g.items.map((h) => {
                      const Icon = REASON_ICON[h.reason];
                      const isActive = h.status === "active";
                      return (
                        <li key={h.id}>
                          <Avatar name={h.name} size={40} />
                          <div className="mh-body">
                            <span className="mh-name">{h.name}</span>
                            <span className="mh-meta">{h.city ? t(h.city) : t("Mistri")}</span>
                            <span className="mh-meta tnum">
                              {formatDate(h.joinedAt)} – {h.endedAt ? formatDate(h.endedAt) : t("Present")} · {spanText(t, h.joinedAt, h.endedAt)}
                            </span>
                            {h.reason ? (
                              <span className="mh-meta mh-reason"><Icon size={16} strokeWidth={1.75} aria-hidden />{reasonText(t, role, h.reason)}</span>
                            ) : null}
                          </div>
                          <span className={isActive ? "mh-status is-active" : "mh-status"}>{isActive ? t("Active") : t("Ended")}</span>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))
            ) : (
              <EmptyState icon={History} title={t("Nothing here")} />
            )}
            <p className="caption mh-foot">{t("Past memberships are a record. They can't be changed.")}</p>
          </>
        )}
      </div>
    </div>
  );
}

export function TeamHistory() {
  const t = useT();
  return <HistoryList role="contractor" load={() => api.teamHistory()} fallback="/team" empty={t("Mistris who join and leave your team show here.")} />;
}

export function ContractorHistory() {
  const t = useT();
  return <HistoryList role="mistri" load={() => api.contractorHistory()} fallback="/contractor" empty={t("Your past and current contractors show here.")} />;
}
