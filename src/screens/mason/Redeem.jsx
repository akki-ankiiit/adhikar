import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Landmark, Smartphone, Plus, Trash2, BadgeCheck, CircleAlert, Download, ChevronRight, Check, ShieldCheck } from "lucide-react";
import { api, newKey } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, EmptyState, Field, IconButton, KeyValue, Notice, Sheet, Skeleton, StickyBar, TopBar, cx } from "../../components/ui.jsx";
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
  const at = STEPS.findIndex(([k]) => k === step);
  return (
    <section className={cx("rd-hero", `is-${step}`)}>
      <header className="rd-bar">
        <IconButton icon={ArrowLeft} label="Back" onClick={onBack} />
        <h1>Redeem cash</h1>
        <ol className="rd-dots" aria-label={`Step ${at + 1} of ${STEPS.length}: ${STEPS[at][1]}`}>
          {STEPS.map(([k, label], i) => (
            <li key={k} className={cx(i === at && "is-current", i < at && "is-done")} aria-current={i === at ? "step" : undefined}>
              <span className="sr-only">{label}</span>
            </li>
          ))}
        </ol>
      </header>
      {children}
    </section>
  );
}

export function Redeem() {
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
  const key = useMemo(() => newKey(), [step === "confirm"]); // eslint-disable-line react-hooks/exhaustive-deps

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
        .concat({ label: "Max", value: cap })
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
      <p className="rd-sum-label">You get</p>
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
            <p className="rd-prompt">Enter points</p>
            <div className={cx("redeem-input", touched && amount && amountError && "has-error")}>
              <label htmlFor="redeem-points" className="sr-only">Points to redeem</label>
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
              <span className="redeem-unit">points</span>
            </div>
            <p className={cx("rd-worth tnum", valid && "is-ready")} aria-live="polite">
              {valid ? <>You get <Rupees value={cash} /></> : <>1 point = <Rupees value={rate} /></>}
            </p>
            <p id="redeem-msg" className={cx("redeem-msg tnum", touched && amount && amountError && "is-error")} role={touched && amount && amountError ? "alert" : undefined}>
              {touched && amount && amountError
                ? amountError
                : w?.cash
                  ? `${formatNumber(w.cash.min)} – ${formatNumber(w.cash.max)} points per request`
                  : "\u00a0"}
            </p>
          </div>
          <div className="rd-foot">
            {quick.length ? (
              <div className="redeem-quick" role="group" aria-label="Quick amounts">
                {quick.map((q) => (
                  <button key={q.label} type="button" className={cx("chip", Number(amount) === q.value && "is-active")} onClick={() => { setAmount(String(q.value)); setTouched(true); setError(null); }}>
                    {q.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="rd-balance" aria-live="polite">
              <p className="rd-balance-label">Balance after redeeming</p>
              <p className={cx("rd-balance-value tnum", valid && "is-changed")}>{w ? formatNumber(Math.max(0, w.available - (valid ? n : 0))) : <Skeleton h={38} w={96} r={8} />}</p>
            </div>
          </div>
        </div>
      ) : null}

      {step === "method" ? (
        <div className="rd-body rd-method">
          <h2 className="rd-heading">Send it to</h2>
          <Async state={methods}>
            {(list) => (
              <>
                {list.length ? (
                  <div className="rd-list" role="radiogroup" aria-label="Payment method">
                    {list.map((m) => (
                      <button key={m.id} role="radio" aria-checked={methodId === m.id} className={cx("rd-opt", methodId === m.id && "is-selected")} onClick={() => setMethodId(m.id)}>
                        <span className="rd-opt-icon">{m.kind === "bank" ? <Landmark size={20} strokeWidth={1.75} aria-hidden /> : <Smartphone size={20} strokeWidth={1.75} aria-hidden />}</span>
                        <span className="rd-opt-body">
                          <strong>{m.title}</strong>
                          <span className="tnum">
                            {m.subtitle}
                            {m.verified ? <span className="rd-verified"><BadgeCheck size={14} strokeWidth={2} aria-hidden /> Verified</span> : null}
                          </span>
                        </span>
                        <span className="rd-radio" aria-hidden="true">{methodId === m.id ? <Check size={14} strokeWidth={3} /> : null}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={Landmark} title="Add an account" body="Bank or UPI in your name" />
                )}
                <h2 className="rd-heading is-small">Add new</h2>
                <div className="rd-list">
                  <button className="rd-opt" onClick={() => navigate("/payment-methods/bank?return=redeem")}>
                    <span className="rd-opt-icon is-quiet"><Plus size={20} strokeWidth={1.75} aria-hidden /></span>
                    <span className="rd-opt-body"><strong>Bank account</strong></span>
                    <ChevronRight size={18} className="row-chevron" aria-hidden />
                  </button>
                  <button className="rd-opt" onClick={() => navigate("/payment-methods/upi?return=redeem")}>
                    <span className="rd-opt-icon is-quiet"><Plus size={20} strokeWidth={1.75} aria-hidden /></span>
                    <span className="rd-opt-body"><strong>UPI ID</strong></span>
                    <ChevronRight size={18} className="row-chevron" aria-hidden />
                  </button>
                </div>
              </>
            )}
          </Async>
          <p className="rd-note rd-foot"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden /> Paid straight to your account</p>
        </div>
      ) : null}

      {step === "confirm" && method ? (
        <div className="rd-body rd-review">
          <h2 className="rd-heading">Review</h2>
          <dl className="rd-card">
            <div>
              <dt>Points</dt>
              <dd className="tnum">{formatNumber(n)}</dd>
            </div>
            <div>
              <dt>Send to</dt>
              <dd>{method.title}<span className="tnum">{method.subtitle}</span></dd>
            </div>
            <div>
              <dt>Fee</dt>
              <dd>None</dd>
            </div>
            <div>
              <dt>Left after</dt>
              <dd className="tnum">{formatNumber(w.available - n)}</dd>
            </div>
          </dl>
          {error ? <Notice tone="error" icon={CircleAlert} title="Couldn't submit">{error.message}</Notice> : null}
          <p className="rd-note rd-foot"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden /> If the transfer fails, your points come back</p>
        </div>
      ) : null}

      <StickyBar>
        {step === "amount" ? (
          <Button block disabled={!w || !!amountError} onClick={() => { setTouched(true); if (!amountError) setStep("method"); }}>Continue</Button>
        ) : step === "method" ? (
          <Button block disabled={!method} onClick={() => setStep("confirm")}>Continue</Button>
        ) : (
          <Button block loading={submitting} onClick={confirm}>Redeem <Rupees value={cash} /></Button>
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
  const [landed, setLanded] = useState(false);
  const sending = step === "sending";
  const failed = result?.status === "failed";
  const cash = result?.cash ?? pendingCash;
  const dest = result?.destination || method;

  const receipt = result
    ? {
        merchant: "Adhikar",
        order: result.reference,
        date: formatDateTime(result.createdAt),
        items: [{ name: "Cash redeemed", quantity: 1, price: result.cash }],
        details: [
          ["Points used", formatNumber(result.points)],
          ["Paid to", result.destination.title],
          ["Account", result.destination.subtitle],
          ["Status", failed ? "Failed" : "Paid"],
          ["Points left", formatNumber(result.balance)],
        ],
        total: result.cash,
        currency: "₹",
        footer: failed ? "Points returned to your wallet" : "Paid successfully",
        formatMoney: formatNumber,
      }
    : null;

  const save = async () => {
    try {
      await saveReceipt(receipt, `Adhikar-receipt-${result.reference}.png`);
      toast("Receipt saved");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className={cx("screen rd-result", landed && "is-landed")} aria-busy={sending || undefined}>
      <section className="rd-hero rd-result-hero">
        <span className="rd-result-coin">
          <GoldCoin size={landed ? 96 : 128} motion={sending ? "spin" : "settle"} onSettled={() => setLanded(true)} />
          <span className={cx("rd-badge", failed && "is-failed")} aria-hidden="true">
            {failed ? <CircleAlert size={18} strokeWidth={2.5} /> : <Check size={18} strokeWidth={3} />}
          </span>
        </span>
        <div className="rd-result-text" role="status" aria-live="polite">
          {landed ? (
            <>
              <p className="rd-sum-label">{failed ? "Transfer failed" : "Cash sent"}</p>
              <h1 className="rd-sum-value tnum"><Rupees value={cash} /></h1>
              <p className="rd-sum-sub">
                {failed ? "Your points are back in your wallet" : <>Paid to {dest.title} <span className="tnum">{dest.subtitle}</span></>}
              </p>
            </>
          ) : (
            <>
              <p className="rd-sum-label">Sending</p>
              <h1 className="rd-sum-value tnum"><Rupees value={cash} /></h1>
              <p className="rd-sum-sub">
                To {dest?.title} <span className="tnum">{dest?.subtitle}</span>
              </p>
            </>
          )}
        </div>
      </section>
      {landed && receipt ? (
        <>
          <dl className="rd-card rd-result-card">
            <div>
              <dt>Points used</dt>
              <dd className="tnum">{formatNumber(result.points)}</dd>
            </div>
            <div>
              <dt>Paid to</dt>
              <dd>{result.destination.title}<span className="tnum">{result.destination.subtitle}</span></dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd className="tnum">{result.reference}</dd>
            </div>
            <div>
              <dt>Points left</dt>
              <dd className="tnum">{formatNumber(result.balance)}</dd>
            </div>
          </dl>
          <div className="rd-machine">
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
            />
          </div>
          <StickyBar className="rd-result-actions">
            <Button variant="secondary" icon={Download} onClick={save}>Save</Button>
            <Button block onClick={() => navigate("/", { replace: true })}>Done</Button>
          </StickyBar>
        </>
      ) : null}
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
              <EmptyState icon={Landmark} title="No accounts yet" />
            )}
            <div className="btn-row">
              <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/bank")}>Bank</Button>
              <Button variant="secondary" icon={Plus} onClick={() => navigate("/payment-methods/upi")}>UPI</Button>
            </div>
          </div>
        )}
      </Async>
      <Sheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove account?"
        footer={<div className="btn-row"><Button variant="secondary" onClick={() => setRemoving(null)}>Keep</Button><Button variant="danger" loading={busy} onClick={remove}>Remove</Button></div>}
      >
        <p className="sheet-note">{removing?.title} {removing?.subtitle}</p>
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
      <TopBar title="Add bank" fallback="/payment-methods" />
      <div className="pad form">
        <Field label="Name" autoComplete="name" value={f.holder} onChange={set("holder")} error={errors.holder} hint="As on passbook" />
        <Field label="Account number" type="password" inputMode="numeric" autoComplete="off" value={f.account} onChange={set("account")} error={errors.account} />
        <Field label="Re-enter account number" inputMode="numeric" autoComplete="off" value={f.confirm} onChange={set("confirm")} error={errors.confirm} onPaste={(e) => e.preventDefault()} />
        <Field
          label="IFSC code"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={f.ifsc}
          onChange={set("ifsc")}
          error={errors.ifsc}
          hint={lookup === "loading" ? "Checking…" : "On your cheque book"}
        />
        {bank ? (
          <div className="resolved">
            <BadgeCheck size={18} aria-hidden />
            <span><strong>{bank.bank}</strong>{bank.branch}</span>
          </div>
        ) : null}
        {error ? <Notice tone="error" icon={CircleAlert}>{error}</Notice> : null}
        <p className="caption">Only the last 4 digits are shown</p>
      </div>
      <StickyBar>
        <Button block loading={saving} onClick={submit} disabled={lookup === "loading"}>Save</Button>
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
            <span><strong>{verified.name}</strong>Verified</span>
          </div>
        ) : null}
      </div>
      <StickyBar>
        <Button block disabled={!verified} loading={saving} onClick={save}>Save</Button>
      </StickyBar>
    </div>
  );
}
