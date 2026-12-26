import React, { useMemo } from "react";
import Promotions from '../../control/Promotions.jsx';
import { ReceiptText, Plane, Gift as GiftIcon } from "lucide-react";
import { formatNumber } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { api } from "../../api/client.js";
import { useApi } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, EmptyState, Filters, Segmented, Skeleton, Button } from "../../components/ui.jsx";
import GoldCoin from "../../components/GoldCoin.jsx";
import { TourItem, GiftItem, useRewardSort } from "../../components/rewards.jsx";

const TOUR_FILTERS = [
  { value: "all", label: "All" },
  { value: "in_progress", label: "In progress" },
  { value: "eligible", label: "Eligible" },
  { value: "claimed", label: "Claimed" },
  { value: "upcoming", label: "Upcoming" },
];
const GIFT_FILTERS = TOUR_FILTERS.filter((f) => f.value !== "upcoming").map((f) => (f.value === "all" ? f : f));

function count(items, value) {
  if (!items) return undefined;
  if (value === "all") return undefined;
  if (value === "claimed") return items.filter((x) => ["claimed", "approved", "fulfilled"].includes(x.status)).length;
  return items.filter((x) => x.status === value).length;
}

export default function RewardsHub({ query }) {
  const t = useT();
  const { navigate } = useRouter();
  const tab = query.tab === "gifts" ? "gifts" : "tours";
  const filter = query.filter || "all";
  const state = useApi(() => api.rewards(tab === "tours" ? "tour" : "gift"), [tab]);
  const wallet = useApi(() => api.wallet(), []);
  const items = useRewardSort(state.data, filter);
  const setQuery = (patch) => {
    const q = new URLSearchParams({ tab, filter, ...patch });
    if (q.get("filter") === "all") q.delete("filter");
    if (q.get("tab") === "tours") q.delete("tab");
    const s = q.toString();
    navigate(`/rewards${s ? `?${s}` : ""}`, { replace: true });
  };
  const filters = (tab === "tours" ? TOUR_FILTERS : GIFT_FILTERS).map((f) => ({ ...f, label: t(f.label), count: count(state.data, f.value) || undefined }));

  // Feature the reward closest to eligibility
  const featured = useMemo(() => {
    if (filter !== "all" || !items.length) return null;
    return items.find((x) => x.status === "in_progress") || null;
  }, [items, filter]);
  const rest = featured ? items.filter((x) => x.id !== featured.id) : items;

  return (
    <div className="screen rewards">
      <header className="rewards-hero">
        <div className="rewards-top">
          <Segmented
            label={t("Reward type")}
            value={tab}
            onChange={(v) => setQuery({ tab: v, filter: "all" })}
            options={[
              { value: "tours", label: t("Tours") },
              { value: "gifts", label: t("Gifts") },
            ]}
          />
          <button className="pill-link" onClick={() => navigate("/claims")}>
            <ReceiptText size={18} strokeWidth={1.75} aria-hidden />
            {t("Claims")}
          </button>
        </div>
        <div className="rw-coin">
          <GoldCoin size={96} />
          <small>{t("Your points")}</small>
          <strong className="tnum">{wallet.data ? formatNumber(wallet.data.available) : "–"}</strong>
          {(() => {
            const next = (state.data || []).filter((x) => x.status === "in_progress").sort((x, y) => y.progress.percent - x.progress.percent)[0];
            const ready = (state.data || []).filter((x) => x.status === "eligible").length;
            return ready ? (
              <span className="rw-hint">{t("{n} ready to claim", { n: ready })}</span>
            ) : next ? (
              <span className="rw-hint tnum">{t("{n} points to {name}", { n: formatNumber(next.progress.remaining), name: t(next.name) })}</span>
            ) : null;
          })()}
        </div>
      </header>
      <Promotions rewards />
      <div className="rewards-sheet rwl-sheet">
      <Filters label={t("Filter")} options={filters} value={filter} onChange={(v) => setQuery({ filter: v })} />
      <Async
        state={state}
        skeleton={
          <div className="pad" style={{ display: "grid", gap: 16 }} aria-busy>
            <Skeleton h={260} r={20} />
            <Skeleton h={20} w="60%" />
            <Skeleton h={8} />
          </div>
        }
      >
        {() =>
          items.length === 0 ? (
            <EmptyState
              icon={tab === "tours" ? Plane : GiftIcon}
              title={t(filter === "eligible" ? "Nothing to claim yet" : filter === "claimed" ? "No claims yet" : filter === "upcoming" ? "No upcoming tours" : "Nothing here right now")}
              body={t(filter === "eligible" ? "Keep earning. Rewards appear here as soon as you're eligible." : "Check back soon for new campaigns.")}
              action={filter !== "all" ? <Button variant="secondary" size="sm" onClick={() => setQuery({ filter: "all" })}>{t("Show all")}</Button> : null}
            />
          ) : tab === "tours" ? (
            <div className="rwl-list">
              {(featured ? [featured, ...rest] : rest).map((x) => (
                <TourItem key={x.id} tour={x} onOpen={() => navigate(`/tours/${x.id}`)} />
              ))}
            </div>
          ) : (
            <div className="rwl-list">
              {featured ? <GiftItem gift={featured} onOpen={() => navigate(`/gifts/${featured.id}`)} /> : null}
              <div className="rwl-grid">
                {rest.map((g) => (
                  <GiftItem key={g.id} gift={g} onOpen={() => navigate(`/gifts/${g.id}`)} />
                ))}
              </div>
            </div>
          )
        }
      </Async>
      </div>
    </div>
  );
}
