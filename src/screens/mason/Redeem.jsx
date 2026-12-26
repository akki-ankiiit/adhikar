import React, { useEffect, useMemo, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { ArrowLeft, Landmark, Smartphone, Plus, Trash2, BadgeCheck, CircleAlert, Download, ChevronRight, Check, ShieldCheck } from "lucide-react";
import { api, newKey } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, EmptyState, Field, IconButton, KeyValue, Notice, Sheet, Skeleton, StickyBar, TopBar, cx } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";
import { formatNumber, formatDateTime } from "../../lib/format.js";
import { saveReceipt } from "../../lib/receipt.js";
import ReceiptPrinter from "../../components/kokonutui/receipt-printer.tsx";
import { MACHINE_AT_BOTTOM } from "../../components/kokonutui/machine.ts";
import { Logo } from "../../components/Logo.jsx";
import { Rupees } from "../../components/Rupees.jsx";
import GoldCoin from "../../components/GoldCoin.jsx";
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

const STEPS = [["amount", "Amount"], ["method", "Account"], ["confirm", "Review"]];

/** Shared header for the three steps: back, a labelled step bar, and the coin with the number that matters */
function RedeemHero({ step, onBack, children }) {
  const t = useT();
  const at = STEPS.findIndex(([k]) => k === step);
  return (
    <section className={cx("rd-hero", `is-${step}`)}>
      <header className="rd-bar">
        <IconButton icon={ArrowLeft} label={t("Back")} onClick={onBack} />
        <h1>{t("Redeem cash")}</h1>
        <ol className="rd-dots" aria-label={t("Step {n} of {total}: {label}", { n: at + 1, total: STEPS.length, label: t(STEPS[at][1]) })}>
          {STEPS.map(([k, label], i) => (
            <li key={k} className={cx(i === at && "is-current", i < at && "is-done")} aria-current={i === at ? "step" : undefined}>
              <span className="sr-only">{t(label)}</span>
            </li>
          ))}
        </ol>
      </header>
      {children}
    </section>
  );
}

