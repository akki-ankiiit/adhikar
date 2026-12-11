import React from "react";
import {
  Bell,
  Target,
  FolderOpen,
  Calculator as CalcIcon,
  Package,
  ScanQrCode,
  Banknote,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  MapPin,
  History,
} from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { useT } from "../../lib/i18n.js";
import { Avatar, IconButton, Img, Section, Skeleton, TextLink, ErrorState, cx } from "../../components/ui.jsx";
import { RewardProgress, RewardTiming } from "../../components/rewards.jsx";
import { formatNumber, formatRupees, formatDate, greetingFor, relativeDay, formatSigned } from "../../lib/format.js";

const ROLE_LABEL = { contractor: "Contractor", architect: "Architect", mason: "Mason" };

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
      <p className="hero-label">{t("home.available")}</p>
      {w ? (
        <p className="hero-balance tnum" aria-live="polite">{formatNumber(w.available)}</p>
      ) : (
        <Skeleton h={44} w={180} r={10} className="on-hero" />
      )}
      {mason && w?.cash ? (
        <p className="hero-sub tnum">{t("home.cashValue")} {formatRupees(w.available * w.cash.rate)}</p>
      ) : w?.expiring ? (
        <p className="hero-sub tnum">{formatNumber(w.expiring.points)} points expire on {formatDate(w.expiring.date)}</p>
      ) : (
        <p className="hero-sub">&nbsp;</p>
      )}
      {!mason ? (
        <button className="hero-link" onClick={() => navigate("/wallet")}>
          <History size={16} aria-hidden /> Points history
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
            <p className="next-card-meta">{next.cities.join(" and ")} · {next.duration}</p>
            <RewardProgress progress={next.progress} status={next.status} basis={next.pointBasis} compact />
            <RewardTiming reward={next} />
          </div>
        </article>
      ) : null}
      {eligible.length ? (
        <button className="ready-row" onClick={() => navigate("/rewards?filter=eligible")}>
          <BadgeCheck size={20} strokeWidth={1.75} aria-hidden />
          <span>
            <strong>{eligible.length} {eligible.length === 1 ? "reward is" : "rewards are"} ready to claim</strong>
            <span>{eligible.slice(0, 2).map((x) => x.name).join(", ")}{eligible.length > 2 ? ` and ${eligible.length - 2} more` : ""}</span>
          </span>
          <ChevronRight size={18} aria-hidden />
        </button>
      ) : null}
    </>
  );
}

const BUSINESS = [
  { id: "leads", label: "Hot leads", icon: Target, to: "/business/leads" },
  { id: "assets", label: "Marketing", icon: FolderOpen, to: "/assets" },
  { id: "coverage", label: "Coverage", icon: CalcIcon, to: "/coverage" },
  { id: "products", label: "Products", icon: Package, to: "/products" },
];

function Shortcuts({ items }) {
  const { navigate } = useRouter();
  return (
    <div className="shortcuts">
      {items.map((s) => (
        <button key={s.id} className="shortcut" onClick={() => navigate(s.to)}>
          <span className="shortcut-icon"><s.icon size={24} strokeWidth={1.6} aria-hidden /></span>
          <span className="shortcut-label">{s.label}</span>
        </button>
      ))}
    </div>
  );
}

