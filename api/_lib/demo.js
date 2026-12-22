// Vercel has no persistent disk or long-lived server, so the hosted demo keeps quotations in the
// function's temporary storage and uses stateless signed session tokens. Demo data can reset.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDatabase, DEV_OTP } from "../../src/data/seed.js";

const SECRET = process.env.QUOTE_SECRET || "adhikar-demo-quotation-secret";
const sign = (body) => createHmac("sha256", SECRET).update(body).digest("base64url");

export const dbFile = () => join(tmpdir(), "adhikar-demo.sqlite");

export function workspace(req, res) {
  const { origin, host, cookie = "" } = req.headers;
  if (!origin || !["http://" + host, "https://" + host].includes(origin)) return null;
  const existing = cookie.match(/(?:^|;\s*)adhikar_quote_workspace=([a-f0-9-]{36})(?:;|$)/);
  if (existing) return existing[1];
  if (!res) return null;
  const id = randomUUID();
  res.setHeader(
    "Set-Cookie",
    `adhikar_quote_workspace=${id}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=31536000; Secure`,
  );
  return id;
}

export function issue(account) {
  const body = Buffer.from(JSON.stringify({ ...account, exp: Date.now() + 86400000 * 30 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verify(token, scope) {
  const [body, mac] = String(token).split(".");
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const account = JSON.parse(Buffer.from(body, "base64url").toString());
  return account.exp > Date.now() && account.scope === scope ? account : null;
}

let users;
export function findAccount({ mobile, code, role }) {
  if (!/^\d{10}$/.test(mobile) || String(code) !== DEV_OTP) throw Error();
  users ??= Object.values(buildDatabase().users);
  const account = users.find((x) => x.mobile === mobile) || { id: `dev-${mobile}`, mobile, role };
  if (account.role !== "contractor") throw Error();
  return account;
}
