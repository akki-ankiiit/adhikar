import { quotationAPI } from "../server/api.js";
import { dbFile, verify, workspace } from "./_lib/demo.js";
import { upstream } from './_lib/upstream.js';

let handler;
export default function (req, res) {
  if(process.env.ADHIKAR_ORIGIN)return upstream(req,res,'/api/quotations');
  handler ??= quotationAPI(dbFile(), (req) => {
    const scope = workspace(req);
    return scope ? verify(req.headers.authorization?.slice(7) || "", scope) : null;
  });
  return handler(req, res);
}
