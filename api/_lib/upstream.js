// Vercel routes requests to the persistent Adhikar host. No SQLite file is
// created in a function's ephemeral filesystem.
export async function upstream(req, res, path) {
  res.setHeader("Cache-Control", "private, no-store");
  const origin = process.env.ADHIKAR_ORIGIN;
  if (!origin?.startsWith("https://"))
    return res.status(503).json({ message: "Configure ADHIKAR_ORIGIN for the persistent Adhikar server." });
  if (req.method !== "POST" || req.headers["content-type"] !== "application/json")
    return res.status(405).end();
  const response = await fetch(new URL(path, origin), {
    method: "POST",
    headers: { "Content-Type": "application/json", authorization: req.headers.authorization || "" },
    redirect: "error",
    signal: AbortSignal.timeout(50000),
    body: typeof req.body === "string" ? req.body : JSON.stringify(req.body),
  });
  res.setHeader("Content-Type", response.headers.get("content-type") || "application/json");
  res.statusCode = response.status;
  res.end(Buffer.from(await response.arrayBuffer()));
}
