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
  const { navigate } = useRouter();
  const unread = useUnread();
  return (
    <header className="home-header">
      <button className="home-id" onClick={() => navigate("/profile")} aria-label="Open profile">
        <Avatar name={user.name} photo={user.photo} size={44} className="on-hero" />
        <span className="home-id-text">
          <span className="home-greet">{greetingFor()} · {ROLE_LABEL[user.role]}</span>
          <span className="home-name">{user.name}</span>
        </span>
      </button>
      <IconButton icon={Bell} label={unread ? `Notifications, ${unread} unread` : "Notifications"} badge={unread > 0} className="on-hero" onClick={() => navigate("/notifications")} />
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
        <p className="hero-note tnum">{formatNumber(w.expiring.points)} expire {formatDate(w.expiring.date, { short: true })}</p>
      ) : null}
      {!mason ? (
        <button className="hero-link" onClick={() => navigate("/wallet")}>
          <History size={16} aria-hidden /> History
        </button>
      ) : null}
    </div>
  );
}

function NextReward() {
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
          <button className="tour-card-hit" onClick={() => navigate(`/tours/${next.id}`)} aria-label={`View ${next.name}`} />
          <Img src={next.image} className="next-card-img" ratio="16 / 9" eager />
          <div className="next-card-body">
            <p className="eyebrow">Your next adventure</p>
            <h2>{next.name}</h2>
            <p className="next-card-meta">{next.duration}</p>
            <RewardProgress progress={next.progress} status={next.status} compact />
            <RewardTiming reward={next} />
          </div>
        </article>
      ) : null}
      {eligible.length ? (
        <button className="ready-row" onClick={() => navigate("/rewards?filter=eligible")}>
          <BadgeCheck size={20} strokeWidth={1.75} aria-hidden />
          <span>
            <strong>{eligible.length} ready to claim</strong>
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

function Shortcuts({ items }) {
  const { navigate } = useRouter();
  return (
    <div className="tool-cards">
      {items.map((x) => (
        <button key={x.id} className="tool-card" onClick={() => navigate(x.to)}>
          <span className="tool-card-icon"><x.icon size={24} strokeWidth={1.75} aria-hidden /></span>
          <span className="tool-card-text">
            <strong>{x.label}</strong>
            <span>{x.hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function Lifestyle() {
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
            <strong>{x.title}</strong>
          </span>
        </button>
      ))}
    </div>
  );
}

function TeamPreview() {
  const { navigate } = useRouter();
  const summary = useApi(() => api.teamSummary("today"), []);
  const top = useApi(() => api.leaderboard({ period: "today", metric: "earned", limit: 3 }), []);
  const s = summary.data;
  return (
    <Section title="Team today" id="team-h" action={<TextLink to="/team">See all</TextLink>}>
      {summary.error && !s ? (
        <ErrorState error={summary.error} onRetry={summary.reload} compact />
      ) : (
        <div className="stat-strip">
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.linked) : "—"}</span>
            <span className="stat-label">Mistris</span>
          </div>
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.earned) : "—"}</span>
            <span className="stat-label">Earned</span>
          </div>
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.redeemed) : "—"}</span>
            <span className="stat-label">Redeemed</span>
          </div>
        </div>
      )}
      <div className="list-card">
        <p className="list-card-title">Most active</p>
        {top.data?.items?.filter((r) => r.value > 0).length ? (
          top.data.items.filter((r) => r.value > 0).map((r) => (
            <button key={r.id} className="lb-mini" onClick={() => navigate(`/team/${r.id}`)}>
              <span className="lb-rank tnum">{r.rank}</span>
              <Avatar name={r.name} size={36} />
              <span className="lb-name">{r.name}</span>
              <span className="lb-val tnum">+{formatNumber(r.value)}</span>
            </button>
          ))
        ) : top.data ? (
          <p className="list-card-empty">No scans yet</p>
        ) : (
          <div style={{ display: "grid", gap: 12, padding: "4px 0" }}>
            <Skeleton h={36} />
            <Skeleton h={36} />
          </div>
        )}
      </div>
    </Section>
  );
}

function LeadsPreview() {
  const { navigate } = useRouter();
  const leads = useApi(() => api.leads(), []);
  const items = (leads.data || []).filter((l) => ["new", "contacted"].includes(l.status)).slice(0, 2);
  if (!leads.data || !items.length) return null;
  return (
    <Section title="New leads" id="leads-h" action={<TextLink to="/business/leads">See all</TextLink>}>
      <div className="list-card">
        {items.map((l) => (
          <button key={l.id} className="lead-mini" onClick={() => navigate(`/business/leads/${l.id}`)}>
            <Img src={l.image} className="lead-mini-img" />
            <span className="lead-mini-body">
              <strong>{l.name}</strong>
              <span><MapPin size={14} aria-hidden /> {l.city}</span>
            </span>
            <ChevronRight size={18} className="row-chevron" aria-hidden />
          </button>
        ))}
      </div>
    </Section>
  );
}

function PartnerHome({ user }) {
  const wallet = useApi(() => api.wallet(), []);
  const contractor = user.role === "contractor";
  return (
    <div className="screen home">
      <div className="hero">
        <HomeHeader user={user} />
        <PointsHero wallet={wallet} />
      </div>
      <div className="home-body">
        <NextReward />
        <Section title="Business" id="biz-h">
          <Shortcuts items={BUSINESS} />
        </Section>
        {!contractor ? <LeadsPreview /> : null}
        <Section title="Rewards" id="life-h">
          <Lifestyle />
        </Section>
        {contractor ? <TeamPreview /> : null}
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
        <Section title="Recent activity" id="act-h" action={<TextLink to="/wallet">See all</TextLink>}>
          <div className="list-card">
            {ledger.data ? (
              ledger.data.length ? (
                ledger.data.slice(0, 4).map((tx) => <TxRow key={tx.id} tx={tx} onOpen={() => navigate(`/wallet/transactions/${tx.id}`)} />)
              ) : (
                <p className="list-card-empty">Scan a product to earn points</p>
              )
            ) : ledger.error ? (
              <ErrorState error={ledger.error} onRetry={ledger.reload} compact />
            ) : (
              <div style={{ display: "grid", gap: 12 }}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
            )}
          </div>
        </Section>
        <Section title="Tools" id="tools-h">
          <nav className="tool-row" aria-label="Tools">
            {TOOLS.map((x) => (
              <button key={x.id} className="tool-item" onClick={() => navigate(x.to)}>
                <span className="tool-item-icon"><x.icon size={24} strokeWidth={1.75} aria-hidden /></span>
                <span className="tool-item-label">{x.label}</span>
              </button>
            ))}
          </nav>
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
  const earn = tx.points > 0;
  const statusText = { failed: "Failed", reversed: "Reversed" }[tx.status];
  return (
    <button className={cx("tx-row", ["failed", "reversed"].includes(tx.status) && "is-void")} onClick={onOpen}>
      <span className={cx("tx-icon", earn ? "is-earn" : "is-spend")}>
        <TxIcon tx={tx} />
      </span>
      <span className="tx-body">
        <span className="tx-title">{tx.title}</span>
        <span className="tx-sub">
          {showTime ? formatTime(tx.date) : relativeDay(tx.date)}
          {statusText ? <span className={cx("tx-state", `is-${tx.status}`)}> · {statusText}</span> : null}
        </span>
      </span>
      <span className="tx-amt tnum">
        {tx.cash ? (
          <>
            <span className="is-earn">+{formatRupees(tx.cash)}</span>
            <span className="tx-cash">{formatSigned(tx.points)} pts</span>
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
