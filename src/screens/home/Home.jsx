import React from "react";
import {
  Bell,
  Target,
  FolderOpen,
  Calculator as CalcIcon,
  Package,
  QrCode,
  Banknote,
  ChevronRight,
  CircleHelp,
  Coins,
  Gift,
  BadgeCheck,
  MapPin,
  History,
  BookOpenText,
  FileSpreadsheet,
} from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { useT } from "../../lib/i18n.js";
import { Avatar, IconButton, Img, Section, Skeleton, TextLink, ErrorState, cx } from "../../components/ui.jsx";
import { RewardProgress, RewardTiming } from "../../components/rewards.jsx";
import GoldCoin from "../../components/GoldCoin.jsx";
import { formatNumber, formatRupees, formatDate, formatTime, greetingFor, relativeDay, formatSigned } from "../../lib/format.js";

const ROLE_LABEL = { contractor: "Contractor", architect: "Architect", mason: "Mistri" };

function useUnread() {
  const n = useApi(() => api.notifications(), []);
  return (n.data || []).filter((x) => !x.read).length;
}

function HomeHeader({ user }) {
  const t = useT();
  const { navigate } = useRouter();
  const unread = useUnread();
  return (
    <header className="home-header">
      <button className="home-id" onClick={() => navigate("/profile")} aria-label={t("Open profile")}>
        <Avatar name={user.name} photo={user.photo} size={44} className="on-hero" />
        <span className="home-id-text">
          <span className="home-greet">{t(greetingFor())} · {t(ROLE_LABEL[user.role])}</span>
          <span className="home-name">{user.name}</span>
        </span>
      </button>
      <IconButton icon={Bell} label={unread ? t("Notifications, {n} unread", { n: unread }) : t("Notifications")} badge={unread > 0} className="on-hero" onClick={() => navigate("/notifications")} />
    </header>
  );
}

function PointsHero({ wallet, mason }) {
  const t = useT();
  const { navigate } = useRouter();
  if (wallet.error && !wallet.data) return <div className="hero-points"><ErrorState error={wallet.error} onRetry={wallet.reload} compact /></div>;
  const w = wallet.data;
  return (
    <div className="hero-points">
      {w ? (
        <p className="hero-balance has-coin tnum" aria-live="polite"><GoldCoin size={104} /><span className="coin-digits">{formatNumber(w.available)}</span></p>
      ) : (
        <Skeleton h={56} w={200} r={12} className="on-hero" />
      )}
      {w ? <p className="hero-sub is-label">{t("home.available")}</p> : null}
      {!mason && w?.expiring ? (
        <p className="hero-note tnum">{t("{points} expire {date}", { points: formatNumber(w.expiring.points), date: formatDate(w.expiring.date, { short: true }) })}</p>
      ) : null}
      {!mason ? (
        <button className="hero-link" onClick={() => navigate("/wallet")}>
          <History size={16} aria-hidden /> {t("History")}
        </button>
      ) : null}
    </div>
  );
}

