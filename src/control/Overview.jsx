import React, { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Segmented } from "../components/ui.jsx";
import {
  Ticket,
  ScanLine,
  Coins,
  TicketCheck,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ChartColumn,
  ChartArea,
  ChartLine,
  ChartPie,
  Donut,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ComposedChart, Line, Bar, Rectangle, PieChart, Pie,
} from "recharts";
import { products, num, Select, Empty, ist } from "./common.jsx";
import ScanMap from "./ScanMap.jsx";
import { Grid } from "./Grid.jsx";

const colors = [
  "var(--brand)",
  "var(--chart-blue)",
  "var(--chart-teal)",
  "var(--chart-purple)",
  "var(--chart-gold)",
  "var(--chart-prior)",
];
const metrics = [
  ["generated", "Coupons generated", Ticket, 0, "inventory", {}],
  ["scans", "Coupons scanned", ScanLine, 1, "scans", { status: "Successful" }],
  ["unredeemed", "Unredeemed coupons", TicketCheck, 3, "inventory", { status: "Unredeemed" }],
  ["points", "Points distributed", Coins, 2, "transactions", { min: 1 }],
];
const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0);
const label = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
function Kpi({ metric, stats, go }) {
  const [key, title, Icon, index, view, filters] = metric,
    color = colors[index];
  const value = sum(stats.data, key),
    previous = sum(stats.previous, key),
    diff = previous ? (100 * (value - previous)) / previous : 0;
  const Trend = diff < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <button className="cc-card cc-kpi" onClick={() => go(view, filters, true)} style={{ "--series": color }}>
      <span className="cc-flex">
        <span className="cc-tile">
          <Icon size={20} />
        </span>
        {title}
      </span>
      <strong>{num(value)}</strong>
      <div className="cc-between">
        <span
          className={diff < 0 ? "cc-change negative" : "cc-change"}
          title={`Previous period: ${num(previous)}`}
        >
          <Trend size={16} />
          {previous ? Math.abs(diff).toFixed(1) + "%" : "New"}
        </span>
        <span className="cc-spark">
          <ResponsiveContainer>
            <AreaChart data={stats.data.slice(-16)} margin={{ top: 2, left: 0, right: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={key} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor={color} stopOpacity=".23" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
              </defs>
              <YAxis hide domain={["dataMin - 5", "dataMax"]} />
              <Area
                dataKey={key}
                type="monotone"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${key})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </span>
      </div>
    </button>
  );
}
const trends = { Bar: ChartColumn, Area: ChartArea, Line: ChartLine };
const shares = { Pie: ChartPie, Donut };

function ChartType({ label, types, value, change }) {
  return (
    <Segmented
      label={label}
      className="cc-chart-type"
      size="sm"
      options={Object.entries(types).map(([name, Icon]) => ({
        value: name,
        label: <span title={`${name} chart`}><Icon size={20} aria-label={`${name} chart`} /></span>,
      }))}
      value={value}
      onChange={change}
    />
  );
}

// Recharts measures the plot asynchronously, so start each tween when its mark mounts.
function GrowingBar({ x, y, width, height, fill, index, count }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!height) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(ref.current, {
        scaleY: 0,
        svgOrigin: `${x} ${y + height}`,
        duration: 0.42,
        ease: "power3.out",
        delay: (0.18 * index) / count,
        clearProps: "transform,transformOrigin",
      });
    });
    return () => mm.revert();
  }, [index, count]);
  return (
    <g ref={ref}>
      <Rectangle x={x} y={y} width={width} height={height} fill={fill} radius={[4, 4, 0, 0]} />
    </g>
  );
}

