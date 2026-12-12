/**
 * Shared by the on-screen coin and the coin shower: loading three.js and the
 * model once, and building the same lit, upright gold coin for both.
 */
const MODEL = "/assets/media/gold-coin-rupee.min.glb";

let three;
export const loadThree = () =>
  (three ||= Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
  ]).then(([THREE, { GLTFLoader }, { RoomEnvironment }]) => ({ THREE, GLTFLoader, RoomEnvironment })));

let model;
export const loadModel = (GLTFLoader) => (model ||= new GLTFLoader().loadAsync(MODEL));

/**
 * Builds the lit, upright gold coin. Shared by the on-screen coin and the coin shower,
 * so both show the same model with the same polish.
 * Returns the scene, a camera framed on the coin, the pivot to turn it, and its width.
 */
export function createCoinRig(THREE, RoomEnvironment, gltf, renderer) {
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
  return { scene, camera, pivot, span };
}

