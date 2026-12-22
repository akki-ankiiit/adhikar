import { quotationAPI } from "../server/api.js";
import { dbFile, verify, workspace } from "./_lib/demo.js";

let handler;
export default function (req, res) {
  handler ??= quotationAPI(dbFile(), (req) => {
    const scope = workspace(req);
    return scope ? verify(req.headers.authorization?.slice(7) || "", scope) : null;
  });
  return handler(req, res);
}
