import React, { useCallback, useEffect, useState } from "react";
import { BadgeCheck, CircleAlert, Link2Off } from "lucide-react";
import QRCode from "qrcode";
import { api } from "../../api/client.js";
import { useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Avatar, Button, EmptyState, Sheet, Skeleton, cx } from "../../components/ui.jsx";
import { maskMobile } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";

const base = () => `${window.location.origin}${window.location.pathname}`;
export const joinUrl = (code) => `${base()}#/join/${code}`;
export const inviteUrl = (id) => `${base()}#/invitations/${id}`;

/** Pulls the code out of a pasted link, or accepts the code on its own */
export function parseJoinCode(text = "") {
  const v = text.trim();
  const m = v.match(/\/join\/([\w-]+)/);
  if (m) return m[1];
  return /^[\w-]{4,40}$/.test(v) ? v : null;
}

/** Copy, native share and WhatsApp. WhatsApp is the primary route for this audience. */
export function useShare() {
  const t = useT();
  const { toast } = useApp();
  const copy = useCallback(async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast(t("Link copied"));
    } catch {
      toast(t("Couldn't copy. Press and hold the link to copy it."), "error");
    }
  }, [t, toast]);
  const whatsapp = useCallback((message) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  }, []);
  const share = useCallback(async ({ url, message }) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Adhikar", text: message, url });
      } catch {
        /* dismissed */
      }
    } else {
      whatsapp(`${message}\n${url}`);
    }
  }, [whatsapp]);
  return { copy, whatsapp, share };
}

/** The contractor's reusable link, loaded when `enabled` */
export function useTeamLink(enabled = true) {
  const [link, setLink] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => {
    setError(null);
    return api.teamLink().then(setLink).catch((e) => setError(e));
  }, []);
  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);
  const act = useCallback(async (action) => {
    const next = await api.setTeamLink(action);
    setLink(next);
    return next;
  }, []);
  return { link, error, reload: load, act };
}

export function QrImage({ value, size = 240 }) {
  const t = useT();
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (!value) return setSrc(null);
    let alive = true;
    QRCode.toDataURL(value, { margin: 1, width: size * 2, errorCorrectionLevel: "M", color: { dark: "#171717", light: "#ffffff" } })
      .then((d) => alive && setSrc(d))
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [value, size]);
  return src ? <img src={src} alt={t("QR code to join the team")} width={size} height={size} /> : <Skeleton h={size} w={size} r={12} />;
}

/** Confirmation before anything that ends or replaces something. Tone danger for destructive actions. */
export function ConfirmSheet({ open, onClose, title, body, confirmLabel, cancelLabel, tone = "danger", onConfirm, loading }) {
  const t = useT();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="btn-row">
          <Button variant="secondary" disabled={loading} onClick={onClose}>{cancelLabel || t("Cancel")}</Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} block loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      }
    >
      <p className="cfm-body">{body}</p>
    </Sheet>
  );
}

/** Who is asking: photo, name, city, masked number and what "verified" means here */
export function PersonHeader({ name, photo, city, mobile, role, verified = true }) {
  const t = useT();
  return (
    <div className="person">
      <Avatar name={name} photo={photo} size={64} />
      <div className="person-text">
        <strong>{name}</strong>
        <span>{[role && t(role), city && t(city)].filter(Boolean).join(" · ")}</span>
        {mobile ? <span className="tnum">{maskMobile(mobile)}</span> : null}
      </div>
      {verified ? (
        <span className="person-verified"><BadgeCheck size={16} strokeWidth={1.75} aria-hidden /> {t("Mobile verified")}</span>
      ) : null}
    </div>
  );
}

export function VerifyNote() {
  const t = useT();
  return <p className="verify-note">{t("Mobile verified means the number was confirmed with a one-time code. It is not an ID check by Adhikar.")}</p>;
}

const LINK_ERRORS = {
  link_disabled: { title: "This link is turned off", body: "Ask your contractor to turn it on, or ask for a new link." },
  link_replaced: { title: "This link was replaced", body: "Your contractor made a new link. Ask them to share the latest one." },
  link_invalid: { title: "This link isn't valid", body: "Check the link, or ask your contractor to share it again." },
};

export function LinkErrorState({ error, onHome }) {
  const t = useT();
  const known = LINK_ERRORS[error?.code];
  if (!known) {
    return (
      <EmptyState icon={CircleAlert} title={t("Couldn't open this")} body={t(error?.message || "Try again in a moment.")} action={<Button variant="secondary" size="sm" onClick={onHome}>{t("Go home")}</Button>} />
    );
  }
  return <EmptyState icon={Link2Off} title={t(known.title)} body={t(known.body)} action={<Button variant="secondary" size="sm" onClick={onHome}>{t("Go home")}</Button>} />;
}

/** How long a membership lasted, in plain words */
export function spanText(t, from, to) {
  if (!from) return "";
  const days = Math.max(0, Math.floor(((to ? Date.parse(to) : Date.now()) - Date.parse(from)) / 86400000));
  if (days < 30) return t(days === 1 ? "{n} day" : "{n} days", { n: days });
  const months = Math.floor(days / 30.4);
  if (months < 12) return t(months === 1 ? "{n} month" : "{n} months", { n: months });
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m ? t("{y} yr {m} mo", { y, m }) : t(y === 1 ? "{n} year" : "{n} years", { n: y });
}

const REASON_TEXT = {
  mistri: { left: "You left the team", removed: "Removed by the contractor", switched: "Moved to another contractor" },
  contractor: { left: "The mistri left", removed: "You removed the mistri", switched: "The mistri moved to another contractor" },
};
export const reasonText = (t, role, reason) => (reason ? t(REASON_TEXT[role]?.[reason] || reason) : null);

export function StatusChip({ tone = "neutral", children }) {
  return <span className={cx("chip-status", `is-${tone}`)}>{children}</span>;
}

export function useGoHome() {
  const { navigate } = useRouter();
  return () => navigate("/", { replace: true });
}
