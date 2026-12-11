import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, HardHat, DraftingCompass, BrickWall, Check, Languages } from "lucide-react";
import { api, session, MOCK } from "../../api/client.js";
import { Button, Field, IconButton, cx, Notice } from "../../components/ui.jsx";
import { Logo } from "../../components/Logo.jsx";
import { normaliseMobile, validateMobile, validateOtp } from "../../lib/validation.js";
import { maskMobile } from "../../lib/format.js";
import { translate, LANGUAGES } from "../../lib/i18n.js";
import { DEMO_ACCOUNTS } from "../../data/seed.js";

const LANG_KEY = "adhikar.v2.lang";

export default function AuthFlow({ user, onSignedIn }) {
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || "en");
  const t = (k, f) => translate(lang, k, f);
  const initial = user && !user.role ? "role" : user?.needsProfile ? "setup" : "login";
  const [step, setStep] = useState(initial);
  const [mobile, setMobile] = useState("");
  const [otpInfo, setOtpInfo] = useState(null);
  const [current, setCurrent] = useState(user);

  const next = async (u) => {
    if (lang !== "en" && u.language !== lang) {
      try {
        u = await api.updateProfile({ language: lang });
      } catch {
        /* keep going with the default language */
      }
    }
    setCurrent(u);
    if (!u.role) setStep("role");
    else if (u.needsProfile) setStep("setup");
    else onSignedIn(u);
  };

  return (
    <div className="auth">
      {step === "login" && (
        <Login
          t={t}
          lang={lang}
          setLang={(l) => {
            setLang(l);
            localStorage.setItem(LANG_KEY, l);
          }}
          initial={mobile}
          onSent={(m, info) => {
            setMobile(m);
            setOtpInfo(info);
            setStep("otp");
          }}
        />
      )}
      {step === "otp" && (
        <Otp
          t={t}
          mobile={mobile}
          info={otpInfo}
          onBack={() => setStep("login")}
          onVerified={(token, u) => {
            session.set(token);
            next(u);
          }}
        />
      )}
      {step === "role" && <RoleSelect t={t} onDone={next} />}
      {step === "setup" && <ProfileSetup user={current} onDone={next} />}
    </div>
  );
}

