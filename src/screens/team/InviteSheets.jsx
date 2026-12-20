import React, { useEffect, useState } from "react";
import { BadgeCheck, CircleAlert, Copy, Info, MessageCircle, QrCode, Settings2, Share2, Smartphone, UserRound } from "lucide-react";
import { api, newKey } from "../../api/client.js";
import { useRouter } from "../../app/router.js";
import { Avatar, Button, Field, Notice, Sheet } from "../../components/ui.jsx";
import { maskMobile } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { normaliseMobile, validateMobile } from "../../lib/validation.js";
import { QrImage, inviteUrl, joinUrl, useShare, useTeamLink } from "./shared.jsx";
import { useApp } from "../../app/context.js";

const BUBBLES = [
  { x: -112, y: -30 },
  { x: -62, y: 46 },
  { x: 0, y: -62 },
  { x: 64, y: 44 },
  { x: 114, y: -26 },
];

/** Contractor in the middle, mistris arriving one by one. Transform and opacity only; still when motion is reduced. */
function InviteArt() {
  const { user } = useApp();
  return (
    <div className="inv-art" aria-hidden>
      <svg className="inv-lines" viewBox="0 0 340 168" fill="none">
        {BUBBLES.map((b, i) => (
          <line key={i} x1="170" y1="84" x2={170 + b.x} y2={84 + b.y} pathLength="1" style={{ "--i": i }} />
        ))}
      </svg>
      <span className="inv-ring" />
      <span className="inv-ring is-late" />
      <span className="inv-center">
        <Avatar name={user?.name} photo={user?.photo} size={72} />
      </span>
      {BUBBLES.map((b, i) => (
        <span key={i} className="inv-bubble" style={{ "--x": `${b.x}px`, "--y": `${b.y}px`, "--i": i }}>
          <span className="inv-bubble-in">
            <UserRound size={22} strokeWidth={1.75} />
          </span>
        </span>
      ))}
    </div>
  );
}

/** Invite Mistri: WhatsApp link, a personal invitation by number, or a QR code */
export function InviteOptionsSheet({ open, onClose, go }) {
  const t = useT();
  return (
    <Sheet open={open} onClose={onClose} title={t("Invite Mistri")}>
      <div className="inv">
        <InviteArt />
        <p className="inv-lead inv-rise" style={{ "--d": "520ms" }}>{t("Bring your mistris on board. Choose how you want to invite them.")}</p>
        <div className="inv-buttons">
          <Button block size="lg" icon={MessageCircle} className="inv-rise" style={{ "--d": "580ms" }} onClick={() => go("link")}>{t("Share on WhatsApp")}</Button>
          <Button block size="lg" variant="secondary" icon={Smartphone} className="inv-rise" style={{ "--d": "640ms" }} onClick={() => go("mobile")}>{t("Invite using mobile number")}</Button>
          <Button block size="lg" variant="secondary" icon={QrCode} className="inv-rise" style={{ "--d": "700ms" }} onClick={() => go("qr")}>{t("Show QR code")}</Button>
        </div>
        <p className="inv-note inv-rise" style={{ "--d": "760ms" }}>{t("Link and QR requests need your approval. Personal invitations don't.")}</p>
      </div>
    </Sheet>
  );
}

/** Option A: reusable link */
export function ShareLinkSheet({ open, onClose }) {
  const t = useT();
  const { navigate } = useRouter();
  const { copy, whatsapp, share } = useShare();
  const { link, error } = useTeamLink(open);
  const url = link ? joinUrl(link.code) : null;
  const message = t("Join my team on Adhikar. Open this link and send a request: {url}", { url });
  const off = link && link.status !== "active";

  return (
    <Sheet open={open} onClose={onClose} title={t("Share invite link")}>
      <div className="shr">
        <p className="ams-lead">{t("Send this link to your mistris on WhatsApp. Many mistris can use the same link.")}</p>
        <div className="shr-link tnum" aria-label={t("Invite link")}>{url || "…"}</div>
        {off ? <Notice tone="warning" icon={CircleAlert}>{t("This link is turned off. Turn it on in link settings before sharing.")}</Notice> : null}
        {error ? <Notice tone="error" icon={CircleAlert}>{t(error.message)}</Notice> : null}
        <Button block size="lg" icon={MessageCircle} disabled={!url || off} onClick={() => whatsapp(message)}>{t("Send on WhatsApp")}</Button>
        <div className="shr-actions">
          <Button variant="secondary" block icon={Share2} disabled={!url || off} onClick={() => share({ url, message: t("Join my team on Adhikar") })}>{t("Share")}</Button>
          <Button variant="secondary" block icon={Copy} disabled={!url} onClick={() => copy(url)}>{t("Copy link")}</Button>
        </div>
        <Notice tone="neutral" icon={Info}>{t("Mistris who use this link send a request. They join only after you approve it.")}</Notice>
        <button type="button" className="text-link shr-reset" onClick={() => { onClose(); navigate("/team/link"); }}>
          <Settings2 size={16} strokeWidth={1.75} aria-hidden /> {t("Link settings")}
        </button>
      </div>
    </Sheet>
  );
}

