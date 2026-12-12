/**
 * Physics for the coin shower: coins burst out of a tapped coin in a wide fan,
 * then gravity pulls them down while they flip (a turn around their own height,
 * drawn as one of the pre-rendered 3D frames) and tumble (a turn in the screen plane).
 * Pure functions: no DOM, no canvas, so the motion can be tested.
 *
 * Units are CSS pixels and seconds. y grows downward.
 */
export const GRAVITY = 1900; // px/s²
export const MAX_COINS = 160; // alive at once, however often the coin is tapped

/** Small seeded generator so tests can reproduce a burst. Returns numbers in [0, 1). */
export function seededRandom(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * @param {{x:number, y:number, r:number}} origin  centre and radius of the tapped coin
 * @param {number} count
 * @param {() => number} rand
 */
export function spawnCoins(origin, count, rand = Math.random) {
  const between = (a, b) => a + (b - a) * rand();
  const coins = [];
  for (let i = 0; i < count; i++) {
    // Up and out in a wide fan: ±75° from straight up
    const angle = between(-75, 75) * (Math.PI / 180);
    const speed = between(480, 1080);
    const inside = between(0, origin.r * 0.45);
    const around = between(0, Math.PI * 2);
    coins.push({
      x: origin.x + Math.cos(around) * inside,
      y: origin.y + Math.sin(around) * inside,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      size: Math.max(18, Math.min(40, origin.r * between(0.4, 0.78))),
      flip: between(0, 1), // 0..1 around the 3D turn
      flipRate: between(1.2, 3.4) * (rand() < 0.5 ? -1 : 1), // turns per second
      angle: between(0, Math.PI * 2),
      spin: between(2, 7) * (rand() < 0.5 ? -1 : 1), // rad/s in the screen plane
      delay: between(0, 0.14), // a short stagger so it pours out instead of popping
      alive: true,
    });
  }
  return coins;
}

/**
 * Advance one coin by `dt` seconds inside a box of `width` × `height`.
 * Side walls turn a coin back with some energy lost; the floor is open,
 * and a coin that has fully left through it is finished.
 */
export function stepCoin(c, dt, { width, height }) {
  if (!c.alive) return c;
  if (c.delay > 0) {
    c.delay -= dt;
    return c;
  }
  c.vy += GRAVITY * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  c.flip = (((c.flip + c.flipRate * dt) % 1) + 1) % 1;
  c.angle += c.spin * dt;

  const half = c.size / 2;
  if (c.x < half) {
    c.x = half;
    c.vx = Math.abs(c.vx) * 0.55;
  } else if (c.x > width - half) {
    c.x = width - half;
    c.vx = -Math.abs(c.vx) * 0.55;
  }
  if (c.y - half > height) c.alive = false;
  return c;
}
