import React, { useEffect, useRef, useState } from "react";
import { loadThree } from "./ProductViewer.jsx";
import { cx } from "./ui.jsx";
import { useT } from "../lib/i18n.js";

const MODEL = "/assets/products3d/tile-floating-layers-animation-ready.glb";
const LOOP = 10.2; // seconds
const Y = 3; // vertical exaggeration, so a 10 mm tile reads next to a 1.2 m panel
const STEPS = ["Clean, level surface", "Spread the adhesive", "Set the tiles with even joints", "Fill the joints with grout"];
const stepAt = (t) => (t < 1 ? 0 : t < 3 ? 1 : t < 5.4 ? 2 : t < 9 ? 3 : 0);

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const progress = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// 1 = floating, 0 = in place: drops during [a, b], lifts back during [c, d]
const lift = (t, a, b, c, d) => (t < c ? 1 - ease(progress(t, a, b)) : ease(progress(t, c, d)));

/**
 * The layered tile model, looping through how a tiled floor is made: the layers
 * float apart, the adhesive and tiles settle, then the grout drops into the joints.
 * The tile shape, thickness and joint width follow the calculator's inputs. A real
 * 3 mm joint would vanish at this size, so the joints and the layer heights are
 * exaggerated. Without WebGL it shows `fallback`; with reduced motion it shows the
 * finished floor and does not move.
 */
