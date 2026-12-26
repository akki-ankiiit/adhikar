// Only Vite uses the development OTP. No development identity is
// accepted by server/start.js or stored in the deployment database.
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { buildDatabase, DEV_OTP } from "../src/data/seed.js";
import { quotationAPI } from "./api.js";
import { rpc } from "./rpc.js";
import { openLoyalty } from "./loyalty.js";
function workspace(req, res) {
  const { origin, host, cookie = "" } = req.headers;
  if (!origin || !["http://" + host, "https://" + host].includes(origin)) return null;
  if (
    ["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname)
  )
    return "local";
  // Public demo credentials must never expose another browser's or localhost's records.
  const existing = cookie.match(/(?:^|;\s*)adhikar_quote_workspace=([a-f0-9-]{36})(?:;|$)/);
  if (existing) return existing[1];
  if (!res) return null;
  const id = randomUUID();
  res.setHeader(
    "Set-Cookie",
    `adhikar_quote_workspace=${id}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=31536000${origin.startsWith("https:") ? "; Secure" : ""}`,
  );
  return id;
}
export function install(server) {
  if (process.env.VITE_USE_REAL_API === "true") return;
  const dir = process.env.QUOTE_DEMO_DIR || join(homedir(), ".adhikar-dev");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  server.middlewares.use(
    "/api/rpc",
    rpc((req, res) => {
      const scope = workspace(req, res);
      return scope && join(dir, `loyalty-${scope}.sqlite`);
    }, true),
  );
  const db = new DatabaseSync(join(dir, "sessions.sqlite"));
  db.exec("CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,account TEXT,expires INTEGER)");
  const users = Object.values(buildDatabase().users);
  const token = (req) => req.headers.authorization?.slice(7) || "";
  server.middlewares.use("/api/quotation-session", async (req, res) => {
    const scope = workspace(req, res);
    if (!scope || req.method !== "POST" || req.headers["content-type"] !== "application/json") {
      res.writeHead(403).end();
      return;
    }
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 2048) {
        res.writeHead(413).end();
        return;
      }
    }
    try {
      const { mobile, code, role } = JSON.parse(body);
      db.prepare("DELETE FROM sessions WHERE token=? OR expires<?").run(token(req), Date.now());
      if (!mobile) {
        res.end();
        return;
      }
      if (!/^\d{10}$/.test(mobile) || String(code) !== DEV_OTP) throw Error();
      const account = users.find((x) => x.mobile === mobile) || { id: `dev-${mobile}`, mobile, role };
      if (account.role !== "contractor") throw Error();
      const key = randomUUID();
      db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(
        key,
        JSON.stringify({ ...account, scope, id: scope === "local" ? account.id : `${scope}:${account.id}` }),
        Date.now() + 86400000 * 30,
      );
      res.setHeader("Cache-Control", "no-store");
      res.end(key);
    } catch {
      res.writeHead(403).end();
    }
  });
  server.middlewares.use(
    "/api/quotations",
    quotationAPI(join(dir, "demo.sqlite"), (req) => {
      const scope = workspace(req);
      if (!scope) return;
      const row = db
        .prepare("SELECT account FROM sessions WHERE token=? AND expires>?")
        .get(token(req), Date.now());
      if (row) {
        const account = JSON.parse(row.account);
        if ((account.scope ?? "local") === scope) return account;
      }
      if (token(req)) {
        const loyalty = openLoyalty(join(dir, `loyalty-${scope}.sqlite`), { demo: true });
        try {
          const user = loyalty.call("auth.me", {}, token(req));
          if (user.role === "contractor")
            return { ...user, id: scope === "local" ? user.id : `${scope}:${user.id}` };
        } catch {
          return null;
        } finally {
          loyalty.close();
        }
      }
    }),
  );
}