function Lifestyle() {
  const { navigate } = useRouter();
  const items = [
    { id: "tours", title: "Tours", body: "Six destinations", image: "island", to: "/rewards?tab=tours" },
    { id: "gifts", title: "Gifts", body: "Phones, tools and more", image: "headphones", to: "/rewards?tab=gifts" },
    { id: "memories", title: "Memories", body: "Past journeys", image: "award", to: "/memories" },
  ];
  return (
    <div className="rail">
      {items.map((x) => (
        <button key={x.id} className="rail-card" onClick={() => navigate(x.to)}>
          <Img src={x.image} className="rail-img" ratio="4 / 5" />
          <span className="rail-text">
            <strong>{x.title}</strong>
            <span>{x.body}</span>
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
    <Section title="Your team" id="team-h" action={<TextLink to="/team">Leaderboard</TextLink>}>
      {summary.error && !s ? (
        <ErrorState error={summary.error} onRetry={summary.reload} compact />
      ) : (
        <div className="stat-strip">
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.linked) : "—"}</span>
            <span className="stat-label">Linked masons</span>
          </div>
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.earned) : "—"}</span>
            <span className="stat-label">Earned today</span>
          </div>
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.redeemed) : "—"}</span>
            <span className="stat-label">Redeemed today</span>
          </div>
        </div>
      )}
      <div className="list-card">
        <p className="list-card-title">Most active today</p>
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
          <p className="list-card-empty">No scans from your team yet today.</p>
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
    <Section title="New opportunities" id="leads-h" action={<TextLink to="/business/leads">All leads</TextLink>}>
      <div className="list-card">
        {items.map((l) => (
          <button key={l.id} className="lead-mini" onClick={() => navigate(`/business/leads/${l.id}`)}>
            <Img src={l.image} className="lead-mini-img" />
            <span className="lead-mini-body">
              <strong>{l.name}</strong>
              <span><MapPin size={14} aria-hidden /> {l.city} · {l.need}</span>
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
        <Section title="Grow your business" id="biz-h">
          <Shortcuts items={BUSINESS} />
        </Section>
        {!contractor ? <LeadsPreview /> : null}
        <Section title="Rewards and lifestyle" id="life-h">
          <Lifestyle />
        </Section>
        {contractor ? <TeamPreview /> : null}
      </div>
    </div>
  );
}

function MasonHome({ user }) {
  const t = useT();
  const { navigate } = useRouter();
  const wallet = useApi(() => api.wallet(), []);
  const ledger = useApi(() => api.ledger("all"), []);
  return (
    <div className="screen home">
      <div className="hero hero-mason">
        <HomeHeader user={user} />
        <PointsHero wallet={wallet} mason />
        <div className="hero-actions">
          <button className="hero-action is-primary" onClick={() => navigate("/scan")}>
            <ScanQrCode size={22} strokeWidth={1.75} aria-hidden />
            {t("home.scan")}
          </button>
          <button className="hero-action" onClick={() => navigate("/redeem")} disabled={wallet.data && wallet.data.available < (wallet.data.cash?.min || 0)}>
            <Banknote size={22} strokeWidth={1.75} aria-hidden />
            {t("home.redeem")}
          </button>
        </div>
      </div>
      <div className="home-body">
        <Section title="Recent activity" id="act-h" action={<TextLink to="/wallet">See all</TextLink>}>
          <div className="list-card">
            {ledger.data ? (
              ledger.data.length ? (
                ledger.data.slice(0, 4).map((tx) => <TxRow key={tx.id} tx={tx} onOpen={() => navigate(`/wallet/transactions/${tx.id}`)} />)
              ) : (
                <p className="list-card-empty">Scan your first product to earn points.</p>
              )
            ) : ledger.error ? (
              <ErrorState error={ledger.error} onRetry={ledger.reload} compact />
            ) : (
              <div style={{ display: "grid", gap: 12 }}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
            )}
          </div>
        </Section>
        <Section title="Tools" id="tools-h">
          <div className="tool-grid">
            <button className="tool" onClick={() => navigate("/calculator")}>
              <CalcIcon size={24} strokeWidth={1.6} aria-hidden />
              <strong>Material calculator</strong>
              <span>Bags needed for a job</span>
            </button>
            <button className="tool" onClick={() => navigate("/products")}>
              <Package size={24} strokeWidth={1.6} aria-hidden />
              <strong>Products</strong>
              <span>Adhesives and grouts</span>
            </button>
            <button className="tool" onClick={() => navigate("/assets")}>
              <FolderOpen size={24} strokeWidth={1.6} aria-hidden />
              <strong>Guides and videos</strong>
              <span>How to apply</span>
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}

export function TxRow({ tx, onOpen }) {
  const earn = tx.points > 0;
  const statusText = { pending: "Pending", processing: "Processing", failed: "Failed, points restored", reversed: "Reversed, points restored" }[tx.status];
  return (
    <button className={cx("tx-row", ["failed", "reversed"].includes(tx.status) && "is-void")} onClick={onOpen}>
      <span className={cx("tx-icon", earn ? "is-earn" : "is-spend")}>
        {earn ? <ArrowDownLeft size={18} strokeWidth={2} aria-hidden /> : <ArrowUpRight size={18} strokeWidth={2} aria-hidden />}
      </span>
      <span className="tx-body">
        <span className="tx-title">{tx.title}</span>
        <span className="tx-sub">
          {relativeDay(tx.date)}
          {statusText ? <span className={cx("tx-state", `is-${tx.status}`)}> · {statusText}</span> : null}
        </span>
      </span>
      <span className="tx-amt tnum">
        <span className={earn ? "is-earn" : ""}>{formatSigned(tx.points)}</span>
        {tx.cash ? <span className="tx-cash">{formatRupees(tx.cash)}</span> : null}
      </span>
    </button>
  );
}

export default function Home() {
  const { user } = useApp();
  return user.role === "mason" ? <MasonHome user={user} /> : <PartnerHome user={user} />;
}
