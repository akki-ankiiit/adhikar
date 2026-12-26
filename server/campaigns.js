import { z } from "zod";
import { PRODUCTS } from "../src/data/seed.js";
import { ApiError } from "../src/api/server.js";
import { randomUUID } from "node:crypto";

export function check(ok, message = "Invalid request", code = "bad_request") {
  if (!ok) throw new ApiError(code, message);
}
export const day = (at) => new Date(at + 19800000).toISOString().slice(0, 10);
const text = z.string().trim().max(1000).default("");
const list = z.array(z.string().min(1).max(100)).max(1000).default([]);
const positive = z.number().int().positive().max(100000000);
const base = z.object({
  name: z.string().trim().min(1).max(100),
  start: positive.or(z.number().int().positive().max(8640000000000000)),
  end: z.number().int().positive().max(8640000000000000),
  roles: z.array(z.enum(["contractor", "mason", "architect", "engineer"])).min(1),
  cities: list,
  states: list,
  groups: list,
  users: list,
});
const scheme = base.extend({
  description: text,
  details: text,
  terms: text,
  products: z.array(z.enum(PRODUCTS.map((p) => p.id))).default([]),
  categories: list,
  batches: list,
  unit: z.enum(["bags", "coupons", "points"]),
  monthly: z.boolean(),
  repeat: z.boolean(),
  limit: positive.max(100),
  cumulative: z.boolean(),
  automatic: z.boolean(),
  type: z.enum(["Bonus points", "Gift", "Trip", "Voucher", "Physical reward", "Custom"]),
  reward: text,
  milestones: z
    .array(z.object({ target: positive, value: positive }))
    .min(1)
    .max(20),
});
const image = z
  .string()
  .regex(/^(?:[a-f0-9-]{36})?$/)
  .default("");