function TrendChart({ stats, go, initial }) {
  const [period, setPeriod] = useState("Daily"),
    [type, setType] = useState(initial === "scans" ? "Bar" : "Area"),
    [key, setKey] = useState(initial);
  const title = key === "scans" ? "Coupon scans" : "Points distributed";
  const color = key === "scans" ? colors[1] : colors[2];
  const groups = Object.values(
    Object.groupBy(stats.data, (r, i) =>
      period === "Monthly" ? r.day.slice(0, 7) : period === "Weekly" ? Math.floor(i / 7) : i,
    ),
  );
  let offset = 0;
  const data = groups.map((g) => {
    const prior = stats.previous.slice(offset, offset + g.length);
    offset += g.length;
    return {
      from: g[0].day,
      to: g.at(-1).day,
      date: label(g[0].day),
      current: sum(g, key),
      previous: sum(prior, key),
    };
  });
  return (
    <section className="cc-card cc-trend" style={{ "--series": color }}>
      <div className="cc-between cc-wrap">
        <button
          className="cc-flex"
          title="Switch metric"
          onClick={() => setKey(key === "scans" ? "points" : "scans")}
        >
          <h2>{title}</h2><ChevronDown size={16} />
        </button>
        <div className="cc-flex">
          <ChartType label={`${title} chart type`} types={trends} value={type} change={setType} />
          <Select label="Interval" value={period} change={setPeriod} options={["Daily", "Weekly", "Monthly"]} />
        </div>
      </div>
      <div className="cc-legend" data-type={type}>
        <span>
          <i />
          Current period
        </span>
        <span>
          <i />
          Previous period
        </span>
      </div>
      <div className="cc-plot">
        <ResponsiveContainer>
          <ComposedChart
            key={`${key}-${period}-${type}-${data[0]?.from}-${data.at(-1)?.to}`}
            data={data}
            barCategoryGap="18%"
            margin={{ top: 8, right: 20, left: 0, bottom: 0 }}
            onClick={(e) => {
              const r = data[e?.activeTooltipIndex];
              if (r)
                go(
                  key === "points" ? "transactions" : "scans",
                  key === "points" ? { min: 1 } : { status: "Successful" },
                  { from: r.from, to: r.to },
                );
            }}
          >
            <defs>
              <linearGradient id={"fill" + initial} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor={color} stopOpacity=".25" />
                <stop offset="100%" stopColor={color} stopOpacity=".01" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--console-line)" strokeDasharray="4 4" />
            <XAxis
              axisLine={false}
              tickLine={false}
              dataKey="date"
              tickMargin={12}
              tick={{ fill: "var(--console-muted)", fontSize: 12 }}
              minTickGap={24}
              height={36}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={42}
              tickMargin={10}
              tick={{ fill: "var(--console-muted)", fontSize: 12 }}
              allowDecimals={false}
              tickFormatter={(v) => (v >= 1000 ? v / 1000 + "k" : v)}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                borderRadius: "var(--r-input)",
                borderColor: "var(--console-line)",
              }}
              cursor={{ fill: "var(--console-line)", opacity: 0.45, stroke: "var(--console-muted)" }}
              itemStyle={{ color: "var(--console-ink)" }}
              isAnimationActive={false}
              formatter={num}
            />
            {type === "Bar" ? (
              <Bar dataKey="current" name="Current period" fill={color} maxBarSize={48}
                isAnimationActive={false} shape={<GrowingBar count={data.length} />} />
            ) : (
              <Area
                name="Current period"
                dataKey="current"
                type="monotone"
                stroke={color}
                strokeWidth={3}
                dot={data.length === 1}
                fill={type === "Area" ? `url(#fill${initial})` : "none"}
                isAnimationActive={false}
              />
            )}
            <Line
              name="Previous period"
              dataKey="previous"
              type="monotone"
              stroke="var(--chart-prior)"
              strokeDasharray="5 5"
              strokeWidth={2}
              dot={data.length === 1}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
