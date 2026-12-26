import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  Flashlight,
  FlashlightOff,
  Keyboard,
  CircleHelp,
  CircleCheck,
  CircleX,
  CameraOff,
  WifiOff,
  Clock,
  ImagePlus,
} from "lucide-react";
import { api, newKey, MOCK } from "../../api/client.js";
import { useApp, haptic } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Button, Field, IconButton, Img, Sheet, Spinner, cx } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";
import { formatNumber } from "../../lib/format.js";
import GoldCoin from "../../components/GoldCoin.jsx";
import ProductViewer from "../../components/ProductViewer.jsx";
import { img, PRODUCT_MODELS } from "../../data/media.js";
import { parseJoinCode } from "../team/shared.jsx";
import { qrReader } from "./qrReader.js";
import { couponCode } from "../../lib/coupon.js";

/**
 * QR scan and earn. Uses the camera with the native BarcodeDetector where
 * available; a typed code is always accepted as a fallback. Every code is
 * validated and credited by the server exactly once.
 */
export default function Scan({ query }) {
  const team = query?.team === "1";
  const t = useT();
  const { back, navigate } = useRouter();
  const { invalidate } = useApp();
  const video = useRef(null);
  const stream = useRef(null);
  const photo = useRef(null);
  const [reading, setReading] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [retry, setRetry] = useState(0);
  const busy = useRef(false);
  const [camera, setCamera] = useState("starting");
  const [torch, setTorch] = useState({ supported: false, on: false });
  const [phase, setPhase] = useState("scan"); // scan | checking | success | error
  const [result, setResult] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [landed, setLanded] = useState(false);
  const lastCode = useRef(null);
  const requestKey = useRef(null);

  useEffect(() => {
    if (phase !== "scan") return;
    const el = video.current;
    let generation = 0;
    function stop() {
      generation++;
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
      el.srcObject = null;
    }
    async function start() {
      stop();
      const session = generation;
      setTorch({ supported: false, on: false });
      setCamera("starting");
      if (document.hidden) return;
      if (!window.isSecureContext) return setCamera("insecure");
      if (!navigator.mediaDevices?.getUserMedia) return setCamera("unavailable");
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (session !== generation) return s.getTracks().forEach((track) => track.stop());
        stream.current = s;
        const track = s.getVideoTracks()[0];
        track.onended = () => {
          if (session === generation) {
            stop();
            setCamera("unavailable");
          }
        };
        el.muted = true;
        el.srcObject = s;
        await el.play();
        if (session !== generation) return;
        const caps = track.getCapabilities?.() || {};
        setTorch({ supported: !!caps.torch, on: false });
        setCamera("live");
      } catch (e) {
        if (session !== generation) return;
        stop();
        setCamera(e?.name === "NotAllowedError" || e?.name === "SecurityError" ? "denied" : "unavailable");
      }
    }
    queueMicrotask(() => {
      if (!generation) start();
    });
    document.addEventListener("visibilitychange", start);
    return () => {
      document.removeEventListener("visibilitychange", start);
      stop();
    };
  }, [phase, retry]);

  const submit = useCallback(
    async (code) => {
      if (busy.current) return;
      const invite = (team || code.includes("/join/")) && parseJoinCode(code);
      if (invite) {
        navigate(`/join/${invite}`, { replace: true });
        return;
      }
      if (team) {
        setResult({ code: "invite", message: "Scan the code your contractor shows you." });
        setPhase("error");
        return;
      }
      code = couponCode(code);
      busy.current = true;
      if (lastCode.current !== code) requestKey.current = newKey();
      lastCode.current = code;
      setPhase("checking");
      try {
        const r = await api.redeemQr(code, requestKey.current);
        haptic([12, 40, 12]);
        setResult({ ok: true, ...r });
        setPhase("success");
        invalidate();
      } catch (e) {
        haptic(30);
        setResult({ ok: false, code: e.code, message: e.message });
        setPhase("error");
      } finally {
        busy.current = false;
      }
    },
    [invalidate, navigate, team],
  );

  // Detection loop
  useEffect(() => {
    if (camera !== "live" || phase !== "scan" || manualOpen || helpOpen || reading) return;
    const read = qrReader();
    let alive = true,
      timer;
    const tick = async () => {
      if (!alive) return;
      try {
        if (video.current?.readyState >= 2) {
          const code = await read(video.current);
          if (alive && code) return submit(code);
        }
      } catch {
        if (alive) setPhotoError(true);
      }
      if (alive) timer = setTimeout(tick, 220);
    };
    tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [camera, phase, submit, manualOpen, helpOpen, reading]);

  async function readPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setReading(true);
    setPhotoError(false);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const code = await qrReader()(image);
      if (!code) setPhotoError(true);
      else if (photo.current) submit(code);
    } catch {
      setPhotoError(true);
    } finally {
      URL.revokeObjectURL(url);
      setReading(false);
    }
  }

  const toggleTorch = async () => {
    const track = stream.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch.on }] });
      setTorch((t) => ({ ...t, on: !t.on }));
    } catch {
      setTorch({ supported: false, on: false });
    }
  };

  const reset = () => {
    lastCode.current = null;
    setLanded(false);
    setResult(null);
    setPhotoError(false);
    setPhase("scan");
  };

  if (phase === "success") {
    const model = PRODUCT_MODELS[result.product.id];
    return (
      <div className="screen sr">
        <header className="hero hero-mason hero-sheet sr-hero">
          <div className="sr-bar">
            <IconButton
              icon={X}
              label={t("Close")}
              className="on-hero"
              onClick={() => navigate("/", { replace: true })}
            />
          </div>
          {model ? (
            <div className="hero-points sr-points sr-with-bag" aria-live="polite">
              <div className="sr-bagstage">
                <ProductViewer
                  model={`/assets/products3d/${model}.glb`}
                  fallback={img(result.product.image)}
                  label={result.product.name}
                />
                <span className="sr-coin is-float">
                  <GoldCoin size={84} motion="settle" onSettled={() => setLanded(true)} />
                  <span className={cx("rd-badge", landed && "is-in")} aria-hidden="true">
                    <Check size={18} strokeWidth={3} />
                  </span>
                </span>
              </div>
              <p className="sr-added">{t("Points added")}</p>
              <p className="sr-digits tnum">+{formatNumber(result.points)}</p>
            </div>
          ) : (
            <div className="hero-points sr-points">
              <p className="hero-balance has-coin tnum" aria-live="polite">
                <span className="sr-coin">
                  <GoldCoin size={104} motion="settle" onSettled={() => setLanded(true)} />
                  <span className={cx("rd-badge", landed && "is-in")} aria-hidden="true">
                    <Check size={18} strokeWidth={3} />
                  </span>
                </span>
                <span className="coin-label">{t("Points added")}</span>
                <span className="coin-digits">+{formatNumber(result.points)}</span>
              </p>
            </div>
          )}
        </header>
        <div className="home-sheet sr-sheet">
          <section className="sr-balance" aria-label={t("New balance")}>
            <span className="sr-balance-label">{t("New balance")}</span>
            <p className="sr-balance-value tnum">
              {formatNumber(result.balance)} <span>{t("points")}</span>
            </p>
            <p className="sr-balance-delta tnum">
              {formatNumber(result.balance - result.points)}
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
              <strong>{formatNumber(result.balance)}</strong>
            </p>
          </section>
          <div className="sr-product">
            {model ? null : <Img src={result.product.image} className="sr-product-img" />}
            <div>
              <strong>{t(result.product.name)}</strong>
              <span className="tnum">{t("Ref {ref}", { ref: result.reference })}</span>
            </div>
          </div>
          <div className="sr-actions">
            <Button block onClick={reset}>
              {t("Scan another")}
            </Button>
            <Button block variant="secondary" onClick={() => navigate("/", { replace: true })}>
              {t("Done")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    const map = {
      qr_used: { icon: CircleX, title: t("Already redeemed") },
      qr_expired: { icon: Clock, title: t("Code expired") },
      qr_invalid: { icon: CircleX, title: t("Not an Adhikar code") },
      network: { icon: WifiOff, title: t("No connection") },
      review: { icon: Clock, title: t("Awaiting review") },
      invite: { icon: CircleX, title: t("Scan QR code") },
    };
    const m = map[result.code] || { icon: CircleX, title: t("Couldn't add points") };
    return (
      <div className="screen sr">
        <header className="hero hero-mason hero-sheet sr-hero">
          <div className="sr-bar">
            <IconButton
              icon={X}
              label={t("Close")}
              className="on-hero"
              onClick={() => navigate("/", { replace: true })}
            />
          </div>
          <div className="hero-points sr-points" role="alert">
            <span className="sr-icon">
              <m.icon size={40} strokeWidth={1.75} aria-hidden />
            </span>
            <h1>{m.title}</h1>
            <p>{t(result.message)}</p>
          </div>
        </header>
        <div className="home-sheet sr-sheet">
          <div className="sr-actions">
            {result.code === "network" ? (
              <Button block onClick={() => submit(lastCode.current)}>
                {t("Try again")}
              </Button>
            ) : (
              <Button block onClick={reset}>
                {t("Scan another")}
              </Button>
            )}
            <Button block variant="secondary" onClick={() => navigate("/support")}>
              {t("Get help")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="scanner">
      <video
        ref={video}
        className={cx("scanner-video", camera === "live" && "is-live")}
        autoPlay
        playsInline
        muted
        aria-hidden
      />
      <div className="scanner-top">
        <IconButton icon={ArrowLeft} label={t("Back")} className="on-image" onClick={() => back("/")} />
        <div className="scanner-top-r">
          {torch.supported ? (
            <IconButton
              icon={torch.on ? FlashlightOff : Flashlight}
              label={torch.on ? t("Turn torch off") : t("Turn torch on")}
              className={cx("on-image", torch.on && "is-on")}
              onClick={toggleTorch}
            />
          ) : null}
          <IconButton icon={CircleHelp} label={t("Help")} className="on-image" onClick={() => setHelpOpen(true)} />
        </div>
      </div>

      <div className="scanner-frame" aria-hidden>
        <span />
        <span />
        <span />
        <span />
        {phase === "checking" ? (
          <div className="scanner-checking">
            <Spinner />
          </div>
        ) : null}
      </div>

      <div className="scanner-bottom">
        {phase === "checking" || reading ? (
          <p role="status">{t("Checking…")}</p>
        ) : camera === "denied" ? (
          <div className="scanner-msg">
            <CameraOff size={24} strokeWidth={1.5} aria-hidden />
            <strong>{t("Camera is off")}</strong>
            <span>{t("Allow camera in settings, or type the code.")}</span>
            <Button variant="secondary" size="md" onClick={() => setRetry((n) => n + 1)}>
              {t("Allow camera")}
            </Button>
          </div>
        ) : camera === "unavailable" || camera === "insecure" ? (
          <div className="scanner-msg">
            <CameraOff size={24} strokeWidth={1.5} aria-hidden />
            <strong>{t("No camera available")}</strong>
            <span>
              {t(
                camera === "insecure"
                  ? "Open this page over HTTPS to use the live camera."
                  : "Choose a QR photo or type the code.",
              )}
            </span>
            {camera !== "insecure" && (
              <Button variant="secondary" size="md" onClick={() => setRetry((n) => n + 1)}>
                {t("Try again")}
              </Button>
            )}
          </div>
        ) : (
          <p className="scanner-hint" role="status">
            {camera === "starting"
              ? t("Allow camera access to scan")
              : team
                ? t("Scan the code your contractor shows you.")
                : t("Point at the QR code")}
          </p>
        )}
        {photoError && <p role="alert">{t("No QR found. Try a clearer photo or enter the code.")}</p>}
        <input ref={photo} hidden type="file" accept="image/*" onChange={readPhoto} />
        <div className="scanner-actions">
          <Button
            size="md"
            variant="on-dark"
            icon={ImagePlus}
            onClick={() => photo.current.click()}
            disabled={reading || phase === "checking"}
          >
            {t("Photo")}
          </Button>
          <Button
            size="md"
            variant="on-dark"
            icon={Keyboard}
            onClick={() => setManualOpen(true)}
            disabled={reading || phase === "checking"}
          >
            {t(team ? "Enter invite link" : "Enter code")}
          </Button>
        </div>
      </div>

      <ManualEntry
        team={team}
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onSubmit={(c) => {
          setManualOpen(false);
          submit(c);
        }}
      />
      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title={t("Help")}>
        <ul className="plain-list">
          <li>
            <CircleCheck size={18} aria-hidden />
            <span>
              {t(team ? "Scan the code your contractor shows you." : "QR is inside the bag flap or bucket lid")}
            </span>
          </li>
          <li>
            <CircleCheck size={18} aria-hidden />
            <span>{t("Hold 15–20 cm away")}</span>
          </li>
          <li>
            <CircleCheck size={18} aria-hidden />
            <span>{t("Use the torch in low light")}</span>
          </li>
          {!team && (
            <li>
              <CircleCheck size={18} aria-hidden />
              <span>{t("Each code works once")}</span>
            </li>
          )}
        </ul>
      </Sheet>
    </div>
  );
}

function ManualEntry({ team, open, onClose, onSubmit }) {
  const t = useT();
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState([]);
  useEffect(() => {
    if (open && MOCK && !team)
      api.dev
        .qrCodes()
        .then(setCodes)
        .catch(() => {});
  }, [open, team]);
  const normalized = couponCode(code);
  const valid = team ? !!parseJoinCode(code) : /^[A-Z0-9]{10}$|^ADH-[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(normalized);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t(team ? "Enter invite link" : "Enter code")}
      footer={
        <Button block disabled={!valid} onClick={() => onSubmit(code.trim())}>
          {t(team ? "Continue" : "Add points")}
        </Button>
      }
    >
      <Field
        label={t(team ? "Invite link" : "Code under the QR")}
        value={code}
        onChange={(e) => setCode(team ? e.target.value : e.target.value.toUpperCase())}
        autoCapitalize={team ? "none" : "characters"}
        autoComplete="off"
        spellCheck={false}
        placeholder={team ? "https://…/#/join/…" : "XXXXXXXXXX"}
        hint={team ? undefined : t("Enter the printed code, not the inventory ID.")}
        onKeyDown={(e) => e.key === "Enter" && valid && onSubmit(code.trim())}
      />
      {MOCK && codes.length ? (
        <div className="dev-codes">
          <p>Test codes (dev only)</p>
          {codes.map((c) => (
            <button key={c.code} type="button" onClick={() => setCode(c.code)}>
              <span className="tnum">{c.code}</span>
              <span>{c.used ? "already used" : c.expired ? "expired" : `${c.points} pts`}</span>
            </button>
          ))}
        </div>
      ) : null}
    </Sheet>
  );
}
