import React, { useMemo, useState } from "react";
import { api, newKey } from "../../api/client.js";
import { useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Button, Field, KeyValue, Notice, Sheet, Img, cx } from "../../components/ui.jsx";
import { formatDateRange, formatNumber } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { CircleAlert } from "lucide-react";

/**
 * Claim confirmation. The server re-validates eligibility, availability and
 * duplicates; this sheet only collects what the campaign needs.
 */
export default function ClaimFlow({ reward, open, onClose, wallet }) {
  const t = useT();
  const { user, invalidate, toast } = useApp();
  const { navigate } = useRouter();
  const isTour = reward.type === "tour";
  const key = useMemo(() => newKey(), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [form, setForm] = useState({
    fullName: user.name || "",
    contact: user.mobile ? `+91 ${user.mobile}` : "",
    dietary: "No preference",
    notes: "",
    variant: reward.variants?.[0] || "",
    fulfilment: "Delivery",
    address: "",
  });
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setFieldErrors((x) => ({ ...x, [k]: null }));
  };

  const deduct = reward.deduction === "on_claim" ? reward.requiredPoints : 0;
  const balanceAfter = wallet ? wallet.available - deduct : null;

  const submit = async () => {
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = t("Enter your name");
    if (!isTour && form.fulfilment === "Delivery" && form.address.trim().length < 10) errs.address = t("Enter the full address");
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    setError(null);
    try {
      const details = isTour
        ? { fullName: form.fullName, contact: form.contact, dietary: form.dietary, notes: form.notes }
        : { fullName: form.fullName, contact: form.contact, variant: form.variant, fulfilment: form.fulfilment, address: form.fulfilment === "Delivery" ? form.address : "" };
      const claim = await api.claimReward(reward.id, details, key);
      invalidate();
      onClose();
      navigate(`/claims/${claim.id}?new=1`);
    } catch (ex) {
      if (ex.code === "already_claimed" && ex.claimId) {
        toast(t("Already claimed"));
        onClose();
        navigate(`/claims/${ex.claimId}`);
        return;
      }
      setError(ex);
      if (["expired", "unavailable", "not_eligible"].includes(ex.code)) invalidate();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={loading ? undefined : onClose}
      title={t(isTour ? "Claim tour" : "Claim gift")}
      footer={
        <Button block loading={loading} disabled={!agree} onClick={submit}>
          {t("Confirm claim")}
        </Button>
      }
    >
      <div className="claim-summary">
        <Img src={reward.image} className="claim-summary-img" />
        <div>
          <strong>{t(reward.name)}</strong>
          <span>{isTour ? (reward.travelStart ? formatDateRange(reward.travelStart, reward.travelEnd) : t("Dates to be announced")) : t(reward.category)}</span>
        </div>
      </div>
      <KeyValue
        items={[
          [t("Required"), <span className="tnum">{formatNumber(reward.requiredPoints)}</span>],
          [t("Your points"), <span className="tnum">{formatNumber(reward.progress.qualifying)}</span>],
          [t("Deducted"), deduct ? <span className="tnum">{formatNumber(deduct)}</span> : t("None")],
          deduct && balanceAfter != null ? [t("Left after"), <span className="tnum">{formatNumber(balanceAfter)}</span>] : null,
        ]}
      />

      <h3 className="sheet-sub">{t("Details")}</h3>
      <Field label={t(isTour ? "Name on passport" : "Name")} autoComplete="name" value={form.fullName} onChange={set("fullName")} error={fieldErrors.fullName} />
      <Field label={t("Phone")} type="tel" autoComplete="tel" value={form.contact} onChange={set("contact")} />
      {isTour ? (
        <>
          <div className="field">
            <label htmlFor="diet">{t("Meals")}</label>
            <div className="field-control">
              <select id="diet" value={form.dietary} onChange={set("dietary")}>
                <option value="No preference">{t("No preference")}</option>
                <option value="Vegetarian">{t("Vegetarian")}</option>
                <option value="Jain">{t("Jain")}</option>
                <option value="Other">{t("Other")}</option>
              </select>
            </div>
          </div>
          <Field as="textarea" rows={2} label={t("Notes")} value={form.notes} onChange={set("notes")} placeholder={t("Optional")} />
        </>
      ) : (
        <>
          {reward.variants?.length ? (
            <fieldset className="choice-group">
              <legend>{t("Colour")}</legend>
              <div>
                {reward.variants.map((v) => (
                  <label key={v} className={cx("choice", form.variant === v && "is-selected")}>
                    <input type="radio" name="variant" value={v} checked={form.variant === v} onChange={set("variant")} />
                    {t(v)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <fieldset className="choice-group">
            <legend>{t("Receive by")}</legend>
            <div>
              {["Delivery", "Dealer pickup"].map((v) => (
                <label key={v} className={cx("choice", form.fulfilment === v && "is-selected")}>
                  <input type="radio" name="fulfilment" value={v} checked={form.fulfilment === v} onChange={set("fulfilment")} />
                  {t(v)}
                </label>
              ))}
            </div>
          </fieldset>
          {form.fulfilment === "Delivery" ? (
            <Field as="textarea" rows={3} label={t("Address")} autoComplete="street-address" value={form.address} onChange={set("address")} error={fieldErrors.address} />
          ) : null}
        </>
      )}

      <label className="agree">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>{t("I agree to the claim terms")}</span>
      </label>
      {error ? (
        <Notice tone="error" icon={CircleAlert} title={t("Couldn't submit")}>
          {t(error.message)}
        </Notice>
      ) : null}
    </Sheet>
  );
}