function Products({ stats, go }) {
  const [hover, set] = useState(null),
    [type, setType] = useState("Pie"),
    total = sum(stats.products, "count");
  const ring = useRef(null);
  const donut = type === "Donut";
  const slices = stats.products.map((r, i) => ({
    ...r, fill: colors[i % colors.length], opacity: !hover || hover === r.name ? 1 : 0.45,
  }));
  const selected = slices.find((r) => r.name === hover);
  useLayoutEffect(() => {
    if (!total) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(ring.current, { scale: 0.9, opacity: 0, duration: 0.32, ease: "power2.out" });
    });
    return () => mm.revert();
  }, [type, total]);
  const open = (r) => go("scans", { product: r.name, status: "Successful" }, true);
  return (
    <section className="cc-card cc-products">
      <div className="cc-between cc-wrap">
        <button className="cc-flex" title="Product report" onClick={() => go("reports", {}, true)}>
          <h2>Scans by product</h2><ArrowUpRight size={16} />
        </button>
        <ChartType label="Product chart type" types={shares} value={type} change={setType} />
      </div>
      {!total ? (
        <Empty />
      ) : (
        <>
        <div className="cc-mix">
          <div className="cc-ring" ref={ring}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={slices} dataKey="count" nameKey="name" startAngle={90} endAngle={-270}
                  innerRadius={donut ? "65%" : 0} outerRadius="98%" stroke="var(--surface)" strokeWidth={2}
                  isAnimationActive={false} onMouseEnter={(_, i) => set(slices[i].name)}
                  onMouseLeave={() => set(null)} onClick={(_, i) => open(slices[i])} />
              </PieChart>
            </ResponsiveContainer>
            {donut && <div className="cc-ring-label">
              <strong>{selected ? `${((100 * selected.count) / total).toFixed(1)}%` : slices.length}</strong>
              <small>{selected ? "of scans" : slices.length === 1 ? "Product" : "Products"}</small>
            </div>}
          </div>
          <div className="cc-key">
            {slices.map((r) => (
              <button
                key={r.name}
                className={hover === r.name ? "is-active" : ""}
                onClick={() => open(r)}
                onFocus={() => set(r.name)}
                onBlur={() => set(null)}
                onMouseEnter={() => set(r.name)}
                onMouseLeave={() => set(null)}
              >
                <i style={{ background: r.fill }} />
                {products[r.name] || r.name}
                <b>{((100 * r.count) / total).toFixed(1)}%</b>
              </button>
            ))}
          </div>
        </div>
        <div className="cc-between cc-product-total">
          {selected ? products[selected.name] || selected.name : "Total scans"}
          <strong>{num(selected?.count ?? total)}</strong>
        </div>
        </>
      )}
    </section>
  );
}
export default function Overview({ data, go, open, reports }) {
  const s = data.stats,
    today = ist(Date.now()).slice(0, 10);
  const extras = [
    ["Scanned today", s.today, "scans", { status: "Successful" }, { from: today, to: today }],
    ...["mason", "contractor", "architect"].map((r) => [
      "Active " + r + "s",
      s.users.find((x) => x.name === r)?.count || 0,
      "users",
      { role: r, status: "Active" },
    ]),
    ["Active schemes", s.active, "schemes", { status: "Active" }],
    ["Suspicious scans", sum(s.data, "flags"), "scans", { flags: true }],
  ];
  return (
    <>
      <div className="cc-kpis">
        {metrics.map((m) => (
          <Kpi key={m[0]} metric={m} stats={s} go={go} />
        ))}
      </div>
      <div className="cc-charts">
        <TrendChart stats={s} go={go} initial={reports ? "points" : "scans"} />
        <Products stats={s} go={go} />
      </div>
      {!reports && (
        <section className="cc-card cc-table">
          <div className="cc-between">
            <h2>Recent scans</h2>
            <button className="cc-link" onClick={() => go("scans", {}, true)}>
              View all <ArrowRight size={16} />
            </button>
          </div>
          <Grid rows={data.rows} view="overview" open={open} />
        </section>
      )}
      <div className="cc-card cc-extras">
        {extras.map(([title, n, view, f, d]) => (
          <button key={title} onClick={() => go(view, f, d || true)}>
            {title}
            <strong>{num(n)}</strong>
          </button>
        ))}
      </div>
      <div className="cc-charts">
        <TrendChart stats={s} go={go} initial={reports ? "scans" : "points"} />
        <section className="cc-card">
          <h2>Scan heatmap</h2>
          <ScanMap rows={data.map} open={open} heat />
        </section>
      </div>
      <div className="cc-grids">
        {[
          ["Scans by city", "cities", "city"],
          ["Top contractors", "contractors", "contractor"],
          ["Top masons", "masons", "mason"],
          ["Scheme participation", "schemes"],
        ].map(([title, k, filter]) => (
          <section className="cc-card" key={k}>
            <h2>{title}</h2>
            {(s[k] || data.schemes).slice(0, 6).map((r) => (
              <button
                key={r.id || r.name}
                className="cc-list"
                onClick={() =>
                  filter ? go("scans", { [filter]: r.name, status: "Successful" }, true) : open("scheme", r)
                }
              >
                {r.name}
                <b>
                  {r.count ?? r.participation} <ChevronRight size={16} />
                </b>
              </button>
            ))}
            {!(s[k] || data.schemes).length && <Empty />}
          </section>
        ))}
      </div>
    </>
  );
}
