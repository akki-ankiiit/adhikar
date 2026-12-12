/**
 * API client. Every screen talks to the backend through here.
 * Today it calls the development mock in ./server.js; swap `transport`
 * for fetch() against the real Adhikar API without touching screens.
 */
import { handle, ApiError } from "./server.js";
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

/**
 * The mock backend is the default in every build, so demos work wherever the app is
 * opened. Set VITE_USE_REAL_API=true once a real Adhikar API is wired into
 * `transport` and the mock should stop answering.
 */
export const MOCK = import.meta.env.VITE_USE_REAL_API !== "true";

async function transport(method, payload) {
  if (!MOCK) {
    throw new ApiError("not_configured", tr("The Adhikar service isn't connected in this build yet."));
  }
  try {
    return await handle(method, payload, session.token);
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

  redeemQr: (code, idempotencyKey) => transport("qr.redeem", { code, idempotencyKey }),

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
  },
};

export { ApiError };
