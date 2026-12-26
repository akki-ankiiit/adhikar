import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomInt,
  randomUUID,
} from "node:crypto";
import { z } from "zod";
import { buildDatabase, PRODUCTS, QR_CODES } from "../src/data/seed.js";
import { handlers, ApiError } from "../src/api/server.js";
import {
  check,
  recordTargets,
  distribute,
  campaigns,
  members,
  eligible,
  progress,
  validate,
} from "./campaigns.js";
import { report } from "./reports.js";
import { payouts } from "./payouts.js";
import { couponCode } from "../src/lib/coupon.js";

const hash = (s) => createHash("sha256").update(s).digest("hex");
const mobile = z.string().regex(/^[6-9]\d{9}$/);
const key = z.string().min(8).max(128);
export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative(),
  city: z.string().max(100).optional(),
  area: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
});
const can = (role, ...roles) =>
  check(role === "Super Admin" || roles.includes(role), "Permission denied.", "forbidden");
const product = (id) => PRODUCTS.find((p) => p.id === id);
function saveState(db, state, sync = true) {
  const { ledger, sessions, ...rest } = state;
  db.run("INSERT OR REPLACE INTO partner_state VALUES(1,?)", JSON.stringify(rest));
  if (!sync) return;
  for (const u of Object.values(state.users)) {
    const boss = state.masons.find((m) => m.id === u.id)?.contractorId;
    db.run(
      `INSERT INTO accounts VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,city=excluded.city,contractor=excluded.contractor`,
      u.id,
      u.mobile,
      u.name,
      u.role,
      u.city,
      null,
      boss || null,
    );
  }
}
function append(db, t) {
  const prior =
    db.get("SELECT balance FROM transactions WHERE userId=? ORDER BY rowid DESC LIMIT 1", t.userId)
      ?.balance || 0;
  check(prior + t.points >= 0, "Insufficient points.");
  db.run(
    "INSERT INTO transactions VALUES(?,?,?,?,?,?,?,?,?,?)",
    t.id,
    t.userId,
    t.points,
    prior,
    prior + t.points,
    Date.parse(t.date),
    t.scan || null,
    t.award || null,
    t.operator || null,
    JSON.stringify(t),
  );
  return { transactionId: t.id, reference: t.reference, balance: prior + t.points, points: t.points };
}
function initialize(db, demo, admin) {
  const existing = db.get("SELECT body FROM partner_state");
  if (existing) {
    const saved = JSON.parse(existing.body);
    check(
      (saved.environment ?? (saved.users["u-mason"] ? "development" : "production")) ===
        (demo ? "development" : "production"),
      "Development and production databases must be separate.",
    );
    return;
  }
  const state = buildDatabase();
  if (!demo) {
    for (const k of Object.keys(state))
      if (typeof state[k] === "object") state[k] = Array.isArray(state[k]) ? [] : {};
  } else
    for (const m of state.masons)
      state.users[m.id] ??= {
        ...m,
        role: "mason",
        memberSince: m.linkedSince?.slice(0, 10),
        prefs: {},
        language: "en",
      };
  state.environment = demo ? "development" : "production";
  saveState(db, state);
  db.run("INSERT INTO operators VALUES(?,?)", mobile.parse(admin), "Super Admin");
  if (!demo) return;
  for (const t of state.ledger) append(db, t);
  const now = Date.now();
  for (const [code, c] of Object.entries(QR_CODES))
    db.run(
      "INSERT INTO coupons VALUES(?,?,?,?,?,?,?,?,1)",
      code,
      hash(code),
      c.product,
      "DEV",
      c.points,
      0,
      now,
      c.expired ? now - 1 : null,
    );
  // Isolated development fixtures only. Historical city labels have no GPS fix.
  const people = state.masons.slice(0, 10),
    catalog = Object.values(QR_CODES).slice(0, 6);
  let n = 0;
  for (let d = 59; d >= 0; d--) {
    const volume = Math.round(68 + (60 - d) * 1.25 + 24 * Math.sin(d * 1.5) + 16 * Math.cos(d * 2.4));
    const remaining = Math.round(55 + 13 * Math.sin(d * 2.1) + 7 * Math.cos(d * 1.7) - d * 0.35);
    for (let i = 0; i < volume + remaining; i++) {
      const id = `ADH-${100000 + n++}`,
        u = people[(n * 7) % 10],
        p = catalog[(n * 17) % 100 < 26 ? 0 : (n % 5) + 1];
      const at =
        now - d * 86400000 - (volume - i) * Math.min(300000, ((now + 19800000) % 86400000) / (volume + 1));
      const time = Math.floor(at);
      db.run(
        "INSERT INTO coupons VALUES(?,?,?,?,?,?,?,NULL,1)",
        id,
        hash(randomUUID()),
        p.product,
        `BT-${800 + d}`,
        p.points,
        1,
        Math.min(time, now) - 3600000,
      );
      if (i >= volume) continue;
      const flagged = n % 113 === 0;
      db.run(
        "INSERT INTO scans VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        id,
        id,
        hash(id),
        u.id,
        u.contractorId,
        time,
        flagged ? "Flagged" : "Successful",
        flagged ? "High frequency" : null,
        JSON.stringify({ city: u.city }),
        flagged ? "Pending" : null,
        id,
      );
      if (!flagged)
        append(db, {
          id,
          userId: u.id,
          kind: "earn",
          points: p.points,
          status: "completed",
          title: product(p.product).name + " scanned",
          date: new Date(time).toISOString(),
          scan: id,
        });
    }
  }
}
function credit(db, state, s, post) {
  const p = product(s.product);
  const result = post(s.userId, s.points, p.name + " scanned", { scan: s.id, product: p.id });
  if (s.contractorId) {
    state.masonActivity.push({
      id: s.id,
      masonId: s.userId,
      contractorId: s.contractorId,
      kind: "earn",
      points: s.points,
      date: new Date(s.at).toISOString(),
      note: "Product scan",
    });
    saveState(db, state, false);
  }
  distribute(db, s.id, post);
  return { ...result, product: { id: p.id, name: p.fullName, image: p.image } };
}
function scan(db, state, u, p, post) {
  check(u.role === "mason", "Only masons can redeem coupons.", "forbidden");
  const request = key.parse(p.idempotencyKey),
    fingerprint = hash(couponCode(z.string().trim().min(1).max(256).parse(p.code)));
  const prev = db.get("SELECT * FROM scans WHERE userId=? AND request=?", u.id, request);
  if (prev) {
    check(prev.fingerprint === fingerprint, "Request already used.");
    const t = db.get("SELECT * FROM transactions WHERE scan=?", prev.id);
    if (t) {
      const body = JSON.parse(t.body);
      return {
        points: t.points,
        transactionId: t.id,
        reference: body.reference,
        balance: t.balance,
        product: product(body.product),
      };
    }
    return scanError(prev.status, prev.reason);
  }
  const at = Date.now(),
    id = randomUUID(),
    c = db.get("SELECT * FROM coupons WHERE digest=?", fingerprint);
  const location = p.location ? locationSchema.parse(p.location) : null;
  const prior = db.get(
    "SELECT userId FROM scans WHERE coupon=? AND status IN ('Successful','Flagged')",
    c?.id || null,
  );
  const recent = db.all("SELECT * FROM scans WHERE userId=? AND at>? ORDER BY at DESC", u.id, at - 600000);
  check(recent.length < 100, "Too many scans. Try again later.");
  const last = recent.find((r) => JSON.parse(r.location)?.lat != null),
    fix = JSON.parse(last?.location || null);
  let status = "Successful",
    reason = null;
  if (prior) {
    status = "Duplicate";
    reason = prior.userId === u.id ? "Already scanned" : "Multiple accounts";
  } else if (!c || !c.active || (c.expiry && c.expiry <= at)) {
    status = "Rejected";
    reason = c ? "Inactive or expired" : "Invalid coupon";
  } else if (recent.filter((r) => at - r.at < 60000).length >= 10) reason = "High frequency";
  else if (
    location &&
    fix &&
    Math.hypot(location.lat - fix.lat, (location.lng - fix.lng) * Math.cos((location.lat * Math.PI) / 180)) *
      111 >
      100
  )
    reason = "Location change";
  if (recent.filter((r) => ["Duplicate", "Rejected"].includes(r.status)).length >= 4)
    reason = [reason, "Repeated failures"].filter(Boolean).join(" · ");
  if (reason && status === "Successful") status = "Flagged";
  const contractorId = db.get("SELECT contractor FROM accounts WHERE id=?", u.id).contractor;
  db.run(
    "INSERT INTO scans VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    id,
    c?.id || null,
    fingerprint,
    u.id,
    contractorId,
    at,
    status,
    reason,
    location ? JSON.stringify(location) : null,
    reason ? "Pending" : null,
    request,
  );
  if (["Flagged", "Successful"].includes(status)) {
    const meta = JSON.parse(
      db.get("SELECT metadata FROM targeting WHERE userId=?", contractorId)?.metadata || null,
    );
    recordTargets(db, { id, userId: u.id, contractorId, architectId: meta?.architectId, at }, c);
  }
  return status === "Successful"
    ? credit(db, state, { ...c, id, userId: u.id, contractorId, at }, post)
    : scanError(status, reason);
}
function scanError(status, reason) {
  return {
    error: new ApiError(
      status === "Duplicate"
        ? "qr_used"
        : status === "Flagged"
          ? "review"
          : reason?.startsWith("Inactive")
            ? "qr_expired"
            : "qr_invalid",
      status === "Flagged" ? "Scan pending operator review." : reason || status,
    ),
  };
}

