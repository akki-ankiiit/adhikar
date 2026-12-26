// Vercel routes requests to the persistent Adhikar host. No SQLite file is
// created in a function's ephemeral filesystem.
export async function upstream(req, res, path) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") return res.status(405).json({ message: "Expected POST." });
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json")
    return res.status(415).json({ message: "Expected JSON." });

  const unavailable = (status, reason) => {
    console.error("Adhikar proxy:", path, reason);
    return res.status(status).json({
      code: "unavailable",
      message: "Adhikar is temporarily unavailable. Please try again later.",
    });
  };
  const origin = URL.parse(process.env.ADHIKAR_ORIGIN?.trim() || "");
  if (!origin || origin.protocol !== "https:" || origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash)
    return unavailable(503, "Set ADHIKAR_ORIGIN to the HTTPS origin of the persistent API server.");
  // A frontend alias can route back to this function even with a different hostname.
  if (origin.host === req.headers.host?.toLowerCase() || req.headers["x-adhikar-proxy"])
    return unavailable(503, "ADHIKAR_ORIGIN points back to the frontend.");

  const signal = AbortSignal.timeout(50000);
  try {
    const response = await fetch(new URL(path, origin), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: req.headers.authorization || "",
        "x-adhikar-proxy": "1",
      },
      redirect: "error",
      signal,
      body: typeof req.body === "string" ? req.body : JSON.stringify(req.body),
    });
    const type = response.headers.get("content-type")?.split(";")[0].trim();
    if (type !== "application/json" && !(path === "/api/quotations" && type === "application/pdf" && response.ok)) {
      await response.body?.cancel();
      return unavailable(502, `Unexpected API response (${response.status}). Check ADHIKAR_ORIGIN.`);
    }
    const body = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", type);
    res.statusCode = response.status;
    res.end(body);
  } catch {
    return signal.aborted ? unavailable(504, "API timeout.") : unavailable(502, "API connection failed.");
  }
}