function NextReward() {
  const t = useT();
  const { navigate } = useRouter();
  const tours = useApi(() => api.rewards(), []);
  if (tours.error && !tours.data) return <div className="next-card"><ErrorState error={tours.error} onRetry={tours.reload} compact /></div>;
  if (!tours.data) {
    return (
      <div className="next-card is-loading" aria-hidden>
        <Skeleton h={160} r={14} />
        <div style={{ padding: 16, display: "grid", gap: 10 }}>
          <Skeleton w="40%" h={12} />
          <Skeleton w="70%" h={20} />
          <Skeleton h={6} />
        </div>
      </div>
    );
  }
  const list = tours.data;
  const inProgress = list.filter((x) => x.type === "tour" && x.status === "in_progress").sort((a, b) => b.progress.percent - a.progress.percent);
  const eligible = list.filter((x) => x.status === "eligible");
  const next = inProgress[0];
  return (
    <>
      {next ? (
        <article className="next-card">
          <button className="tour-card-hit" onClick={() => navigate(`/tours/${next.id}`)} aria-label={t("View {name}", { name: t(next.name) })} />
          <Img src={next.image} className="next-card-img" ratio="21 / 9" eager />
          <div className="next-card-body">
            <p className="eyebrow">{t("Your next adventure")}</p>
            <h2>{t(next.name)}</h2>
            <p className="next-card-meta">{t(next.country === "India" ? next.cities[0] : next.country)} · {t(next.duration)}</p>
            <div className="next-meter" aria-hidden>
              <span style={{ transform: `scaleX(${Math.min(100, next.progress.percent) / 100})` }} />
            </div>
            <p className="next-foot tnum">
              <span><strong>{formatNumber(next.progress.qualifying)}</strong> / {formatNumber(next.requiredPoints)}</span>
              <span>{t("{n} to go", { n: formatNumber(next.progress.remaining) })}</span>
            </p>
          </div>
        </article>
      ) : null}
      {eligible.length ? (
        <button className="ready-row" onClick={() => navigate("/rewards?filter=eligible")}>
          <BadgeCheck size={20} strokeWidth={1.75} aria-hidden />
          <span>
            <strong>{t("{n} ready to claim", { n: eligible.length })}</strong>
          </span>
          <ChevronRight size={18} aria-hidden />
        </button>
      ) : null}
    </>
  );
}

const BUSINESS = [
  { id: "leads", label: "Hot leads", hint: "New enquiries near you", icon: Target, to: "/business/leads" },
  { id: "assets", label: "Marketing", hint: "Brochures and posters", icon: FolderOpen, to: "/assets" },
  { id: "coverage", label: "Coverage", hint: "Estimate bags for a job", icon: CalcIcon, to: "/coverage" },
  { id: "products", label: "Products", hint: "Adhesives and grout", icon: Package, to: "/products" },
];

const CONTRACTOR_BUSINESS = [
  ...BUSINESS.filter((x) => x.id !== "products"),
  { id: "quotation", label: "My Quote", hint: "Price a job and share it", icon: FileSpreadsheet, to: "/business/quotation?from=home" },
];

function Shortcuts({ items }) {
  const t = useT();
  const { navigate } = useRouter();
  return (
    <nav className="tool-row" aria-label={t("Business")}>
      {items.map((x) => (
        <button key={x.id} className="tool-item" onClick={() => navigate(x.to)}>
          <span className="tool-item-icon"><x.icon size={24} strokeWidth={1.75} aria-hidden /></span>
          <span className="tool-item-label">{t(x.label)}</span>
        </button>
      ))}
    </nav>
  );
}

function Lifestyle() {
  const t = useT();
  const { navigate } = useRouter();
  const items = [
    { id: "tours", title: "Tours", image: "island", to: "/rewards?tab=tours" },
    { id: "gifts", title: "Gifts", image: "headphones", to: "/rewards?tab=gifts" },
    { id: "memories", title: "Memories", image: "award", to: "/memories" },
  ];
  return (
    <div className="rail">
      {items.map((x) => (
        <button key={x.id} className="rail-card" onClick={() => navigate(x.to)}>
          <Img src={x.image} className="rail-img" ratio="4 / 5" />
          <span className="rail-text">
            <strong>{t(x.title)}</strong>
          </span>
        </button>
      ))}
    </div>
  );
}

