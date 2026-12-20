import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, RefreshCw, WifiOff, X, CircleAlert, ChevronRight } from "lucide-react";
import { img } from "../data/media.js";
import { initials } from "../lib/format.js";
import { useRouter } from "../app/router.js";
import { useT } from "../lib/i18n.js";

/** Translates plain text; anything else (icons, elements) passes through untouched */
const tx = (t, v) => (typeof v === "string" ? t(v) : v);

/** Brand glyph. lucide-react has no WhatsApp icon, so this is the one outside the library. */
export function WhatsAppIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...rest}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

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

export function Avatar({ name, photo, size = 44, className, style }) {
  const src = img(photo);
  return (
    <span className={cx("avatar", className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.36), ...style }}>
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
export function SubHero({ title, subtitle, fallback, back = true, actions, children, footer, centerTitle, onBack }) {
  const t = useT();
  const { back: goBack } = useRouter();
  return (
    <header className="rewards-hero bz-subhero">
      <div className="rewards-top">
        {back && <IconButton icon={ArrowLeft} label={t("Back")} className="on-hero" onClick={onBack || (() => goBack(fallback))} />}
        {centerTitle && <h1 className="bz-subhero-center">{title}</h1>}
        {actions}
      </div>
      <div className="bz-subhero-text">
        {children}
        {!centerTitle && <h1>{title}</h1>}
        {subtitle && <p className="tnum">{subtitle}</p>}
      </div>
      {footer}
    </header>
  );
}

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
  const scrim = useRef(null);
  const drag = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // While the sheet slides away, keep showing what it held so it leaves at full height
  const last = useRef({ title, children, footer, label });
  if (open) last.current = { title, children, footer, label };
  ({ title, children, footer, label } = last.current);

  useEffect(() => {
    if (open) {
      setMounted(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
    } else if (mounted) {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 340);
      return () => clearTimeout(timer);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current?.();
      if (e.key !== 'Tab' || !panel.current) return;
      const controls = [...panel.current.querySelectorAll('button:enabled, input:enabled, select:enabled, textarea:enabled, a[href], summary')].filter(x => x.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (first && (e.shiftKey ? [first, panel.current].includes(document.activeElement) : document.activeElement === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.activeElement;
    const timer = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    }, 30);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!mounted) return null;

  const onPointerDown = (e) => {
    drag.current = { y: e.clientY, t: Date.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    panel.current.style.transition = "none";
    scrim.current.style.transition = "none";
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    drag.current.dy = dy;
    panel.current.style.transform = `translateY(${dy < 0 ? dy * 0.2 : dy}px)`;
    scrim.current.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / panel.current.offsetHeight));
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const { dy, t: startedAt } = drag.current;
    const velocity = dy / Math.max(1, Date.now() - startedAt);
    drag.current = null;
    // Hand the current position back to the stylesheet so release continues from where the finger left it
    panel.current.style.transition = "";
    scrim.current.style.transition = "";
    scrim.current.style.opacity = "";
    if (dy > 120 || velocity > 0.5) {
      panel.current.style.transform = "translateY(100%)";
      onClose?.();
    } else {
      panel.current.style.transform = "";
    }
  };

  return createPortal(
    <div className={cx("sheet-root", visible && "is-open")}>
      <div className="sheet-scrim" ref={scrim} onClick={onClose} aria-hidden />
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