export default function GroutApplication({ length, width, thickness, joint, fallback, className }) {
  const t = useT();
  const host = useRef(null);
  const api = useRef(null);
  const target = useRef({});
  const [state, setState] = useState("loading"); // loading | ready | failed
  const [step, setStep] = useState(0);

  const L = Number(length);
  const W = Number(width);
  const T = Number(thickness);
  const J = Number(joint);
  target.current = {
    aspect: L > 0 && W > 0 ? clamp(L / W, 0.4, 2.5) : 1,
    tk: T > 0 ? clamp(T / 8, 0.5, 2.2) : 1,
    delta: clamp(0.006 + (J > 0 ? J : 2) * 0.004, 0.01, 0.045),
  };
  const { aspect, tk, delta } = target.current;
  useEffect(() => {
    api.current?.redraw();
  }, [aspect, tk, delta]);

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    let disposed = false;
    let raf = 0;
    let renderer;
    let ro;
    let io;
    let gltf;
    const cleanups = [];
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    (async () => {
      try {
        const { THREE, GLTFLoader, RoomEnvironment } = await loadThree();
        // A fresh copy: the vertices are reshaped below, so the model must not be shared
        gltf = await new GLTFLoader().loadAsync(MODEL);
        if (disposed) return;

        const root = gltf.scenes[1] || gltf.scene;
        let control = root;
        while (control.children.length === 1) control = control.children[0];
        if (control.children.length !== 4 || control.children[3].children.length !== 8) throw new Error("Unexpected model layout");
        const [baseL, adhL, groutL, tileL] = control.children;

        const parts = [];
        const collect = (layer, thick) =>
          layer.traverse((o) => {
            if (!o.isMesh) return;
            const g = o.geometry;
            const p = g.attributes.position;
            const n = g.attributes.normal;
            const p0 = new Float32Array(p.count * 3);
            const n0 = n ? new Float32Array(p.count * 3) : null;
            for (let i = 0; i < p.count; i++) {
              p0.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3);
              n0?.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3);
            }
            parts.push({ g, p0, n0, thick });
          });
        collect(baseL, false);
        collect(adhL, false);
        collect(groutL, true);
        collect(tileL, true);
        const tiles = tileL.children; // [body, face] for each of the four tiles

        for (const mesh of [baseL, adhL, groutL, tileL]) {
          mesh.traverse((o) => {
            if (!o.isMesh) return;
            for (const m of [].concat(o.material)) {
              if (!m || m.userData.matte) continue;
              m.userData.matte = true;
              m.roughness = Math.max(m.roughness ?? 1, 0.72);
              m.metalness = 0;
              m.needsUpdate = true;
            }
          });
        }

        // The model sits off-centre in its own space: centre it on the origin
        const box = new THREE.Box3().setFromObject(baseL);
        const centre = box.getCenter(new THREE.Vector3());
        const holder = new THREE.Group();
        holder.add(root);
        root.position.set(-centre.x, 0, -centre.z);
        const pivot = new THREE.Group();
        pivot.add(holder);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NeutralToneMapping;
        renderer.toneMappingExposure = 0.95;
        const canvas = renderer.domElement;
        canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";
        el.appendChild(canvas);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;
        scene.environmentIntensity = 0.5;
        const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
        key.position.set(-1.3, 3.4, 1.9);
        scene.add(key);
        const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
        fill.position.set(2, 1, 1.2);
        scene.add(fill);
        scene.add(pivot);

        // Reshape the model from its original vertices: the footprint follows the
        // tile's proportions, the joints keep one visible width, heights follow thickness
        const cur = { ...target.current };
        const lay = { rest: {}, ex: { adh: 0.42, tiles: 0.82, grout: 1.2 } };
        const reshape = () => {
          const sx = cur.aspect >= 1 ? 1 : cur.aspect;
          const sz = cur.aspect >= 1 ? 1 / cur.aspect : 1;
          for (const { g, p0, n0, thick } of parts) {
            const ky = Y * (thick ? cur.tk : 1);
            const pos = g.attributes.position;
            const nor = g.attributes.normal;
            for (let i = 0; i < pos.count; i++) {
              const x = p0[i * 3];
              const z = p0[i * 3 + 2];
              pos.setXYZ(i, x * sx + Math.sign(x) * cur.delta, p0[i * 3 + 1] * ky, z * sz + Math.sign(z) * cur.delta);
              if (nor) {
                const nx = n0[i * 3] / sx;
                const ny = n0[i * 3 + 1] / ky;
                const nz = n0[i * 3 + 2] / sz;
                const len = Math.hypot(nx, ny, nz) || 1;
                nor.setXYZ(i, nx / len, ny / len, nz / len);
              }
            }
            pos.needsUpdate = true;
            if (nor) nor.needsUpdate = true;
            g.computeBoundingBox();
            g.computeBoundingSphere();
          }
          const bed = 0.035 * Y;
          lay.rest = { adh: 0.0325 * Y, tiles: bed + 0.005 * Y * cur.tk, grout: bed + 0.004 * Y * cur.tk };
        };
        reshape();

        const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
        const ELEV = (26 * Math.PI) / 180;
        const fitDistance = (height) => {
          const vHalf = Math.tan((camera.fov * Math.PI) / 360);
          const hHalf = vHalf * camera.aspect;
          const projected = height * Math.cos(ELEV) + 2 * Math.sin(ELEV);
          return Math.max((projected * 1.3) / 2 / vHalf, (1.9 * 1.25) / 2 / hHalf);
        };
        const resize = () => {
          const { clientWidth: cw, clientHeight: ch } = el;
          if (!cw || !ch) return;
          renderer.setSize(cw, ch, false);
          camera.aspect = cw / ch;
          camera.updateProjectionMatrix();
        };
        resize();

        let view = null; // eased camera distance and height
        let shown = -1;
        const offsets = [0, 0, 0, 0];
        const render = (tm, dt, snap) => {
          const k = snap ? 1 : 1 - Math.exp(-dt * 8);
          let moved = false;
          for (const key of ["aspect", "tk", "delta"]) {
            const diff = target.current[key] - cur[key];
            if (Math.abs(diff) > 0.001) {
              cur[key] += diff * k;
              moved = true;
            } else cur[key] = target.current[key];
          }
          if (moved || snap) reshape();

          const { rest, ex } = lay;
          const adh = lift(tm, 1.0, 2.2, 9.0, 10.2);
          const grout = lift(tm, 5.4, 6.5, 9.0, 10.2);
          baseL.position.y = 0;
          adhL.position.y = rest.adh + (ex.adh - rest.adh) * adh;
          groutL.position.y = rest.grout + (ex.grout - rest.grout) * grout;
          tileL.position.y = rest.tiles;
          let top = Math.max(adhL.position.y + 0.0025 * Y, groutL.position.y + 0.004 * Y * cur.tk);
          for (let i = 0; i < 4; i++) {
            offsets[i] = (ex.tiles - rest.tiles) * lift(tm, 3.0 + 0.2 * i, 4.0 + 0.2 * i, 9.0, 10.2);
            tiles[i * 2].position.y = tiles[i * 2 + 1].position.y = offsets[i];
            top = Math.max(top, rest.tiles + offsets[i] + 0.005 * Y * cur.tk);
          }

          // Follow the stack: pull back while the layers float, move in as they land
          const bottom = -0.03 * Y;
          const want = { d: fitDistance(top - bottom), y: (top + bottom) / 2 };
          if (!view || snap) view = { ...want };
          else {
            const s = 1 - Math.exp(-dt * 3.5);
            view.d += (want.d - view.d) * s;
            view.y += (want.y - view.y) * s;
          }
          camera.position.set(0, view.y + Math.sin(ELEV) * view.d, Math.cos(ELEV) * view.d);
          camera.lookAt(0, view.y, 0);
          pivot.rotation.y = 0.62 + (still ? 0 : 0.3 * Math.sin(tm * 0.62));
          renderer.render(scene, camera);

          const now = still ? 3 : stepAt(tm);
          if (now !== shown) {
            shown = now;
            setStep(now);
          }
        };

        let tm = still ? 8 : 0;
        let visible = true;
        const redraw = () => {
          if (still) render(tm, 0, true);
        };
        api.current = { redraw };
        ro = new ResizeObserver(() => {
          resize();
          if (still) redraw();
        });
        ro.observe(el);
        io = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
        });
        io.observe(el);

        let prev = performance.now();
        const frame = (now) => {
          raf = requestAnimationFrame(frame);
          const dt = Math.min(0.05, (now - prev) / 1000);
          prev = now;
          if (!visible || document.hidden) return;
          tm = (tm + dt) % LOOP;
          render(tm, dt, false);
        };
        render(tm, 0, true);
        if (!still) raf = requestAnimationFrame(frame);
        setState("ready");

        cleanups.push(() => {
          pmrem.dispose();
          envTex.dispose();
          for (const { g } of parts) g.dispose();
          root.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => m?.dispose()));
        });
      } catch {
        if (!disposed) setState("failed");
      }
    })();

    return () => {
      disposed = true;
      api.current = null;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      cleanups.forEach((f) => f());
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, []);

  if (state === "failed") return fallback ?? null;
  return (
    <figure className={cx("gr-loop", `is-${state}`, className)}>
      <div ref={host} className="gr-loop-stage" role="img" aria-label={t("Animation: grout filling the joints between four tiles")} />
      <figcaption className="gr-loop-bar">
        <span>{t(STEPS[step])}</span>
      </figcaption>
    </figure>
  );
}
