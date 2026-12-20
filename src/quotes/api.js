import { session, MOCK, quotationToken } from "../api/client.js";
export async function request(action, payload = {}) {
  const appToken = session.token;
  const token = await quotationToken();
  if (!token) throw new Error("Sign out and sign back in to connect Quotation Maker.");
  const send = (bearer) => fetch("/api/quotations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${bearer}` },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({ action, ...payload }),
  });
  let response = await send(token);
  if (MOCK && response.status === 403 && appToken === session.token) {
    const fresh = await quotationToken(token);
    if (fresh && fresh !== token && appToken === session.token) response = await send(fresh);
  }
  const type = response.headers.get("content-type") || "";
  if (response.ok && type.includes("application/pdf")) return response.blob();
  if (!type.includes("application/json")) throw new Error("Quotation service unavailable. Reconnect and retry.");
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}
