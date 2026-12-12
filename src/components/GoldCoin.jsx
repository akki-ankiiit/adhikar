import React, { useEffect, useRef, useState } from "react";
import { cx } from "./ui.jsx";
import { createCoinRig, loadModel, loadThree } from "./coinRig.js";
import { burstCoins, prepareCoinShower } from "./coinShower.js";
import { useT } from "../lib/i18n.js";

// One slow, gentle tilt, then a single flip. Repeats.
const HOLD = 2.4;
const FLIP = 1.1;
const CYCLE = HOLD + FLIP;

const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const TAU = Math.PI * 2;

// Loading: a full flip, a short rest, repeat, like a coin being tossed
const SPIN_FLIP = 0.62;
const SPIN_REST = 0.16;
// Settle: finish the turn and come to rest facing forward
const SETTLE = 0.9;

/** Angle (radians) around the vertical axis and a small forward tilt at time `t` seconds */
export function coinPose(t) {
  const c = t % CYCLE;
  if (c < HOLD) {
    const u = c / HOLD;
    const s = Math.sin(Math.PI * u);
    return { y: 0.42 * s * s, x: 0.1 * Math.sin(2 * Math.PI * u) };
  }
  const u = (c - HOLD) / FLIP;
  return { y: Math.PI * 2 * easeInOutCubic(u), x: 0 };
}

/**
 * The gold coin, rendered with WebGL. It reserves its box up front so the
 * number next to it never shifts. If WebGL or the model fails, the box stays empty.
 */
export default function GoldCoin({ size = 48, className, motion = "idle", onSettled, shower = true }) {
  const t = useT();
  const host = useRef(null);
  const [ready, setReady] = useState(false);
  // Read by the render loop, so changing motion never rebuilds the WebGL scene
  const motionRef = useRef(motion);
  const settledRef = useRef(onSettled);
  settledRef.current = onSettled;
  useEffect(() => {
    motionRef.current = motion;
  }, [motion]);

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    let disposed = false;
    let raf = 0;
    let renderer;
    let visible = true;
    let io;
    let idle = 0;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    (async () => {
      try {
        const { THREE, GLTFLoader, RoomEnvironment } = await loadThree();
        const gltf = await loadModel(GLTFLoader);
        if (disposed) return;

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(size, size);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.78;
        el.appendChild(renderer.domElement);

        const { scene, camera, pivot, span } = createCoinRig(THREE, RoomEnvironment, gltf, renderer);

        // A soft light that glides across the face now and then, leaving a travelling highlight
        const reach = span * 2.3;
        const glintPower = 3.2 * reach * reach;
        const glint = new THREE.PointLight(0xfff1dc, 0, 0, 2);
        glint.position.set(0, 0, reach);
        scene.add(glint);
        const GLINT_PERIOD = 2800;
        const GLINT_SHARE = 0.46;
        const shine = (now) => {
          const k = (now % GLINT_PERIOD) / GLINT_PERIOD;
          if (k > GLINT_SHARE) {
            glint.intensity = 0;
            return;
          }
          const u = k / GLINT_SHARE;
          glint.position.set((-1.15 + 2.3 * easeInOutCubic(u)) * span, (0.6 - 0.9 * u) * span, reach);
          glint.intensity = Math.sin(Math.PI * u) * glintPower;
        };

        const draw = (t) => {
          const p = coinPose(t);
          pivot.rotation.y = p.y;
          pivot.rotation.x = p.x;
          renderer.render(scene, camera);
        };

        // One continuous angle so switching motion never jumps
        let mode = null;
        let since = 0;
        let fromY = 0;
        let fromX = 0;
        let toY = 0;
        let done = false;
        const pose = (now) => {
          const want = motionRef.current;
          if (want !== mode) {
            fromY = pivot.rotation.y;
            fromX = pivot.rotation.x;
            since = now;
            done = false;
            if (want === "settle") toY = Math.ceil((fromY + 0.6) / TAU) * TAU;
            mode = want;
          }
          const t = (now - since) / 1000;
          if (mode === "spin") {
            const cycle = SPIN_FLIP + SPIN_REST;
            const k = Math.floor(t / cycle);
            const u = Math.min(1, (t - k * cycle) / SPIN_FLIP);
            pivot.rotation.y = fromY + (k + easeInOutCubic(u)) * TAU;
            pivot.rotation.x = fromX * Math.max(0, 1 - t * 4) + 0.12 * Math.sin(Math.PI * u);
          } else if (mode === "settle") {
            const u = Math.min(1, t / SETTLE);
            pivot.rotation.y = fromY + (toY - fromY) * easeOutCubic(u);
            pivot.rotation.x = fromX * (1 - easeOutCubic(u));
            if (u >= 1 && !done) {
              done = true;
              settledRef.current?.();
            }
          } else {
            const p = coinPose(t);
            pivot.rotation.y = (fromY % TAU) * Math.max(0, 1 - t * 2) + p.y;
            pivot.rotation.x = p.x;
          }
          shine(now);
          renderer.render(scene, camera);
        };

        io = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
        });
        io.observe(el);

        const frame = (now) => {
          raf = requestAnimationFrame(frame);
          if (!visible || document.hidden) return;
          pose(now);
        };
        if (still) {
          // Reduced motion: a still coin with one fixed highlight; a settle reports back at once
          glint.position.set(-0.35 * span, 0.35 * span, reach);
          glint.intensity = 0.55 * glintPower;
          draw(0.7);
          const tick = () => {
            raf = requestAnimationFrame(tick);
            if (motionRef.current === "settle" && mode !== "settle") {
              mode = "settle";
              settledRef.current?.();
            }
          };
          raf = requestAnimationFrame(tick);
        } else raf = requestAnimationFrame(frame);
        setReady(true);
        // Get the shower's coin strip ready a moment later, off the critical path, so the first tap is instant
        idle = window.setTimeout(prepareCoinShower, 700);
      } catch {
        /* no WebGL: leave the space empty */
      }
    })();

    return () => {
      disposed = true;
      window.clearTimeout(idle);
      cancelAnimationFrame(raf);
      io?.disconnect();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, [size]);

  // Tapping the coin throws more coins out of it. Not while it is spinning as a loading
  // indicator, and not when the person asked for less motion.
  const calm = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const tappable = shower && ready && motion !== "spin" && !calm;
  const toss = () => {
    const el = host.current;
    if (!el) return;
    el.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(0.9)", offset: 0.22 },
        { transform: "scale(1.07)", offset: 0.55 },
        { transform: "scale(1)" },
      ],
      { duration: 360, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
    try {
      navigator.vibrate?.(10);
    } catch {
      /* not supported */
    }
    burstCoins(el);
  };

  return (
    <span
      ref={host}
      className={cx("gold-coin", ready && "is-ready", tappable && "is-tappable", className)}
      style={{ width: size, height: size }}
      {...(tappable
        ? {
            role: "button",
            tabIndex: 0,
            "aria-label": t("Make coins fall"),
            onClick: toss,
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toss();
              }
            },
          }
        : { "aria-hidden": "true" })}
    />
  );
}
