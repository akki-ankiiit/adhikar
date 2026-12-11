import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";

/**
 * Small hash router. Hash routing keeps deep links working on any static
 * host without server rewrites.
 */

export const ROLES = {
  all: ["contractor", "architect", "mason"],
  partner: ["contractor", "architect"],
  contractor: ["contractor"],
  mason: ["mason"],
};

/** Route table. `roles` is enforced by the shell; the API enforces it again. */
export const ROUTES = [
  { path: "/", screen: "home", roles: ROLES.all, tab: "home" },
  { path: "/rewards", screen: "rewards", roles: ROLES.partner, tab: "rewards" },
  { path: "/tours/:id", screen: "tour", roles: ROLES.partner, tab: "rewards", immersive: true },
  { path: "/gifts/:id", screen: "gift", roles: ROLES.partner, tab: "rewards", immersive: true },
  { path: "/claims", screen: "claims", roles: ROLES.partner, tab: "claims" },
  { path: "/claims/:id", screen: "claim", roles: ROLES.partner, tab: "rewards" },
  { path: "/memories", screen: "memories", roles: ROLES.partner, tab: "rewards" },
  { path: "/memories/:id", screen: "memory", roles: ROLES.partner, tab: "rewards" },
  { path: "/business", screen: "business", roles: ROLES.partner, tab: "business" },
  { path: "/business/leads", screen: "leads", roles: ROLES.partner, tab: "business" },
  { path: "/business/leads/:id", screen: "lead", roles: ROLES.partner, tab: "business" },
  { path: "/assets", screen: "assets", roles: ROLES.all, tab: "business" },
  { path: "/coverage", screen: "calculator", roles: ROLES.all, tab: "business" },
  { path: "/products", screen: "products", roles: ROLES.all, tab: "products" },
  { path: "/products/:id", screen: "product", roles: ROLES.all, tab: "products", immersive: true },
  { path: "/team", screen: "team", roles: ROLES.contractor, tab: "team" },
  { path: "/team/:id", screen: "mason", roles: ROLES.contractor, tab: "team" },
  { path: "/wallet", screen: "wallet", roles: ROLES.all, tab: "wallet" },
  { path: "/wallet/transactions/:id", screen: "transaction", roles: ROLES.all, tab: "wallet" },
  { path: "/scan", screen: "scan", roles: ROLES.mason, tab: "scan", fullscreen: true },
  { path: "/redeem", screen: "redeem", roles: ROLES.mason, tab: "wallet", noNav: true },
  { path: "/payment-methods", screen: "paymentMethods", roles: ROLES.mason, tab: "wallet" },
  { path: "/payment-methods/bank", screen: "addBank", roles: ROLES.mason, tab: "wallet", noNav: true },
  { path: "/payment-methods/upi", screen: "addUpi", roles: ROLES.mason, tab: "wallet", noNav: true },
  { path: "/calculator", screen: "calculator", roles: ROLES.all, tab: "calculator" },
  { path: "/notifications", screen: "notifications", roles: ROLES.all, tab: "notifications" },
  { path: "/profile", screen: "profile", roles: ROLES.all, tab: "profile" },
  { path: "/support", screen: "support", roles: ROLES.all, tab: "support" },
  { path: "/dev", screen: "dev", roles: ROLES.all, tab: "profile", dev: true },
];

/**
 * Navigation per role: three tabs in the glass dock, the rest behind "More".
 * `tab` ids match the `tab` field on routes so the active state can be resolved.
 */