export function Redeem() {
  const t = useT();
  const { navigate, back } = useRouter();
  const { invalidate, toast } = useApp();
  const wallet = useApi(() => api.wallet(), []);
  const methods = useApi(() => api.paymentMethods(), []);
  const draft = useMemo(readDraft, []);
  const [step, setStep] = useState(["amount", "method", "confirm"].includes(draft.step) ? draft.step : "amount");
  const [amount, setAmount] = useState(draft.amount || "");
  const [methodId, setMethodId] = useState(draft.methodId || null);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const key = useMemo(() => newKey(), [amount, methodId]);

  useEffect(() => {
    if (step !== "done" && step !== "sending") writeDraft({ step, amount, methodId });
  }, [step, amount, methodId]);

  useEffect(() => {
    if (methods.data && !methodId && methods.data[0]) setMethodId(methods.data[0].id);
  }, [methods.data, methodId]);

  const w = wallet.data;
  const rate = w?.cash?.rate ?? 1;
  const cash = (Number(amount) || 0) * rate;
  const n = Number(amount);
  const amountError = w ? validateRedeemAmount(amount, { available: w.available, min: w.cash?.min, max: w.cash?.max }) : null;
  const method = methods.data?.find((m) => m.id === methodId);
  const amountInput = useRef(null);
  const amountText = amount ? formatNumber(Number(amount)) : "";
  const valid = n > 0 && !amountError;
  const cap = w ? Math.min(w.available, w.cash?.max ?? w.available) : 0;
  const quick = w && cap >= (w.cash?.min || 0)
    ? [500, 1000, 1500]
        .filter((v) => v >= (w.cash?.min || 1) && v < cap)
        .map((v) => ({ label: formatNumber(v), value: v }))
        .concat({ label: t("Max"), value: cap })
    : [];

  const leave = () => {
    sessionStorage.removeItem(DRAFT);
    back("/wallet");
  };

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    setStep("sending");
    const started = Date.now();
    try {
      const r = await api.createRedemption(n, methodId, key);
      // Give the coin at least two flips, so the hand-off never flashes
      await new Promise((ok) => setTimeout(ok, Math.max(0, 1700 - (Date.now() - started))));
      sessionStorage.removeItem(DRAFT);
      setResult(r);
      setStep("done");
      invalidate();
    } catch (e) {
      setError(e);
      setStep("confirm");
      if (e.code === "insufficient") invalidate();
    } finally {
      setSubmitting(false);
    }
  };

  // Sending and done share one stage, so the coin keeps flipping and then lands in place
  if ((step === "sending" || step === "done") && (result || method)) {
    return <RedeemResult step={step} result={result} cash={cash} method={method} navigate={navigate} toast={toast} />;
  }

  const goBack = () => (step === "amount" ? leave() : setStep(step === "confirm" ? "method" : "amount"));
  const youGet = (
    <div className="rd-sum">
      <GoldCoin size={72} />
      <p className="rd-sum-label">{t("You get")}</p>
      <p className="rd-sum-value tnum"><Rupees value={cash} /></p>
    </div>
  );

  return (
    <div className="screen has-sticky rd">
      <RedeemHero step={step} onBack={goBack}>
        {step === "amount" ? (
          <div className="rd-sum is-coin">
            <GoldCoin size={88} />
          </div>
        ) : (
          youGet
        )}
      </RedeemHero>

      {step === "amount" ? (
        <div className="rd-body rd-amount">
          <div className="rd-stage" onClick={() => amountInput.current?.focus()}>
            <p className="rd-prompt">{t("Enter points")}</p>
            <div className={cx("redeem-input", touched && amount && amountError && "has-error")}>
              <label htmlFor="redeem-points" className="sr-only">{t("Points to redeem")}</label>
              <input
                id="redeem-points"
                ref={amountInput}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={amountText}
                style={{ width: `${Math.max(amountText.length, 1) + 0.4}ch` }}
                aria-invalid={(touched && amount && !!amountError) || undefined}
                aria-describedby="redeem-msg"
                onChange={(e) => {
                  setAmount(e.target.value.replace(/\D/g, "").slice(0, 7));
                  setError(null);
                }}
                onBlur={() => setTouched(true)}
              />
              <span className="redeem-unit">{t("points")}</span>
            </div>
            <p className={cx("rd-worth tnum", valid && "is-ready")} aria-live="polite">
              {valid ? <>{t("You get")} <Rupees value={cash} /></> : <>{t("1 point =")} <Rupees value={rate} /></>}
            </p>
            <p id="redeem-msg" className={cx("redeem-msg tnum", touched && amount && amountError && "is-error")} role={touched && amount && amountError ? "alert" : undefined}>
              {touched && amount && amountError
                ? t(amountError)
                : w?.cash
                  ? t("{min} – {max} points per request", { min: formatNumber(w.cash.min), max: formatNumber(w.cash.max) })
                  : "\u00a0"}
            </p>
          </div>
          <div className="rd-foot">
            {quick.length ? (
              <div className="redeem-quick" role="group" aria-label={t("Quick amounts")}>
                {quick.map((q) => (
                  <button key={q.label} type="button" className={cx("chip", Number(amount) === q.value && "is-active")} onClick={() => { setAmount(String(q.value)); setTouched(true); setError(null); }}>
                    {q.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="rd-balance" aria-live="polite">
              <p className="rd-balance-label">{t("Balance after redeeming")}</p>
              <p className={cx("rd-balance-value tnum", valid && "is-changed")}>{w ? formatNumber(Math.max(0, w.available - (valid ? n : 0))) : <Skeleton h={38} w={96} r={8} />}</p>
            </div>
          </div>
        </div>
      ) : null}

      {step === "method" ? (
        <div className="rd-body rd-method">
          <h2 className="rd-heading">{t("Send it to")}</h2>
          <Async state={methods}>
            {(list) => (
              <>
                {list.length ? (
                  <div className="rd-list" role="radiogroup" aria-label={t("Payment method")}>
                    {list.map((m) => (
                      <button key={m.id} role="radio" aria-checked={methodId === m.id} className={cx("rd-opt", methodId === m.id && "is-selected")} onClick={() => setMethodId(m.id)}>
                        <span className="rd-opt-icon">{m.kind === "bank" ? <Landmark size={20} strokeWidth={1.75} aria-hidden /> : <Smartphone size={20} strokeWidth={1.75} aria-hidden />}</span>
                        <span className="rd-opt-body">
                          <strong>{t(m.title)}</strong>
                          <span className="tnum">
                            {t(m.subtitle)}
                            {m.verified ? <span className="rd-verified"><BadgeCheck size={14} strokeWidth={2} aria-hidden /> {t("Verified")}</span> : null}
                          </span>
                        </span>
                        <span className="rd-radio" aria-hidden="true">{methodId === m.id ? <Check size={14} strokeWidth={3} /> : null}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={Landmark} title={t("Add an account")} body={t("Bank or UPI in your name")} />
                )}
                <h2 className="rd-heading is-small">{t("Add new")}</h2>
                <div className="rd-list">
                  <button className="rd-opt" onClick={() => navigate("/payment-methods/bank?return=redeem")}>
                    <span className="rd-opt-icon is-quiet"><Plus size={20} strokeWidth={1.75} aria-hidden /></span>
                    <span className="rd-opt-body"><strong>{t("Bank account")}</strong></span>
                    <ChevronRight size={18} className="row-chevron" aria-hidden />
                  </button>
                  <button className="rd-opt" onClick={() => navigate("/payment-methods/upi?return=redeem")}>
                    <span className="rd-opt-icon is-quiet"><Plus size={20} strokeWidth={1.75} aria-hidden /></span>
                    <span className="rd-opt-body"><strong>{t("UPI ID")}</strong></span>
                    <ChevronRight size={18} className="row-chevron" aria-hidden />
                  </button>
                </div>
              </>
            )}
          </Async>
          <p className="rd-note rd-foot"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden /> {t("Paid straight to your account")}</p>
        </div>
      ) : null}

      {step === "confirm" && method ? (
        <div className="rd-body rd-review">
          <h2 className="rd-heading">{t("Review")}</h2>
          <dl className="rd-card">
            <div>
              <dt>{t("Points")}</dt>
              <dd className="tnum">{formatNumber(n)}</dd>
            </div>
            <div>
              <dt>{t("Send to")}</dt>
              <dd>{t(method.title)}<span className="tnum">{t(method.subtitle)}</span></dd>
            </div>
            <div>
              <dt>{t("Fee")}</dt>
              <dd>{t("None")}</dd>
            </div>
            <div>
              <dt>{t("Left after")}</dt>
              <dd className="tnum">{formatNumber(w.available - n)}</dd>
            </div>
          </dl>
          {error ? <Notice tone="error" icon={CircleAlert} title={t("Couldn't submit")}>{t(error.message)}</Notice> : null}
          <p className="rd-note rd-foot"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden /> {t("If the transfer fails, your points come back")}</p>
        </div>
      ) : null}

      <StickyBar>
        {step === "amount" ? (
          <Button block disabled={!w || !!amountError} onClick={() => { setTouched(true); if (!amountError) setStep("method"); }}>{t("Continue")}</Button>
        ) : step === "method" ? (
          <Button block disabled={!method} onClick={() => setStep("confirm")}>{t("Continue")}</Button>
        ) : (
          <Button block loading={submitting} onClick={confirm}>{t("Redeem")} <Rupees value={cash} /></Button>
        )}
      </StickyBar>
    </div>
  );
}

/**
 * Sending, then done, on one stage. The coin flips while the request runs,
 * lands face-forward when it succeeds, and only then the result and receipt appear.
 */
function RedeemResult({ step, result, cash: pendingCash, method, navigate, toast }) {
  const t = useT();
  const [landed, setLanded] = useState(false);
  const sending = step === "sending";
  const failed = ["failed", "rejected"].includes(result?.status);
  const waiting = ["pending", "processing"].includes(result?.status);
  const cash = result?.cash ?? pendingCash;
  const dest = result?.destination || method;

  const receipt = result
    ? {
        merchant: "Adhikar",
        order: result.reference,
        date: formatDateTime(result.createdAt),
        items: [{ name: t("Cash redeemed"), quantity: 1, price: result.cash }],
        details: [
          [t("Points used"), formatNumber(result.points)],
          [t("Paid to"), t(result.destination.title)],
          [t("Account"), t(result.destination.subtitle)],
          [t("Status"), failed ? t("Failed") : t("Paid")],
          [t("Points left"), formatNumber(result.balance)],
        ],
        total: result.cash,
        currency: "₹",
        footer: failed ? t("Points returned to your wallet") : t("Paid successfully"),
        formatMoney: formatNumber,
      }
    : null;

  const save = async () => {
    try {
      await saveReceipt(receipt, `Adhikar-receipt-${result.reference}.png`);
      toast(t("Receipt saved"));
    } catch (e) {
      toast(t(e.message), "error");
    }
  };

  return (
    <div className={cx("screen rd-result", landed && "is-landed")} aria-busy={sending || undefined}>
      <section className={cx("rd-hero rd-result-hero", landed && !failed && "is-ok")}>
        <span className="rd-result-coin">
          <GoldCoin size={landed ? 96 : 128} motion={sending ? "spin" : "settle"} onSettled={() => setLanded(true)} />
          <span className={cx("rd-badge", failed && "is-failed")} aria-hidden="true">
            {waiting ? <Clock size={20} /> : failed ? <CircleAlert size={18} strokeWidth={2.5} /> : <Check size={18} strokeWidth={3} />}
          </span>
        </span>
        <div className="rd-result-text" role="status" aria-live="polite">
          {landed ? (
            <>
              <p className="rd-sum-label">{waiting ? t(result.status === "pending" ? "Awaiting review" : "Processing") : failed ? t("Transfer failed") : t("Cash sent")}</p>
              <h1 className="rd-sum-value tnum"><Rupees value={cash} /></h1>
              <p className="rd-sum-sub">
                {waiting ? t("Your points are on hold. Track this request in your wallet.") : failed ? t("Your points are back in your wallet") : <>{t("Paid to {bank}", { bank: t(dest.title) })} <span className="tnum">{t(dest.subtitle)}</span></>}
              </p>
            </>
          ) : (
            <>
              <p className="rd-sum-label">{t("Sending")}</p>
              <h1 className="rd-sum-value tnum"><Rupees value={cash} /></h1>
              <p className="rd-sum-sub">
                {t("To {bank}", { bank: t(dest?.title) })} <span className="tnum">{t(dest?.subtitle)}</span>
              </p>
            </>
          )}
        </div>
      </section>
      {landed && receipt ? (
        <>
          <dl className="rd-card rd-result-card">
            <div>
              <dt>{t(waiting ? "Points on hold" : "Points used")}</dt>
              <dd className="tnum">{formatNumber(result.points)}</dd>
            </div>
            <div>
              <dt>{t(waiting || failed ? "Account" : "Paid to")}</dt>
              <dd>{t(result.destination.title)}<span className="tnum">{t(result.destination.subtitle)}</span></dd>
            </div>
            <div>
              <dt>{t("Reference")}</dt>
              <dd className="tnum">{result.reference}</dd>
            </div>
            <div>
              <dt>{t("Points left")}</dt>
              <dd className="tnum">{formatNumber(result.balance)}</dd>
            </div>
          </dl>
          {!waiting && !failed && <div className="rd-machine">
            <ReceiptPrinter
              className={MACHINE_AT_BOTTOM}
              merchant={receipt.merchant}
              logo={<Logo size={22} fixed />}
              order={receipt.order}
              date={receipt.date}
              items={receipt.items}
              details={receipt.details}
              footer={receipt.footer}
              formatMoney={receipt.formatMoney}
              currency="₹"
              tax={0}
              showSubtotal={false}
              tone={receipt.tone}
            />
          </div>}
          <StickyBar className="rd-result-actions">
            {waiting || failed ? <Button variant="secondary" onClick={() => navigate(`/wallet/transactions/${result.transactionId}`, { replace: true })}>{t("Details")}</Button> : <Button variant="secondary" icon={Download} onClick={save}>{t("Save")}</Button>}
            <Button block onClick={() => navigate("/", { replace: true })}>{t("Done")}</Button>
          </StickyBar>
        </>
      ) : null}
    </div>
  );
}

export function PaymentMethods() {
  const t = useT();
  const { navigate } = useRouter();
  const { invalidate, toast } = useApp();
  const state = useApi(() => api.paymentMethods(), []);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await api.removeMethod(removing.id);
      toast(t("Removed"));
      setRemoving(null);
      invalidate();
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="screen">
      <TopBar title={t("Bank and UPI")} fallback="/wallet" />
      <Async state={state}>
        {(list) => (
          <div className="pad">
            {list.length ? (
              <div className="method-list">
                {list.map((m) => (
                  <div key={m.id} className="method is-static">
                    <span className="method-icon">{m.kind === "bank" ? <Landmark size={20} strokeWidth={1.6} /> : <Smartphone size={20} strokeWidth={1.6} />}</span>
                    <span className="method-body">
                      <strong>{t(m.title)}</strong>
                      <span className="tnum">{t(m.subtitle)}{m.ifsc ? ` · ${m.ifsc}` : ""}</span>
                      <span>{m.holder}</span>
                    </span>
                    <button className="icon-btn" aria-label={t("Remove {account}", { account: `${t(m.title)} ${t(m.subtitle)}` })} onClick={() => setRemoving(m)}>
                      <Trash2 size={18} strokeWidth={1.75} aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Landmark} title={t("No accounts yet")} />
            )}
            <div className="btn-row">
              <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/bank")}>{t("Bank")}</Button>
              <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/upi")}>{t("UPI")}</Button>
            </div>
          </div>
        )}
      </Async>
      <Sheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t("Remove account?")}
        footer={<div className="btn-row"><Button variant="secondary" onClick={() => setRemoving(null)}>{t("Keep")}</Button><Button variant="danger" loading={busy} onClick={remove}>{t("Remove")}</Button></div>}
      >
        <p className="sheet-note">{removing ? t(removing.title) : null} {removing ? t(removing.subtitle) : null}</p>
      </Sheet>
    </div>
  );
}

function useReturn(query) {
  const { navigate, back } = useRouter();
  return () => (query.return === "redeem" ? back("/redeem") : back("/payment-methods"));
}

export function AddBank({ query }) {
  const t = useT();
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
      .catch((e) => alive && (setLookup("error"), setErrors((x) => ({ ...x, ifsc: t(e.message) }))));
    return () => {
      alive = false;
    };
  }, [f.ifsc]);

  const submit = async () => {
    const errs = {
      holder: t(validateAccountHolder(f.holder)),
      account: t(validateAccountNumber(f.account)),
      confirm: f.confirm !== f.account ? t("Account numbers don't match") : null,
      ifsc: t(validateIfsc(f.ifsc)) || (lookup === "error" ? errors.ifsc : null),
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean) || !bank) return;
    setSaving(true);
    setError(null);
    try {
      await api.addBank({ holder: f.holder, account: f.account, ifsc: f.ifsc }, key);
      invalidate();
      toast(t("Bank account added"));
      done();
    } catch (e) {
      setError(t(e.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="screen has-sticky">
      <TopBar title={t("Add bank")} fallback="/payment-methods" />
      <div className="pad form">
        <Field label={t("Name")} autoComplete="name" value={f.holder} onChange={set("holder")} error={errors.holder} hint={t("As on passbook")} />
        <Field label={t("Account number")} type="password" inputMode="numeric" autoComplete="off" value={f.account} onChange={set("account")} error={errors.account} />
        <Field label={t("Re-enter account number")} inputMode="numeric" autoComplete="off" value={f.confirm} onChange={set("confirm")} error={errors.confirm} onPaste={(e) => e.preventDefault()} />
        <Field
          label={t("IFSC code")}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={f.ifsc}
          onChange={set("ifsc")}
          error={errors.ifsc}
          hint={lookup === "loading" ? t("Checking…") : t("On your cheque book")}
        />
        {bank ? (
          <div className="resolved">
            <BadgeCheck size={18} aria-hidden />
            <span><strong>{bank.bank}</strong>{bank.branch}</span>
          </div>
        ) : null}
        {error ? <Notice tone="error" icon={CircleAlert}>{error}</Notice> : null}
        <p className="caption">{t("Only the last 4 digits are shown")}</p>
      </div>
      <StickyBar>
        <Button block loading={saving} onClick={submit} disabled={lookup === "loading"}>{t("Save")}</Button>
      </StickyBar>
    </div>
  );
}

export function AddUpi({ query }) {
  const t = useT();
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
    if (err) return setError(t(err));
    setChecking(true);
    setError(null);
    try {
      setVerified(await api.verifyUpi(upi));
    } catch (e) {
      setError(t(e.message));
    } finally {
      setChecking(false);
    }
  };
  const save = async () => {
    setSaving(true);
    try {
      await api.addUpi(upi, key);
      invalidate();
      toast(t("UPI ID added"));
      done();
    } catch (e) {
      setError(t(e.message));
      setVerified(null);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="screen has-sticky">
      <TopBar title={t("Add UPI ID")} fallback="/payment-methods" />
      <div className="pad form">
        <Field
          label={t("UPI ID")}
          placeholder="name@upi"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={upi}
          onChange={(e) => { setUpi(e.target.value.trim()); setVerified(null); setError(null); }}
          error={error}
          suffix={<button type="button" className="text-link" onClick={verify} disabled={checking || !upi}>{checking ? t("Checking…") : t("Verify")}</button>}
        />
        {verified ? (
          <div className="resolved">
            <BadgeCheck size={18} aria-hidden />
            <span><strong>{verified.name}</strong>{t("Verified")}</span>
          </div>
        ) : null}
      </div>
      <StickyBar>
        <Button block disabled={!verified} loading={saving} onClick={save}>{t("Save")}</Button>
      </StickyBar>
    </div>
  );
}
