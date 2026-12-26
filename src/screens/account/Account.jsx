import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Languages,
  SunMoon,
  UserRound,
  CircleHelp,
  ScrollText,
  LogOut,
  Wrench,
  Landmark,
  ReceiptText,
  BellOff,
  CheckCheck,
  Gift,
  Target,
  Coins,
  MessageCircle,
  Phone,
  Mail,
  Clock,
  HardHat,
  DraftingCompass,
  BrickWall,
  BadgeCheck,
  Camera,
  QrCode,
  Users,
  FolderOpen,
  Calculator,
  MapPin,
  UserPlus,
  UserCheck,
  UserX,
  UserMinus,
  Repeat,
} from "lucide-react";
import { api, MOCK } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { LANGUAGES, useT, tr, getLanguage } from "../../lib/i18n.js";
import { Async, Avatar, Button, EmptyState, IconButton, Row, Section, Segmented, Sheet, Skeleton, TopBar, Disclosure, KeyValue, cx } from "../../components/ui.jsx";
import { formatDate, formatNumber, formatRupees, maskMobile, relativeDay, formatTime } from "../../lib/format.js";
import { RmCard } from "../rewards/TourDetail.jsx";
import { reasonText } from "../team/shared.jsx";
import { DemoSwitchRow } from "../../components/DemoSwitcher.jsx";

const ROLE = {
  contractor: { label: "Contractor", short: "Contractor", icon: HardHat },
  architect: { label: "Interior architect or engineer", short: "Architect or engineer", icon: DraftingCompass },
  mason: { label: "Mistri", short: "Mistri", icon: BrickWall },
};

const PREF_LABELS = {
  rewards: "Points and rewards",
  claims: "Claim updates",
  leads: "New business leads",
  team: "Team activity",
  redemptions: "Cash payouts",
};
const PREFS_BY_ROLE = {
  contractor: ["rewards", "claims", "leads", "team"],
  architect: ["rewards", "claims", "leads"],
  mason: ["rewards", "redemptions"],
};

const OPEN_LEAD = ["new", "contacted", "in_progress"];

function PartnerStat() {
  const t = useT();
  const wallet = useApi(() => api.wallet(), []);
  const leads = useApi(() => api.leads(), []);
  const w = wallet.data;
  const open = (leads.data || []).filter((l) => OPEN_LEAD.includes(l.status)).length;
  return (
    <div className="pf-cash is-points" role="group" aria-label={t("Points")}>
      <span className="pf-cash-label">{t("Points balance")}</span>
      {w ? (
        <>
          <strong className="pf-cash-amount tnum">{formatNumber(w.available)}</strong>
          <span className="pf-cash-sub tnum">{t("Total points earned")} {formatNumber(w.lifetimeEarned || 0)}{leads.data ? ` · ${formatNumber(open)} ${t("Open leads").toLowerCase()}` : ""}</span>
        </>
      ) : (
        <>
          <Skeleton h={36} w={120} r={8} />
          <Skeleton h={18} w={140} r={6} />
        </>
      )}
    </div>
  );
}