function Login({ t, lang, setLang, initial, onSent }) {
  const [value, setValue] = useState(initial ? initial.replace(/(\d{5})(\d{5})/, "$1 $2") : "");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState(false);
  const digits = normaliseMobile(value);
  const valid = !validateMobile(value);

  const submit = async (e) => {
    e?.preventDefault();
    setTouched(true);
    const err = validateMobile(value);
    if (err) return setError(err);
    setLoading(true);
    setError(null);
    try {
      const info = await api.requestOtp(digits);
      onSent(digits, info);
    } catch (ex) {
      if (ex.code === "resend_too_soon") onSent(digits, { length: 6, resendIn: ex.wait, devCode: "123456" });
      else setError(ex.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-screen" onSubmit={submit} noValidate>
      <div className="auth-top">
        <Logo size={36} />
        <label className="lang-select">
          <Languages size={18} aria-hidden />
          <span className="sr-only">Language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="auth-body">
        <h1 className="auth-title">{t("auth.welcome")}</h1>
        <p className="auth-sub">{t("auth.enterMobile")}</p>
        <Field
          label={t("auth.mobile")}
          prefix="+91"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          name="mobile"
          placeholder="98765 43210"
          value={value}
          maxLength={14}
          autoFocus
          error={touched ? error : null}
          onChange={(e) => {
            const d = normaliseMobile(e.target.value);
            setValue(d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d);
            if (error) setError(null);
          }}
          onBlur={() => value && setTouched(true)}
        />
        {MOCK ? (
          <div className="demo-accounts">
            <p>Demo accounts</p>
            <div>
              {DEMO_ACCOUNTS.map((a) => (
                <button type="button" key={a.mobile} onClick={() => { setValue(`${a.mobile.slice(0, 5)} ${a.mobile.slice(5)}`); setError(null); }}>
                  <span>{a.label}</span>
                  <span className="tnum">{a.mobile.slice(0, 5)} {a.mobile.slice(5)}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      <div className="auth-foot">
        <Button type="submit" block loading={loading} disabled={!valid && touched}>
          {t("auth.continue")}
        </Button>
        <p className="auth-legal">
          By continuing you agree to the <a href="#/legal/terms" onClick={(e) => e.preventDefault()}>Terms</a> and <a href="#/legal/privacy" onClick={(e) => e.preventDefault()}>Privacy policy</a>.
        </p>
      </div>
    </form>
  );
}

function Otp({ t, mobile, info, onBack, onVerified }) {
  const length = info?.length || 6;
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [resendIn, setResendIn] = useState(info?.resendIn ?? 30);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState(null);
  const input = useRef(null);
  const submitted = useRef("");

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  // Web OTP API where supported (Android Chrome)
  useEffect(() => {
    if (!("OTPCredential" in window)) return;
    const ac = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ["sms"] }, signal: ac.signal })
      .then((otp) => otp?.code && setCode(otp.code.slice(0, length)))
      .catch(() => {});
    return () => ac.abort();
  }, [length]);

  const verify = async (value = code) => {
    const err = validateOtp(value, length);
    if (err) return setError(err);
    if (submitted.current === value && loading) return;
    submitted.current = value;
    setLoading(true);
    setError(null);
    try {
      const { token, user } = await api.verifyOtp(mobile, value);
      onVerified(token, user);
    } catch (ex) {
      setError(ex.message);
      if (ex.code === "too_many_attempts") setLocked(true);
      if (ex.code === "otp_incorrect" || ex.code === "otp_expired") {
        setCode("");
        input.current?.focus();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code.length === length && !locked) verify(code);
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  const resend = async () => {
    setResending(true);
    setError(null);
    try {
      const r = await api.requestOtp(mobile);
      setResendIn(r.resendIn);
      setLocked(false);
      setCode("");
      setNotice("We've sent a new code.");
    } catch (ex) {
      if (ex.wait) setResendIn(ex.wait);
      setError(ex.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <form className="auth-screen" onSubmit={(e) => { e.preventDefault(); verify(); }} noValidate>
      <div className="auth-top">
        <IconButton icon={ArrowLeft} label="Back" type="button" onClick={onBack} />
      </div>
      <div className="auth-body">
        <h1 className="auth-title">{t("auth.verify")}</h1>
        <p className="auth-sub">
          Enter the {length}-digit code sent to <span className="tnum nowrap">{maskMobile(mobile)}</span>.{" "}
          <button type="button" className="text-link" onClick={onBack}>{t("auth.change")}</button>
        </p>
        <label className={cx("otp", error && "has-error")} onClick={() => input.current?.focus()}>
          <span className="sr-only">One-time code</span>
          <input
            ref={input}
            value={code}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d*"
            maxLength={length}
            autoFocus
            disabled={locked}
            aria-invalid={!!error || undefined}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, length));
              setError(null);
              setNotice(null);
            }}
          />
          {Array.from({ length }, (_, i) => (
            <span key={i} className={cx("otp-cell", i === code.length && "is-caret", code[i] && "is-filled")} aria-hidden>
              {code[i] || ""}
            </span>
          ))}
        </label>
        {error ? <p className="field-msg is-error" role="alert">{error}</p> : null}
        {notice ? <p className="field-msg" role="status">{notice}</p> : null}
        <div className="otp-resend">
          {resendIn > 0 ? (
            <span className="tnum">Resend code in 0:{String(resendIn).padStart(2, "0")}</span>
          ) : (
            <button type="button" className="text-link" onClick={resend} disabled={resending}>
              {resending ? "Sending…" : t("auth.resend")}
            </button>
          )}
        </div>
        {MOCK && info?.devCode ? (
          <Notice tone="neutral" title="Development mode">
            No SMS is sent. Use code {info.devCode}.
          </Notice>
        ) : null}
      </div>
      <div className="auth-foot">
        <Button type="submit" block loading={loading} disabled={locked || code.length !== length}>
          {t("auth.verifyBtn")}
        </Button>
      </div>
    </form>
  );
}

const ROLES = [
  { id: "contractor", icon: HardHat, title: "role.contractor", body: "Manage your team, earn rewards and grow your business." },
  { id: "architect", icon: DraftingCompass, title: "role.architect", body: "Discover opportunities, products and exclusive rewards." },
  { id: "mason", icon: BrickWall, title: "role.mason", body: "Scan products, earn points and redeem cash." },
];

function RoleSelect({ t, onDone }) {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      onDone(await api.setRole(role));
    } catch (ex) {
      setError(ex.message);
      setLoading(false);
    }
  };
  return (
    <div className="auth-screen">
      <div className="auth-top"><span /></div>
      <div className="auth-body">
        <h1 className="auth-title">{t("auth.roleTitle")}</h1>
        <p className="auth-sub">{t("auth.roleSub")}</p>
        <div className="role-list" role="radiogroup" aria-label="Profession">
          {ROLES.map((r) => {
            const on = role === r.id;
            return (
              <button key={r.id} role="radio" aria-checked={on} className={cx("role-option", on && "is-selected")} onClick={() => setRole(r.id)}>
                <span className="role-icon"><r.icon size={24} strokeWidth={1.6} aria-hidden /></span>
                <span className="role-text">
                  <strong>{t(r.title)}</strong>
                  <span>{r.body}</span>
                </span>
                <span className="role-check" aria-hidden>{on ? <Check size={14} strokeWidth={3} /> : null}</span>
              </button>
            );
          })}
        </div>
        <p className="auth-note">Your profession is verified by Adhikar. It can't be changed later from the app.</p>
        {error ? <p className="field-msg is-error" role="alert">{error}</p> : null}
      </div>
      <div className="auth-foot">
        <Button block disabled={!role} loading={loading} onClick={submit}>{t("auth.continue")}</Button>
      </div>
    </div>
  );
}

function ProfileSetup({ user, onDone }) {
  const [name, setName] = useState(user?.name || "");
  const [city, setCity] = useState(user?.city || "");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Enter your full name");
    setLoading(true);
    try {
      onDone(await api.updateProfile({ name, city }));
    } catch (ex) {
      setError(ex.message);
      setLoading(false);
    }
  };
  return (
    <form className="auth-screen" onSubmit={submit} noValidate>
      <div className="auth-top"><span /></div>
      <div className="auth-body">
        <h1 className="auth-title">Tell us your name</h1>
        <p className="auth-sub">This is how your relationship manager and team will see you.</p>
        <Field label="Full name" autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} error={error} autoFocus />
        <Field label="City" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} hint="Optional" />
      </div>
      <div className="auth-foot">
        <Button type="submit" block loading={loading}>Continue</Button>
      </div>
    </form>
  );
}
