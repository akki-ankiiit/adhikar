import { store } from "./store.js";
import { render } from "./render.js";
import { ZodError } from "zod";
export function quotationAPI(file, authenticate) {
  const db = store(file);
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    const fail = (code, message) => {
      res.statusCode = code;
      res.end(JSON.stringify({ message }));
    };
    try {
      if (req.method !== "POST" || req.headers["content-type"] !== "application/json")
        return fail(400, "Expected JSON POST.");
      const user = await authenticate(req);
      if (user?.role !== "contractor" || !user.id) return fail(403, "Sign in with a contractor account.");
      let length = 0;
      const chunks = [];
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 8 * 1024 * 1024) return fail(413, "Quotation too large. Reduce image or text size.");
        chunks.push(chunk);
      }
      const { action, ...payload } = JSON.parse(Buffer.concat(chunks).toString());
      const result = await db.run(user, action, payload, render);
      if (result instanceof Uint8Array) {
        res.setHeader("Content-Type", "application/pdf");
        res.end(result);
      } else res.end(JSON.stringify(result));
    } catch (e) {
      if (e instanceof ZodError) return fail(400, `${e.issues[0].path.join(" · ")}: ${e.issues[0].message}`);
      if (e.code || e.message.length > 250 || e instanceof TypeError)
        return fail(500, "Could not complete request. Check your connection and try again.");
      fail(e.message.startsWith("Another save") ? 409 : 400, e.message);
    }
  };
}
