import React, { useMemo } from "react";
import { ReceiptText, Plane, Coins, Gift as GiftIcon } from "lucide-react";
import { formatNumber } from "../../lib/format.js";
import { api } from "../../api/client.js";
import { useApi } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, EmptyState, Filters, Segmented, Skeleton, Button } from "../../components/ui.jsx";
import { TourCard, GiftCard, useRewardSort } from "../../components/rewards.jsx";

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
  const filters = (tab === "tours" ? TOUR_FILTERS : GIFT_FILTERS).map((f) => ({ ...f, count: count(state.data, f.value) || undefined }));

  // Feature the reward closest to qualification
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
            label="Reward type"
            value={tab}
            onChange={(v) => setQuery({ tab: v, filter: "all" })}
            options={[
              { value: "tours", label: "Tours" },
              { value: "gifts", label: "Gifts" },
            ]}
          />
          <button className="pill-link" onClick={() => navigate("/claims")}>
            <ReceiptText size={18} strokeWidth={1.75} aria-hidden />
            Claims
          </button>
        </div>
        <div className="rewards-balance">
          <span className="rewards-balance-icon"><Coins size={22} strokeWidth={1.75} aria-hidden /></span>
          <div>
            <small>Your points</small>
            <strong className="tnum">
              {wallet.data ? formatNumber(wallet.data.available) : "–"} <span>PTS</span>
            </strong>
          </div>
        </div>
      </header>
      <div className="rewards-sheet">
      <Filters label="Filter" options={filters} value={filter} onChange={(v) => setQuery({ filter: v })} />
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
              title={filter === "eligible" ? "Nothing to claim yet" : filter === "claimed" ? "No claims yet" : filter === "upcoming" ? "No upcoming tours" : "Nothing here right now"}
              body={filter === "eligible" ? "Keep earning. Rewards appear here as soon as you qualify." : "Check back soon for new campaigns."}
              action={filter !== "all" ? <Button variant="secondary" size="sm" onClick={() => setQuery({ filter: "all" })}>Show all</Button> : null}
            />
          ) : tab === "tours" ? (
            <div className="tour-list">
              {featured ? <TourCard tour={featured} featured onOpen={() => navigate(`/tours/${featured.id}`)} /> : null}
              {rest.map((t) => (
                <TourCard key={t.id} tour={t} onOpen={() => navigate(`/tours/${t.id}`)} />
              ))}
            </div>
          ) : (
            <div className="gift-list">
              {featured ? <GiftCard gift={featured} wide onOpen={() => navigate(`/gifts/${featured.id}`)} /> : null}
              <div className="gift-grid">
                {rest.map((g) => (
                  <GiftCard key={g.id} gift={g} onOpen={() => navigate(`/gifts/${g.id}`)} />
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