const banner = base.extend({
  title: text,
  subtitle: text,
  cta: text,
  destination: text,
  scheme: text,
  action: z.enum(["Scheme", "Product", "Reward", "Page", "External"]),
  placement: z.enum(["Home", "Rewards", "Schemes", "Pop-up", "Campaign"]),
  priority: z.number().int().min(0).max(99999),
  image,
  desktop: image,
  logo: image,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  align: z.enum(["left", "center", "right"]),
  size: z.number().int().min(14).max(36),
  crop: z.number().min(0).max(100),
});
export function validate(kind, data, db) {
  const c = (kind === "scheme" ? scheme : banner).parse(data);
  check(c.end > c.start, "End must follow start.");
  if (kind === "scheme") {
    check(
      c.milestones.every(
        (m, i) =>
          !i ||
          (m.target > c.milestones[i - 1].target && (c.cumulative || m.value >= c.milestones[i - 1].value)),
      ),
      "Use increasing targets and non-decreasing highest rewards.",
    );
    check(
      c.type === "Bonus points" || (!c.automatic && c.reward),
      "Describe the reward and select manual approval.",
    );
  } else {
    for (const id of [c.image, c.desktop, c.logo])
      if (id) check(db.get("SELECT id FROM media WHERE id=?", id), "Upload an image first.");
    check(c.image || c.title, "Add a title or mobile image.");
    if (c.scheme || c.action === "Scheme")
      check(db.get("SELECT id FROM campaigns WHERE kind='scheme' AND id=?", c.scheme), "Select a scheme.");
    if (c.action === "External") {
      check(
        URL.canParse(c.destination) &&
          new URL(c.destination).protocol === "https:" &&
          process.env.BANNER_HOSTS?.split(",").includes(new URL(c.destination).host),
        "Use an approved HTTPS website.",
      );
    } else if (c.action === "Product")
      check(
        PRODUCTS.some((p) => p.id === c.destination),
        "Select a product.",
      );
    else if (c.action === "Page")
      check(
        ["/", "/wallet", "/rewards", "/products", "/business", "/claims"].includes(c.destination),
        "Select an app page.",
      );
    else if (c.action === "Reward")
      check(/^\/(tours|gifts)\/[\w-]+$/.test(c.destination), "Use /tours/id or /gifts/id.");
  }
  return c;
}
export function campaigns(db, at = Date.now()) {
  return db.all("SELECT * FROM campaigns").map(({ config, status, ...row }) => {
    const c = JSON.parse(config);
    return {
      ...c,
      ...row,
      status:
        status === "Published" ? (at < c.start ? "Scheduled" : at >= c.end ? "Expired" : "Active") : status,
    };
  });
}
const matches = (list, x) => !list.length || list.some((v) => v.toLowerCase() === x?.toLowerCase());
export function eligible(c, u) {
  return (
    c.roles.includes(u.profession || u.role) &&
    matches(c.cities, u.city) &&
    matches(c.states, u.state) &&
    matches(c.users, u.id) &&
    (!c.groups.length || u.groups?.some((g) => matches(c.groups, g)))
  );
}
export function members(db) {
  return db
    .all("SELECT a.*,t.metadata FROM accounts a LEFT JOIN targeting t ON t.userId=a.id")
    .map(({ metadata, ...u }) => ({ ...u, ...JSON.parse(metadata) }));
}
export function recordTargets(db, scan, product) {
  const users = members(db).filter((u) => [scan.userId, scan.contractorId, scan.architectId].includes(u.id));
  for (const c of campaigns(db, scan.at)) {
    if (
      c.kind !== "scheme" ||
      c.status !== "Active" ||
      !matches(c.products, product.product) ||
      !matches(c.categories, PRODUCTS.find((p) => p.id === product.product)?.category) ||
      !matches(c.batches, product.batch)
    )
      continue;
    for (const u of users.filter((u) => eligible(c, u))) {
      const amount = c.unit === "coupons" ? 1 : product[c.unit];
      if (amount)
        db.run(
          "INSERT INTO contributions VALUES(?,?,?,?,?)",
          c.id,
          u.id,
          scan.id,
          c.monthly ? day(scan.at).slice(0, 7) : "all",
          amount,
        );
    }
  }
}
export function progress(
  db,
  c,
  userId,
  period = c.monthly ? day(Math.min(Date.now(), c.end - 1)).slice(0, 7) : "all",
) {
  const { current, bags } = db.get(
    `SELECT coalesce(sum(x.amount),0) current,coalesce(sum(p.bags),0) bags FROM contributions x JOIN scans s ON s.id=x.scan JOIN coupons p ON p.id=s.coupon WHERE s.status='Successful' AND x.scheme=? AND x.userId=? AND x.period=?`,
    c.id,
    userId,
    period,
  );
  const awards = db.all(
    "SELECT * FROM awards WHERE scheme=? AND userId=? AND period=? ORDER BY rowid",
    c.id,
    userId,
    period,
  );
  const last = c.milestones.at(-1).target;
  const offset = c.repeat ? Math.min(Math.floor(current / last), c.limit - 1) * last : 0;
  const next = c.milestones.find((m) => m.target + offset > current) || c.milestones.at(-1);
  const target = next.target + offset;
  return {
    period,
    current,
    bags,
    awards,
    target,
    remaining: Math.max(0, target - current),
    percent: Math.min(100, Math.floor((current * 100) / target)),
    potential: next.value,
    qualified: current >= c.milestones[0].target,
  };
}
export function distribute(db, scan, post) {
  const configs = campaigns(db);
  for (const { scheme, userId, period } of db.all("SELECT * FROM contributions WHERE scan=?", scan)) {
    const c = configs.find((x) => x.id === scheme);
    const { current } = progress(db, c, userId, period);
    const count = db.get(
      "SELECT count(DISTINCT period||':'||cycle) n FROM awards WHERE scheme=? AND userId=? AND period<>?",
      scheme,
      userId,
      period,
    ).n;
    for (let cycle = 0; cycle < (c.repeat ? c.limit : 1) - count; cycle++) {
      const reached = c.milestones.filter((m) => m.target + cycle * c.milestones.at(-1).target <= current);
      if (!reached.length) break;
      for (const m of c.cumulative ? reached : reached.slice(-1)) {
        const id = randomUUID();
        const prior = db.get(
          "SELECT coalesce(sum(value),0) paid FROM awards WHERE scheme=? AND userId=? AND period=? AND cycle=?",
          scheme,
          userId,
          period,
          cycle,
        ).paid;
        const value = c.cumulative ? m.value : m.value - prior;
        if (value <= 0) continue;
        const inserted = db.run(
          "INSERT OR IGNORE INTO awards VALUES(?,?,?,?,?,?,?,?,?)",
          id,
          scheme,
          userId,
          period,
          m.target,
          cycle,
          value,
          c.automatic ? "Claimed" : "Pending",
          Date.now(),
        );
        if (inserted.changes && c.automatic)
          post(userId, value, "Scheme bonus · " + c.name, { award: id, scheme });
      }
    }
  }
}
