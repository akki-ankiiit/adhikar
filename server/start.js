import { createServer } from "node:http";
import { quotationAPI } from "./api.js";
import { rpc } from "./rpc.js";
import { openLoyalty } from "./loyalty.js";
const {
  ADHIKAR_RPC,
  ADHIKAR_HOST = "127.0.0.1",
  ADHIKAR_DB,
  ADHIKAR_SMS_URL,
  ADHIKAR_PROVIDER_TOKEN,
  QUOTE_DB,
  PORT = 8787,
} = process.env;
if (!QUOTE_DB || (!ADHIKAR_DB && !ADHIKAR_RPC?.startsWith("https://")))
  throw new Error("Set a private QUOTE_DB path and ADHIKAR_DB or HTTPS ADHIKAR_RPC endpoint.");
if (ADHIKAR_DB && (!ADHIKAR_SMS_URL?.startsWith("https://") || !ADHIKAR_PROVIDER_TOKEN))
  throw new Error("Configure ADHIKAR_SMS_URL and ADHIKAR_PROVIDER_TOKEN before starting loyalty.");
process.umask(0o077);
const store = ADHIKAR_DB && openLoyalty(ADHIKAR_DB);
const loyalty = store && rpc(() => ADHIKAR_DB, false, store);
const handler = quotationAPI(QUOTE_DB, async (req) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;
  if (store) {
    try {
      return store.call("auth.me", {}, authorization.slice(7));
    } catch {
      return null;
    }
  }
  const r = await fetch(ADHIKAR_RPC, {
    method: "POST",
    headers: { authorization, "content-type": "application/json" },
    body: JSON.stringify({ method: "auth.me" }),
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!r.ok) return null;
  const user = await r.json();
  return typeof user?.id === "string" ? user : null;
});
createServer((req, res) => {
  if (req.url === "/healthz" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    return res.end('{"status":"ok"}');
  }
  if (req.url === "/api/rpc" && loyalty) return loyalty(req, res);
  if (req.url === "/api/quotations") return handler(req, res);
  res.writeHead(404).end();
}).listen(Number(PORT), ADHIKAR_HOST);
