import React, { useState } from "react";
import { CircleAlert, Copy, Share2 } from "lucide-react";
import { useApp } from "../../app/context.js";
import { Button, Notice, Skeleton, SubHero, TextLink, cx } from "../../components/ui.jsx";
import { formatDate } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { ConfirmSheet, QrImage, joinUrl, useShare, useTeamLink } from "./shared.jsx";

/** Invite link: a scannable code, the link, and the settings that control it */
export function LinkManager() {
  const t = useT();
  const { toast } = useApp();
  const { copy, share } = useShare();
  const { link, error, act } = useTeamLink(true);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const url = link ? joinUrl(link.code) : null;
  const active = link?.status === "active";

  const run = async (action) => {
    setBusy(true);
    try {
      await act(action);
      toast({ regenerate: t("New link created. The old one no longer works."), disable: t("Link turned off"), enable: t("Link turned on") }[action]);
      setConfirm(null);
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setBusy(false);
    }
  };

  const copyMap = {
    regenerate: { title: t("Create a new link?"), body: t("The current link and QR code will stop working at once. Anyone who has them will need the new link. Requests already sent stay as they are."), label: t("Create new link") },
    disable: { title: t("Turn off this link?"), body: t("Nobody can use the link or QR code to ask to join until you turn it on again."), label: t("Turn off") },
  };
  const c = confirm ? copyMap[confirm] : null;

  return (
    <div className="screen rewards bz-sub tmp lnk-page">
      <SubHero title={t("Invite link")} centerTitle fallback="/team" actions={<span className="mh-spacer" aria-hidden />} />
      <div className="rewards-sheet tmt-sheet">
        {error ? <div className="lnk-pad"><Notice tone="error" icon={CircleAlert}>{t(error.message)}</Notice></div> : null}

        <div className="lnk-pad">
          <label className="toggle-row lnk-power">
            <span className="lnk-toggle-text">
              <strong>{t("Accept new requests")}</strong>
              <span>{!link ? "\u00a0" : active ? t("Link is on") : t("Link is off")}</span>
            </span>
            <input type="checkbox" role="switch" aria-label={t("Accept new requests")} checked={!!active} disabled={!link || busy} onChange={() => (active ? setConfirm("disable") : run("enable"))} />
          </label>
        </div>

        <div className={cx("lnk-body", link && !active && "is-off")}>
          <div className="lnk-share">
            <div className="lnk-qr">
              {link ? <QrImage value={url} size={176} /> : <Skeleton h={176} w={176} r={12} />}
            </div>
            <p className="lnk-note">{t("Mistris who use this link send a request. They join only after you approve it.")}</p>
          </div>

          <div className="lnk-pad lnk-stack">
            <div className="lnk-actions">
              <Button variant="secondary" size="sm" icon={Copy} disabled={!active} onClick={() => copy(url)}>{t("Copy link")}</Button>
              <Button variant="secondary" size="sm" icon={Share2} disabled={!active} onClick={() => share({ url, message: t("Join my team on Adhikar") })}>{t("Share")}</Button>
            </div>
          </div>
        </div>

        <div className="lnk-foot">
          <TextLink onClick={() => setConfirm("regenerate")}>{t("Create a new link")}</TextLink>
        </div>
      </div>
      <ConfirmSheet open={!!confirm} onClose={() => setConfirm(null)} title={c?.title} body={c?.body} confirmLabel={c?.label} loading={busy} onConfirm={() => run(confirm)} />
    </div>
  );
}