function promotions(db, u, p) {
  const person = members(db).find((x) => x.id === u.id);
  const live = campaigns(db).filter((c) => c.status === "Active" && eligible(c, person));
  const schemes = live.filter((c) => c.kind === "scheme").map((c) => ({ ...c, ...progress(db, c, u.id) }));
  const banners = live
    .filter((b) => b.kind === "banner" && (!b.scheme || schemes.some((c) => c.id === b.scheme)))
    .sort((a, b) => a.priority - b.priority);
  if (p.event) {
    check(banners.some((b) => b.id === p.banner) && ["impression", "click", "view"].includes(p.event));
    db.run(
      "INSERT INTO engagement(banner,userId,event,at) VALUES(?,?,?,?)",
      p.banner,
      u.id,
      p.event,
      Date.now(),
    );
    return { ok: true };
  }
  return [...schemes, ...banners].map(({ users, groups, cities, states, ...safe }) => safe);
}

const alphabet = "123456789ABCDEFGHIJKLMNPQRSTUVWXYZ";
function randomCode() {
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

// A tab keeps the random print key. A retry can retrieve the same output for
// 24 hours; the database alone cannot reconstruct the printable codes.
function printRun(db, operator, secret, config) {
  const key = Buffer.from(
    z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .parse(secret),
    "hex",
  );
  const request = hash(key),
    since = Date.now() - 86400000;
  db.run("UPDATE coupon_print_runs SET output=NULL WHERE output IS NOT NULL AND created<?", since);
  const prior = db.get("SELECT * FROM coupon_print_runs WHERE request=?", request);
  if (prior) {
    check(
      prior.operator === operator && prior.config === config,
      "The print request does not match the original batch.",
    );
    check(prior.output, "This print session has expired. Check inventory before creating another batch.");
    const data = Buffer.from(prior.output);
    const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    cipher.setAuthTag(data.subarray(12, 28));
    return {
      codes: JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString()),
    };
  }
  return {
    save(codes) {
      const iv = randomBytes(12),
        cipher = createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([cipher.update(JSON.stringify(codes)), cipher.final()]);
      db.run(
        "INSERT INTO coupon_print_runs VALUES(?,?,?,?,?)",
        request,
        operator,
        config,
        Date.now(),
        Buffer.concat([iv, cipher.getAuthTag(), encrypted]),
      );
    },
  };
}

