/**
 * API client. Every screen talks to the backend through here.
 * HTTP by default; build:demo explicitly uses the localStorage prototype.
 */
import { handle, ApiError } from "./server.js";
import { DEV_OTP } from "../data/seed.js";
import { tr } from "../lib/i18n.js";

const TOKEN_KEY = "adhikar.v2.token";

export const session = {
  get token() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

const listeners = new Set();
export function onUnauthenticated(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const MOCK = import.meta.env.VITE_USE_MOCK_API === 'true';

// A browser mock token cannot authorise server data. Obtain a separate demo-only
// session during demo login. The production transport never calls this endpoint.
async function linkLocalQuotes(token, mobile, code) {
  if (typeof location === 'undefined') return;
  try {
    const key = 'quote-session:' + token;
    const old = localStorage.getItem(key);
    localStorage.removeItem(key);
    const response = await fetch('/api/quotation-session', {
      method: 'POST', headers: {'Content-Type':'application/json', Authorization: `Bearer ${old}`},
      body: JSON.stringify({mobile, code, role:'contractor'}), signal: AbortSignal.timeout(3000),
    });
    if (mobile && response.ok) {
      const value = await response.text();
      if (/^[\w.-]{20,1000}$/.test(value)) localStorage.setItem(key, value);
    }
  } catch { /* Local quotation service may be offline; preserve the existing app session. */ }
}

// The app session can outlive a Vite restart, a demo database reset or the
// introduction of the quotation service. Share recovery across concurrent loads.
const reconnecting = new Map();
export async function quotationToken(rejected) {
  const token = session.token;
  if (!MOCK || !token) return token;
  const key = 'quote-session:' + token;
  const current = localStorage.getItem(key);
  if (current && current !== rejected) return current;
  if (!reconnecting.has(token)) {
    const reconnect = async () => {
      const user = await handle('auth.me', {}, token);
      if (user.role !== 'contractor' || session.token !== token) return null;
      await linkLocalQuotes(token, user.mobile, DEV_OTP);
      if (session.token !== token) return null;
      const value = localStorage.getItem(key);
      if (!value) throw new Error('The quotation service is unavailable on this host. Check that the app and its API are running together.');
      return value;
    };
    reconnecting.set(token, reconnect().finally(() => reconnecting.delete(token)));
  }
  return reconnecting.get(token);
}

export async function transport(method, payload) {
  if (!MOCK) {
    const response = await fetch('/api/rpc', {
      method: 'POST', headers: {'Content-Type': 'application/json', ...(session.token && {Authorization: `Bearer ${session.token}`})},
      body: JSON.stringify({method, payload}),
    }).catch(()=>{throw new ApiError('network','Connection failed. Please retry.')});
    const data = await response.json();
    if (response.status === 401) listeners.forEach(fn => fn());
    if (!response.ok) throw new ApiError(data.code, data.message, data);
    return data;
  }
  try {
    const result = await handle(method, payload, session.token);
    if (method === 'auth.verifyOtp' && result.user.role === 'contractor') {
      await linkLocalQuotes(result.token, result.user.mobile, payload.code);
    } else if (method === 'auth.setRole' && result.role === 'contractor') {
      await linkLocalQuotes(session.token, result.mobile, DEV_OTP);
    } else if (method === 'auth.logout') {
      await linkLocalQuotes(session.token);
    }
    return result;
  } catch (e) {
    if (e instanceof ApiError && e.code === "unauthenticated") listeners.forEach((fn) => fn());
    if (e instanceof ApiError) e.message = tr(e.message);
    throw e;
  }
}

export function newKey() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const api = {
  requestOtp: (mobile) => transport("auth.requestOtp", { mobile }),
  verifyOtp: (mobile, code) => transport("auth.verifyOtp", { mobile, code }),
  me: () => transport("auth.me"),
  logout: () => transport("auth.logout"),
  setRole: (role) => transport("auth.setRole", { role }),
  updateProfile: (patch) => transport("profile.update", patch),

  wallet: () => transport("wallet.summary"),
  ledger: (filter) => transport("wallet.ledger", { filter }),
  transaction: (id) => transport("wallet.transaction", { id }),

  rewards: (type) => transport("rewards.list", { type }),
  reward: (id) => transport("rewards.get", { id }),
  claimReward: (id, details, idempotencyKey) => transport("rewards.claim", { id, details, idempotencyKey }),
  claims: () => transport("claims.list"),
  claim: (id) => transport("claims.get", { id }),

  teamSummary: (period) => transport("team.summary", { period }),
  leaderboard: (params) => transport("team.leaderboard", params),
  mason: (id, period) => transport("team.mason", { id, period }),

  teamOverview: () => transport("team.overview"),
  teamLookup: (mobile) => transport("team.lookup", { mobile }),
  inviteMistri: (mobile, idempotencyKey) => transport("team.invite", { mobile, idempotencyKey }),
  teamInvites: () => transport("team.invites"),
  resendInvite: (id) => transport("team.resend", { id }),
  cancelInvite: (id) => transport("team.cancelInvite", { id }),
  teamRequests: () => transport("team.requests"),
  approveRequests: (ids) => transport("team.approve", { ids }),
  declineRequest: (id) => transport("team.decline", { id }),
  removeMistri: (id) => transport("team.remove", { id }),
  teamHistory: () => transport("team.history"),
  teamLink: () => transport("team.link"),
  setTeamLink: (action) => transport("team.linkSet", { action }),

  myContractor: () => transport("contractor.get"),
  contractorHistory: () => transport("contractor.history"),
  joinInfo: (code) => transport("join.get", { code }),
  joinRequest: (code, confirmSwitch) => transport("join.request", { code, confirmSwitch }),
  cancelRequest: (id) => transport("request.cancel", { id }),
  reconfirmRequest: (id) => transport("request.reconfirm", { id }),
  myInvites: () => transport("invites.list"),
  invite: (id) => transport("invites.get", { id }),
  respondInvite: (id, accept, confirmSwitch) => transport("invites.respond", { id, accept, confirmSwitch }),
  leaveTeam: () => transport("team.leave"),

  redeemQr: async (code, idempotencyKey) => {
    // The browser's GPS timeout doesn't include time waiting for permission.
    const location = !MOCK && navigator.geolocation ? await new Promise(resolve => {
      const timer = setTimeout(() => resolve(null), 3000);
      const finish = fix => { clearTimeout(timer); resolve(fix); };
      try {
        navigator.geolocation.getCurrentPosition(
          ({coords}) => finish({lat:coords.latitude,lng:coords.longitude,accuracy:coords.accuracy}),
          () => finish(null), {timeout: 3000, maximumAge: 0},
        );
      } catch { finish(null); }
    }) : null;
    return transport('qr.redeem',{code,idempotencyKey,location});
  },

  paymentMethods: () => transport("payment.list"),
  lookupIfsc: (ifsc) => transport("payment.lookupIfsc", { ifsc }),
  addBank: (data, idempotencyKey) => transport("payment.addBank", { ...data, idempotencyKey }),
  verifyUpi: (upi) => transport("payment.verifyUpi", { upi }),
  addUpi: (upi, idempotencyKey) => transport("payment.addUpi", { upi, idempotencyKey }),
  removeMethod: (id) => transport("payment.remove", { id }),
  createRedemption: (points, methodId, idempotencyKey) => transport("redemption.create", { points, methodId, idempotencyKey }),

  products: () => transport("catalog.products"),
  product: (id) => transport("catalog.product", { id }),
  assets: () => transport("catalog.assets"),
  memories: () => transport("catalog.memories"),
  leads: () => transport("leads.list"),
  lead: (id) => transport("leads.get", { id }),
  updateLead: (id, status) => transport("leads.updateStatus", { id, status }),

  notifications: () => transport("notifications.list"),
  readNotification: (id) => transport("notifications.read", { id }),

  dev: {
    inbox: () => transport("dev.rmInbox"),
    updateClaim: (id, status, note) => transport("dev.updateClaim", { id, status, note }),
    settle: (id, outcome) => transport("dev.settleRedemption", { id, outcome }),
    addPoints: (userId, points) => transport("dev.addPoints", { userId, points }),
    qrCodes: () => transport("dev.qrCodes"),
    teamCodes: () => transport("dev.teamCodes"),
  },
};

export { ApiError };