function TeamPreview() {
  const t = useT();
  const { navigate } = useRouter();
  const summary = useApi(() => api.teamSummary("today"), []);
  const top = useApi(() => api.leaderboard({ period: "today", metric: "earned", limit: 3 }), []);
  const s = summary.data;
  const rows = (top.data?.items || []).filter((r) => r.value > 0).slice(0, 3);
  return (
    <Section title={t("Team today")} id="team-h">
      {summary.error && !s ? (
        <ErrorState error={summary.error} onRetry={summary.reload} compact />
      ) : (
        <button className="tm-card" onClick={() => navigate("/team")} aria-label={t("Open team")}>
          <span className="tm-top">
            <span className="tm-total">
              <strong className="tnum">{s ? `+${formatNumber(s.earned)}` : "—"}</strong>
              <span>{t("points earned today")}</span>
            </span>
            <ChevronRight size={20} aria-hidden />
          </span>
          {rows.length ? (
            <span className="tm-rows">
              {rows.map((r, i) => (
                <span key={r.id} className="tm-row">
                  <span className="tm-rank tnum">{i + 1}</span>
                  <Avatar name={r.name} photo={r.photo} size={36} />
                  <span className="tm-name">{r.name}</span>
                  <span className="tm-val tnum">+{formatNumber(r.value)}</span>
                </span>
              ))}
            </span>
          ) : top.data ? (
            <span className="tm-empty">{t("No scans yet")}</span>
          ) : (
            <span className="tm-rows"><Skeleton h={36} /><Skeleton h={36} /><Skeleton h={36} /></span>
          )}
        </button>
      )}
    </Section>
  );
}

function LeadsPreview() {
  const t = useT();
  const { navigate } = useRouter();
  const leads = useApi(() => api.leads(), []);
  const items = (leads.data || []).filter((l) => ["new", "contacted"].includes(l.status)).slice(0, 2);
  if (!leads.data || !items.length) return null;
  return (
    <Section title={t("New leads")} id="leads-h" action={<TextLink to="/business/leads">{t("See all")}</TextLink>}>
      <div className="list-card">
        {items.map((l) => (
          <button key={l.id} className="lead-mini" onClick={() => navigate(`/business/leads/${l.id}`)}>
            <Img src={l.image} className="lead-mini-img" />
            <span className="lead-mini-body">
              <strong>{l.name}</strong>
              <span><MapPin size={14} aria-hidden /> {t(l.city)}</span>
            </span>
            <ChevronRight size={18} className="row-chevron" aria-hidden />
          </button>
        ))}
      </div>
    </Section>
  );
}

import Promotions from '../../control/Promotions.jsx';
function PartnerHome({ user }) {
  const t = useT();
  const wallet = useApi(() => api.wallet(), []);
  const contractor = user.role === "contractor";
  return (
    <div className="screen home">
      <div className="hero">
        <HomeHeader user={user} />
        <PointsHero wallet={wallet} />
      </div>
      <div className="home-body">
        <Promotions />
        <NextReward />
        <Section title={t("Business")} id="biz-h">
          <Shortcuts items={contractor ? CONTRACTOR_BUSINESS : BUSINESS} />
        </Section>
        {contractor ? <TeamPreview /> : <LeadsPreview />}
        <Section title={t("Rewards")} id="life-h">
          <Lifestyle />
        </Section>
      </div>
    </div>
  );
}

// Same icons as the dock and More menu, so a destination always looks the same
const TOOLS = [
  { id: "calculator", label: "Calculator", hint: "How many bags you need", icon: CalcIcon, to: "/calculator" },
  { id: "products", label: "Products", hint: "Adhesives and grout", icon: Package, to: "/products" },
  { id: "guides", label: "Guides", hint: "How to apply", icon: BookOpenText, to: "/assets" },
  { id: "help", label: "Help", hint: "Call or WhatsApp us", icon: CircleHelp, to: "/support" },
];

function InviteBanner() {
  const t = useT();
  const { navigate } = useRouter();
  const invites = useApi(() => api.myInvites(), []);
  const inv = invites.data?.[0];
  if (!inv) return null;
  return (
    <button className="invite-banner" onClick={() => navigate(`/invitations/${inv.id}`)}>
      <Avatar name={inv.contractor?.name} photo={inv.contractor?.photo} size={44} />
      <span className="invite-banner-text">
        <strong>{t("{name} invited you to their team", { name: inv.contractor?.name })}</strong>
        <span>{t("Accept or decline")}</span>
      </span>
      <ChevronRight size={18} className="row-chevron" aria-hidden />
    </button>
  );
}