function control(db, state, operator, role, action, p, post) {
  can(role, "Campaign Manager", "Operations Executive", "Finance and Rewards Manager", "Viewer");
  if (action === "report") return report(db, state, role, operator, p);
  if (action === "media") {
    const row = db.get("SELECT bytes FROM media WHERE id=?", p.id);
    check(row);
    return row;
  }
  if (action === "estimate") return members(db).filter((u) => eligible(p, u)).length;
  const audit = (entity, details = {}) =>
    db.run(
      "INSERT INTO audit(at,operator,action,entity,details) VALUES(?,?,?,?,?)",
      Date.now(),
      operator,
      action,
      entity,
      JSON.stringify(details),
    );
  const id = p.id || randomUUID();
  if (action === "issue") {
    can(role, "Operations Executive");
    check(product(p.product));
    const config = z
      .object({
        product: z.string(),
        batch: z.string().max(80),
        points: z.number().int().min(1).max(1000000),
        bags: z.number().int().min(0).max(1000000),
        count: z.number().int().min(1).max(1000),
        expiry: z.number().int().nullable(),
      })
      .parse(p);
    const { batch, points, bags, count, expiry } = config;
    const run = p.printKey !== undefined ? printRun(db, operator, p.printKey, JSON.stringify(config)) : null;
    if (run?.codes) return run.codes;
    check(expiry === null || expiry > Date.now(), "Choose a future expiry.");
    const codes = Array.from({ length: count }, () => {
      const coupon = "ADH-" + randomBytes(8).toString("hex").toUpperCase();
      let code;
      do {
        code = randomCode();
      } while (
        !db.run(
          "INSERT INTO coupons VALUES(?,?,?,?,?,?,?,?,1) ON CONFLICT(digest) DO NOTHING",
          coupon,
          hash(code),
          p.product,
          batch,
          points,
          bags,
          Date.now(),
          expiry,
        ).changes
      );
      return { coupon, code };
    });
    run?.save(codes);
    audit(batch, { ...config, ids: codes.map((c) => c.coupon) });
    return codes;
  } else if (action === "deactivate") {
    can(role, "Operations Executive");
    check(db.run("UPDATE coupons SET active=0 WHERE id=? AND active=1", id).changes);
  } else if (action === "review") {
    can(role, "Operations Executive");
    const s = db.get("SELECT * FROM monitoring WHERE id=? AND review='Pending'", id);
    check(s, "Already reviewed.");
    const approve = z.boolean().parse(p.approve);
    db.run(
      "UPDATE scans SET review=?,status=? WHERE id=?",
      approve ? "Approved" : "Rejected",
      s.status === "Flagged" ? (approve ? "Successful" : "Rejected") : s.status,
      id,
    );
    if (approve && s.status === "Flagged")
      credit(db, state, s, (userId, points, title, extra) =>
        post(userId, points, title, { ...extra, operator }),
      );
  } else if (action === "adjust") {
    can(role, "Finance and Rewards Manager");
    const amount = z.number().int().min(-1000000).max(1000000).parse(p.points);
    check(amount && state.users[p.userId] && p.reason?.trim());
    post(
      p.userId,
      amount,
      z.enum(["Manual adjustment", "Refund", "Reversal", "Cancellation"]).parse(p.type) + " · " + p.reason,
      { id: key.parse(p.id), operator },
    );
  } else if (action === "approve") {
    can(role, "Finance and Rewards Manager");
    const a = db.get("SELECT * FROM awards WHERE id=? AND status='Pending'", id);
    check(a, "Already processed.");
    const c = campaigns(db).find((x) => x.id === a.scheme);
    if (c.type === "Bonus points")
      post(a.userId, a.value, "Scheme bonus · " + c.name, { scheme: c.id, award: id, operator });
    db.run("UPDATE awards SET status='Claimed' WHERE id=?", id);
  } else if (action === "operator") {
    can(role);
    check(mobile.parse(p.mobile) !== operator, "You cannot change your own access.");
    if (p.role === "Remove") db.run("DELETE FROM operators WHERE mobile=?", p.mobile);
    else
      db.run(
        "INSERT OR REPLACE INTO operators VALUES(?,?)",
        p.mobile,
        z
          .enum([
            "Super Admin",
            "Campaign Manager",
            "Operations Executive",
            "Finance and Rewards Manager",
            "Viewer",
          ])
          .parse(p.role),
      );
  } else if (action === "metadata") {
    can(role, "Operations Executive");
    const info = z
      .object({
        state: z.string(),
        business: z.string(),
        projects: z.string(),
        groups: z.array(z.string()),
        architectId: z.string(),
        profession: z.enum(["", "engineer"]),
      })
      .parse(p);
    check(
      !info.architectId ||
        (state.users[info.architectId]?.role === "architect" && state.users[id]?.role === "contractor"),
    );
    check(!info.profession || state.users[id]?.role === "architect");
    db.run("INSERT OR REPLACE INTO targeting VALUES(?,?)", id, JSON.stringify(info));
  } else if (action === "reorder") {
    can(role, "Campaign Manager");
    const banners = campaigns(db).filter((c) => c.kind === "banner");
    const moving = banners.find((c) => c.id === id);
    const order = banners.filter((c) => c.id !== id).sort((a, b) => a.priority - b.priority);
    const i = order.findIndex((c) => c.id === p.target);
    check(moving && i >= 0);
    order.splice(i, 0, moving);
    order.forEach((b, index) =>
      db.run(
        "UPDATE campaigns SET config=json_set(config,'$.priority',?),version=version+1 WHERE id=?",
        index + 1,
        b.id,
      ),
    );
    audit(id, { order: order.map((b) => b.id) });
    return { id };
  } else {
    can(role, "Campaign Manager");
    if (action === "upload") {
      const media = randomUUID();
      db.run("INSERT INTO media VALUES(?,?)", media, p.bytes);
      audit(media);
      return { id: media };
    }
    check(action === "campaign");
    const old = db.get("SELECT * FROM campaigns WHERE id=?", id);
    check(!old || old.version === p.version, "This record changed. Reopen and try again.");
    const kind = z.enum(["scheme", "banner"]).parse(p.kind),
      status = z.enum(["Draft", "Published", "Paused", "Completed", "Archived"]).parse(p.status);
    check(
      !old ||
        (old.kind === kind && old.status !== "Archived" && !(old.status !== "Draft" && status === "Draft")),
    );
    const config =
      old && kind === "scheme" && old.status !== "Draft" ? JSON.parse(old.config) : validate(kind, p, db);
    check(status !== "Published" || config.end > Date.now(), "The end date has passed.");
    db.run(
      `INSERT INTO campaigns VALUES(?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET config=excluded.config,status=excluded.status,version=version+1`,
      id,
      kind,
      status,
      JSON.stringify(config),
    );
    audit(id, { old, config, status });
    if (kind === "scheme" && p.ad) {
      const { name, start, end, roles, users, groups, cities, states } = config;
      control(
        db,
        state,
        operator,
        role,
        "campaign",
        {
          ...p.ad,
          id: randomUUID(),
          kind: "banner",
          action: "Scheme",
          scheme: id,
          status,
          name,
          start,
          end,
          roles,
          users,
          groups,
          cities,
          states,
        },
        post,
      );
    }
    return { id };
  }
  audit(id, p);
  return { id };
}

