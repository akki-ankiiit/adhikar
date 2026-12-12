import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, X, Flashlight, FlashlightOff, Keyboard, CircleHelp, CircleCheck, CircleX, CameraOff, WifiOff, Clock, Copy } from "lucide-react";
import { api, newKey, MOCK } from "../../api/client.js";
import { useApp, haptic } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Button, Field, IconButton, Img, KeyValue, Sheet, Spinner, cx } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";
import { formatNumber } from "../../lib/format.js";
import GoldCoin from "../../components/GoldCoin.jsx";
import ProductViewer from "../../components/ProductViewer.jsx";
import { img, PRODUCT_MODELS } from "../../data/media.js";

/**
 * QR scan and earn. Uses the camera with the native BarcodeDetector where
 * available; a typed code is always accepted as a fallback. Every code is
 * validated and credited by the server exactly once.
 */
export default function Scan() {
  const t = useT();
  const { back, navigate } = useRouter();
  const { invalidate } = useApp();
  const video = useRef(null);
  const stream = useRef(null);
  const detector = useRef(null);
  const busy = useRef(false);
  const [camera, setCamera] = useState("starting"); // starting | live | denied | unavailable
  const [torch, setTorch] = useState({ supported: false, on: false });
  const [phase, setPhase] = useState("scan"); // scan | checking | success | error
  const [result, setResult] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [landed, setLanded] = useState(false);
  const lastCode = useRef(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  const start = useCallback(async () => {
    setCamera("starting");
    if (!navigator.mediaDevices?.getUserMedia) return setCamera("unavailable");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
      }
      const track = s.getVideoTracks()[0];
      const caps = track.getCapabilities?.() || {};
      setTorch({ supported: !!caps.torch, on: false });
      if ("BarcodeDetector" in window) {
        try {
          detector.current = new window.BarcodeDetector({ formats: ["qr_code"] });
        } catch {
          detector.current = null;
        }
      }
      setCamera("live");
    } catch (e) {
      setCamera(e?.name === "NotAllowedError" || e?.name === "SecurityError" ? "denied" : "unavailable");
    }
  }, []);

  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);

  const submit = useCallback(
    async (code) => {
      if (busy.current) return;
      busy.current = true;
      lastCode.current = code;
      setPhase("checking");
      try {
        const r = await api.redeemQr(code, newKey());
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
    [invalidate],
  );

  // Detection loop
  useEffect(() => {
    if (camera !== "live" || phase !== "scan" || !detector.current) return;
    let alive = true;
    const tick = async () => {
      if (!alive || !video.current || video.current.readyState < 2) return;
      try {
        const codes = await detector.current.detect(video.current);
        if (codes[0]?.rawValue && alive) submit(codes[0].rawValue);
      } catch {
        /* frame not ready */
      }
    };
    const id = setInterval(tick, 350);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [camera, phase, submit]);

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
    setLanded(false);
    setResult(null);
    setPhase("scan");
  };

  if (phase === "success") {
    const model = PRODUCT_MODELS[result.product.id];
    return (
      <div className="screen sr">
        <header className="hero hero-mason hero-sheet sr-hero">
          <div className="sr-bar">
            <IconButton icon={X} label={t("Close")} className="on-hero" onClick={() => navigate("/", { replace: true })} />
          </div>
          {model ? (
            <div className="hero-points sr-points sr-with-bag" aria-live="polite">
              <div className="sr-bagstage">
                <ProductViewer model={`/assets/products3d/${model}.glb`} fallback={img(result.product.image)} label={result.product.name} />
                <span className="sr-coin is-float">
                  <GoldCoin size={84} motion="settle" onSettled={() => setLanded(true)} />
                  <span className={cx("rd-badge", landed && "is-in")} aria-hidden="true"><Check size={18} strokeWidth={3} /></span>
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
                  <span className={cx("rd-badge", landed && "is-in")} aria-hidden="true"><Check size={18} strokeWidth={3} /></span>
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
            <p className="sr-balance-value tnum">{formatNumber(result.balance)} <span>{t("points")}</span></p>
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
            <Button block onClick={reset}>{t("Scan another")}</Button>
            <Button block variant="secondary" onClick={() => navigate("/", { replace: true })}>{t("Done")}</Button>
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
    };
    const m = map[result.code] || { icon: CircleX, title: t("Couldn't add points") };
    return (
      <div className="screen sr">
        <header className="hero hero-mason hero-sheet sr-hero">
          <div className="sr-bar">
            <IconButton icon={X} label={t("Close")} className="on-hero" onClick={() => navigate("/", { replace: true })} />
          </div>
          <div className="hero-points sr-points" role="alert">
            <span className="sr-icon"><m.icon size={40} strokeWidth={1.75} aria-hidden /></span>
            <h1>{m.title}</h1>
            <p>{t(result.message)}</p>
          </div>
        </header>
        <div className="home-sheet sr-sheet">
          <div className="sr-actions">
            {result.code === "network" ? <Button block onClick={() => submit(lastCode.current)}>{t("Try again")}</Button> : <Button block onClick={reset}>{t("Scan another")}</Button>}
            <Button block variant="secondary" onClick={() => navigate("/support")}>{t("Get help")}</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="scanner">
      <video ref={video} className={cx("scanner-video", camera === "live" && "is-live")} playsInline muted aria-hidden />
      <div className="scanner-top">
        <IconButton icon={ArrowLeft} label={t("Back")} className="on-image" onClick={() => back("/")} />
        <div className="scanner-top-r">
          {torch.supported ? <IconButton icon={torch.on ? FlashlightOff : Flashlight} label={torch.on ? t("Turn torch off") : t("Turn torch on")} className={cx("on-image", torch.on && "is-on")} onClick={toggleTorch} /> : null}
          <IconButton icon={CircleHelp} label={t("Help")} className="on-image" onClick={() => setHelpOpen(true)} />
        </div>
      </div>

      <div className="scanner-frame" aria-hidden>
        <span /><span /><span /><span />
        {phase === "checking" ? <div className="scanner-checking"><Spinner /></div> : null}
      </div>

      <div className="scanner-bottom">
        {camera === "denied" ? (
          <div className="scanner-msg">
            <CameraOff size={24} strokeWidth={1.5} aria-hidden />
            <strong>{t("Camera is off")}</strong>
            <span>{t("Allow camera in settings, or type the code.")}</span>
            <Button variant="secondary" size="sm" onClick={start}>{t("Try again")}</Button>
          </div>
        ) : camera === "unavailable" ? (
          <div className="scanner-msg">
            <CameraOff size={24} strokeWidth={1.5} aria-hidden />
            <strong>{t("No camera available")}</strong>
            <span>{t("Type the code instead.")}</span>
          </div>
        ) : (
          <p className="scanner-hint" role="status">
            {phase === "checking" ? t("Checking…") : camera === "starting" ? t("Starting camera…") : detector.current ? t("Point at the QR code") : t("Type the code below")}
          </p>
        )}
        <Button variant="on-dark" icon={Keyboard} onClick={() => setManualOpen(true)} disabled={phase === "checking"}>
          {t("Enter code")}
        </Button>
      </div>

      <ManualEntry open={manualOpen} onClose={() => setManualOpen(false)} onSubmit={(c) => { setManualOpen(false); submit(c); }} />
      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title={t("Help")}>
        <ul className="plain-list">
          <li><CircleCheck size={18} aria-hidden /><span>{t("QR is inside the bag flap or bucket lid")}</span></li>
          <li><CircleCheck size={18} aria-hidden /><span>{t("Hold 15–20 cm away")}</span></li>
          <li><CircleCheck size={18} aria-hidden /><span>{t("Use the torch in low light")}</span></li>
          <li><CircleCheck size={18} aria-hidden /><span>{t("Each code works once")}</span></li>
        </ul>
      </Sheet>
    </div>
  );
}

function ManualEntry({ open, onClose, onSubmit }) {
  const t = useT();
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState([]);
  useEffect(() => {
    if (open && MOCK) api.dev.qrCodes().then(setCodes).catch(() => {});
  }, [open]);
  const valid = code.trim().length >= 6;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("Enter code")}
      footer={<Button block disabled={!valid} onClick={() => onSubmit(code.trim())}>{t("Add points")}</Button>}
    >
      <Field
        label={t("Code under the QR")}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        placeholder="ADH-XXX-XXXX"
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
