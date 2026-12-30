/** The four there are: what is let into the air, and how the air is. Each is told by its seed, and another one is another cloud of its kind. */
import type { Air } from './air.ts';

export type FxKind = 'fire' | 'puff' | 'jet' | 'blast';
export const FX_KINDS: readonly FxKind[] = ['fire', 'puff', 'jet', 'blast'];

export interface FxRecipe {
  readonly about: string;
  /** Seconds that are filmed; and before that, for one that burns on. */
  readonly seconds: number;
  readonly before: number;
  readonly isLoop: boolean;
  readonly air: {
    readonly rises: number;
    readonly spins: number;
    readonly thins: number;
    readonly cools: number;
  };
  /** How thick its smoke is to look through, and how much of it is worn away by grain. */
  readonly thick: number;
  readonly grain: number;
  /** How fast its grain goes up with it, in cubes a second. */
  readonly climbs: number;
  /** Whether its heat is seen, and how bright its smoke is: soot under a flame, nothing but white for steam. */
  readonly burns: boolean;
  readonly soot: number;
  /** Let in what there is to let in at a moment. */
  feed(air: Air, t: number, dt: number, seed: number): void;
}

export function chance(a: number, b: number, c: number, seed: number): number {
  let h =
    Math.imul(a | 0, 0x9e3779b1) ^
    Math.imul(b | 0, 0x85ebca6b) ^
    Math.imul(c | 0, 0xc2b2ae35) ^
    Math.imul(seed | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const soft = (t: number): number => t * t * (3 - 2 * t);
/** Soft lumps, 0 to 1. */
export function lumps(x: number, y: number, z: number, seed: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [soft(x - i), soft(y - j), soft(z - k)];
  let sum = 0;
  for (let n = 0; n < 8; n += 1) {
    const [a, b, c] = [n & 1, (n >> 1) & 1, n >> 2];
    sum += chance(i + a, j + b, k + c, seed) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return sum;
}

/** Visit the cells of a ball, told how deep in it each is, 0 at its skin and 1 in its middle, and which way out it is. */
function ball(
  air: Air,
  [cx, cy, cz]: readonly [number, number, number],
  radius: number,
  visit: (i: number, deep: number, x: number, y: number, z: number) => void,
): void {
  const n = air.size;
  const [a, b] = [
    (c: number): number => Math.max(1, Math.floor((c - radius) * n)),
    (c: number): number => Math.min(n - 2, Math.ceil((c + radius) * n)),
  ];
  for (let z = a(cz); z <= b(cz); z += 1)
    for (let y = a(cy); y <= b(cy); y += 1)
      for (let x = a(cx); x <= b(cx); x += 1) {
        const [px, py, pz] = [(x + 0.5) / n - cx, (y + 0.5) / n - cy, (z + 0.5) / n - cz];
        const r = Math.hypot(px, py, pz);
        if (r < radius)
          visit(x + n * (y + n * z), 1 - r / radius, px / (r || 1), py / (r || 1), pz / (r || 1));
      }
}

export const FX: Readonly<Record<FxKind, FxRecipe>> = {
  puff: {
    about: 'A cloud that is let go once: dust from a landing, smoke from a barrel',
    seconds: 1.8,
    before: 0,
    isLoop: false,
    air: { rises: 1.1, spins: 9, thins: 0.75, cools: 1.2 },
    thick: 26,
    grain: 0.5,
    climbs: 0.12,
    burns: false,
    soot: 1,
    feed(air, t, dt, seed) {
      if (t > 0.16) return;
      ball(air, [0.5, 0.34, 0.5], 0.15, (i, deep, x, y, z) => {
        const lump = 0.35 + 1.3 * lumps(x * 2.4 + 9, y * 2.4 + 9, z * 2.4 + 9, seed);
        air.smoke[i] = Math.min(1, air.smoke[i]! + dt * 16 * lump * Math.min(1, deep * 3));
        air.heat[i] = Math.min(1, air.heat[i]! + dt * 5 * lump);
        const out = dt * 24 * lump;
        air.u[i]! += x * out;
        air.v[i]! += y * out * 0.7;
        air.w[i]! += z * out;
        air.swells[i] = 0.05 * lump;
      });
    },
  },
  fire: {
    about: 'A flame that burns on, and goes round with no seam',
    seconds: 1.5,
    before: 1.6,
    isLoop: true,
    air: { rises: 5.2, spins: 13, thins: 1.7, cools: 2.7 },
    thick: 7,
    grain: 0.35,
    climbs: 0.75,
    burns: true,
    soot: 0.3,
    feed(air, t, dt, seed) {
      ball(air, [0.5, 0.12, 0.5], 0.14, (i, deep, x, y, z) => {
        const lump = lumps(x * 2 + 7 + t * 1.3, y * 2 + 7 - t * 5, z * 2 + 7, seed);
        air.heat[i] = Math.min(
          1.25,
          air.heat[i]! + dt * 14 * Math.max(0, lump * 1.7 - 0.45) * Math.min(1, deep * 3),
        );
        air.smoke[i] = Math.min(0.5, air.smoke[i]! + dt * 1.6 * lump);
        air.u[i]! += (lumps(t * 2.4, 3, 1, seed + 1) - 0.5) * dt * 3 - x * dt * 1.4;
        air.w[i]! += (lumps(t * 2.4, 5, 2, seed + 2) - 0.5) * dt * 3 - z * dt * 1.4;
      });
    },
  },
  jet: {
    about: 'What shoots out and goes on shooting: steam from a pipe, a burner',
    seconds: 1.2,
    before: 0.9,
    isLoop: true,
    air: { rises: 0.5, spins: 16, thins: 1.6, cools: 5 },
    thick: 24,
    grain: 0.55,
    climbs: 1.3,
    burns: false,
    soot: 1,
    feed(air, t, dt, seed) {
      ball(air, [0.5, 0.07, 0.5], 0.06, (i, deep, x, _y, z) => {
        const lump = 0.6 + 0.8 * lumps(x * 2 + 5, t * 14, z * 2 + 5, seed);
        air.smoke[i] = Math.min(1, air.smoke[i]! + dt * 30 * lump);
        air.heat[i] = Math.min(1, air.heat[i]! + dt * 6 * deep);
        air.v[i] = 1.9 * lump;
        air.u[i]! += (lumps(t * 11, 1, 7, seed + 1) - 0.5) * dt * 26;
        air.w[i]! += (lumps(t * 11, 2, 9, seed + 2) - 0.5) * dt * 26;
      });
    },
  },
  blast: {
    about: 'A ball of fire that turns to smoke',
    seconds: 1.5,
    before: 0,
    isLoop: false,
    air: { rises: 3, spins: 11, thins: 0.65, cools: 2.3 },
    thick: 30,
    grain: 0.5,
    climbs: 0.3,
    burns: true,
    soot: 0.32,
    feed(air, t, dt, seed) {
      if (t > 0.1) return;
      ball(air, [0.5, 0.38, 0.5], 0.13, (i, deep, x, y, z) => {
        const lump = 0.25 + 1.5 * lumps(x * 2.8 + 9, y * 2.8 + 9, z * 2.8 + 9, seed) ** 1.5;
        air.smoke[i] = Math.min(1.3, air.smoke[i]! + dt * 30 * lump);
        air.heat[i] = Math.min(1.7, air.heat[i]! + dt * 45 * lump * Math.min(1, deep * 4));
        const out = dt * 70 * lump;
        air.u[i]! += x * out;
        air.v[i]! += y * out;
        air.w[i]! += z * out;
        air.swells[i] = 0.16 * lump;
      });
    },
  },
};
