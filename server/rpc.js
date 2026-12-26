import sharp from "sharp";
import { ApiError } from "../src/api/server.js";
import { openLoyalty, locationSchema } from "./loyalty.js";

async function provider(url, body) {
  if (!url?.startsWith("https://")) throw Error("Missing provider");
  const r = await fetch(url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + process.env.ADHIKAR_PROVIDER_TOKEN,
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error("Provider unavailable");
  return r;
}
export function rpc(resolve, demo = false, sharedStore) {
  const stores = new Map();
  return async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Type", "application/json");
    const send = (code, data) => res.writeHead(code).end(JSON.stringify(data));
    if (req.method !== "POST" || req.headers["content-type"] !== "application/json")
      return send(403, { message: "Use JSON POST." });
    try {
      const file = resolve(req, res);
      if (!file) return send(403, { message: "Invalid origin." });
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4000000) return send(413, { message: "File is too large." });
      }
      const { method, payload: p = {} } = JSON.parse(body);
      if (
        typeof method !== "string" ||
        !p ||
        typeof p !== "object" ||
        (body.length > 200000 && method !== "control.upload" && method !== "profile.update")
      )
        return send(400, { message: "Invalid request." });
      const token = req.headers.authorization?.match(/^Bearer ([\w-]+)$/)?.[1];
      if (!stores.has(file)) {
        if (stores.size >= 16) {
          const first = stores.keys().next().value;
          stores.get(first).close();
          stores.delete(first);
        }
        stores.set(file, sharedStore || openLoyalty(file, { demo }));
      }
      const store = stores.get(file);
      if (method === "control.upload") {
        const { role } = store.call("control.report", { view: "settings" }, token);
        if (!["Super Admin", "Campaign Manager"].includes(role))
          return send(403, { message: "Permission denied." });
        const src = sharp(Buffer.from(p.data, "base64"), { limitInputPixels: 16000000 });
        if (!["jpeg", "png", "webp"].includes((await src.metadata()).format))
          throw new ApiError("image", "Use JPEG, PNG or WebP.");
        p.bytes = await src
          .rotate()
          .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
          .webp()
          .toBuffer();
      }
      if (method === "qr.redeem" && p.location) {
        const { lat, lng, accuracy } = locationSchema.parse(p.location);
        p.location = { lat, lng, accuracy };
        if (process.env.ADHIKAR_GEOCODE_URL) {
          store.call("auth.me", {}, token);
          try {
            const { city, state, area } = await (
              await provider(process.env.ADHIKAR_GEOCODE_URL, { lat, lng })
            ).json();
            p.location = locationSchema.parse({ lat, lng, accuracy, city, state, area });
          } catch {
            /* A failed lookup must not block redemption. */
          }
        }
      }
      let verified;
      const gateway = async (action, fields) => {
        if (!process.env.ADHIKAR_PAYOUT_URL || !process.env.ADHIKAR_PROVIDER_TOKEN)
          throw new ApiError("unavailable", "Payout provider not configured.");
        return (await provider(process.env.ADHIKAR_PAYOUT_URL, { action, ...fields })).json();
      };
      if (!demo && method === "control.payoutFund") {
        store.call("control.report", { view: "payouts" }, token);
        verified = await gateway("deposit", { reference: p.reference });
        if (
          verified?.status !== "settled" ||
          verified.currency !== "INR" ||
          verified.reference !== p.reference
        )
          throw new ApiError("unconfirmed", "Deposit not confirmed.");
      }
      if (!demo && /^payment\.(add|verify)/.test(method)) {
        const { role } = store.call("auth.me", {}, token);
        if (role !== "mason") throw new ApiError("forbidden", "Permission denied.");
        const bank = method === "payment.addBank";
        const fields = bank
          ? { account: String(p.account).replace(/\s/g, ""), ifsc: String(p.ifsc).toUpperCase() }
          : { upi: String(p.upi).trim().toLowerCase() };
        verified = await gateway("verify", fields);
        if (verified?.verified !== true || typeof verified.name !== "string" || !verified.name.trim())
          throw new ApiError("unverified", "Could not verify this account.");
        if (bank) p.holder = verified.name;
      }
      const result = store.call(method, p, token, verified);
      if (
        !demo &&
        ["redemption.create", "control.payoutAccept", "control.payoutSync"].includes(method) &&
        result.status === "processing"
      ) {
        // Commit the reservation before network I/O. Retries use the same provider transfer ID.
        const job = store.transfer(result.id);
        if (job) {
          const reply = await gateway("transfer", job).catch(() => null);
          if (reply?.id === job.id && ["completed", "failed"].includes(reply.status)) {
            result.status = store.transfer(job.id, reply.status);
            if (method === "redemption.create" && result.status === "failed") result.balance += result.points;
          }
        }
      }
      if (method === "auth.requestOtp" && result.sms) {
        await provider(process.env.ADHIKAR_SMS_URL, { mobile: p.mobile, code: result.sms });
        delete result.sms;
      }
      if (method === "image" || method === "control.media")
        return send(200, { src: "data:image/webp;base64," + Buffer.from(result.bytes).toString("base64") });
      send(200, result ?? {});
    } catch (e) {
      if (e instanceof ApiError)
        return send(e.code === "unauthenticated" ? 401 : e.code === "forbidden" ? 403 : 400, {
          code: e.code,
          message: e.message,
          wait: e.wait,
        });
      if (e.name === "ZodError" || e instanceof SyntaxError)
        return send(400, { message: e.issues?.[0]?.path.join(".") + " · Check the entered value." });
      console.error("RPC error", e.name, e.code);
      send(500, { message: "Unable to process request. Check the service and try again." });
    }
  };
}
