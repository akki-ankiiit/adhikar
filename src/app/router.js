import { createContext, useContext, useEffect, useState, useCallback } from "react";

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
  { path: "/tours/:id", screen: "tour", roles: ROLES.partner, tab: "rewards", immersive: true, noNav: true },
  { path: "/gifts/:id", screen: "gift", roles: ROLES.partner, tab: "rewards", immersive: true },
  { path: "/claims", screen: "claims", roles: ROLES.partner, tab: "claims", noNav: true },
  { path: "/claims/:id", screen: "claim", roles: ROLES.partner, tab: "rewards" },
  { path: "/memories", screen: "memories", roles: ROLES.partner, tab: "rewards" },
  { path: "/memories/:id", screen: "memory", roles: ROLES.partner, tab: "rewards" },
  { path: "/business", screen: "business", roles: ROLES.partner, tab: "business" },
  { path: "/business/leads", screen: "leads", roles: ROLES.partner, tab: "business" },
  { path: "/business/leads/:id", screen: "lead", roles: ROLES.partner, tab: "business" },
  { path: "/business/quotation", screen: "quotation", roles: ROLES.contractor, tab: "business", noNav: true },
  { path: "/assets", screen: "assets", roles: ROLES.all, tab: "business" },
  { path: "/coverage", screen: "calculatorHome", roles: ROLES.all, tab: "business", noNav: true },
  { path: "/products", screen: "products", roles: ROLES.all, tab: "products" },
  { path: "/products/:id", screen: "product", roles: ROLES.all, tab: "products", immersive: true },
  { path: "/team", screen: "team", roles: ROLES.contractor, tab: "team" },
  { path: "/team/link", screen: "teamLink", roles: ROLES.contractor, tab: "team", noNav: true },
  { path: "/team/history", screen: "teamHistory", roles: ROLES.contractor, tab: "team", noNav: true },
  { path: "/contractor", screen: "myContractor", roles: ROLES.mason, tab: "profile", noNav: true },
  { path: "/contractor/history", screen: "contractorHistory", roles: ROLES.mason, tab: "profile", noNav: true },
  { path: "/join/:code", screen: "join", roles: ROLES.mason, tab: "home", noNav: true },
  { path: "/invitations/:id", screen: "invitation", roles: ROLES.mason, tab: "home", noNav: true },
  { path: "/team/:id", screen: "mason", roles: ROLES.contractor, tab: "team", noNav: true },
  { path: "/wallet", screen: "wallet", roles: ROLES.all, tab: "wallet", noNavRoles: ROLES.partner },
  { path: "/wallet/transactions/:id", screen: "transaction", roles: ROLES.all, tab: "wallet", noNav: true },
  { path: "/scan", screen: "scan", roles: ROLES.mason, tab: "scan", fullscreen: true },
  { path: "/redeem", screen: "redeem", roles: ROLES.mason, tab: "wallet", noNav: true },
  { path: "/payment-methods", screen: "paymentMethods", roles: ROLES.mason, tab: "wallet" },
  { path: "/payment-methods/bank", screen: "addBank", roles: ROLES.mason, tab: "wallet", noNav: true },
  { path: "/payment-methods/upi", screen: "addUpi", roles: ROLES.mason, tab: "wallet", noNav: true },
  { path: "/calculator", screen: "calculatorHome", roles: ROLES.all, tab: "calculator", noNav: true },
  { path: "/calculator/adhesive", screen: "calculator", roles: ROLES.all, tab: "calculator", noNav: true },
  { path: "/calculator/grout", screen: "groutCalculator", roles: ROLES.all, tab: "calculator", noNav: true },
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
      { id: "team", path: "/team", icon: "Users", label: "nav.team" },
    ],
    more: [
      { id: "business", path: "/business", icon: "BriefcaseBusiness", label: "nav.business" },
      { id: "profile", path: "/profile", icon: "CircleUserRound", label: "nav.profile" },
      { id: "wallet", path: "/wallet", icon: "Coins", label: "nav.points" },
      { id: "claims", path: "/claims", icon: "ReceiptText", label: "nav.claims" },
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
      { id: "profile", path: "/profile", icon: "CircleUserRound", label: "nav.profile" },
      { id: "wallet", path: "/wallet", icon: "Coins", label: "nav.points" },
      { id: "claims", path: "/claims", icon: "ReceiptText", label: "nav.claims" },
      { id: "notifications", path: "/notifications", icon: "Bell", label: "nav.notifications" },
      { id: "support", path: "/support", icon: "CircleHelp", label: "nav.support" },
    ],
  },
  mason: {
    // Scan is the primary action, so it sits between Home and Wallet as a large button.
    // Products, calculator, profile and help are reached from Home and its header.
    center: { id: "scan", path: "/scan", icon: "QrCode", label: "nav.scan" },
    primary: [
      { id: "home", path: "/", icon: "Home", label: "nav.home" },
      { id: "wallet", path: "/wallet", icon: "Wallet", label: "nav.wallet" },
    ],
    more: [],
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

const stackIndex = () => window.history.state?.idx ?? 0;

export function useRouterState() {
  const [loc, setLoc] = useState(readLocation);
  const [direction, setDirection] = useState("forward");
  useEffect(() => {
    const onHash = () => setLoc(readLocation());
    const onPop = () => setDirection("back");
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  // Assigning location.hash fires popstate as well, which made the old counter drop to 0 on every forward
  // navigation and sent every Back press to its fallback. The position now lives in history.state.
  const navigate = useCallback((to, { replace = false } = {}) => {
    setDirection("forward");
    const url = `#${to}`;
    if (replace) {
      window.history.replaceState({ idx: stackIndex() }, "", url);
      setLoc(readLocation());
    } else if (window.location.hash !== url) {
      window.history.pushState({ idx: stackIndex() + 1 }, "", url);
      setLoc(readLocation());
    }
  }, []);
  const back = useCallback(
    (fallback = "/") => {
      if (stackIndex() > 0) {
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
