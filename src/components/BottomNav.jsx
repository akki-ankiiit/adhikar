import React, { useLayoutEffect, useRef, useState } from "react";
import {
  Home,
  Gift,
  BriefcaseBusiness,
  Users,
  CircleUserRound,
  Package,
  QrCode,
  Wallet,
  Coins,
  ReceiptText,
  Bell,
  CircleHelp,
  Calculator,
  Ellipsis,
} from "lucide-react";
import { TABS } from "../app/router.js";
import { Sheet, Row, cx } from "./ui.jsx";

const ICONS = { Home, Gift, BriefcaseBusiness, Users, CircleUserRound, Package, QrCode, Wallet, Coins, ReceiptText, Bell, CircleHelp, Calculator };

/**
 * Floating glass dock: three tabs in one capsule with a sliding glass pill,
 * plus a round "More" button that opens the remaining destinations.
 * The pill is driven only by CSS variables so it animates without re-rendering.
 */
export default function BottomNav({ role, active, navigate, t }) {
  const { primary = [], more = [], center } = TABS[role] || {};
  const dockRef = useRef(null);
  const [open, setOpen] = useState(false);
  const moreActive = more.some((m) => m.id === active);

  useLayoutEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const place = () => {
      const el = dock.querySelector("a.active");
      if (!el) {
        dock.style.setProperty("--pill-o", "0");
        return;
      }
      dock.style.setProperty("--pill-x", `${el.offsetLeft}px`);
      dock.style.setProperty("--pill-w", `${el.offsetWidth}px`);
      dock.style.setProperty("--pill-o", "1");
    };
    place();
    // First placement snaps; later changes slide
    const raf = requestAnimationFrame(() => dock.classList.add("is-placed"));
    // Labels change width with fonts and language, so watch the dock itself
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    ro?.observe(dock);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [active, t]);

  const go = (path) => (e) => {
    e.preventDefault();
    // Switching tabs replaces history so Back leaves the section, not the tab bar
    navigate(path, { replace: true });
  };

  const tab = (n) => {
    const Icon = ICONS[n.icon];
    const on = active === n.id;
    return (
      <a key={n.id} href={`#${n.path}`} className={on ? "active" : ""} aria-current={on ? "page" : undefined} onClick={go(n.path)}>
        <span className="nav-symbol" aria-hidden="true">
          <Icon size={20} />
        </span>
        <span>{t(n.label)}</span>
      </a>
    );
  };

  const moreButton = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cx("bottom-nav-more", center && "is-inline", moreActive && "active")}
      aria-expanded={open}
      aria-haspopup="dialog"
    >
      <span className="nav-symbol" aria-hidden="true">
        <Ellipsis size={20} />
      </span>
      <span>{t("nav.more")}</span>
    </button>
  );

  return (
    <>
      <nav className={cx("bottom-nav", center && "has-center")} aria-label={t("Main navigation")}>
        <div className="bottom-nav-primary" ref={dockRef}>
          <span className="bottom-nav-pill" aria-hidden="true" />
          {center ? (
            <>
              {primary.slice(0, Math.ceil(primary.length / 2)).map(tab)}
              <CenterAction item={center} on={active === center.id} onClick={go(center.path)} t={t} />
              {primary.slice(Math.ceil(primary.length / 2)).map(tab)}
              {more.length ? moreButton : null}
            </>
          ) : (
            primary.map(tab)
          )}
        </div>
        {center || !more.length ? null : moreButton}
      </nav>
      {more.length ? <Sheet open={open} onClose={() => setOpen(false)} title={t("nav.more")}>
        <div className="more-list">
          {more.map((m, i) => (
            <Row
              key={m.id}
              style={{ "--i": i }}
              icon={ICONS[m.icon]}
              title={t(m.label)}
              subtitle={m.sub}
              className={active === m.id ? "is-current" : ""}
              onClick={() => {
                setOpen(false);
                navigate(m.path, { replace: true });
              }}
            />
          ))}
        </div>
      </Sheet> : null}
    </>
  );
}

/** Large raised button for the role's primary action. Not an `a.active`, so the pill ignores it. */
function CenterAction({ item, on, onClick, t }) {
  const Icon = ICONS[item.icon];
  return (
    <a href={`#${item.path}`} className="nav-center" aria-label={t(item.label)} aria-current={on ? "page" : undefined} onClick={onClick}>
      <span className="nav-center-orb" aria-hidden="true">
        <Icon size={28} strokeWidth={1.75} />
      </span>
    </a>
  );
}
