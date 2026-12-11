import React, { useMemo, useState } from "react";
import { api, newKey } from "../../api/client.js";
import { useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Button, Field, KeyValue, Notice, Sheet, Img, cx } from "../../components/ui.jsx";
import { formatDateRange, formatNumber } from "../../lib/format.js";
import { CircleAlert } from "lucide-react";

/**
 * Claim confirmation. The server re-validates eligibility, availability and
 * duplicates; this sheet only collects what the campaign needs.
 */
export default function ClaimFlow({ reward, open, onClose, wallet }) {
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
    if (form.fullName.trim().length < 2) errs.fullName = "Enter your full name";
    if (!isTour && form.fulfilment === "Delivery" && form.address.trim().length < 10) errs.address = "Enter the full delivery address";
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
        toast("You've already claimed this reward");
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
      title={isTour ? "Confirm your tour claim" : "Confirm your gift claim"}
      footer={
        <Button block loading={loading} disabled={!agree} onClick={submit}>
          Confirm claim
        </Button>
      }
    >
      <div className="claim-summary">
        <Img src={reward.image} className="claim-summary-img" />
        <div>
          <strong>{reward.name}</strong>
          <span>{isTour ? (reward.travelStart ? formatDateRange(reward.travelStart, reward.travelEnd) : "Travel dates to be announced") : reward.category}</span>
        </div>
      </div>
      <KeyValue
        items={[
          ["Points required", <span className="tnum">{formatNumber(reward.requiredPoints)}</span>],
          [reward.pointBasis === "available" ? "Your available points" : "Your qualifying points", <span className="tnum">{formatNumber(reward.progress.qualifying)}</span>],
          ["Points deducted", deduct ? <span className="tnum">{formatNumber(deduct)}</span> : "None"],
          deduct && balanceAfter != null ? ["Balance after claim", <span className="tnum">{formatNumber(balanceAfter)}</span>] : null,
        ]}
      />
      {!deduct ? <p className="sheet-note">Qualifying points are not deducted. Your available balance stays the same.</p> : null}

      <h3 className="sheet-sub">Your details</h3>
      <Field label="Full name, as on passport" autoComplete="name" value={form.fullName} onChange={set("fullName")} error={fieldErrors.fullName} />
      <Field label="Contact number" type="tel" autoComplete="tel" value={form.contact} onChange={set("contact")} />
      {isTour ? (
        <>
          <div className="field">
            <label htmlFor="diet">Meal preference</label>
            <div className="field-control">
              <select id="diet" value={form.dietary} onChange={set("dietary")}>
                <option>No preference</option>
                <option>Vegetarian</option>
                <option>Jain</option>
                <option>Other, I'll tell my relationship manager</option>
              </select>
            </div>
            <p className="field-msg">Requests are passed on to the tour operator and confirmed by your relationship manager.</p>
          </div>
          <Field as="textarea" rows={3} label="Anything we should know" value={form.notes} onChange={set("notes")} hint="Optional" />
        </>
      ) : (
        <>
          {reward.variants?.length ? (
            <fieldset className="choice-group">
              <legend>Colour</legend>
              <div>
                {reward.variants.map((v) => (
                  <label key={v} className={cx("choice", form.variant === v && "is-selected")}>
                    <input type="radio" name="variant" value={v} checked={form.variant === v} onChange={set("variant")} />
                    {v}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <fieldset className="choice-group">
            <legend>How would you like to receive it</legend>
            <div>
              {["Delivery", "Collect from dealer"].map((v) => (
                <label key={v} className={cx("choice", form.fulfilment === v && "is-selected")}>
                  <input type="radio" name="fulfilment" value={v} checked={form.fulfilment === v} onChange={set("fulfilment")} />
                  {v}
                </label>
              ))}
            </div>
          </fieldset>
          {form.fulfilment === "Delivery" ? (
            <Field as="textarea" rows={3} label="Delivery address" autoComplete="street-address" value={form.address} onChange={set("address")} error={fieldErrors.address} />
          ) : null}
        </>
      )}

      <label className="agree">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>I've read the claim conditions and important information for this {isTour ? "tour" : "gift"}.</span>
      </label>
      {error ? (
        <Notice tone="error" icon={CircleAlert} title="We couldn't submit your claim">
          {error.message}
        </Notice>
      ) : null}
    </Sheet>
  );
}