/** Option C: QR code */
export function QrSheet({ open, onClose }) {
  const t = useT();
  const { copy, share } = useShare();
  const { link, error } = useTeamLink(open);
  const url = link ? joinUrl(link.code) : null;
  const off = link && link.status !== "active";
  const boss = link?.contractor;
  return (
    <Sheet open={open} onClose={onClose} title={t("Team QR code")}>
      <div className="shr">
        {boss ? (
          <div className="qr-boss">
            <Avatar name={boss.name} photo={boss.photo} size={48} />
            <span>
              <strong>{boss.name}</strong>
              <span>{[t("Contractor"), boss.city && t(boss.city)].filter(Boolean).join(" · ")}</span>
            </span>
          </div>
        ) : null}
        <div className="shr-qr is-large">{off ? <p className="qr-off">{t("Link is turned off")}</p> : <QrImage value={url} size={248} />}</div>
        <p className="ams-lead shr-center">{t("Mistris scan this to ask to join your team. You approve each request.")}</p>
        {error ? <Notice tone="error" icon={CircleAlert}>{t(error.message)}</Notice> : null}
        <div className="shr-actions">
          <Button variant="secondary" block icon={Share2} disabled={!url || off} onClick={() => share({ url, message: t("Join my team on Adhikar") })}>{t("Share")}</Button>
          <Button variant="secondary" block icon={Copy} disabled={!url} onClick={() => copy(url)}>{t("Copy link")}</Button>
        </div>
      </div>
    </Sheet>
  );
}

/** Option B: personal invitation by mobile number */
export function MobileInviteSheet({ open, onClose, onSent }) {
  const t = useT();
  const { toast } = useApp();
  const { copy, whatsapp } = useShare();
  const [mobile, setMobile] = useState("");
  const [info, setInfo] = useState(null);
  const [sent, setSent] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(() => newKey());

  useEffect(() => {
    if (open) {
      setMobile("");
      setInfo(null);
      setSent(null);
      setError(null);
      setKey(newKey());
    }
  }, [open]);

  const lookup = async () => {
    const err = validateMobile(mobile);
    if (err) return setError(t(err));
    setBusy(true);
    setError(null);
    try {
      setInfo(await api.teamLookup(mobile));
    } catch (e) {
      setError(t(e.fields?.mobile || e.message));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      const inv = await api.inviteMistri(mobile, key);
      onSent?.();
      if (info.registered) {
        toast(t("Invitation sent to {name}", { name: info.name }));
        onClose();
      } else {
        setSent(inv);
      }
    } catch (e) {
      setError(t(e.fields?.mobile || e.message));
    } finally {
      setBusy(false);
    }
  };

  const shareUrl = sent ? inviteUrl(sent.id) : null;
  const message = shareUrl ? t("I invited you to join my team on Adhikar. Open this link to sign up and accept: {url}", { url: shareUrl }) : "";
  const blocked = info?.inYourTeam || info?.alreadyInvited;

  let footer;
  if (sent) footer = <Button block size="lg" icon={MessageCircle} onClick={() => whatsapp(message)}>{t("Send on WhatsApp")}</Button>;
  else if (info) footer = <Button block size="lg" loading={busy} disabled={blocked} onClick={send}>{t("Send invitation")}</Button>;
  else footer = <Button block size="lg" loading={busy} onClick={lookup}>{t("Continue")}</Button>;

  return (
    <Sheet open={open} onClose={onClose} title={sent ? t("Invitation ready") : t("Invite using mobile number")} footer={footer}>
      <form className="ams" onSubmit={(e) => { e.preventDefault(); if (!sent) (info ? send() : lookup()); }} noValidate>
        {sent ? (
          <>
            <Notice tone="neutral" icon={Info}>{t("{mobile} isn't on Adhikar yet. Send them this link. After they sign up they can accept your invitation.", { mobile: maskMobile(mobile) })}</Notice>
            <div className="shr-link tnum">{shareUrl}</div>
            <div className="shr-actions">
              <Button type="button" variant="secondary" block icon={Copy} onClick={() => copy(shareUrl)}>{t("Copy link")}</Button>
              <Button type="button" variant="secondary" block onClick={onClose}>{t("Done")}</Button>
            </div>
            <p className="shr-note">{t("Only this number can accept this invitation.")}</p>
          </>
        ) : (
          <>
            {!info ? <p className="ams-lead">{t("Enter their 10-digit mobile number.")}</p> : null}
            <Field
              label={t("Mobile number")}
              type="tel"
              inputMode="numeric"
              autoComplete="off"
              autoFocus={!info}
              disabled={!!info}
              prefix="+91"
              placeholder="98765 43210"
              value={mobile}
              onChange={(e) => {
                setMobile(normaliseMobile(e.target.value));
                setError(null);
              }}
              error={error}
            />
            {info?.registered ? (
              <div className="found">
                <Avatar name={info.name} photo={info.photo} size={48} />
                <span className="found-text">
                  <strong>{info.name}</strong>
                  <span>{[t("Mistri"), info.city && t(info.city)].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="person-verified"><BadgeCheck size={16} strokeWidth={1.75} aria-hidden /> {t("Mobile verified")}</span>
              </div>
            ) : info ? (
              <Notice tone="neutral" icon={UserRound}>{t("This number isn't on Adhikar yet. You can still invite them. You will get a link to share.")}</Notice>
            ) : null}
            {info?.inYourTeam ? <Notice tone="neutral" icon={Info}>{t("This mistri is already in your team.")}</Notice> : null}
            {info?.alreadyInvited ? <Notice tone="neutral" icon={Info}>{t("You have already invited this number.")}</Notice> : null}
            {info && !blocked ? <p className="shr-note shr-left">{t("They must accept. You don't need to approve again.")}</p> : null}
            {info ? <button type="button" className="text-link ams-change" onClick={() => { setInfo(null); setError(null); }}>{t("Change number")}</button> : null}
          </>
        )}
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
