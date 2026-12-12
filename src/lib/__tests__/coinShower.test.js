import { describe, expect, it } from "vitest";
import { GRAVITY, MAX_COINS, seededRandom, spawnCoins, stepCoin } from "../coinShower.js";

const origin = { x: 195, y: 160, r: 52 };
const box = { width: 390, height: 800 };

describe("spawnCoins", () => {
  const coins = spawnCoins(origin, 24, seededRandom(7));
  it("makes the number asked for, all starting on the tapped coin", () => {
    expect(coins).toHaveLength(24);
    for (const c of coins) {
      expect(Math.hypot(c.x - origin.x, c.y - origin.y)).toBeLessThanOrEqual(origin.r * 0.45 + 1e-9);
    }
  });
  it("throws every coin upward and outward in a fan, never downward", () => {
    for (const c of coins) {
      expect(c.vy).toBeLessThan(0);
      expect(Math.abs(c.vx)).toBeLessThan(1080 * Math.sin((75 * Math.PI) / 180) + 1e-6);
    }
    expect(coins.some((c) => c.vx < 0) && coins.some((c) => c.vx > 0)).toBe(true);
  });
  it("gives each coin its own flip speed, tumble and size, within sensible ranges", () => {
    expect(new Set(coins.map((c) => c.flipRate.toFixed(3))).size).toBeGreaterThan(20);
    for (const c of coins) {
      expect(Math.abs(c.flipRate)).toBeGreaterThanOrEqual(1.2);
      expect(Math.abs(c.spin)).toBeGreaterThanOrEqual(2);
      expect(c.size).toBeGreaterThanOrEqual(18);
      expect(c.size).toBeLessThanOrEqual(40);
    }
  });
  it("flips and tumbles both ways", () => {
    expect(coins.some((c) => c.flipRate > 0) && coins.some((c) => c.flipRate < 0)).toBe(true);
    expect(coins.some((c) => c.spin > 0) && coins.some((c) => c.spin < 0)).toBe(true);
  });
  it("is reproducible from a seed", () => {
    expect(spawnCoins(origin, 5, seededRandom(3))).toEqual(spawnCoins(origin, 5, seededRandom(3)));
  });
});

describe("stepCoin", () => {
  const fresh = () => spawnCoins(origin, 1, seededRandom(11))[0];
  it("waits out its stagger before moving", () => {
    const c = { ...fresh(), delay: 0.1 };
    const { x, y } = c;
    stepCoin(c, 0.05, box);
    expect(c.delay).toBeCloseTo(0.05, 9);
    expect([c.x, c.y]).toEqual([x, y]);
  });
  it("gravity adds exactly g·dt to the downward speed", () => {
    const c = { ...fresh(), delay: 0 };
    const vy = c.vy;
    stepCoin(c, 0.016, box);
    expect(c.vy).toBeCloseTo(vy + GRAVITY * 0.016, 9);
  });
  it("rises, peaks, then falls", () => {
    const c = { ...fresh(), delay: 0 };
    const start = c.y;
    let top = start;
    let fell = false;
    for (let i = 0; i < 400 && c.alive; i++) {
      stepCoin(c, 1 / 60, box);
      top = Math.min(top, c.y);
      if (c.y > start + 50) fell = true;
    }
    expect(top).toBeLessThan(start - 40);
    expect(fell).toBe(true);
  });
  it("turns and tumbles as it goes", () => {
    const c = { ...fresh(), delay: 0 };
    const { flip, angle } = c;
    for (let i = 0; i < 30; i++) stepCoin(c, 1 / 60, box);
    expect(c.flip).not.toBeCloseTo(flip, 3);
    expect(c.angle).not.toBeCloseTo(angle, 3);
    expect(c.flip).toBeGreaterThanOrEqual(0);
    expect(c.flip).toBeLessThan(1);
  });
  it("bounces off the side walls and stays inside", () => {
    const c = { ...fresh(), delay: 0, x: 30, vx: -900, y: 300, vy: 0 };
    stepCoin(c, 0.1, box);
    expect(c.x).toBeGreaterThanOrEqual(c.size / 2);
    expect(c.vx).toBeGreaterThan(0);
    expect(c.vx).toBeLessThan(900);
    const d = { ...fresh(), delay: 0, x: 370, vx: 900, y: 300, vy: 0 };
    stepCoin(d, 0.1, box);
    expect(d.x).toBeLessThanOrEqual(box.width - d.size / 2);
    expect(d.vx).toBeLessThan(0);
  });
  it("every coin eventually leaves through the open floor", () => {
    const coins = spawnCoins(origin, MAX_COINS, seededRandom(5));
    let t = 0;
    while (coins.some((c) => c.alive) && t < 10) {
      for (const c of coins) stepCoin(c, 1 / 60, box);
      t += 1 / 60;
    }
    expect(coins.every((c) => !c.alive)).toBe(true);
    expect(t).toBeLessThan(4); // the whole shower is over within a few seconds
  });
  it("leaves a finished coin alone", () => {
    const c = { ...fresh(), alive: false };
    const before = { ...c };
    stepCoin(c, 0.5, box);
    expect(c).toEqual(before);
  });
});
