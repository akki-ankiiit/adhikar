import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X, Flashlight, FlashlightOff, Keyboard, CircleHelp, CircleCheck, CircleX, CameraOff, WifiOff, Clock, Copy } from "lucide-react";
import { api, newKey, MOCK } from "../../api/client.js";
import { useApp, haptic } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Button, Field, IconButton, Img, KeyValue, Sheet, Spinner, cx } from "../../components/ui.jsx";
import { formatNumber } from "../../lib/format.js";
import GoldCoin from "../../components/GoldCoin.jsx";

/**
 * QR scan and earn. Uses the camera with the native BarcodeDetector where
 * available; a typed code is always accepted as a fallback. Every code is
 * validated and credited by the server exactly once.
 */
export default function Scan() {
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
    setResult(null);
    setPhase("scan");
  };

  if (phase === "success") {
    return (
      <div className="screen sr">
        <header className="hero hero-mason hero-sheet sr-hero">
          <div className="sr-bar">
            <IconButton icon={X} label="Close" className="on-hero" onClick={() => navigate("/", { replace: true })} />
          </div>
          <div className="hero-points sr-points">
            <p className="hero-balance has-coin tnum" aria-live="polite">
              <GoldCoin size={104} />
              <span className="coin-label">Points added</span>
              <span className="coin-digits">+{formatNumber(result.points)}</span>
            </p>
          </div>
        </header>
        <div className="home-sheet sr-sheet">
          <section className="sr-balance" aria-label="New balance">
            <span className="sr-balance-label">New balance</span>
            <p className="sr-balance-value tnum">{formatNumber(result.balance)} <span>points</span></p>
            <p className="sr-balance-delta tnum">
              {formatNumber(result.balance - result.points)}
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
              <strong>{formatNumber(result.balance)}</strong>
            </p>
          </section>
          <div className="sr-product">
            <Img src={result.product.image} className="sr-product-img" />
            <div>
              <strong>{result.product.name}</strong>
              <span className="tnum">Ref {result.reference}</span>
            </div>
          </div>
          <div className="sr-actions">
            <Button block onClick={reset}>Scan another</Button>
            <Button block variant="secondary" onClick={() => navigate("/", { replace: true })}>Done</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    const map = {
      qr_used: { icon: CircleX, title: "Already redeemed" },
      qr_expired: { icon: Clock, title: "Code expired" },
      qr_invalid: { icon: CircleX, title: "Not an Adhikar code" },
      network: { icon: WifiOff, title: "No connection" },
    };
    const m = map[result.code] || { icon: CircleX, title: "Couldn't add points" };
    return (
      <div className="screen sr">
        <header className="hero hero-mason hero-sheet sr-hero">
          <div className="sr-bar">
            <IconButton icon={X} label="Close" className="on-hero" onClick={() => navigate("/", { replace: true })} />
          </div>
          <div className="hero-points sr-points" role="alert">
            <span className="sr-icon"><m.icon size={40} strokeWidth={1.75} aria-hidden /></span>
            <h1>{m.title}</h1>
            <p>{result.message}</p>
          </div>
        </header>
        <div className="home-sheet sr-sheet">
          <div className="sr-actions">
            {result.code === "network" ? <Button block onClick={() => submit(lastCode.current)}>Try again</Button> : <Button block onClick={reset}>Scan another</Button>}
            <Button block variant="secondary" onClick={() => navigate("/support")}>Get help</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="scanner">
      <video ref={video} className={cx("scanner-video", camera === "live" && "is-live")} playsInline muted aria-hidden />
      <div className="scanner-top">
        <IconButton icon={ArrowLeft} label="Back" className="on-image" onClick={() => back("/")} />
        <div className="scanner-top-r">
          {torch.supported ? <IconButton icon={torch.on ? FlashlightOff : Flashlight} label={torch.on ? "Turn torch off" : "Turn torch on"} className={cx("on-image", torch.on && "is-on")} onClick={toggleTorch} /> : null}
          <IconButton icon={CircleHelp} label="Help" className="on-image" onClick={() => setHelpOpen(true)} />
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
            <strong>Camera is off</strong>
            <span>Allow camera in settings, or type the code.</span>
            <Button variant="secondary" size="sm" onClick={start}>Try again</Button>
          </div>
        ) : camera === "unavailable" ? (
          <div className="scanner-msg">
            <CameraOff size={24} strokeWidth={1.5} aria-hidden />
            <strong>No camera available</strong>
            <span>Type the code instead.</span>
          </div>
        ) : (
          <p className="scanner-hint" role="status">
            {phase === "checking" ? "Checking…" : camera === "starting" ? "Starting camera…" : detector.current ? "Point at the QR code" : "Type the code below"}
          </p>
        )}
        <Button variant="on-dark" icon={Keyboard} onClick={() => setManualOpen(true)} disabled={phase === "checking"}>
          Enter code
        </Button>
      </div>

      <ManualEntry open={manualOpen} onClose={() => setManualOpen(false)} onSubmit={(c) => { setManualOpen(false); submit(c); }} />
      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title="Help">
        <ul className="plain-list">
          <li><CircleCheck size={18} aria-hidden /><span>QR is inside the bag flap or bucket lid</span></li>
          <li><CircleCheck size={18} aria-hidden /><span>Hold 15–20 cm away</span></li>
          <li><CircleCheck size={18} aria-hidden /><span>Use the torch in low light</span></li>
          <li><CircleCheck size={18} aria-hidden /><span>Each code works once</span></li>
        </ul>
      </Sheet>
    </div>
  );
}

function ManualEntry({ open, onClose, onSubmit }) {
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
      title="Enter code"
      footer={<Button block disabled={!valid} onClick={() => onSubmit(code.trim())}>Add points</Button>}
    >
      <Field
        label="Code under the QR"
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
