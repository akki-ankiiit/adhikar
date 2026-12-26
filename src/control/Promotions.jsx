import React, { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui.jsx";
import { useRouter } from "../app/router.js";
import { rpc, num } from "./common.jsx";
import "./promotions.css";

function useImage(id, admin) {
  const [src, set] = useState("");
  useEffect(() => {
    let active = true;
    set("");
    if (id)
      rpc(admin ? "control.media" : "image", { id }, !admin)
        .then((r) => active && set(r.src))
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [id, admin]);
  return src;
}
export function Promotion({ config: b, admin = false, track, click }) {
  const ref = useRef(),
    image = useImage((!admin && innerWidth > 768 && b.desktop) || b.image, admin),
    logo = useImage(b.logo, admin);
  useEffect(() => {
    if (admin) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          track("impression", b);
          obs.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [b.id]);
  return (
    <button
      ref={ref}
      type="button"
      className="promo-ad"
      disabled={admin}
      aria-label={b.name || "Banner preview"}
      style={{
        backgroundColor: b.color,
        backgroundImage: image ? `url(${image})` : undefined,
        backgroundPosition: `50% ${b.crop}%`,
        textAlign: b.align,
      }}
      onClick={() => click(b)}
    >
      {logo && <img width="56" src={logo} alt="" />}
      <span style={{ fontSize: b.size }}>{b.title}</span>
      {b.subtitle && <p>{b.subtitle}</p>}
      {b.cta && <b>{b.cta}</b>}
    </button>
  );
}
export function SchemeCard({ c, expanded = false }) {
  const [show, set] = useState(false);
  const hours = Math.max(0, Math.ceil((c.end - Date.now()) / 3600000));
  return (
    <article className="promo-scheme" id={"campaign-" + c.id}>
      <h2>{c.name}</h2>
      <p>{c.description}</p>
      <strong>
        {num(c.current)} / {num(c.target)} {c.unit} · {c.percent}%
      </strong>
      <progress max={100} value={c.percent} />
      <p>
        {num(c.remaining)} {c.unit} remaining ·{" "}
        {hours > 24 ? Math.ceil(hours / 24) + " days" : hours + " hours"} left
      </p>
      <p>
        {c.potential || c.milestones[0].value} {c.reward || c.type}
      </p>
      {(show || expanded) && (
        <>
          <p>{c.details}</p>
          {c.milestones.map((m) => (
            <p key={m.target}>
              {num(m.target)} {c.unit} → {num(m.value)} {c.type}
            </p>
          ))}
          {c.awards?.map((a) => (
            <p key={a.id}>
              {a.value} · {a.status}
            </p>
          ))}
          <small>{c.terms}</small>
        </>
      )}
      {!expanded && (
        <Button variant="secondary" onClick={() => set(!show)}>
          {show ? "Hide details" : "View scheme"}
        </Button>
      )}
    </article>
  );
}
export default function Promotions({ rewards = false }) {
  const { navigate } = useRouter(),
    [items, set] = useState([]),
    [selected, select] = useState(""),
    [closed, close] = useState(false);
  const pop = useRef();
  useEffect(() => {
    if (import.meta.env.VITE_USE_MOCK_API === "true") return;
    let active = true;
    const load = () =>
      rpc("campaigns", {}, true)
        .then((r) => active && set(r))
        .catch(() => active && set([]));
    load();
    const timer = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  const schemes = items.filter((c) => c.kind === "scheme"),
    banners = items.filter((c) => c.kind === "banner");
  const popup = !rewards && !closed && banners.find((b) => b.placement === "Pop-up");
  useEffect(() => {
    if (popup && !pop.current.open) pop.current.showModal();
  }, [popup]);
  const track = (event, b) => rpc("campaigns", { event, banner: b.id }, true).catch(() => {});
  function click(b) {
    track("click", b);
    close(true);
    if (b.action === "External") window.open(b.destination, "_blank", "noopener,noreferrer");
    else if (b.action === "Scheme") {
      track("view", b);
      select(b.scheme);
      document.getElementById("campaign-" + b.scheme)?.scrollIntoView({ block: "center" });
    } else navigate(b.action === "Product" ? "/products/" + b.destination : b.destination);
  }
  const ad = (b) => <Promotion key={b.id} config={b} track={track} click={click} />;
  const display = banners.filter((b) => b.placement === (rewards ? "Rewards" : "Home"));
  return (
    <>
      {popup && (
        <dialog className="promo-popup" ref={pop} onCancel={() => close(true)}>
          {ad(popup)}
          <Button onClick={() => close(true)}>Close</Button>
        </dialog>
      )}
      {!!display.length && <div className="promo-carousel">{display.map(ad)}</div>}
      {banners.filter((b) => b.placement === "Schemes").map(ad)}
      {schemes.map((c) => (
        <SchemeCard key={c.id} c={c} expanded={selected === c.id} />
      ))}
      {banners.filter((b) => b.placement === "Campaign").map(ad)}
    </>
  );
}
