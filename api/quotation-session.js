import { findAccount, issue, workspace } from "./_lib/demo.js";

export default async function handler(req, res) {
  if(process.env.ADHIKAR_ORIGIN)return res.status(404).end();
  const scope = workspace(req, res);
  if (!scope || req.method !== "POST" || req.headers["content-type"] !== "application/json") {
    res.statusCode = 403;
    return res.end();
  }
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2048) {
      res.statusCode = 413;
      return res.end();
    }
  }
  try {
    const { mobile, code, role } = JSON.parse(body);
    if (!mobile) return res.end();
    const account = findAccount({ mobile, code, role });
    res.setHeader("Cache-Control", "no-store");
    res.end(issue({ ...account, scope, id: `${scope}:${account.id}` }));
  } catch {
    res.statusCode = 403;
    res.end();
  }
}