function MasonHome({ user }) {
  const t = useT();
  const { navigate } = useRouter();
  const wallet = useApi(() => api.wallet(), []);
  const ledger = useApi(() => api.ledger("all"), []);
  return (
    <div className="screen home">
      <div className="hero hero-mason hero-sheet">
        <HomeHeader user={user} />
        <PointsHero wallet={wallet} mason />
        <div className="hero-actions">
          <button className="hero-action is-primary" onClick={() => navigate("/scan")}>
            <QrCode size={20} strokeWidth={1.75} aria-hidden />
            <span>{t("home.scan")}</span>
          </button>
          <button className="hero-action" onClick={() => navigate("/redeem")} disabled={wallet.data && wallet.data.available < (wallet.data.cash?.min || 0)}>
            <Banknote size={20} strokeWidth={1.75} aria-hidden />
            <span>{t("home.redeem")}</span>
          </button>
        </div>
      </div>
      <div className="home-body home-sheet">
        <Promotions />
        <InviteBanner />
        <Section title={t("Tools")} id="tools-h">
          <nav className="tool-row" aria-label={t("Tools")}>
            {TOOLS.map((x) => (
              <button key={x.id} className="tool-item" onClick={() => navigate(x.to)}>
                <span className="tool-item-icon"><x.icon size={24} strokeWidth={1.75} aria-hidden /></span>
                <span className="tool-item-label">{t(x.label)}</span>
              </button>
            ))}
          </nav>
        </Section>
        <Section title={t("Recent activity")} id="act-h" action={<TextLink to="/wallet">{t("See all")}</TextLink>}>
          <div className="list-card">
            {ledger.data ? (
              ledger.data.length ? (
                ledger.data.slice(0, 4).map((tx) => <TxRow key={tx.id} tx={tx} onOpen={() => navigate(`/wallet/transactions/${tx.id}`)} />)
              ) : (
                <p className="list-card-empty">{t("Scan a product to earn points")}</p>
              )
            ) : ledger.error ? (
              <ErrorState error={ledger.error} onRetry={ledger.reload} compact />
            ) : (
              <div style={{ display: "grid", gap: 12 }}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
            )}
          </div>
        </Section>
      </div>
    </div>
  );
}

function TxIcon({ tx }) {
  const Icon = tx.cash ? Banknote : tx.points < 0 ? Gift : /scan/i.test(tx.title || "") ? QrCode : Coins;
  return <Icon size={20} strokeWidth={1.75} aria-hidden />;
}

/** `showTime` is for lists already grouped by day, so the date isn't repeated. */
export function TxRow({ tx, onOpen, showTime }) {
  const t = useT();
  const earn = tx.points > 0;
  const statusText = { pending: t("Pending"), processing: t("Processing"), rejected: t("Rejected"), failed: t("Failed"), reversed: t("Reversed") }[tx.status];
  return (
    <button className={cx("tx-row", ["failed", "reversed", "rejected"].includes(tx.status) && "is-void")} onClick={onOpen}>
      <span className={cx("tx-icon", earn ? "is-earn" : "is-spend")}>
        <TxIcon tx={tx} />
      </span>
      <span className="tx-body">
        <span className="tx-title">{t(tx.title)}</span>
        <span className="tx-sub">
          {showTime ? formatTime(tx.date) : relativeDay(tx.date)}
          {statusText ? <span className={cx("tx-state", `is-${tx.status}`)}> · {statusText}</span> : null}
        </span>
      </span>
      <span className="tx-amt tnum">
        {tx.cash ? (
          <>
            {tx.status === "completed" ? <span className="is-earn">+{formatRupees(tx.cash)}</span> : <span>{formatRupees(tx.cash)}</span>}
            <span className="tx-cash">{t("{points} pts", { points: formatSigned(tx.points) })}</span>
          </>
        ) : (
          <span className={earn ? "is-earn" : ""}>{formatSigned(tx.points)}</span>
        )}
      </span>
    </button>
  );
}

export default function Home() {
  const { user } = useApp();
  return user.role === "mason" ? <MasonHome user={user} /> : <PartnerHome user={user} />;
}
