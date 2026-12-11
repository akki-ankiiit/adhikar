import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Home as HomeIcon, Gift, BriefcaseBusiness, Users, CircleUserRound, Package, ScanQrCode, Wallet as WalletIcon, Compass, Lock } from "lucide-react";

const Icons = { Home: HomeIcon, Gift, BriefcaseBusiness, Users, CircleUserRound, Package, ScanQrCode, Wallet: WalletIcon, Compass, Lock };
import { api, session, onUnauthenticated, MOCK } from "../api/client.js";
import { AppContext } from "./context.js";
import { RouterContext, useRouterState, matchRoute, TABS } from "./router.js";
import { LangContext, translate } from "../lib/i18n.js";
import { cx, EmptyState, Button } from "../components/ui.jsx";

import Splash from "../screens/auth/Splash.jsx";
import AuthFlow from "../screens/auth/AuthFlow.jsx";
import Home from "../screens/home/Home.jsx";
import { RewardsHub, TourDetail, GiftDetail, Claims, ClaimDetail, Memories, MemoryDetail } from "../screens/rewards/index.js";
import { BusinessHub, Leads, LeadDetail, Assets, Products, ProductDetail, Calculator } from "../screens/business/index.js";
import { Team, MasonDetail } from "../screens/team/index.js";
import { Wallet, TransactionDetail, Scan, Redeem, PaymentMethods, AddBank, AddUpi } from "../screens/mason/index.js";
import { Profile, Notifications, Support } from "../screens/account/index.js";
import DevConsole from "../screens/dev/DevConsole.jsx";

const SCREENS = {
  home: Home,
  rewards: RewardsHub,
  tour: TourDetail,
  gift: GiftDetail,
  claims: Claims,
  claim: ClaimDetail,
  memories: Memories,
  memory: MemoryDetail,
  business: BusinessHub,
  leads: Leads,
  lead: LeadDetail,
  assets: Assets,
  products: Products,
  product: ProductDetail,
  calculator: Calculator,
  team: Team,
  mason: MasonDetail,
  wallet: Wallet,
  transaction: TransactionDetail,
  scan: Scan,
  redeem: Redeem,
  paymentMethods: PaymentMethods,
  addBank: AddBank,
  addUpi: AddUpi,
  notifications: Notifications,
  profile: Profile,
  support: Support,
  dev: DevConsole,
};

function useTheme(appearance = "system") {
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = appearance === "dark" || (appearance === "system" && mq.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#141414" : "#f8f8f5");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [appearance]);
}

function Toasts({ items }) {
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cx("toast", t.tone && `toast-${t.tone}`)}>
          {t.message}
        </div>
      ))}
    </div>
  );
}

function BottomNav({ role, active, navigate, t }) {
  const tabs = TABS[role] || [];
  return (
    <nav className={cx("bottom-nav", `tabs-${tabs.length}`)} aria-label="Main">
      {tabs.map((tab) => {
        const Icon = Icons[tab.icon];
        const on = active === tab.id;
        return (
          <button
            key={tab.id}
            className={cx("nav-item", on && "is-active", tab.primary && "is-primary")}
            aria-current={on ? "page" : undefined}
            onClick={() => navigate(tab.path)}
          >
            <span className="nav-icon">
              <Icon size={tab.primary ? 24 : 24} strokeWidth={on || tab.primary ? 2 : 1.6} aria-hidden />
            </span>
            <span className="nav-label">{t(tab.label)}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default function App() {
  const router = useRouterState();
  const [boot, setBoot] = useState("splash");
  const [user, setUser] = useState(null);
  const [version, setVersion] = useState(0);
  const [toasts, setToasts] = useState([]);
  const scrollRef = useRef(null);
  const scrollMemory = useRef({});

  const invalidate = useCallback(() => setVersion((v) => v + 1), []);
  const toast = useCallback((message, tone) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* session may already be gone */
    }
    session.set(null);
    setUser(null);
    router.navigate("/", { replace: true });
  }, [router]);

  useEffect(() => onUnauthenticated(() => {
    session.set(null);
    setUser(null);
  }), []);

  // Splash: resolve the session, never for longer than needed
  useEffect(() => {
    const started = Date.now();
    const finish = (u) => {
      const wait = Math.max(0, 700 - (Date.now() - started));
      setTimeout(() => {
        setUser(u);
        setBoot("ready");
      }, wait);
    };
    if (!session.token) return finish(null);
    api.me().then(finish).catch(() => {
      session.set(null);
      finish(null);
    });
  }, []);

  useTheme(user?.appearance);
  const lang = user?.language || "en";
  const t = useCallback((k, f) => translate(lang, k, f), [lang]);

  const match = useMemo(() => matchRoute(router.pathname), [router.pathname]);

  // Scroll: remember position per path, restore on back
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const saved = router.direction === "back" ? scrollMemory.current[router.pathname] : 0;
    el.scrollTop = saved || 0;
  }, [router.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = (e) => {
    scrollMemory.current[router.pathname] = e.currentTarget.scrollTop;
  };

  const ctx = useMemo(
    () => ({ user, setUser, signOut, invalidate, version, toast }),
    [user, signOut, invalidate, version, toast],
  );

  let content;
  let route = match?.route;
  if (boot === "splash") {
    content = <Splash />;
  } else if (!user || !user.role || user.needsProfile) {
    content = <AuthFlow user={user} onSignedIn={(u) => { setUser(u); router.navigate("/", { replace: true }); }} />;
    route = null;
  } else if (!match || (route.dev && !MOCK)) {
    content = (
      <div className="screen">
        <EmptyState icon={Icons.Compass} title="Page not found" body="This link doesn't lead anywhere." action={<Button variant="secondary" onClick={() => router.navigate("/")}>Go home</Button>} />
      </div>
    );
  } else if (!route.roles.includes(user.role)) {
    // Route protection: the URL alone never grants access
    content = (
      <div className="screen">
        <EmptyState
          icon={Icons.Lock}
          title="Not available for your account"
          body="This section is for a different profession. If you think this is wrong, contact support."
          action={<Button variant="secondary" onClick={() => router.navigate("/")}>Go home</Button>}
        />
      </div>
    );
  } else {
    const Screen = SCREENS[route.screen];
    content = <Screen key={router.pathname} params={match.params} query={router.query} />;
  }

  const showNav = boot === "ready" && user?.role && !user.needsProfile && route && !route.fullscreen && !route.noNav && (TABS[user.role] || []).some((x) => x.id === route.tab || route.tab === undefined);

  return (
    <LangContext.Provider value={lang}>
      <AppContext.Provider value={ctx}>
        <RouterContext.Provider value={router}>
          <div className="app-stage">
            <div className={cx("app", showNav && "has-nav", route?.fullscreen && "is-fullscreen")}>
              <main className="app-scroll" ref={scrollRef} onScroll={onScroll} id="main">
                <div className={cx("page", router.direction === "back" ? "enter-back" : "enter-forward")} key={router.pathname + (user?.id || "") + boot}>
                  {content}
                </div>
              </main>
              {showNav ? <BottomNav role={user.role} active={route.tab} navigate={(p) => router.navigate(p)} t={t} /> : null}
              <div id="overlay-root" />
              <Toasts items={toasts} />
            </div>
          </div>
        </RouterContext.Provider>
      </AppContext.Provider>
    </LangContext.Provider>
  );
}