const monthYear = (iso) => new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function PastContractors({ list }) {
  const t = useT();
  if (!list?.length) return null;
  return (
    <div className="pf-group pf-past" role="group" aria-label={t("Past contractors")}>
      <Disclosure title={t("Past contractors ({n})", { n: list.length })}>
        <ul className="pf-past-list">
          {list.map((c) => (
            <li key={`${c.name}-${c.from}`}>
              <Avatar name={c.name} size={40} />
              <span className="pf-past-text">
                <strong>{c.name}</strong>
                <span className="tnum">{monthYear(c.from)} – {monthYear(c.to)}{c.city ? ` · ${c.city}` : ""}{c.reason ? ` · ${reasonText(t, "mistri", c.reason)}` : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      </Disclosure>
    </div>
  );
}

function MasonIdentity({ user, role, onPhoto, children, partner }) {
  const t = useT();
  const input = useRef(null);
  const wallet = useApi(() => api.wallet(), []);
  const w = wallet.data;
  const cashPaid = w?.redeemedCash ?? (w?.redeemed || 0) * (w?.cash?.rate || 0);
  return (
    <section className="pf-card" aria-label={t("Your profile")}>
      <div className="pf-photo">
        <Avatar name={user.name} photo={user.photo} size={104} />
        <button className="pf-photo-edit" onClick={() => input.current?.click()} aria-label={t("Change profile photo")}>
          <Camera size={20} strokeWidth={1.75} aria-hidden />
        </button>
        <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPhoto(f); }} />
      </div>
      <h2 className="pf-name">{user.name}</h2>
      <p className="pf-sub">
        <role.icon size={16} strokeWidth={1.75} aria-hidden /> {t(role.short)}
        {user.city ? <><span aria-hidden>·</span> <MapPin size={16} strokeWidth={1.75} aria-hidden /> {t(user.city)}</> : null}
      </p>
      {partner ? (
        <PartnerStat />
      ) : (
        <div className="pf-cash" role="group" aria-label={t("Cash redeemed")}>
          <span className="pf-cash-label">{t("Cash redeemed")}</span>
          {w ? (
            <>
              <strong className="pf-cash-amount tnum">{formatRupees(cashPaid)}</strong>
              <span className="pf-cash-sub tnum">{t("Total points earned")} {formatNumber(w.lifetimeEarned || 0)}</span>
            </>
          ) : (
            <>
              <Skeleton h={36} w={120} r={8} />
              <Skeleton h={18} w={96} r={6} />
            </>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

function PayoutRow() {
  const t = useT();
  const { navigate } = useRouter();
  const methods = useApi(() => api.paymentMethods(), []);
  const pm = methods.data?.[0];
  return (
    <Row
      icon={Landmark}
      title={pm ? t(pm.title) : t("Bank and UPI")}
      subtitle={pm ? t(pm.subtitle) : methods.data ? t("Add a payout method") : undefined}
      meta={pm?.verified ? <BadgeCheck size={20} strokeWidth={1.75} aria-label={t("Verified")} /> : null}
      onClick={() => navigate("/payment-methods")}
    />
  );
}

export function Profile() {
  const t = useT();
  const { user, setUser, signOut, toast } = useApp();
  const { navigate } = useRouter();
  const [sheet, setSheet] = useState(null);
  const [confirmOut, setConfirmOut] = useState(false);
  const role = ROLE[user.role];

  const update = async (patch, msg) => {
    try {
      const u = await api.updateProfile(patch);
      setUser(u);
      if (msg) toast(msg);
    } catch (e) {
      toast(t(e.message), "error");
    }
  };

  const changePhoto = async (file) => {
    if (file.size > 8 * 1024 * 1024) return toast(t("Choose a photo under 8 MB"), "error");
    try {
      await update({ photo: await resizePhoto(file) }, t("Photo updated"));
    } catch (e) {
      toast(t(e.message), "error");
    }
  };
  const isMason = user.role === "mason";

  const sheets = (
    <>
      <Sheet open={sheet === "language"} onClose={() => setSheet(null)} title={t("Language")}>
        <div className="option-list" role="radiogroup">
          {LANGUAGES.map((l) => (
            <button key={l.id} role="radio" aria-checked={user.language === l.id} className={cx("option", user.language === l.id && "is-selected")} onClick={() => { update({ language: l.id }); setSheet(null); }}>
              {l.label}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === "appearance"} onClose={() => setSheet(null)} title={t("Appearance")}>
        <div className="option-list" role="radiogroup">
          {[["light", "Light"], ["dark", "Dark"]].map(([id, label]) => (
            <button key={id} role="radio" aria-checked={(user.appearance === "dark" ? "dark" : "light") === id} className={cx("option", (user.appearance === "dark" ? "dark" : "light") === id && "is-selected")} onClick={() => { update({ appearance: id }); setSheet(null); }}>
              {t(label)}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === "notifications"} onClose={() => setSheet(null)} title={t("Notifications")}>
        <div className="toggle-list">
          {PREFS_BY_ROLE[user.role].map((k) => (
            <label key={k} className="toggle-row">
              <span>{t(PREF_LABELS[k])}</span>
              <input type="checkbox" role="switch" checked={user.prefs?.[k] !== false} onChange={(e) => update({ prefs: { ...user.prefs, [k]: e.target.checked } })} />
            </label>
          ))}
        </div>
        <p className="sheet-note">{t("Payment alerts are always on")}</p>
      </Sheet>
      <Sheet open={sheet === "account"} onClose={() => setSheet(null)} title={t("Account")}>
        <KeyValue items={[[t("Name"), user.name], [t("Mobile"), maskMobile(user.mobile)], [t("Profession"), t(role.label)], [t("City"), user.city ? t(user.city) : "—"], [t("Member since"), formatDate(user.memberSince)]]} />
        <p className="sheet-note">{t("To change these, contact support")}</p>
      </Sheet>
      <Sheet open={sheet === "legal"} onClose={() => setSheet(null)} title={t("Terms and privacy")}>
        <div className="disclosures">
          <Disclosure title={t("Terms of use")}><p>{t("Adhikar programme terms apply. Each reward lists its own rules.")}</p></Disclosure>
          <Disclosure title={t("Privacy")}><p>{t("Your number signs you in. Bank details are used only for payouts and never shared.")}</p></Disclosure>
        </div>
      </Sheet>
      <Sheet
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title={t("Log out?")}
        footer={<div className="btn-row"><Button variant="secondary" onClick={() => setConfirmOut(false)}>{t("Cancel")}</Button><Button variant="danger" onClick={signOut}>{t("Log out")}</Button></div>}
      >
      </Sheet>
    </>
  );

  if (!isMason) {
    return (
      <div className="screen pf-m">
        <header className="pf-m-hero">
          <h1>{t("Profile")}</h1>
        </header>
        <div className="pf-m-body">
          <MasonIdentity user={user} role={role} onPhoto={changePhoto} partner>
            {user.rm ? (
              <div className="pf-group" role="group" aria-labelledby="pf-rm">
                <h2 id="pf-rm">{t("Your manager")}</h2>
                <RmCard rm={user.rm} flat />
              </div>
            ) : null}
            <div className="pf-group" role="group" aria-labelledby="pf-work">
              <h2 id="pf-work">{user.role === "contractor" ? t("Business") : t("Work")}</h2>
              {user.role === "contractor" ? <Row icon={Users} title={t("Team")} onClick={() => navigate("/team")} /> : null}
              <Row icon={Target} title={t("Leads")} onClick={() => navigate("/business/leads")} />
              <Row icon={FolderOpen} title={t("Assets")} onClick={() => navigate("/assets")} />
              {user.role === "architect" ? <Row icon={Calculator} title={t("Coverage calculator")} onClick={() => navigate("/coverage")} /> : null}
            </div>
            <div className="pf-group" role="group" aria-labelledby="pf-rew">
              <h2 id="pf-rew">{t("Rewards")}</h2>
              <Row icon={Coins} title={t("Points history")} onClick={() => navigate("/wallet")} />
              <Row icon={ReceiptText} title={t("My claims")} onClick={() => navigate("/claims")} />
            </div>
            <div className="pf-group" role="group" aria-labelledby="pf-set">
              <h2 id="pf-set">{t("Settings")}</h2>
              <Row icon={UserRound} title={t("Account")} onClick={() => setSheet("account")} />
              <Row icon={Bell} title={t("Notifications")} onClick={() => setSheet("notifications")} />
              <Row icon={Languages} title={t("Language")} meta={LANGUAGES.find((l) => l.id === user.language)?.label} onClick={() => setSheet("language")} />
              <Row icon={SunMoon} title={t("Appearance")} meta={user.appearance === "dark" ? t("Dark") : t("Light")} onClick={() => setSheet("appearance")} />
            </div>
            <div className="pf-group" role="group" aria-labelledby="pf-help">
              <h2 id="pf-help">{t("Help")}</h2>
              <Row icon={CircleHelp} title={t("Help")} onClick={() => navigate("/support")} />
              <Row icon={ScrollText} title={t("Terms and privacy")} onClick={() => setSheet("legal")} />
              {MOCK ? <DemoSwitchRow /> : null}
              {MOCK ? <Row icon={Wrench} title="Developer console" onClick={() => navigate("/dev")} /> : null}
            </div>
          </MasonIdentity>
          <Button variant="secondary" block icon={LogOut} className="btn-logout" onClick={() => setConfirmOut(true)}>
            {t("Log out")}
          </Button>
        </div>
        {sheets}
      </div>
    );
  }

  if (isMason) {
    return (
      <div className="screen pf-m">
        <header className="pf-m-hero">
          <h1>{t("Profile")}</h1>
        </header>
        <div className="pf-m-body">
          <MasonIdentity user={user} role={role} onPhoto={changePhoto}>
            <div className="pf-group" role="group" aria-labelledby="pf-boss">
              <h2 id="pf-boss">{t("My contractor")}</h2>
              {user.contractor ? <RmCard rm={user.contractor} flat chat={false} /> : null}
              <Row icon={Users} title={user.contractor ? t("Manage team membership") : t("Join a contractor")} subtitle={user.contractor ? undefined : t("Scan a QR code or use an invite link")} onClick={() => navigate("/contractor")} />
            </div>
            <PastContractors list={user.pastContractors} />
            <div className="pf-group" role="group" aria-label={t("Money")}>
              <PayoutRow />
              <Row icon={QrCode} title={t("Scan QR code")} subtitle={t("Use your camera or enter a coupon code")} onClick={() => navigate("/scan")} />
            </div>
            <div className="pf-group" role="group" aria-labelledby="pf-set">
              <h2 id="pf-set">{t("Settings")}</h2>
              <Row icon={UserRound} title={t("Account")} onClick={() => setSheet("account")} />
              <Row icon={Bell} title={t("Notifications")} onClick={() => setSheet("notifications")} />
              <Row icon={Languages} title={t("Language")} meta={LANGUAGES.find((l) => l.id === user.language)?.label} onClick={() => setSheet("language")} />
              <Row icon={SunMoon} title={t("Appearance")} meta={user.appearance === "dark" ? t("Dark") : t("Light")} onClick={() => setSheet("appearance")} />
            </div>
            <div className="pf-group" role="group" aria-labelledby="pf-help">
              <h2 id="pf-help">{t("Help")}</h2>
              <Row icon={CircleHelp} title={t("Help")} onClick={() => navigate("/support")} />
              <Row icon={ScrollText} title={t("Terms and privacy")} onClick={() => setSheet("legal")} />
              {MOCK ? <DemoSwitchRow /> : null}
              {MOCK ? <Row icon={Wrench} title="Developer console" onClick={() => navigate("/dev")} /> : null}
            </div>
          </MasonIdentity>
          <Button variant="secondary" block icon={LogOut} className="btn-logout" onClick={() => setConfirmOut(true)}>
            {t("Log out")}
          </Button>
        </div>
        {sheets}
      </div>
    );
  }

}

// One icon and one tone per kind, so a glance tells a payout from a lead
const N_KIND = {
  reward: { icon: Gift, tone: "brand" },
  claim: { icon: ReceiptText, tone: "warning" },
  lead: { icon: Target, tone: "warning" },
  redemption: { icon: Landmark, tone: "success" },
  points: { icon: Coins, tone: "success" },
  team: { icon: Users, tone: "brand" },
  invite_received: { icon: UserPlus, tone: "brand" },
  request_received: { icon: UserPlus, tone: "warning" },
  request_approved: { icon: UserCheck, tone: "success" },
  request_declined: { icon: UserX, tone: "warning" },
  request_reconfirm: { icon: Repeat, tone: "warning" },
  invite_accepted: { icon: UserCheck, tone: "success" },
  invite_declined: { icon: UserX, tone: "warning" },
  member_left: { icon: LogOut, tone: "warning" },
  member_removed: { icon: UserMinus, tone: "warning" },
  member_switched: { icon: Repeat, tone: "brand" },
};

function groupNotifications(items) {
  const groups = [];
  for (const n of items) {
    const label = relativeDay(n.date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(n);
    else groups.push({ label, items: [n] });
  }
  return groups;
}

export function Notifications() {
  const t = useT();
  const { navigate } = useRouter();
  const { invalidate } = useApp();
  const state = useApi(() => api.notifications(), []);
  const open = async (n) => {
    if (!n.read) api.readNotification(n.id).then(invalidate).catch(() => {});
    if (n.link) navigate(n.link);
  };
  const [view, setView] = useState("all");
  const all = state.data || [];
  const unread = all.filter((n) => !n.read).length;
  const markAll = () => {
    Promise.all(all.filter((n) => !n.read).map((n) => api.readNotification(n.id)))
      .then(invalidate)
      .catch(() => {});
  };
  return (
    <div className="screen notifs">
      <TopBar fallback="/" />
      <header className="notif-head">
        <div>
          <h1>{t("Notifications")}</h1>
          {state.data ? <p className="tnum">{unread ? t("{n} new", { n: unread }) : t("All caught up")}</p> : null}
        </div>
        {unread ? (
          <Button variant="secondary" size="sm" icon={CheckCheck} onClick={markAll}>
            Mark all read
          </Button>
        ) : null}
      </header>
      {all.length ? (
        <div className="notif-switch">
          <Segmented
            label="Show"
            value={view}
            onChange={setView}
            options={[
              { value: "all", label: "All" },
              { value: "unread", label: "Unread", count: unread },
            ]}
          />
        </div>
      ) : null}
      <Async state={state}>
        {(data) => {
          const items = view === "unread" ? data.filter((n) => !n.read) : data;
          return items.length ? (
            groupNotifications(items).map((g) => (
              <section key={g.label} className="notif-group" aria-label={g.label}>
                <h2>{g.label}</h2>
                <ul className="notif-list list-card">
                  {g.items.map((n) => {
                    const kind = N_KIND[n.kind] || { icon: Bell, tone: "brand" };
                    const Icon = kind.icon;
                    const isPoints = n.kind === "points" && /^[+-]?[\d,]+/.test(n.title);
                    const amount = isPoints ? n.title.match(/^[+-]?[\d,]+/)[0] : null;
                    return (
                      <li key={n.id}>
                        <button className={cx("notif", !n.read && "is-unread")} onClick={() => open(n)} aria-label={!n.read ? t("Unread. {text}", { text: t(isPoints ? n.body : n.title) }) : undefined}>
                          <span className={cx("notif-icon", `tone-${kind.tone}`)}>
                            <Icon size={20} strokeWidth={1.75} aria-hidden />
                            {!n.read ? <span className="notif-dot" aria-hidden /> : null}
                          </span>
                          <span className="notif-body">
                            <strong>{t(isPoints ? n.body : n.title)}</strong>
                            {!isPoints && n.body ? <span className="notif-text">{t(n.body)}</span> : null}
                          </span>
                          <span className="notif-meta">
                            {amount ? <span className="notif-amount tnum">{amount}</span> : null}
                            <time className="tnum">{formatTime(n.date)}</time>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          ) : (
            <EmptyState icon={BellOff} title={t("All caught up")} body={view === "unread" ? t("Nothing new right now.") : undefined} />
          );
        }}
      </Async>
    </div>
  );
}

export function Support() {
  const t = useT();
  const { user } = useApp();
  const faqs =
    user.role === "mason"
      ? [
          ["How do I earn?", "Scan the QR in each bag or bucket."],
          ["When do I get paid?", "Right away, to your bank or UPI."],
          ["Code already used?", "Call support with a photo of the bag."],
        ]
      : [
          ["Are tour points deducted?", "No. You just need to reach the goal."],
          ["Are gift points deducted?", "Yes, when you claim."],
          ["What happens after I claim?", "Your manager confirms and calls you."],
        ];
  return (
    <div className="screen">
      <TopBar title={t("Help")} fallback="/profile" />
      {user.rm ? (
        <Section title={t("Your manager")} id="s-rm">
          <RmCard rm={user.rm} />
          <p className="caption"><Clock size={14} aria-hidden /> {t(user.rm.hours)}</p>
        </Section>
      ) : null}
      <Section title={t("Contact")} id="s-c">
        <div className="list-card is-flush">
          <Row icon={Phone} title={t("Call")} subtitle="1800 202 4455" onClick={() => (window.location.href = "tel:18002024455")} />
          <Row icon={MessageCircle} title={t("WhatsApp")} onClick={() => window.open("https://wa.me/918000000000", "_blank")} />
          <Row icon={Mail} title={t("Email")} onClick={() => (window.location.href = "mailto:support@adhikar.example")} />
        </div>
      </Section>
      <Section title={t("FAQs")} id="s-faq">
        <div className="disclosures">
          {faqs.map(([q, a]) => (
            <Disclosure key={q} title={t(q)}><p>{t(a)}</p></Disclosure>
          ))}
        </div>
      </Section>
    </div>
  );
}
