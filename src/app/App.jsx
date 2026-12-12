import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Compass, Lock } from "lucide-react";
import { api, session, onUnauthenticated, MOCK } from "../api/client.js";
import { AppContext } from "./context.js";
import { RouterContext, useRouterState, matchRoute } from "./router.js";
import BottomNav from "../components/BottomNav.jsx";
import { LangContext, translate, setLanguage, useT } from "../lib/i18n.js";
import { cx, EmptyState, Button } from "../components/ui.jsx";

import Splash from "../screens/auth/Splash.jsx";
import AuthFlow from "../screens/auth/AuthFlow.jsx";
import Home from "../screens/home/Home.jsx";
import { RewardsHub, TourDetail, GiftDetail, Claims, ClaimDetail, Memories, MemoryDetail } from "../screens/rewards/index.js";
import { BusinessHub, Leads, LeadDetail, Assets, Products, ProductDetail, Calculator, MaterialCalculatorHome, GroutCalculator } from "../screens/business/index.js";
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
  calculatorHome: MaterialCalculatorHome,
  groutCalculator: GroutCalculator,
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

function useTheme(appearance = "light") {
  useEffect(() => {
    const dark = appearance === "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#141414" : "#f8f8f5");
  }, [appearance]);
}

function Toasts({ items }) {
  const t = useT();
  return (
    <div className="toasts" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className={cx("toast", item.tone && `toast-${item.tone}`)}>
          {t(item.message)}
        </div>
      ))}
    </div>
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
  setLanguage(lang);
  const t = useCallback((k, f) => translate(lang, k, f), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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
        <EmptyState icon={Compass} title={t("Page not found")} body={t("This link doesn't lead anywhere.")} action={<Button variant="secondary" onClick={() => router.navigate("/")}>{t("Go home")}</Button>} />
      </div>
    );
  } else if (!route.roles.includes(user.role)) {
    // Route protection: the URL alone never grants access
    content = (
      <div className="screen">
        <EmptyState
          icon={Lock}
          title={t("Not available for your account")}
          body={t("This section is for a different profession. If you think this is wrong, contact support.")}
          action={<Button variant="secondary" onClick={() => router.navigate("/")}>{t("Go home")}</Button>}
        />
      </div>
    );
  } else {
    const Screen = SCREENS[route.screen];
    content = <Screen key={router.pathname} params={match.params} query={router.query} />;
  }

  const showNav = boot === "ready" && user?.role && !user.needsProfile && route && !route.fullscreen && !route.noNav;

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
              {showNav ? <BottomNav role={user.role} active={route.tab} navigate={router.navigate} t={t} /> : null}
              <div id="overlay-root" />
              <Toasts items={toasts} />
            </div>
          </div>
        </RouterContext.Provider>
      </AppContext.Provider>
    </LangContext.Provider>
  );
}