export const TABS = {
  contractor: {
    primary: [
      { id: "home", path: "/", icon: "Home", label: "nav.home" },
      { id: "rewards", path: "/rewards", icon: "Gift", label: "nav.rewards" },
      { id: "business", path: "/business", icon: "BriefcaseBusiness", label: "nav.business" },
    ],
    more: [
      { id: "team", path: "/team", icon: "Users", label: "nav.team", sub: "Mason leaderboard" },
      { id: "profile", path: "/profile", icon: "CircleUserRound", label: "nav.profile", sub: "Settings and relationship manager" },
      { id: "wallet", path: "/wallet", icon: "Coins", label: "nav.points", sub: "Balance and history" },
      { id: "claims", path: "/claims", icon: "ReceiptText", label: "nav.claims", sub: "Track tours and gifts" },
      { id: "notifications", path: "/notifications", icon: "Bell", label: "nav.notifications" },
      { id: "support", path: "/support", icon: "CircleHelp", label: "nav.support" },
    ],
  },
  architect: {
    primary: [
      { id: "home", path: "/", icon: "Home", label: "nav.home" },
      { id: "rewards", path: "/rewards", icon: "Gift", label: "nav.rewards" },
      { id: "business", path: "/business", icon: "BriefcaseBusiness", label: "nav.business" },
    ],
    more: [
      { id: "profile", path: "/profile", icon: "CircleUserRound", label: "nav.profile", sub: "Settings and relationship manager" },
      { id: "wallet", path: "/wallet", icon: "Coins", label: "nav.points", sub: "Balance and history" },
      { id: "claims", path: "/claims", icon: "ReceiptText", label: "nav.claims", sub: "Track tours and gifts" },
      { id: "notifications", path: "/notifications", icon: "Bell", label: "nav.notifications" },
      { id: "support", path: "/support", icon: "CircleHelp", label: "nav.support" },
    ],
  },
  mason: {
    primary: [
      { id: "home", path: "/", icon: "Home", label: "nav.home" },
      { id: "scan", path: "/scan", icon: "ScanQrCode", label: "nav.scan" },
      { id: "wallet", path: "/wallet", icon: "Wallet", label: "nav.wallet" },
    ],
    more: [
      { id: "products", path: "/products", icon: "Package", label: "nav.products", sub: "Adhesives and grouts" },
      { id: "calculator", path: "/calculator", icon: "Calculator", label: "nav.calculator", sub: "Bags needed for a job" },
      { id: "profile", path: "/profile", icon: "CircleUserRound", label: "nav.profile", sub: "Bank, UPI and settings" },
      { id: "notifications", path: "/notifications", icon: "Bell", label: "nav.notifications" },
      { id: "support", path: "/support", icon: "CircleHelp", label: "nav.support" },
    ],
  },
};

export function matchRoute(pathname) {
  for (const r of ROUTES) {
    const keys = [];
    const re = new RegExp(
      "^" + r.path.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "/?$",
    );
    const m = pathname.match(re);
    if (m) {
      const params = {};
      keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      return { route: r, params };
    }
  }
  return null;
}

function readLocation() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [pathname, search = ""] = raw.split("?");
  return { pathname, query: Object.fromEntries(new URLSearchParams(search)) };
}

export const RouterContext = createContext(null);

export function useRouterState() {
  const [loc, setLoc] = useState(readLocation);
  const [direction, setDirection] = useState("forward");
  const depth = useRef(0);
  const skipPop = useRef(false);
  useEffect(() => {
    const onHash = () => setLoc(readLocation());
    const onPop = () => {
      if (skipPop.current) skipPop.current = false;
      else depth.current = Math.max(0, depth.current - 1);
      setDirection("back");
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  const navigate = useCallback((to, { replace = false } = {}) => {
    setDirection("forward");
    const url = `#${to}`;
    if (replace) {
      window.history.replaceState(null, "", url);
      setLoc(readLocation());
    } else if (window.location.hash !== url) {
      depth.current += 1;
      window.location.hash = to;
    }
  }, []);
  const back = useCallback(
    (fallback = "/") => {
      if (depth.current > 0) {
        depth.current -= 1;
        skipPop.current = true;
        setDirection("back");
        window.history.back();
      } else {
        navigate(fallback, { replace: true });
        setDirection("back");
      }
    },
    [navigate],
  );
  return { ...loc, navigate, back, direction };
}

export function useRouter() {
  return useContext(RouterContext);
}