export function openLoyalty(file, { demo = false, admin = process.env.ADHIKAR_ADMIN } = {}) {
  const sql = new DatabaseSync(file);
  sql.exec(readFileSync(new URL("./002-loyalty.sql", import.meta.url), "utf8"));
  const db = Object.fromEntries(
    ["get", "run", "all"].map((k) => [k, (q, ...args) => sql.prepare(q)[k](...args)]),
  );
  function atomic(fn) {
    sql.exec("BEGIN IMMEDIATE");
    let result;
    try {
      result = fn();
      sql.exec("COMMIT");
    } catch (e) {
      sql.exec("ROLLBACK");
      throw e;
    }
    if (result?.error instanceof ApiError) throw result.error;
    return result;
  }
  atomic(() => initialize(db, demo, demo ? "9999999999" : admin));
  function call(method, p = {}, token, verified) {
    return atomic(() => {
      const state = JSON.parse(db.get("SELECT body FROM partner_state").body);
      const session = token
        ? db.get(
            "SELECT userId,created AS createdAt FROM loyalty_sessions WHERE digest=? AND created>?",
            hash(token),
            Date.now() - 86400000,
          )
        : null;
      state.sessions = session ? { [token]: session } : {};
      const u = session ? state.users[session.userId] : null;
      const adminCall = method.startsWith("control.");
      const post = (userId, points, title, extra) =>
        append(db, {
          userId,
          points,
          title,
          id: randomUUID(),
          kind: points < 0 ? "redeem" : "earn",
          date: new Date().toISOString(),
          status: "completed",
          reference: randomUUID(),
          live: true,
          ...extra,
        });
      if (adminCall) {
        const operator = demo && !token ? "9999999999" : u?.mobile;
        check(operator, "Sign in to continue.", "unauthenticated");
        const role = db.get("SELECT permission FROM operators WHERE mobile=?", operator)?.permission;
        if (method.startsWith("control.payout") || (method === "control.report" && p.view === "payouts")) {
          can(role, "Finance and Rewards Manager");
          const cash = payouts(db, state, post);
          if (method === "control.report")
            return { ...report(db, state, role, operator, p), ...cash.report() };
          const result = cash.manage(method.slice(8), p, operator, verified);
          saveState(db, state, false);
          return result;
        }
        return control(db, state, operator, role, method.slice(8), p, post);
      }
      if (!["auth.requestOtp", "auth.verifyOtp"].includes(method))
        check(u, "Sign in again.", "unauthenticated");
      if (method === "qr.redeem") return scan(db, state, u, p, post);
      if (method === "campaigns") return promotions(db, u, p);
      if (method === "image") {
        check(
          promotions(db, u, {}).some(
            (b) => b.kind === "banner" && [b.image, b.desktop, b.logo].includes(p.id),
          ),
        );
        return db.get("SELECT bytes FROM media WHERE id=?", p.id);
      }
      check(
        Object.hasOwn(handlers, method) &&
          (!method.startsWith("dev.") || (demo && ["dev.qrCodes", "dev.teamCodes"].includes(method))),
        "Unavailable.",
        "forbidden",
      );
      if (method === "auth.requestOtp" || method === "auth.verifyOtp") mobile.parse(p.mobile);
      if (method === "auth.verifyOtp")
        z.string()
          .regex(/^\d{6}$/)
          .parse(p.code);
      if (method === "profile.update")
        p = z
          .object({
            name: z.string().trim().min(1).max(60),
            city: z.string().max(100),
            photo: z
              .string()
              .max(1500000)
              .regex(/^(?:[\w-]+|data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/)
              .nullable(),
            language: z.enum(["en", "hi"]),
            appearance: z.enum(["light", "dark", "system"]),
            prefs: z.record(z.string(), z.boolean()),
          })
          .partial()
          .parse(p);
      if (method === "payment.remove")
        check(
          !state.redemptions.some(
            (r) => r.userId === u.id && r.methodId === p.id && ["pending", "processing"].includes(r.status),
          ),
          "This account has an open redemption.",
        );
      if (!demo) {
        check(!method.startsWith("leads."), "Provider not configured.");
        if (/^payment\.(add|verify)/.test(method))
          check(verified?.verified === true, "Account not verified.");
      }
      if (method === "redemption.create") {
        const result = payouts(db, state, post).create(u, p);
        saveState(db, state, false);
        return result;
      }
      state.ledger =
        u && /^(wallet|rewards|redemption|claims)\./.test(method)
          ? db.all("SELECT body FROM transactions WHERE userId=?", u.id).map((t) => JSON.parse(t.body))
          : [];
      const before = state.ledger.length;
      if (u?.role === "contractor" && ["team.leaderboard", "team.summary", "team.mason"].includes(method)) {
        state.masonActivity = state.masonActivity.filter((a) => !a.contractorId || a.contractorId === u.id);
      }
      let result;
      try {
        result = handlers[method](state, p, token);
        if (!demo && method === "payment.verifyUpi") result.name = verified.name;
        if (!demo && method === "payment.addUpi") {
          const pm = state.paymentMethods.find(
            (m) => m.id === result.id && m.userId === u.id && m.upi === String(p.upi).trim().toLowerCase(),
          );
          check(pm);
          pm.holder = result.holder = verified.name;
        }
      } catch (e) {
        if (!["too_many_attempts", "otp_incorrect"].includes(e.code)) throw e;
        result = { error: e };
      }
      if (method === "auth.requestOtp" && !demo) {
        delete result.devCode;
        state.otp[p.mobile].code = randomInt(100000, 1000000).toString();
        result.sms = state.otp[p.mobile].code;
      }
      if (!demo && method === "wallet.summary") result.expiring = null;
      for (const t of state.ledger.slice(before)) append(db, t);
      if (
        !/^(auth\.me|wallet\.|catalog\.|rewards\.(list|get)|claims\.|team\.(lookup|overview|summary|leaderboard|mason|history|invites|requests)|contractor\.|notifications\.list|invites\.(get|list)|join\.get|payment\.list|dev\.)/.test(
          method,
        )
      ) {
        saveState(db, state, /^(auth\.(verifyOtp|setRole)|profile\.|team\.|invites\.)/.test(method));
      }
      if (method === "auth.verifyOtp" && result.token) {
        db.run("DELETE FROM loyalty_sessions WHERE created<=?", Date.now() - 86400000);
        db.run("INSERT INTO loyalty_sessions VALUES(?,?,?)", hash(result.token), result.user.id, Date.now());
      }
      if (method === "auth.logout") db.run("DELETE FROM loyalty_sessions WHERE digest=?", hash(token));
      return result;
    });
  }
  // Provider callbacks are internal only, never exposed through call().
  function transfer(id, status) {
    return atomic(() => {
      const state = JSON.parse(db.get("SELECT body FROM partner_state").body);
      const cash = payouts(db, state, (userId, points, title, extra) =>
        append(db, {
          id: randomUUID(),
          userId,
          points,
          title,
          date: new Date().toISOString(),
          status: "completed",
          ...extra,
        }),
      );
      if (!status) return cash.job(id);
      const result = cash.settle(id, status);
      saveState(db, state, false);
      return result;
    });
  }
  return { call, transfer, close: () => sql.close() };
}
