import React, { useEffect, useMemo, useState } from "react";
import { Landmark, Smartphone, Plus, CircleCheck, Trash2, BadgeCheck, CircleAlert } from "lucide-react";
import { api, newKey } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, EmptyState, Field, KeyValue, Notice, Sheet, Skeleton, StickyBar, TopBar, cx } from "../../components/ui.jsx";
import { formatNumber, formatRupees } from "../../lib/format.js";
import { validateAccountHolder, validateAccountNumber, validateIfsc, validateRedeemAmount, validateUpi } from "../../lib/validation.js";
import { TxStatus } from "./Wallet.jsx";

const DRAFT = "adhikar.v2.redeemDraft";
const readDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT)) || {};
  } catch {
    return {};
  }
};
const writeDraft = (d) => sessionStorage.setItem(DRAFT, JSON.stringify(d));

export function Redeem() {
  const { navigate, back } = useRouter();
  const { invalidate } = useApp();
  const wallet = useApi(() => api.wallet(), []);
  const methods = useApi(() => api.paymentMethods(), []);
  const draft = useMemo(readDraft, []);
  const [step, setStep] = useState(draft.step || "amount");
  const [amount, setAmount] = useState(draft.amount || "");
  const [methodId, setMethodId] = useState(draft.methodId || null);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const key = useMemo(() => newKey(), [step === "confirm"]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step !== "done") writeDraft({ step, amount, methodId });
  }, [step, amount, methodId]);

  useEffect(() => {
    if (methods.data && !methodId && methods.data[0]) setMethodId(methods.data[0].id);
  }, [methods.data, methodId]);

  const w = wallet.data;
  const rate = w?.cash?.rate ?? 1;
  const n = Number(amount);
  const amountError = w ? validateRedeemAmount(amount, { available: w.available, min: w.cash?.min, max: w.cash?.max }) : null;
  const method = methods.data?.find((m) => m.id === methodId);

  const leave = () => {
    sessionStorage.removeItem(DRAFT);
    back("/wallet");
  };

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const r = await api.createRedemption(n, methodId, key);
      sessionStorage.removeItem(DRAFT);
      setResult(r);
      setStep("done");
      invalidate();
    } catch (e) {
      setError(e);
      if (e.code === "insufficient") invalidate();
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "done" && result) {
    return (
      <div className="screen">
        <div className="success">
          <span className="success-icon"><CircleCheck size={40} strokeWidth={1.5} aria-hidden /></span>
          <p className="eyebrow">Redemption requested</p>
          <p className="success-amount tnum">{formatRupees(result.cash)}</p>
          <p>Your redemption request has been submitted. Most transfers complete within one working day.</p>
          <div className="success-card">
            <KeyValue
              items={[
                ["Reference", <span className="tnum">{result.reference}</span>],
                ["Paid to", `${result.destination.title} ${result.destination.subtitle}`],
                ["Status", <TxStatus status={result.status} />],
                ["Points left", <span className="tnum">{formatNumber(result.balance)}</span>],
              ]}
            />
          </div>
          {result.status === "failed" ? <Notice tone="error" title="The transfer failed">Your points have been restored. Try another account.</Notice> : null}
          <div className="success-actions">
            <Button block onClick={() => navigate(`/wallet/transactions/${result.transactionId}`, { replace: true })}>Track redemption</Button>
            <Button block variant="ghost" onClick={() => navigate("/", { replace: true })}>Back to home</Button>
          </div>
        </div>
      </div>
    );
  }

  const titles = { amount: "Redeem points", method: "Receive money in", confirm: "Confirm redemption" };
  const goBack = () => (step === "amount" ? leave() : setStep(step === "confirm" ? "method" : "amount"));

  return (
    <div className="screen has-sticky">
      <TopBar title={titles[step]} onBack={goBack} />
      <div className="steps-dots" aria-label={`Step ${["amount", "method", "confirm"].indexOf(step) + 1} of 3`}>
        {["amount", "method", "confirm"].map((s) => <span key={s} className={cx(s === step && "is-on")} />)}
      </div>

      {step === "amount" ? (
        <div className="pad redeem">
          {w ? (
            <p className="redeem-avail tnum">Available <strong>{formatNumber(w.available)}</strong> points · 1 point = {formatRupees(rate)}</p>
          ) : (
            <Skeleton h={20} w="70%" />
          )}
          <Field
            label="Points to redeem"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            className="field-xl"
            value={amount ? formatNumber(Number(amount)) : ""}
            onChange={(e) => {
              setAmount(e.target.value.replace(/\D/g, "").slice(0, 7));
              setError(null);
            }}
            onBlur={() => setTouched(true)}
            error={touched && amount ? amountError : null}
            suffix={
              <button type="button" className="text-link" onClick={() => w && setAmount(String(Math.min(w.available, w.cash?.max ?? w.available)))}>
                Redeem all
              </button>
            }
          />
          {w?.cash ? <p className="field-msg tnum">Between {formatNumber(w.cash.min)} and {formatNumber(w.cash.max)} points per request.</p> : null}
          <div className="redeem-preview" aria-live="polite">
            <div>
              <span>You will receive</span>
              <strong className="tnum">{formatRupees(n > 0 && !amountError ? n * rate : 0)}</strong>
            </div>
            <div>
              <span>Points left after</span>
              <strong className="tnum">{w ? formatNumber(Math.max(0, w.available - (n > 0 && !amountError ? n : 0))) : "—"}</strong>
            </div>
          </div>
        </div>
      ) : null}

      {step === "method" ? (
        <div className="pad">
          <Async state={methods}>
            {(list) => (
              <>
                {list.length ? (
                  <div className="method-list" role="radiogroup" aria-label="Payment method">
                    {list.map((m) => (
                      <button key={m.id} role="radio" aria-checked={methodId === m.id} className={cx("method", methodId === m.id && "is-selected")} onClick={() => setMethodId(m.id)}>
                        <span className="method-icon">{m.kind === "bank" ? <Landmark size={20} strokeWidth={1.6} /> : <Smartphone size={20} strokeWidth={1.6} />}</span>
                        <span className="method-body">
                          <strong>{m.title}</strong>
                          <span className="tnum">{m.subtitle}</span>
                        </span>
                        {m.verified ? <span className="method-verified"><BadgeCheck size={16} aria-hidden /> Verified</span> : null}
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={Landmark} title="Add where to receive money" body="Add a bank account or UPI ID. Money is sent only to accounts in your name." />
                )}
                <div className="btn-row">
                  <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/bank?return=redeem")}>Bank account</Button>
                  <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/upi?return=redeem")}>UPI ID</Button>
                </div>
              </>
            )}
          </Async>
        </div>
      ) : null}

      {step === "confirm" && method ? (
        <div className="pad">
          <div className="confirm-amount">
            <span>You will receive</span>
            <strong className="tnum">{formatRupees(n * rate)}</strong>
          </div>
          <KeyValue
            items={[
              ["Points to redeem", <span className="tnum">{formatNumber(n)}</span>],
              ["Paid to", `${method.title} ${method.subtitle}`],
              ["Account holder", method.holder],
              ["Processing fee", "None"],
              ["Points left after", <span className="tnum">{formatNumber(w.available - n)}</span>],
            ]}
          />
          <p className="caption">Points are held as soon as you confirm. If the transfer fails, they come back to your balance.</p>
          {error ? <Notice tone="error" icon={CircleAlert} title="Couldn't submit">{error.message}</Notice> : null}
        </div>
      ) : null}

      <StickyBar>
        {step === "amount" ? (
          <Button block disabled={!w || !!amountError} onClick={() => { setTouched(true); if (!amountError) setStep("method"); }}>Continue</Button>
        ) : step === "method" ? (
          <Button block disabled={!method} onClick={() => setStep("confirm")}>Continue</Button>
        ) : (
          <Button block loading={submitting} onClick={confirm}>Confirm redemption</Button>
        )}
      </StickyBar>
    </div>
  );
}

export function PaymentMethods() {
  const { navigate } = useRouter();
  const { invalidate, toast } = useApp();
  const state = useApi(() => api.paymentMethods(), []);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await api.removeMethod(removing.id);
      toast("Removed");
      setRemoving(null);
      invalidate();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="screen">
      <TopBar title="Bank and UPI" fallback="/wallet" />
      <Async state={state}>
        {(list) => (
          <div className="pad">
            {list.length ? (
              <div className="method-list">
                {list.map((m) => (
                  <div key={m.id} className="method is-static">
                    <span className="method-icon">{m.kind === "bank" ? <Landmark size={20} strokeWidth={1.6} /> : <Smartphone size={20} strokeWidth={1.6} />}</span>
                    <span className="method-body">
                      <strong>{m.title}</strong>
                      <span className="tnum">{m.subtitle}{m.ifsc ? ` · ${m.ifsc}` : ""}</span>
                      <span>{m.holder}</span>
                    </span>
                    <button className="icon-btn" aria-label={`Remove ${m.title} ${m.subtitle}`} onClick={() => setRemoving(m)}>
                      <Trash2 size={18} strokeWidth={1.75} aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Landmark} title="No accounts yet" body="Add a bank account or UPI ID to receive cash." />
            )}
            <div className="btn-row">
              <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/bank")}>Bank account</Button>
              <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/upi")}>UPI ID</Button>
            </div>
          </div>
        )}
      </Async>
      <Sheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove this account?"
        footer={<div className="btn-row"><Button variant="secondary" onClick={() => setRemoving(null)}>Keep</Button><Button variant="danger" loading={busy} onClick={remove}>Remove</Button></div>}
      >
        <p className="sheet-note">{removing?.title} {removing?.subtitle} will no longer be available for redemptions.</p>
      </Sheet>
    </div>
  );
}

function useReturn(query) {
  const { navigate, back } = useRouter();
  return () => (query.return === "redeem" ? back("/redeem") : back("/payment-methods"));
}

export function AddBank({ query }) {
  const { invalidate, toast } = useApp();
  const done = useReturn(query);
  const [f, setF] = useState({ holder: "", account: "", confirm: "", ifsc: "" });
  const [errors, setErrors] = useState({});
  const [bank, setBank] = useState(null);
  const [lookup, setLookup] = useState("idle");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const key = useMemo(() => newKey(), []);
  const set = (k) => (e) => {
    let v = e.target.value;
    if (k === "account" || k === "confirm") v = v.replace(/\D/g, "").slice(0, 18);
    if (k === "ifsc") v = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11);
    setF((x) => ({ ...x, [k]: v }));
    setErrors((x) => ({ ...x, [k]: null }));
  };

  useEffect(() => {
    setBank(null);
    if (f.ifsc.length !== 11) return setLookup("idle");
    if (validateIfsc(f.ifsc)) return setLookup("idle");
    let alive = true;
    setLookup("loading");
    api
      .lookupIfsc(f.ifsc)
      .then((b) => alive && (setBank(b), setLookup("ok")))
      .catch((e) => alive && (setLookup("error"), setErrors((x) => ({ ...x, ifsc: e.message }))));
    return () => {
      alive = false;
    };
  }, [f.ifsc]);

  const submit = async () => {
    const errs = {
      holder: validateAccountHolder(f.holder),
      account: validateAccountNumber(f.account),
      confirm: f.confirm !== f.account ? "Account numbers don't match" : null,
      ifsc: validateIfsc(f.ifsc) || (lookup === "error" ? errors.ifsc : null),
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean) || !bank) return;
    setSaving(true);
    setError(null);
    try {
      await api.addBank({ holder: f.holder, account: f.account, ifsc: f.ifsc }, key);
      invalidate();
      toast("Bank account added");
      done();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="screen has-sticky">
      <TopBar title="Add bank account" fallback="/payment-methods" />
      <div className="pad form">
        <Field label="Account holder name" autoComplete="name" value={f.holder} onChange={set("holder")} error={errors.holder} hint="As printed on your passbook" />
        <Field label="Account number" type="password" inputMode="numeric" autoComplete="off" value={f.account} onChange={set("account")} error={errors.account} />
        <Field label="Confirm account number" inputMode="numeric" autoComplete="off" value={f.confirm} onChange={set("confirm")} error={errors.confirm} onPaste={(e) => e.preventDefault()} />
        <Field
          label="IFSC code"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={f.ifsc}
          onChange={set("ifsc")}
          error={errors.ifsc}
          hint={lookup === "loading" ? "Checking IFSC…" : "11 characters, on your cheque book"}
        />
        {bank ? (
          <div className="resolved">
            <BadgeCheck size={18} aria-hidden />
            <span><strong>{bank.bank}</strong>{bank.branch}</span>
          </div>
        ) : null}
        {error ? <Notice tone="error" icon={CircleAlert}>{error}</Notice> : null}
        <p className="caption">Your account number is stored securely and shown only as the last four digits.</p>
      </div>
      <StickyBar>
        <Button block loading={saving} onClick={submit} disabled={lookup === "loading"}>Save account</Button>
      </StickyBar>
    </div>
  );
}

export function AddUpi({ query }) {
  const { invalidate, toast } = useApp();
  const done = useReturn(query);
  const [upi, setUpi] = useState("");
  const [error, setError] = useState(null);
  const [verified, setVerified] = useState(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const key = useMemo(() => newKey(), []);

  const verify = async () => {
    const err = validateUpi(upi);
    if (err) return setError(err);
    setChecking(true);
    setError(null);
    try {
      setVerified(await api.verifyUpi(upi));
    } catch (e) {
      setError(e.message);
    } finally {
      setChecking(false);
    }
  };
  const save = async () => {
    setSaving(true);
    try {
      await api.addUpi(upi, key);
      invalidate();
      toast("UPI ID added");
      done();
    } catch (e) {
      setError(e.message);
      setVerified(null);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="screen has-sticky">
      <TopBar title="Add UPI ID" fallback="/payment-methods" />
      <div className="pad form">
        <Field
          label="UPI ID"
          placeholder="name@upi"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={upi}
          onChange={(e) => { setUpi(e.target.value.trim()); setVerified(null); setError(null); }}
          error={error}
          suffix={<button type="button" className="text-link" onClick={verify} disabled={checking || !upi}>{checking ? "Checking…" : "Verify"}</button>}
        />
        {verified ? (
          <div className="resolved">
            <BadgeCheck size={18} aria-hidden />
            <span><strong>{verified.name}</strong>Verified for {verified.upi}</span>
          </div>
        ) : (
          <p className="caption">We'll check the name linked to this UPI ID before saving it.</p>
        )}
      </div>
      <StickyBar>
        <Button block disabled={!verified} loading={saving} onClick={save}>Save UPI ID</Button>
      </StickyBar>
    </div>
  );
}
