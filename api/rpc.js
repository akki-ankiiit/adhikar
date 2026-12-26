import { upstream } from "./_lib/upstream.js";
export default (req, res) => upstream(req, res, "/api/rpc");
