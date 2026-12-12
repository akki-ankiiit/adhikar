import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, RefreshCw, WifiOff, X, CircleAlert, ChevronRight } from "lucide-react";
import { img } from "../data/media.js";
import { initials } from "../lib/format.js";
import { useRouter } from "../app/router.js";
import { useT } from "../lib/i18n.js";

/** Translates plain text; anything else (icons, elements) passes through untouched */
const tx = (t, v) => (typeof v === "string" ? t(v) : v);

export function cx(...c) {
  return c.filter(Boolean).join(" ");
}

export function Button({ variant = "primary", size, loading, block, icon: Icon, children, className, disabled, ...rest }) {
  const t = useT();
  return (
    <button
      className={cx("btn", `btn-${variant}`, size && `btn-${size}`, block && "btn-block", loading && "is-loading", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : Icon ? <Icon size={20} strokeWidth={1.75} aria-hidden /> : null}
      <span>{tx(t, children)}</span>
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, size = 20, badge, ...rest }) {
  const t = useT();
  const text = tx(t, label);
  return (
    <button className={cx("icon-btn", className)} aria-label={text} title={text} {...rest}>
      <Icon size={size} strokeWidth={1.75} aria-hidden />
      {badge ? <span className="icon-badge" aria-hidden /> : null}
    </button>
  );
}

export function Spinner({ label }) {
  const t = useT();
  return <span className="spinner" role={label ? "status" : undefined} aria-label={tx(t, label)} />;
}

export function Avatar({ name, photo, size = 44, className }) {
  const src = img(photo);
  return (
    <span className={cx("avatar", className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>
      {src ? <img src={src} alt="" /> : <span aria-hidden>{initials(name)}</span>}
    </span>
  );
}

export function Img({ src, alt = "", className, eager, ratio }) {
  const t = useT();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const url = img(src);
  return (
    <span className={cx("img", loaded && "is-loaded", className)} style={ratio ? { aspectRatio: ratio } : undefined}>
      {url && !failed ? (
        <img
          src={url}
          alt={alt ? t(alt) : alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : null}
    </span>
  );
}

/** Screen chrome with back button and title. Large title scrolls with content. */
export function TopBar({ title, back = true, fallback = "/", actions, transparent, onBack }) {
  const { back: goBack } = useRouter();
  const t = useT();
  return (
    <header className={cx("topbar", transparent && "is-transparent")}>
      {back ? (
        <IconButton icon={ArrowLeft} label="Back" className="topbar-back" onClick={() => (onBack ? onBack() : goBack(fallback))} />
      ) : (
        <span className="topbar-spacer" />
      )}
      {title ? <h1 className="topbar-title">{tx(t, title)}</h1> : <span />}
      <div className="topbar-actions">{actions}</div>
    </header>
  );
}

export function PageTitle({ title, subtitle, action }) {
  const t = useT();
  return (
    <div className="page-title">
      <div>
        <h1>{tx(t, title)}</h1>
        {subtitle ? <p>{tx(t, subtitle)}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Section({ title, action, children, className, id }) {
  const t = useT();
  return (
    <section className={cx("section", className)} aria-labelledby={title ? id : undefined}>
      {title ? (
        <div className="section-head">
          <h2 id={id}>{tx(t, title)}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function TextLink({ children, onClick, to }) {
  const { navigate } = useRouter();
  const t = useT();
  return (
    <button className="text-link" onClick={onClick || (() => navigate(to))}>
      {tx(t, children)}
    </button>
  );
}

/**
 * Pill track with a sliding thumb, for 2–4 fixed views of the same content.
 * The thumb is positioned through CSS variables, so it slides without re-rendering.
 */
export function Segmented({ options, value, onChange, label, size, className }) {
  const t = useT();
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      const on = el.querySelector('[aria-selected="true"]');
      if (!on) {
        el.style.setProperty("--thumb-o", "0");
        return;
      }
      el.style.setProperty("--thumb-x", `${on.offsetLeft}px`);
      el.style.setProperty("--thumb-w", `${on.offsetWidth}px`);
      el.style.setProperty("--thumb-o", "1");
    };
    place();
    // First placement snaps; later changes slide
    const raf = requestAnimationFrame(() => el.classList.add("is-placed"));
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [value, options.map((o) => `${o.value}:${o.label}:${o.count ?? ""}`).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const edge = { Home: 0, End: options.length - 1 }[e.key];
    if (step == null && edge == null) return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const next = edge ?? (i + step + options.length) % options.length;
    onChange(options[next].value);
    ref.current?.querySelectorAll('[role="tab"]')[next]?.focus();
  };

  return (
    <div ref={ref} className={cx("segmented", size && `segmented-${size}`, className)} role="tablist" aria-label={tx(t, label)} onKeyDown={onKeyDown}>
      <span className="segmented-thumb" aria-hidden />
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1} className={on ? "is-active" : ""} onClick={() => onChange(o.value)}>
            {tx(t, o.label)}
            {o.count != null ? <span className="seg-count">{o.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Horizontal filter row. Plain text buttons with an underline, not chips. */
export function Filters({ options, value, onChange, label }) {
  const t = useT();
  return (
    <div className="filters" role="tablist" aria-label={tx(t, label)}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? "is-active" : ""} onClick={() => onChange(o.value)}>
          {tx(t, o.label)}
          {o.count != null ? <span className="filter-count">{o.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, error, prefix, suffix, as = "input", className, ...rest }) {
  const id = useId();
  const t = useT();
  const Comp = as;
  return (
    <div className={cx("field", error && "has-error", className)}>
      {label ? <label htmlFor={id}>{tx(t, label)}</label> : null}
      <div className="field-control">
        {prefix ? <span className="field-prefix">{prefix}</span> : null}
        <Comp id={id} aria-invalid={!!error || undefined} aria-describedby={error || hint ? `${id}-msg` : undefined} {...rest} />
        {suffix ? <span className="field-suffix">{suffix}</span> : null}
      </div>
      {error ? (
        <p className="field-msg is-error" id={`${id}-msg`} role="alert">
          <CircleAlert size={16} aria-hidden /> {tx(t, error)}
        </p>
      ) : hint ? (
        <p className="field-msg" id={`${id}-msg`}>{tx(t, hint)}</p>
      ) : null}
    </div>
  );
}

export function Row({ icon: Icon, title, subtitle, meta, onClick, chevron = true, leading, danger, className, style }) {
  const t = useT();
  const Comp = onClick ? "button" : "div";
  return (
    <Comp className={cx("row", onClick && "is-pressable", danger && "is-danger", className)} style={style} onClick={onClick}>
      {leading || (Icon ? <span className="row-icon"><Icon size={20} strokeWidth={1.75} aria-hidden /></span> : null)}
      <span className="row-body">
        <span className="row-title">{tx(t, title)}</span>
        {subtitle ? <span className="row-sub">{tx(t, subtitle)}</span> : null}
      </span>
      {meta != null ? <span className="row-meta">{meta}</span> : null}
      {onClick && chevron ? <ChevronRight className="row-chevron" size={18} aria-hidden /> : null}
    </Comp>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  const t = useT();
  return (
    <div className="state">
      {Icon ? <span className="state-icon"><Icon size={24} strokeWidth={1.5} aria-hidden /></span> : null}
      <h3>{tx(t, title)}</h3>
      {body ? <p>{tx(t, body)}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }) {
  const t = useT();
  const offline = error?.code === "network";
  const forbidden = error?.code === "forbidden";
  return (
    <div className={cx("state", compact && "is-compact")} role="alert">
      <span className="state-icon">{offline ? <WifiOff size={24} strokeWidth={1.5} /> : <CircleAlert size={24} strokeWidth={1.5} />}</span>
      <h3>{offline ? t("You're offline") : forbidden ? t("Not available") : t("Couldn't load this")}</h3>
      <p>{t(error?.message || "Check your connection and try again.")}</p>
      {onRetry && !forbidden ? (
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
          {t("Try again")}
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ h = 16, w = "100%", r = 8, className, style }) {
  return <span className={cx("skeleton", className)} style={{ height: h, width: w, borderRadius: r, ...style }} aria-hidden />;
}

export function LoadingList({ rows = 4 }) {
  const t = useT();
  return (
    <div className="loading-list" role="status" aria-label={t("Loading")}>
      {Array.from({ length: rows }, (_, i) => (
        <div className="loading-row" key={i}>
          <Skeleton w={44} h={44} r={12} />
          <div style={{ flex: 1, display: "grid", gap: 8 }}>
            <Skeleton w="60%" h={14} />
            <Skeleton w="35%" h={12} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Async boundary for useApi results */
export function Async({ state, skeleton, children }) {
  if (state.data === undefined && state.loading) return skeleton || <LoadingList />;
  if (state.data === undefined && state.error) return <ErrorState error={state.error} onRetry={state.reload} />;
  if (state.data === undefined) return null;
  return children(state.data);
}

/**
 * Bottom sheet. Enters from the bottom, can be dismissed by the scrim,
 * Escape or dragging the handle down. Exit is faster than entry.
 */
export function Sheet({ open, onClose, title, children, footer, label }) {
  const t = useT();
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const panel = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
    } else if (mounted) {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.activeElement;
    setTimeout(() => panel.current?.focus(), 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const onPointerDown = (e) => {
    drag.current = { y: e.clientY, t: Date.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    panel.current.style.transition = "none";
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    drag.current.dy = dy;
    const eased = dy < 0 ? dy * 0.2 : dy;
    panel.current.style.transform = `translateY(${eased}px)`;
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const { dy, t: startedAt } = drag.current;
    const velocity = dy / Math.max(1, Date.now() - startedAt);
    panel.current.style.transition = "";
    panel.current.style.transform = "";
    drag.current = null;
    if (dy > 120 || velocity > 0.5) onClose?.();
  };

  return createPortal(
    <div className={cx("sheet-root", visible && "is-open")}>
      <div className="sheet-scrim" onClick={onClose} aria-hidden />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={tx(t, label || title)} ref={panel} tabIndex={-1}>
        <div className="sheet-grab" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <span />
        </div>
        {title ? (
          <div className="sheet-head">
            <h2>{tx(t, title)}</h2>
            <IconButton icon={X} label="Close" onClick={onClose} />
          </div>
        ) : null}
        <div className="sheet-body">{children}</div>
        {footer ? <div className="sheet-foot">{footer}</div> : null}
      </div>
    </div>,
    document.getElementById("overlay-root") || document.body,
  );
}

export function StickyBar({ children, className }) {
  return <div className={cx("sticky-bar", className)}>{children}</div>;
}

export function Notice({ tone = "neutral", icon: Icon, children, title }) {
  const t = useT();
  return (
    <div className={cx("notice", `notice-${tone}`)} role={tone === "error" ? "alert" : undefined}>
      {Icon ? <Icon size={18} strokeWidth={1.75} aria-hidden /> : null}
      <div>
        {title ? <strong>{tx(t, title)}</strong> : null}
        {children ? <span>{tx(t, children)}</span> : null}
      </div>
    </div>
  );
}

export function KeyValue({ items }) {
  const t = useT();
  return (
    <dl className="kv">
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k}>
          <dt>{tx(t, k)}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Disclosure({ title, children, defaultOpen }) {
  const t = useT();
  return (
    <details className="disclosure" open={defaultOpen}>
      <summary>
        <span>{tx(t, title)}</span>
        <ChevronRight size={18} aria-hidden className="disclosure-chev" />
      </summary>
      <div className="disclosure-body">{children}</div>
    </details>
  );
}
