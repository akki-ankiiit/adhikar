import { createServer } from "node:http";
import { quotationAPI } from "./api.js";
const { ADHIKAR_RPC, QUOTE_DB, PORT = 8787 } = process.env;
if (!QUOTE_DB || !ADHIKAR_RPC?.startsWith("https://"))
  throw new Error("Set a private QUOTE_DB path and HTTPS ADHIKAR_RPC endpoint.");
process.umask(0o077);
const handler = quotationAPI(QUOTE_DB, async (req) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;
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
  if (req.url === "/api/quotations") return handler(req, res);
  res.writeHead(404).end();
}).listen(Number(PORT), "127.0.0.1");
