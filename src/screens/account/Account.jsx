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
} from "lucide-react";
import { api, MOCK } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { LANGUAGES } from "../../lib/i18n.js";
import { Async, Avatar, Button, EmptyState, Row, Section, Sheet, TopBar, Disclosure, KeyValue, cx } from "../../components/ui.jsx";
import { formatDate, maskMobile, relativeDay, formatTime } from "../../lib/format.js";
import { RmCard } from "../rewards/TourDetail.jsx";

const ROLE = {
  contractor: { label: "Contractor", icon: HardHat },
  architect: { label: "Interior architect or engineer", icon: DraftingCompass },
  mason: { label: "Mason", icon: BrickWall },
};

const PREF_LABELS = {
  rewards: "Points and reward progress",
  claims: "Claim updates",
  leads: "New business leads",
  team: "Team activity",
  redemptions: "Cash redemption updates",
};
const PREFS_BY_ROLE = {
  contractor: ["rewards", "claims", "leads", "team"],
  architect: ["rewards", "claims", "leads"],
  mason: ["rewards", "redemptions"],
};

export function Profile() {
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
      toast(e.message, "error");
    }
  };

  return (
    <div className="screen">
      <div className="profile-top">
        <Avatar name={user.name} photo={user.photo} size={72} />
        <h1>{user.name}</h1>
        <p className="profile-role"><role.icon size={16} strokeWidth={1.75} aria-hidden /> {role.label}</p>
        <p className="muted tnum">{maskMobile(user.mobile)}</p>
      </div>

      {user.rm ? (
        <Section title="Your relationship manager" id="p-rm">
          <RmCard rm={user.rm} />
        </Section>
      ) : null}

      {user.role === "mason" ? (
        <Section title="Money" id="p-money">
          <div className="list-card is-flush">
            <Row icon={Wallet} title="Wallet and history" onClick={() => navigate("/wallet")} />
            <Row icon={Landmark} title="Bank and UPI" onClick={() => navigate("/payment-methods")} />
          </div>
        </Section>
      ) : (
        <Section title="Rewards" id="p-rew">
          <div className="list-card is-flush">
            <Row icon={Coins} title="Points history" onClick={() => navigate("/wallet")} />
            <Row icon={ReceiptText} title="My claims" onClick={() => navigate("/claims")} />
          </div>
        </Section>
      )}

      <Section title="Settings" id="p-set">
        <div className="list-card is-flush">
          <Row icon={Languages} title="Language" meta={LANGUAGES.find((l) => l.id === user.language)?.label} onClick={() => setSheet("language")} />
          <Row icon={SunMoon} title="Appearance" meta={{ system: "System", light: "Light", dark: "Dark" }[user.appearance || "system"]} onClick={() => setSheet("appearance")} />
          <Row icon={Bell} title="Notifications" onClick={() => setSheet("notifications")} />
          <Row icon={UserRound} title="Account information" onClick={() => setSheet("account")} />
        </div>
      </Section>

      <Section title="Help" id="p-help">
        <div className="list-card is-flush">
          <Row icon={CircleHelp} title="Help and support" onClick={() => navigate("/support")} />
          <Row icon={ScrollText} title="Terms and privacy" onClick={() => setSheet("legal")} />
          {MOCK ? <Row icon={Wrench} title="Developer console" subtitle="RM inbox, payments and demo data" onClick={() => navigate("/dev")} /> : null}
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
        <p className="sheet-note">Hindi covers navigation and key actions today. More screens are being translated.</p>
      </Sheet>
      <Sheet open={sheet === "appearance"} onClose={() => setSheet(null)} title="Appearance">
        <div className="option-list" role="radiogroup">
          {[["system", "Match device"], ["light", "Light"], ["dark", "Dark"]].map(([id, label]) => (
            <button key={id} role="radio" aria-checked={(user.appearance || "system") === id} className={cx("option", (user.appearance || "system") === id && "is-selected")} onClick={() => { update({ appearance: id }); setSheet(null); }}>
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
        <p className="sheet-note">Security messages and payment confirmations are always sent.</p>
      </Sheet>
      <Sheet open={sheet === "account"} onClose={() => setSheet(null)} title="Account information">
        <KeyValue items={[["Name", user.name], ["Mobile", maskMobile(user.mobile)], ["Profession", role.label], ["City", user.city || "—"], ["Member since", formatDate(user.memberSince)]]} />
        <p className="sheet-note">To change your name or profession, contact support. Changes are verified by Adhikar.</p>
      </Sheet>
      <Sheet open={sheet === "legal"} onClose={() => setSheet(null)} title="Terms and privacy">
        <div className="disclosures">
          <Disclosure title="Terms of use"><p>Points, rewards and redemptions are governed by the Adhikar programme terms. Campaign rules are listed on each reward.</p></Disclosure>
          <Disclosure title="Privacy"><p>We use your mobile number to sign you in and your payment details only to send redemptions. Bank details are never shared with contractors or partners.</p></Disclosure>
        </div>
      </Sheet>
      <Sheet
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title="Log out of Adhikar?"
        footer={<div className="btn-row"><Button variant="secondary" onClick={() => setConfirmOut(false)}>Cancel</Button><Button variant="danger" onClick={signOut}>Log out</Button></div>}
      >
        <p className="sheet-note">You'll need a new code to sign in again.</p>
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
            <EmptyState icon={BellOff} title="You're all caught up" body="Points, claims and redemption updates appear here." />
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
          ["How do I earn points?", "Scan the QR code inside each Adhikar bag or bucket. Points are added straight away."],
          ["When will I get my money?", "Most redemptions reach your bank or UPI within one working day. You can track each one in your wallet."],
          ["A code says it's already used", "Each code earns points once. If you didn't scan it, contact support with the code and a photo of the bag."],
        ]
      : [
          ["What are qualifying points?", "Points earned during a campaign's window. They decide whether you qualify for a tour and are not deducted when you claim."],
          ["What happens after I claim a tour?", "Your relationship manager reviews the claim, confirms the seat and contacts you with the next steps."],
          ["Are gift points deducted?", "Yes. Gifts use your available points, which are deducted when you claim."],
        ];
  return (
    <div className="screen">
      <TopBar title="Help and support" fallback="/profile" />
      {user.rm ? (
        <Section title="Your relationship manager" id="s-rm">
          <RmCard rm={user.rm} />
          <p className="caption"><Clock size={14} aria-hidden /> {user.rm.hours}</p>
        </Section>
      ) : null}
      <Section title="Contact Adhikar" id="s-c">
        <div className="list-card is-flush">
          <Row icon={Phone} title="Call support" subtitle="1800 202 4455, toll free" onClick={() => (window.location.href = "tel:18002024455")} />
          <Row icon={MessageCircle} title="WhatsApp" subtitle="Replies within working hours" onClick={() => window.open("https://wa.me/918000000000", "_blank")} />
          <Row icon={Mail} title="Email" subtitle="support@adhikar.example" onClick={() => (window.location.href = "mailto:support@adhikar.example")} />
        </div>
      </Section>
      <Section title="Common questions" id="s-faq">
        <div className="disclosures">
          {faqs.map(([q, a]) => (
            <Disclosure key={q} title={q}><p>{a}</p></Disclosure>
          ))}
        </div>
      </Section>
    </div>
  );
}
