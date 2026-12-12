import React, { useEffect, useState } from "react";
import { Search, Users, QrCode, Banknote } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Avatar, Button, EmptyState, Field, Segmented, Section, Skeleton, TopBar, ErrorState, cx } from "../../components/ui.jsx";
import { formatDate, formatNumber, relativeDay, formatTime } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "all", label: "All time" },
];
const PERIOD_WORD = { today: "today", week: "this week", month: "this month", all: "all time" };
const PAGE = 20;

export function Team({ query }) {
  const t = useT();
  const { navigate } = useRouter();
  const [period, setPeriod] = useState(query.period || "month");
  const [metric, setMetric] = useState("earned");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 200);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => setLimit(PAGE), [period, metric, debounced]);

  const summary = useApi(() => api.teamSummary(period), [period]);
  const board = useApi(() => api.leaderboard({ period, metric, sort: "desc", query: debounced, limit }), [period, metric, debounced, limit]);
  const s = summary.data;

  return (
    <div className="screen tmp">
      <TopBar title="" fallback="/" />
      <header className="bz-head">
        <h1>{t("Team")}</h1>
        <p className="tnum">{s ? t("{n} mistris", { n: formatNumber(s.linked) }) : "\u00a0"}</p>
      </header>
      <div className="cl-switch">
        <Segmented label={t("Period")} value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ ...p, label: t(p.label) }))} size="sm" />
      </div>

      {summary.error && !s ? (
        <ErrorState error={summary.error} onRetry={summary.reload} compact />
      ) : (
        <dl className="tmp-stats">
          <div><dt>{t("Earned")}</dt><dd className="tnum is-earn">{s ? `+${formatNumber(s.earned)}` : "—"}</dd></div>
          <div><dt>{t("Redeemed")}</dt><dd className="tnum">{s ? formatNumber(s.redeemed) : "—"}</dd></div>
          <div><dt>{t("Active")}</dt><dd className="tnum">{s ? formatNumber(s.active) : "—"}</dd></div>
        </dl>
      )}

      <div className="pad tmp-tools">
        <Segmented
          label={t("Metric")}
          value={metric}
          onChange={setMetric}
          options={[
            { value: "earned", label: t("Earned") },
            { value: "redeemed", label: t("Redeemed") },
          ]}
        />
        <Field type="search" placeholder={t("Search")} aria-label={t("Search mistris")} value={q} onChange={(e) => setQ(e.target.value)} prefix={<Search size={18} aria-hidden />} />
      </div>

      <Async state={board} skeleton={<div className="pad" style={{ display: "grid", gap: 12 }}>{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} h={64} r={16} />)}</div>}>
        {(b) =>
          b.items.length === 0 ? (
            debounced ? <EmptyState icon={Search} title={t("No match")} /> : <EmptyState icon={Users} title={t("No mistris yet")} />
          ) : (
            <>
              <ol className="tmp-list">
                {b.items.map((r) => (
                  <li key={r.id}>
                    <button className="tmp-row" onClick={() => navigate(`/team/${r.id}`)}>
                      <span className={cx("tmp-rank tnum", r.rank <= 3 && r.value > 0 && "is-top")}>{r.rank}</span>
                      <Avatar name={r.name} photo={r.photo} size={44} />
                      <span className="tmp-body">
                        <span className="tmp-name">{r.name}</span>
                        <span className="tmp-sub tnum">
                          {period !== "today" && r.today > 0
                            ? t("+{n} today", { n: formatNumber(r.today) })
                            : r.lastActive
                              ? t("Active {when}", { when: relativeDay(r.lastActive) === t("Today") ? formatTime(r.lastActive) : formatDate(r.lastActive, { short: true }) })
                              : t("No activity")}
                        </span>
                      </span>
                      <span className={cx("tmp-val tnum", metric === "earned" && r.value > 0 && "is-earn")}>{r.value ? formatNumber(r.value) : "—"}</span>
                    </button>
                  </li>
                ))}
              </ol>
              {b.hasMore ? (
                <div className="pad">
                  <Button variant="secondary" block loading={board.loading} onClick={() => setLimit((l) => l + PAGE)}>
                    {t("Show more")}
                  </Button>
                </div>
              ) : null}
              <p className="caption pad tnum">{t("{shown} of {total}", { shown: b.items.length, total: b.total })}</p>
            </>
          )
        }
      </Async>
    </div>
  );
}

export function MasonDetail({ params }) {
  const t = useT();
  const [period, setPeriod] = useState("month");
  const state = useApi(() => api.mason(params.id, period), [params.id, period]);
  return (
    <div className="screen tmp">
      <TopBar title="" fallback="/team" />
      <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 12 }}><Skeleton h={120} r={16} /><Skeleton h={120} r={16} /></div>}>
        {(m) => (
          <>
            <header className="tmd-head">
              <Avatar name={m.name} photo={m.photo} size={96} />
              <h1>{m.name}</h1>
              <p>{t("{city} · active {when}", { city: t(m.city), when: m.lastActive ? relativeDay(m.lastActive).toLowerCase() : t("never") })}</p>
            </header>

            <dl className="tmp-stats">
              <div><dt>{t("Total earned")}</dt><dd className="tnum is-earn">{formatNumber(m.lifetime.earned)}</dd></div>
              <div><dt>{t("Total redeemed")}</dt><dd className="tnum">{formatNumber(m.lifetime.redeemed)}</dd></div>
            </dl>

            <Section title={t("Performance")} id="mp">
              <Segmented label={t("Period")} size="sm" value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ ...p, label: t(p.label) }))} />
              <dl className="rd-card tmd-card">
                <div><dt>{t("Earned")}</dt><dd className="tnum is-earn">+{formatNumber(m.period.earned)}</dd></div>
                <div><dt>{t("Redeemed")}</dt><dd className="tnum">{formatNumber(m.period.redeemed)}</dd></div>
              </dl>
            </Section>

            <Section title={t("Activity")} id="ma">
              {m.activity.length ? (
                <ul className="tmd-activity">
                  {m.activity.map((a) => (
                    <li key={a.id}>
                      <span className="tmd-act-icon">
                        {a.kind === "earn" ? <QrCode size={18} strokeWidth={1.75} aria-hidden /> : <Banknote size={18} strokeWidth={1.75} aria-hidden />}
                      </span>
                      <span className="tmd-act-body">
                        <strong>{a.kind === "earn" ? t("Earned") : t("Redeemed")}</strong>
                        <span>{relativeDay(a.date)}</span>
                      </span>
                      <span className={cx("tmd-act-val tnum", a.kind === "earn" && "is-earn")}>{a.kind === "earn" ? "+" : "−"}{formatNumber(a.points)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted pad">{t("No activity yet")}</p>
              )}
            </Section>
          </>
        )}
      </Async>
    </div>
  );
}
