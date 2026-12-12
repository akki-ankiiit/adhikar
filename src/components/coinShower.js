import { createCoinRig, loadModel, loadThree } from "./coinRig.js";
import { MAX_COINS, spawnCoins, stepCoin } from "../lib/coinShower.js";

/**
 * Coins that burst from a tapped coin and fall.
 *
 * One WebGL pass draws the real coin model at 24 steps of a full turn into a
 * strip (a sprite sheet). After that every falling coin is a cheap 2D draw:
 * the strip frame gives the flip, a rotation gives the tumble. This keeps
 * 100+ coins smooth, and the WebGL context is released straight after.
 */
const FRAMES = 24;
const FRAME_PX = 112;

let sheetPromise;
function buildSheet() {
  return (sheetPromise ||= (async () => {
    const { THREE, GLTFLoader, RoomEnvironment } = await loadThree();
    const gltf = await loadModel(GLTFLoader);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(1);
    renderer.setSize(FRAME_PX, FRAME_PX);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.78;
    const { scene, camera, pivot } = createCoinRig(THREE, RoomEnvironment, gltf, renderer);
    // Fill the frame so a small coin keeps its detail
    camera.position.multiplyScalar(0.9);
    const sheet = document.createElement("canvas");
    sheet.width = FRAME_PX * FRAMES;
    sheet.height = FRAME_PX;
    const ctx = sheet.getContext("2d");
    for (let i = 0; i < FRAMES; i++) {
      pivot.rotation.y = (i / FRAMES) * Math.PI * 2;
      pivot.rotation.x = 0.22; // a little tilt so the edge catches light when it turns side-on
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, i * FRAME_PX, 0);
    }
    renderer.dispose();
    renderer.forceContextLoss();
    return sheet;
  })().catch((e) => {
    sheetPromise = undefined;
    throw e;
  }));
}

/** Start loading ahead of the first tap so the shower begins instantly */
export const prepareCoinShower = () => {
  buildSheet().catch(() => {});
};

let layer = null; // { canvas, ctx, coins, last, sheet, w, h }

function mount(sheet) {
  const host = document.getElementById("overlay-root") || document.body;
  const canvas = document.createElement("canvas");
  canvas.className = "coin-shower";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  return { canvas, ctx: canvas.getContext("2d"), coins: [], last: 0, sheet, w: 0, h: 0 };
}

/** Match the canvas to the frame it covers; returns that frame's screen box */
function fit(l) {
  const r = l.canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(r.width));
  const h = Math.max(1, Math.round(r.height));
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (l.canvas.width !== pw || l.canvas.height !== ph) {
    l.canvas.width = pw;
    l.canvas.height = ph;
  }
  l.w = w;
  l.h = h;
  l.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return r;
}

function frame(now) {
  const l = layer;
  if (!l) return;
  const dt = Math.min(0.034, (now - l.last) / 1000 || 0.016);
  l.last = now;
  fit(l);
  l.ctx.clearRect(0, 0, l.w, l.h);
  const box = { width: l.w, height: l.h };
  for (const c of l.coins) {
    stepCoin(c, dt, box);
    if (!c.alive || c.delay > 0) continue;
    const i = Math.floor(c.flip * FRAMES) % FRAMES;
    l.ctx.save();
    l.ctx.translate(c.x, c.y);
    l.ctx.rotate(c.angle);
    l.ctx.drawImage(l.sheet, i * FRAME_PX, 0, FRAME_PX, FRAME_PX, -c.size / 2, -c.size / 2, c.size, c.size);
    l.ctx.restore();
  }
  l.coins = l.coins.filter((c) => c.alive);
  if (l.coins.length === 0) {
    l.canvas.remove();
    layer = null;
    return;
  }
  requestAnimationFrame(frame);
}

/**
 * Burst coins out of `el` (the coin that was tapped).
 * Tapping again while coins are falling adds more, up to MAX_COINS at once.
 * @param {HTMLElement} el
 * @param {number} [count]
 */
export async function burstCoins(el, count = 22) {
  let sheet;
  try {
    sheet = await buildSheet();
  } catch {
    return; // no WebGL: the tap simply does nothing
  }
  if (!el.isConnected) return;
  const starting = !layer;
  if (starting) layer = mount(sheet);
  const area = fit(layer);
  const r = el.getBoundingClientRect();
  const origin = { x: r.left + r.width / 2 - area.left, y: r.top + r.height / 2 - area.top, r: r.width / 2 };
  layer.coins.push(...spawnCoins(origin, Math.min(count, Math.max(0, MAX_COINS - layer.coins.length))));
  if (starting) {
    layer.last = performance.now();
    requestAnimationFrame(frame);
  }
}
