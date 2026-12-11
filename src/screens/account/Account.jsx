import React, { useState } from "react";
import {
  Bell,
  Languages,
  SunMoon,
  UserRound,
  CircleHelp,
  ScrollText,
  LogOut,
  Wrench,
  Landmark,
  Wallet,
  ReceiptText,
  BellOff,
  Gift,
  Target,
  Banknote,
  Coins,
  MessageCircle,
  Phone,
  Mail,
  Clock,
  CheckCheck,
  HardHat,
  DraftingCompass,
  BrickWall,
  BadgeCheck,
  ScanQrCode,
  Users,
  FolderOpen,
  Calculator,
} from "lucide-react";
import { api, MOCK } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { LANGUAGES } from "../../lib/i18n.js";
import { Async, Avatar, Button, EmptyState, Row, Section, Sheet, Skeleton, TopBar, Disclosure, KeyValue, cx } from "../../components/ui.jsx";
import { formatDate, formatNumber, formatRupees, maskMobile, relativeDay, formatTime } from "../../lib/format.js";
import { RmCard } from "../rewards/TourDetail.jsx";

const ROLE = {
  contractor: { label: "Contractor", icon: HardHat },
  architect: { label: "Interior architect or engineer", icon: DraftingCompass },
  mason: { label: "Mason", icon: BrickWall },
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

function Stat({ value, label, loading }) {
  return (
    <div>
      {loading ? <Skeleton h={24} w={56} r={6} /> : <span className="stat-value tnum">{value}</span>}
      <span className="stat-label">{label}</span>
    </div>
  );
}

function ContractorStats() {
  const wallet = useApi(() => api.wallet(), []);
  const team = useApi(() => api.teamSummary("all"), []);
  const leads = useApi(() => api.leads(), []);
  return (
    <div className="stat-strip">
      <Stat label="Points" value={formatNumber(wallet.data?.available)} loading={!wallet.data} />
      <Stat label="Masons" value={formatNumber(team.data?.linked)} loading={!team.data} />
      <Stat label="Open leads" value={formatNumber((leads.data || []).filter((l) => OPEN_LEAD.includes(l.status)).length)} loading={!leads.data} />
    </div>
  );
}

function ArchitectStats() {
  const wallet = useApi(() => api.wallet(), []);
  const leads = useApi(() => api.leads(), []);
  const claims = useApi(() => api.claims(), []);
  return (
    <div className="stat-strip">
      <Stat label="Points" value={formatNumber(wallet.data?.available)} loading={!wallet.data} />
      <Stat label="Open leads" value={formatNumber((leads.data || []).filter((l) => OPEN_LEAD.includes(l.status)).length)} loading={!leads.data} />
      <Stat label="Claims" value={formatNumber(claims.data?.length)} loading={!claims.data} />
    </div>
  );
}

function MasonStats() {
  const wallet = useApi(() => api.wallet(), []);
  const w = wallet.data;
  const rate = w?.cash?.rate || 0;
  return (
    <div className="stat-strip">
      <Stat label="Cash value" value={formatRupees((w?.available || 0) * rate)} loading={!w} />
      <Stat label="Points" value={formatNumber(w?.available)} loading={!w} />
      <Stat label="Paid out" value={formatRupees((w?.redeemed || 0) * rate)} loading={!w} />
    </div>
  );
}

const STATS = { contractor: ContractorStats, architect: ArchitectStats, mason: MasonStats };

function PayoutCard() {
  const { navigate } = useRouter();
  const methods = useApi(() => api.paymentMethods(), []);
  if (!methods.data) return <div className="pf-payout"><Skeleton h={20} w="60%" r={6} /></div>;
  const pm = methods.data[0];
  if (!pm) {
    return (
      <div className="pf-payout is-empty">
        <span className="pf-payout-icon"><Landmark size={20} strokeWidth={1.75} aria-hidden /></span>
        <span className="pf-payout-body">
          <strong>Add a payout method</strong>
          <span>Link a UPI ID or bank account to cash out your points.</span>
        </span>
        <Button size="sm" onClick={() => navigate("/payment-methods/upi")}>Add UPI</Button>
      </div>
    );
  }
  return (
    <button className="pf-payout is-pressable" onClick={() => navigate("/payment-methods")}>
      <span className="pf-payout-icon"><Landmark size={20} strokeWidth={1.75} aria-hidden /></span>
      <span className="pf-payout-body">
        <strong>{pm.title}</strong>
        <span className="tnum">{pm.subtitle}</span>
      </span>
      {pm.verified ? <span className="pf-verified"><BadgeCheck size={16} aria-hidden /> Verified</span> : null}
    </button>
  );
}

export function Profile() {
  const { user, setUser, signOut, toast } = useApp();
  const { navigate } = useRouter();
  const [sheet, setSheet] = useState(null);
  const [confirmOut, setConfirmOut] = useState(false);
  const role = ROLE[user.role];
  const RoleStats = STATS[user.role];

  const update = async (patch, msg) => {
    try {
      const u = await api.updateProfile(patch);
      setUser(u);
      if (msg) toast(msg);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className="screen">
      <header className="pf-hero">
        <div className="pf-avatar">
          <Avatar name={user.name} photo={user.photo} size={76} />
          <span className="pf-role-badge" aria-hidden><role.icon size={14} strokeWidth={2} /></span>
        </div>
        <div className="pf-id">
          <h1>{user.name}</h1>
          <span className="pf-role">{role.label}</span>
          <p className="pf-meta">
            {[user.city, user.memberSince ? `Member since ${new Date(user.memberSince).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
      </header>

      <RoleStats />

      {user.role === "mason" ? (
        <>
          <Section title="Payout" id="p-pay">
            <PayoutCard />
          </Section>
          <Section title="Money" id="p-money">
            <div className="list-card is-flush">
              <Row icon={Wallet} title="Wallet" onClick={() => navigate("/wallet")} />
              <Row icon={Landmark} title="Bank and UPI" onClick={() => navigate("/payment-methods")} />
              <Row icon={ScanQrCode} title="Scan a code" onClick={() => navigate("/scan")} />
            </div>
          </Section>
        </>
      ) : (
        <>
          {user.rm ? (
            <Section title="Your manager" id="p-rm">
              <RmCard rm={user.rm} />
            </Section>
          ) : null}
          <Section title={user.role === "contractor" ? "Business" : "Work"} id="p-biz">
            <div className="list-card is-flush">
              {user.role === "contractor" ? <Row icon={Users} title="Team" onClick={() => navigate("/team")} /> : null}
              <Row icon={Target} title="Leads" onClick={() => navigate("/business/leads")} />
              <Row icon={FolderOpen} title="Assets" onClick={() => navigate("/assets")} />
              {user.role === "architect" ? <Row icon={Calculator} title="Coverage calculator" onClick={() => navigate("/coverage")} /> : null}
            </div>
          </Section>
          <Section title="Rewards" id="p-rew">
            <div className="list-card is-flush">
              <Row icon={Coins} title="Points history" onClick={() => navigate("/wallet")} />
              <Row icon={ReceiptText} title="My claims" onClick={() => navigate("/claims")} />
            </div>
          </Section>
        </>
      )}

      <Section title="Settings" id="p-set">
        <div className="list-card is-flush">
          <Row icon={Languages} title="Language" meta={LANGUAGES.find((l) => l.id === user.language)?.label} onClick={() => setSheet("language")} />
          <Row icon={SunMoon} title="Appearance" meta={user.appearance === "dark" ? "Dark" : "Light"} onClick={() => setSheet("appearance")} />
          <Row icon={Bell} title="Notifications" onClick={() => setSheet("notifications")} />
          <Row icon={UserRound} title="Account" onClick={() => setSheet("account")} />
        </div>
      </Section>

      <Section title="Help" id="p-help">
        <div className="list-card is-flush">
          <Row icon={CircleHelp} title="Help" onClick={() => navigate("/support")} />
          <Row icon={ScrollText} title="Terms and privacy" onClick={() => setSheet("legal")} />
          {MOCK ? <Row icon={Wrench} title="Developer console" onClick={() => navigate("/dev")} /> : null}
        </div>
      </Section>

      <div className="pad" style={{ marginTop: 8, marginBottom: 32 }}>
        <Button variant="secondary" block icon={LogOut} onClick={() => setConfirmOut(true)}>Log out</Button>
      </div>

      <Sheet open={sheet === "language"} onClose={() => setSheet(null)} title="Language">
        <div className="option-list" role="radiogroup">
          {LANGUAGES.map((l) => (
            <button key={l.id} role="radio" aria-checked={user.language === l.id} className={cx("option", user.language === l.id && "is-selected")} onClick={() => { update({ language: l.id }); setSheet(null); }}>
              {l.label}
            </button>
          ))}
        </div>
        <p className="sheet-note">Hindi is partly translated</p>
      </Sheet>
      <Sheet open={sheet === "appearance"} onClose={() => setSheet(null)} title="Appearance">
        <div className="option-list" role="radiogroup">
          {[["light", "Light"], ["dark", "Dark"]].map(([id, label]) => (
            <button key={id} role="radio" aria-checked={(user.appearance === "dark" ? "dark" : "light") === id} className={cx("option", (user.appearance === "dark" ? "dark" : "light") === id && "is-selected")} onClick={() => { update({ appearance: id }); setSheet(null); }}>
              {label}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === "notifications"} onClose={() => setSheet(null)} title="Notifications">
        <div className="toggle-list">
          {PREFS_BY_ROLE[user.role].map((k) => (
            <label key={k} className="toggle-row">
              <span>{PREF_LABELS[k]}</span>
              <input type="checkbox" role="switch" checked={user.prefs?.[k] !== false} onChange={(e) => update({ prefs: { ...user.prefs, [k]: e.target.checked } })} />
            </label>
          ))}
        </div>
        <p className="sheet-note">Payment alerts are always on</p>
      </Sheet>
      <Sheet open={sheet === "account"} onClose={() => setSheet(null)} title="Account">
        <KeyValue items={[["Name", user.name], ["Mobile", maskMobile(user.mobile)], ["Profession", role.label], ["City", user.city || "—"], ["Member since", formatDate(user.memberSince)]]} />
        <p className="sheet-note">To change these, contact support</p>
      </Sheet>
      <Sheet open={sheet === "legal"} onClose={() => setSheet(null)} title="Terms and privacy">
        <div className="disclosures">
          <Disclosure title="Terms of use"><p>Adhikar programme terms apply. Each reward lists its own rules.</p></Disclosure>
          <Disclosure title="Privacy"><p>Your number signs you in. Bank details are used only for payouts and never shared.</p></Disclosure>
        </div>
      </Sheet>
      <Sheet
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title="Log out?"
        footer={<div className="btn-row"><Button variant="secondary" onClick={() => setConfirmOut(false)}>Cancel</Button><Button variant="danger" onClick={signOut}>Log out</Button></div>}
      >
      </Sheet>
    </div>
  );
}

const N_ICON = { reward: Gift, claim: ReceiptText, lead: Target, redemption: Banknote, points: Coins };

export function Notifications() {
  const { navigate } = useRouter();
  const { invalidate } = useApp();
  const state = useApi(() => api.notifications(), []);
  const open = async (n) => {
    if (!n.read) api.readNotification(n.id).then(invalidate).catch(() => {});
    if (n.link) navigate(n.link);
  };
  const unread = (state.data || []).some((n) => !n.read);
  return (
    <div className="screen">
      <TopBar
        title="Notifications"
        actions={unread ? <button className="text-link" onClick={() => api.readNotification("all").then(invalidate)}><CheckCheck size={16} aria-hidden /> Mark all read</button> : null}
      />
      <Async state={state}>
        {(items) =>
          items.length ? (
            <ul className="notif-list">
              {items.map((n) => {
                const Icon = N_ICON[n.kind] || Bell;
                return (
                  <li key={n.id}>
                    <button className={cx("notif", !n.read && "is-unread")} onClick={() => open(n)}>
                      <span className="notif-icon"><Icon size={20} strokeWidth={1.6} aria-hidden /></span>
                      <span className="notif-body">
                        <strong>{n.title}</strong>
                        <span>{n.body}</span>
                        <time className="tnum">{relativeDay(n.date) === "Today" ? formatTime(n.date) : relativeDay(n.date)}</time>
                      </span>
                      {!n.read ? <span className="sr-only">Unread</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={BellOff} title="All caught up" />
          )
        }
      </Async>
    </div>
  );
}

export function Support() {
  const { user } = useApp();
  const faqs =
    user.role === "mason"
      ? [
          ["How do I earn?", "Scan the QR in each bag or bucket."],
          ["When do I get paid?", "Usually in 1 working day."],
          ["Code already used?", "Call support with a photo of the bag."],
        ]
      : [
          ["Are tour points deducted?", "No. You just need to reach the goal."],
          ["Are gift points deducted?", "Yes, when you claim."],
          ["What happens after I claim?", "Your manager confirms and calls you."],
        ];
  return (
    <div className="screen">
      <TopBar title="Help" fallback="/profile" />
      {user.rm ? (
        <Section title="Your manager" id="s-rm">
          <RmCard rm={user.rm} />
          <p className="caption"><Clock size={14} aria-hidden /> {user.rm.hours}</p>
        </Section>
      ) : null}
      <Section title="Contact" id="s-c">
        <div className="list-card is-flush">
          <Row icon={Phone} title="Call" subtitle="1800 202 4455" onClick={() => (window.location.href = "tel:18002024455")} />
          <Row icon={MessageCircle} title="WhatsApp" onClick={() => window.open("https://wa.me/918000000000", "_blank")} />
          <Row icon={Mail} title="Email" onClick={() => (window.location.href = "mailto:support@adhikar.example")} />
        </div>
      </Section>
      <Section title="FAQs" id="s-faq">
        <div className="disclosures">
          {faqs.map(([q, a]) => (
            <Disclosure key={q} title={q}><p>{a}</p></Disclosure>
          ))}
        </div>
      </Section>
    </div>
  );
}
