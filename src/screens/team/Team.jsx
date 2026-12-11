import React, { useEffect, useState } from "react";
import { Search, Users, ArrowDownLeft, ArrowUpRight, ArrowUpDown } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, EmptyState, Field, Segmented, Section, Skeleton, TopBar, ErrorState, cx } from "../../components/ui.jsx";
import { formatDate, formatNumber, relativeDay, formatTime } from "../../lib/format.js";

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "all", label: "All time" },
];
const PERIOD_WORD = { today: "today", week: "this week", month: "this month", all: "all time" };
const PAGE = 20;

export function Team({ query }) {
  const { navigate } = useRouter();
  const [period, setPeriod] = useState(query.period || "month");
  const [metric, setMetric] = useState("earned");
  const [sort, setSort] = useState("desc");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 200);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => setLimit(PAGE), [period, metric, sort, debounced]);

  const summary = useApi(() => api.teamSummary(period), [period]);
  const board = useApi(() => api.leaderboard({ period, metric, sort, query: debounced, limit }), [period, metric, sort, debounced, limit]);
  const s = summary.data;

  return (
    <div className="screen team">
      <div className="page-title">
        <div>
          <h1>Mason leaderboard</h1>
          <p>{s ? `${formatNumber(s.linked)} linked masons` : "Your linked masons"}</p>
        </div>
      </div>
      <div className="pad">
        <Segmented label="Period" value={period} onChange={setPeriod} options={PERIODS} size="sm" />
      </div>
      {summary.error && !s ? (
        <ErrorState error={summary.error} onRetry={summary.reload} compact />
      ) : (
        <div className="stat-strip is-4">
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.earned) : "—"}</span>
            <span className="stat-label">Points earned</span>
          </div>
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.redeemed) : "—"}</span>
            <span className="stat-label">Points redeemed</span>
          </div>
          <div>
            <span className="stat-value tnum">{s ? formatNumber(s.active) : "—"}</span>
            <span className="stat-label">Active masons</span>
          </div>
        </div>
      )}

      <Section className="lb-section">
        <div className="lb-controls">
          <Segmented
            label="Metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: "earned", label: "Points earned" },
              { value: "redeemed", label: "Points redeemed" },
            ]}
          />
          <div className="lb-tools">
            <Field type="search" placeholder="Search" aria-label="Search masons" value={q} onChange={(e) => setQ(e.target.value)} prefix={<Search size={18} aria-hidden />} />
            <label className="sort-select">
              <ArrowUpDown size={16} aria-hidden />
              <span className="sr-only">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="desc">Highest first</option>
                <option value="asc">Lowest first</option>
                <option value="name">Name</option>
              </select>
            </label>
          </div>
        </div>

        <Async state={board} skeleton={<div className="pad" style={{ display: "grid", gap: 12 }}>{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} h={52} r={12} />)}</div>}>
          {(b) =>
            b.items.length === 0 ? (
              debounced ? (
                <EmptyState icon={Search} title="No masons match" body={`Nobody named "${debounced}" is linked to you.`} />
              ) : (
                <EmptyState icon={Users} title="No linked masons" body="Masons who add you as their contractor appear here." />
              )
            ) : (
              <>
                <div className="lb-head" aria-hidden>
                  <span>Rank</span>
                  <span>Mason</span>
                  <span>{metric === "earned" ? "Earned" : "Redeemed"} {PERIOD_WORD[period]}</span>
                </div>
                <ol className="lb-list">
                  {b.items.map((r) => (
                    <li key={r.id}>
                      <button className={cx("lb-row", r.rank === 1 && r.value > 0 && "is-top")} onClick={() => navigate(`/team/${r.id}`)}>
                        <span className="lb-rank tnum">{r.rank}</span>
                        <Avatar name={r.name} size={40} />
                        <span className="lb-body">
                          <span className="lb-name">{r.name}</span>
                          <span className="lb-sub tnum">
                            {period !== "today"
                              ? r.today > 0
                                ? `${formatNumber(r.today)} ${metric} today`
                                : r.lastActive
                                  ? `Last active ${relativeDay(r.lastActive).toLowerCase() === "today" ? "today" : relativeDay(r.lastActive)}`
                                  : "No activity yet"
                              : r.lastActive
                                ? `Last active ${relativeDay(r.lastActive) === "Today" ? formatTime(r.lastActive) : relativeDay(r.lastActive)}`
                                : "No activity yet"}
                          </span>
                        </span>
                        <span className="lb-val tnum">{r.value ? formatNumber(r.value) : "—"}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                {b.hasMore ? (
                  <div className="pad">
                    <Button variant="secondary" block loading={board.loading} onClick={() => setLimit((l) => l + PAGE)}>
                      Show more masons
                    </Button>
                  </div>
                ) : null}
                <p className="caption pad tnum">Showing {b.items.length} of {b.total}</p>
              </>
            )
          }
        </Async>
      </Section>
    </div>
  );
}

export function MasonDetail({ params }) {
  const [period, setPeriod] = useState("month");
  const state = useApi(() => api.mason(params.id, period), [params.id, period]);
  return (
    <div className="screen">
      <TopBar title="" fallback="/team" />
      <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 12 }}><Skeleton h={72} /><Skeleton h={120} r={16} /></div>}>
        {(m) => (
          <>
            <div className="profile-head">
              <Avatar name={m.name} size={64} />
              <div>
                <h1>{m.name}</h1>
                <p>Linked to you since {formatDate(m.linkedSince)}</p>
                <p className="muted">{m.city} · last active {m.lastActive ? relativeDay(m.lastActive).toLowerCase() : "never"}</p>
              </div>
            </div>
            <div className="stat-strip">
              <div>
                <span className="stat-value tnum">{formatNumber(m.lifetime.earned)}</span>
                <span className="stat-label">Lifetime earned</span>
              </div>
              <div>
                <span className="stat-value tnum">{formatNumber(m.lifetime.redeemed)}</span>
                <span className="stat-label">Lifetime redeemed</span>
              </div>
            </div>
            <Section title="Performance" id="mp">
              <Segmented label="Period" size="sm" value={period} onChange={setPeriod} options={PERIODS} />
              <div className="split-figures">
                <div>
                  <span className="split-label"><ArrowDownLeft size={16} aria-hidden /> Earned</span>
                  <strong className="tnum">{formatNumber(m.period.earned)}</strong>
                </div>
                <div>
                  <span className="split-label"><ArrowUpRight size={16} aria-hidden /> Redeemed</span>
                  <strong className="tnum">{formatNumber(m.period.redeemed)}</strong>
                </div>
              </div>
            </Section>
            <Section title="Recent activity" id="ma">
              {m.activity.length ? (
                <ul className="activity">
                  {m.activity.map((a) => (
                    <li key={a.id}>
                      <span className={cx("tx-icon", a.kind === "earn" ? "is-earn" : "is-spend")}>
                        {a.kind === "earn" ? <ArrowDownLeft size={16} strokeWidth={2} aria-hidden /> : <ArrowUpRight size={16} strokeWidth={2} aria-hidden />}
                      </span>
                      <span className="activity-body">
                        <strong>{a.kind === "earn" ? "Points earned" : "Points redeemed"}</strong>
                        <span>{a.note} · {relativeDay(a.date)}</span>
                      </span>
                      <span className={cx("activity-val tnum", a.kind === "earn" && "is-earn")}>{a.kind === "earn" ? "+" : "−"}{formatNumber(a.points)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted pad">No activity yet.</p>
              )}
              <p className="caption">Payment details of masons are private and never shown here.</p>
            </Section>
          </>
        )}
      </Async>
    </div>
  );
}
