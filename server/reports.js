import { campaigns, check, day, eligible, members, progress } from "./campaigns.js";

const DAY = 86400000;
const midnight = (d) => Date.parse(d + "T00:00:00+05:30");
const group = (rows, key) =>
  Object.entries(Object.groupBy(rows, (r) => r[key] || "Unavailable"))
    .map(([name, v]) => ({ name, count: v.length }))
    .sort((a, b) => b.count - a.count);
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
function series(db, start, end) {
  const data = {};
  for (let i = start; i < end; i += DAY)
    data[day(i)] = { day: day(i), generated: 0, scans: 0, points: 0, unredeemed: 0, flags: 0 };
  const bucket = (column) => `date(${column}/1000,'unixepoch','+330 minutes')`;
  const daily = [
    `SELECT ${bucket("created")} day,count(*) generated,count(*) FILTER (WHERE active=1 AND (expiry IS NULL OR expiry>unixepoch()*1000) AND NOT EXISTS(SELECT 1 FROM scans WHERE coupon=c.id AND status IN ('Successful','Flagged'))) unredeemed FROM coupons c WHERE created>=? AND created<? GROUP BY day`,
    `SELECT ${bucket("at")} day,count(*) FILTER (WHERE status='Successful') scans,count(reason) flags FROM scans WHERE at>=? AND at<? GROUP BY day`,
    `SELECT ${bucket("at")} day,sum(points) points FROM transactions WHERE points>0 AND json_extract(body,'$.kind') IS NOT 'cashRefund' AND at>=? AND at<? GROUP BY day`,
  ];
  for (const sql of daily) for (const row of db.all(sql, start, end)) Object.assign(data[row.day], row);
  return Object.values(data);
}
function dashboard(db, start, end) {
  const data = series(db, start, end),
    previous = series(db, 2 * start - end, start);
  const ranking = (field, id = field) =>
    db.all(
      `SELECT coalesce(${field},'Unavailable') name,${id} id,count(*) count FROM monitoring WHERE status='Successful' AND at>=? AND at<? ${id === "contractorId" ? "AND contractorId IS NOT NULL" : ""} GROUP BY ${id} ORDER BY count DESC LIMIT 20`,
      start,
      end,
    );
  const today = data.find((r) => r.day === day(Date.now()))?.scans || 0;
  return {
    data,
    previous,
    today,
    products: ranking("product"),
    cities: ranking("city"),
    masons: ranking("mason", "userId"),
    contractors: ranking("contractor", "contractorId"),
  };
}
function performance(db, c, people, period) {
  const participants = people
    .map((u) => {
      const x = progress(db, c, u.id, period);
      return {
        id: u.id,
        name: u.name,
        role: u.profession || u.role,
        city: u.city,
        eligible: eligible(c, u),
        ...x,
        status: x.awards.some((a) => a.status === "Pending")
          ? "Pending"
          : x.awards.length
            ? "Claimed"
            : "In progress",
      };
    })
    .filter((x) => x.current || x.eligible);
  const awards = participants.flatMap((x) => x.awards),
    achieved = participants.filter((x) => x.qualified).length;
  return {
    ...c,
    participants,
    participation: participants.filter((x) => x.current).length,
    achieved,
    approaching: participants.filter((x) => !x.qualified && x.percent >= 80).length,
    bags: sum(participants, "bags"),
    bonus:
      c.type === "Bonus points"
        ? sum(
            awards.filter((a) => a.status === "Claimed"),
            "value",
          )
        : 0,
    pending: awards.filter((a) => a.status === "Pending").length,
    claimed: awards.filter((a) => a.status === "Claimed").length,
  };
}
function analytics(db, b) {
  const row = db.get(
    `SELECT count(*) FILTER(WHERE event='impression') impressions,count(DISTINCT userId) FILTER(WHERE event='impression') viewers,count(*) FILTER(WHERE event='click') clicks,count(*) FILTER(WHERE event='view') views FROM engagement WHERE banner=?`,
    b.id,
  );
  const { conversions } = db.get(
    `SELECT count(DISTINCT e.userId) conversions FROM engagement e JOIN contributions c ON c.userId=e.userId JOIN scans s ON s.id=c.scan WHERE e.banner=? AND e.event='click' AND c.scheme=? AND s.at>=e.at AND s.status='Successful'`,
    b.id,
    b.scheme,
  );
  return {
    ...b,
    ...row,
    conversions,
    ctr: row.impressions ? ((100 * row.clicks) / row.impressions).toFixed(1) + "%" : "—",
  };
}
const fields = {
  scans:
    "coupon product batch points mason mobile contractor city state area at status review reason transactionId schemes bags userId contractorId location id",
  inventory: "id product batch points bags created expiry status",
  transactions: "id userId name points title previous balance scan scheme award at operator status",
  logs: "id at operator action entity details",
};
const select = {
  scans: "SELECT * FROM monitoring",
  inventory: `SELECT id,product,batch,points,bags,created,expiry,CASE WHEN EXISTS(SELECT 1 FROM scans WHERE coupon=c.id AND status IN ('Successful','Flagged')) THEN 'Used' WHEN active=0 OR expiry<=unixepoch()*1000 THEN 'Inactive' ELSE 'Unredeemed' END status FROM coupons c`,
  transactions: `SELECT t.*,a.name,json_extract(t.body,'$.title') title,json_extract(t.body,'$.scheme') scheme,json_extract(t.body,'$.status') status FROM transactions t JOIN accounts a ON a.id=t.userId`,
  logs: "SELECT * FROM audit",
};
function page(db, view, p, start, end) {
  const cols = fields[view].split(" "),
    time = view === "inventory" ? "created" : "at",
    where = [`${time}>=? AND ${time}<?`],
    args = [start, end];
  const add = (q, v) => {
    where.push(q);
    args.push(v);
  };
  for (const [k, v] of Object.entries(p.filters || {})) {
    if (v === "" || v == null) continue;
    if (k === "q")
      add(
        "(" +
          cols
            .filter((x) => x !== "location")
            .map((x) => `coalesce(${x},'')`)
            .join("||' '||") +
          ") LIKE ?",
        `%${v}%`,
      );
    else if (k === "min" && cols.includes("points")) add("points>=?", Number(v));
    else if (k === "max" && cols.includes("points")) add("points<=?", Number(v));
    else if (k === "gps" && view === "scans")
      add("(json_extract(location,'$.lat') IS NOT NULL)=?", Number(v));
    else if (k === "flags" && view === "scans") where.push("reason IS NOT NULL");
    else if (k === "city" && v === "Unavailable" && view === "scans") where.push("city IS NULL");
    else if (k === "participant" && view === "scans")
      add("id IN (SELECT scan FROM contributions WHERE userId=?)", v);
    else if (cols.includes(k)) {
      if (
        ["mason", "contractor", "mobile", "city", "state", "batch", "coupon", "schemes", "name"].includes(k)
      )
        add(`${k} LIKE ?`, `%${v}%`);
      else add(`${k}=?`, v);
    }
  }
  const source = `FROM (${select[view]}) WHERE ${where.join(" AND ")}`;
  const sort = cols.includes(p.sort) ? p.sort : time;
  const size = p.map ? 5000 : p.export ? 500 : p.view === "overview" ? 6 : 25;
  const offset = Math.max(0, Number(p.page || 0)) * size;
  const output =
    p.map && view === "scans" ? "id,coupon,location,mason,contractor,product,points,at" : cols.join(",");
  const rows = db.all(
    `SELECT ${output} ${source} ORDER BY ${sort} ${p.asc ? "ASC" : "DESC"},id LIMIT ? OFFSET ?`,
    ...args,
    size,
    offset,
  );
  return { rows, total: db.get(`SELECT count(*) n ${source}`, ...args).n, size };
}
export function report(db, state, role, operator, p) {
  const { view = "overview", id } = p;
  const end = midnight(p.to || day(Date.now())) + DAY,
    start = p.from ? midnight(p.from) : ["overview", "reports"].includes(view) ? end - 30 * DAY : 0;
  check(
    end > start && (!["overview", "reports"].includes(view) || end - start <= 366 * DAY),
    "Choose a valid date range (up to one year for charts).",
  );
  const people = members(db),
    all = campaigns(db);
  const result = {
    role,
    operator,
    name: people.find((u) => u.mobile === operator)?.name || "Adhikar Admin",
    queue: db.get("SELECT count(*) n FROM scans WHERE review='Pending'").n,
    payoutQueue: ["Super Admin", "Finance and Rewards Manager"].includes(role)
      ? state.redemptions.filter((r) => r.requestKey && r.status === "pending").length
      : 0,
  };
  if (view === "detail") {
    const s = db.get("SELECT * FROM monitoring WHERE id=?", id);
    check(s);
    const history = db.all(
      "SELECT id,at,mason,status,reason,review FROM monitoring WHERE fingerprint=? ORDER BY at",
      s.fingerprint,
    );
    delete s.fingerprint;
    delete s.request;
    const issued = db.get("SELECT created,expiry,active FROM coupons WHERE id=?", s.coupon);
    return {
      ...result,
      s: { ...s, ...issued },
      history,
      changes: db.all(
        "SELECT * FROM audit WHERE entity=? OR entity IN (SELECT id FROM scans WHERE coupon=?) ORDER BY at",
        s.coupon,
        s.coupon,
      ),
      schemes: all.filter((c) => s.schemes?.split(",").includes(c.id)),
    };
  }
  if (view === "profile") {
    const u = people.find((u) => u.id === id);
    check(u);
    const totals = db.get(
      `SELECT coalesce(sum(max(0,points)),0) earned,coalesce(-sum(min(0,points)),0) redeemed FROM transactions
       WHERE userId=? AND json_extract(body,'$.kind') IS NOT 'cashRefund' AND json_extract(body,'$.status')='completed'`,
      id,
    );
    const contributions = db.all(
      `SELECT mason,count(*) scans,sum(bags) bags FROM monitoring WHERE (userId=? OR contractorId=?) AND status='Successful' GROUP BY userId`,
      id,
      id,
    );
    return {
      ...result,
      u,
      photo: state.users[id].photo,
      joined: state.users[id].memberSince,
      ...totals,
      people,
      contributions,
      schemes: all
        .filter((c) => c.kind === "scheme")
        .map((c) => ({ ...c, ...progress(db, c, id), eligible: eligible(c, u) }))
        .filter((c) => c.current || c.eligible),
      claims: state.claims.filter((x) => x.userId === id),
      history: db.all("SELECT at,points,body FROM transactions WHERE userId=? ORDER BY at DESC LIMIT 20", id),
      recent: db.all(
        "SELECT id,coupon,location,status,at FROM monitoring WHERE userId=? OR contractorId=? ORDER BY at DESC LIMIT 100",
        id,
        id,
      ),
    };
  }
  if (view === "payouts") {
    check(["Super Admin", "Finance and Rewards Manager"].includes(role), "Permission denied.", "forbidden");
    return result;
  }
  if (view === "generate") {
    check(["Super Admin", "Operations Executive"].includes(role), "Permission denied.", "forbidden");
    return result;
  }
  if (view === "settings")
    return { ...result, operators: role === "Super Admin" ? db.all("SELECT * FROM operators") : [] };
  if (["overview", "reports", "users"].includes(view)) {
    const active = new Set(
      db
        .all(
          `SELECT userId FROM transactions WHERE at>=? AND at<? UNION SELECT contractorId FROM scans WHERE status='Successful' AND at>=? AND at<? UNION SELECT x.userId FROM contributions x JOIN scans s ON x.scan=s.id WHERE s.status='Successful' AND at>=? AND at<?`,
          start,
          end,
          start,
          end,
          start,
          end,
        )
        .map((x) => x.userId),
    );
    const users = people.map((u) => ({ ...u, status: active.has(u.id) ? "Active" : "Inactive" }));
    if (view === "users") {
      const filtered = users.filter(
        (u) =>
          (!p.filters?.role || u.role === p.filters.role) &&
          (!p.filters?.status || u.status === p.filters.status) &&
          JSON.stringify(u)
            .toLowerCase()
            .includes((p.filters?.q || "").toLowerCase()),
      );
      const size = p.export ? 500 : 25,
        offset = (p.page || 0) * size;
      return { ...result, rows: filtered.slice(offset, offset + size), size, total: filtered.length };
    }
    result.stats = {
      ...dashboard(db, start, end),
      users: group(
        users.filter((u) => u.status === "Active"),
        "role",
      ),
      active: all.filter(
        (c) => c.kind === "scheme" && c.status === "Active" && c.start < end && c.end > start,
      ).length,
    };
    result.map = db.all(
      `SELECT id,location,coupon,mason,contractor,product,points,at FROM monitoring WHERE at>=? AND at<? AND json_extract(location,'$.lat') IS NOT NULL LIMIT 5000`,
      start,
      end,
    );
  }
  if (["schemes", "banners", "reports", "overview", "transactions", "scans"].includes(view))
    result.schemes = all
      .filter((c) => c.kind === "scheme")
      .map((c) => {
        if (view === "schemes") return performance(db, c, people, p.period);
        if (["overview", "reports"].includes(view)) {
          const { participation } = db.get(
            "SELECT count(DISTINCT x.userId) participation FROM contributions x JOIN scans s ON s.id=x.scan WHERE x.scheme=? AND s.status='Successful' AND s.at>=? AND s.at<?",
            c.id,
            start,
            end,
          );
          return { id: c.id, name: c.name, participation };
        }
        return { id: c.id, name: c.name, reward: c.reward, type: c.type };
      });
  if (view === "schemes" || view === "banners")
    return {
      ...result,
      people,
      rows:
        view === "schemes"
          ? result.schemes
          : all
              .filter((c) => c.kind === "banner")
              .map((b) => analytics(db, b))
              .sort((a, b) => a.priority - b.priority),
    };
  if (view === "transactions")
    result.pending = db.all(
      `SELECT w.*,a.name FROM awards w JOIN accounts a ON a.id=w.userId WHERE w.status='Pending'`,
    );
  const table = ["overview", "reports"].includes(view) ? "scans" : view;
  check(Object.hasOwn(fields, table));
  return { ...result, ...page(db, table, p, start, end) };
}
