import React, { useEffect, useRef, useState } from "react";
import { cx } from "./ui.jsx";

const MODEL = "/assets/media/gold-coin-rupee.min.glb";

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

let three;
const loadThree = () =>
  (three ||= Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
  ]).then(([THREE, { GLTFLoader }, { RoomEnvironment }]) => ({ THREE, GLTFLoader, RoomEnvironment })));

let model;
const loadModel = (GLTFLoader) => (model ||= new GLTFLoader().loadAsync(MODEL));

/**
 * The gold coin, rendered with WebGL. It reserves its box up front so the
 * number next to it never shifts. If WebGL or the model fails, the box stays empty.
 */
export default function GoldCoin({ size = 48, className, motion = "idle", onSettled }) {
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

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        const key = new THREE.DirectionalLight(0xffffff, 1.2);
        key.position.set(1.5, 2, 3);
        scene.add(key);

        // The model lies flat; stand it up so its face looks at the camera
        const coin = gltf.scene.clone(true);
        // The source file turns the whole coin 34 degrees about its axis; undo it so the rupee stands upright
        coin.traverse((o) => {
          if (/coin.?assembly|curved.?square/i.test(o.name || "")) o.quaternion.identity();
        });
        const box = new THREE.Box3().setFromObject(coin);
        const centre = box.getCenter(new THREE.Vector3());
        coin.position.sub(centre);
        // Polish by material: bevels and edge are mirror gold, the face is finely brushed gold,
        // the raised rupee and engraving stay a darker, softer antique gold so they read against it
        coin.traverse((o) => {
          const m = o.isMesh ? o.material : null;
          if (!m || m.userData.shiny) return;
          m.userData.shiny = true;
          const name = m.name || "";
          const relief = /dark antique|engraving/i.test(name);
          const mirror = /mirror|milled|edge/i.test(name);
          const gold = /gold/i.test(name);
          m.envMapIntensity = relief ? 0.9 : gold ? 1.5 : 1.1;
          if (relief) {
            m.roughness = Math.max(m.roughness ?? 0.4, 0.34);
          } else if (gold) {
            m.metalness = 1;
            m.roughness = mirror ? 0.1 : 0.2;
          }
          if ("clearcoat" in m) {
            m.clearcoat = relief ? 0.3 : gold ? 1 : 0.6;
            m.clearcoatRoughness = relief ? 0.2 : gold ? 0.06 : 0.08;
          }
        });
        // The reverse rupee was modelled for a flip about the other axis, so on our upright flip it
        // lands upside down: turn it half a revolution about the coin's own axis
        const up = new THREE.Vector3(0, 1, 0);
        const half = new THREE.Quaternion().setFromAxisAngle(up, Math.PI);
        coin.traverse((o) => {
          if (/reverse/i.test(o.name || "")) {
            o.position.applyAxisAngle(up, Math.PI);
            o.quaternion.premultiply(half);
          }
        });
        const upright = new THREE.Group();
        upright.rotation.x = Math.PI / 2;
        upright.add(coin);
        const pivot = new THREE.Group();
        pivot.add(upright);
        scene.add(pivot);

        const span = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
        const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
        camera.position.set(0, 0, (span / 2 / Math.tan((24 * Math.PI) / 360)) * 1.12);
        camera.lookAt(0, 0, 0);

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
      } catch {
        /* no WebGL: leave the space empty */
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io?.disconnect();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, [size]);

  return <span ref={host} className={cx("gold-coin", ready && "is-ready", className)} style={{ width: size, height: size }} aria-hidden="true" />;
}
