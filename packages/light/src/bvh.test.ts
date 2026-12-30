import { expect, test } from 'vitest';
import { buildBvh, createRays as plainRays } from './bvh.ts';
import { buildTree, createRays } from './wide.ts';

/** Both ways there are to ask: in plain numbers, and four at a time in WebAssembly. */
const WAYS = [
  ['PLAIN', (p: Float32Array, i: Uint32Array) => plainRays(buildBvh(p, i))],
  [
    'FOUR AT A TIME',
    (p: Float32Array, i: Uint32Array) => {
      const tree = buildTree(p, i);
      expect('wide' in tree).toBe(true);
      return createRays(tree, 3);
    },
  ],
] as const;

/** The same numbers every time, from 0 to 1. */
let state = 1;
const next = (): number => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 2 ** 32;
};

/** Every triangle asked, which is the answer a tree has to give. */
function plain(positions: Float32Array, indices: Uint32Array, o: number[], d: number[]): number {
  let best = Infinity;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [
      ...positions.subarray(indices[t + k]! * 3, indices[t + k]! * 3 + 3),
    ]) as [number[], number[], number[]];
    const e1 = b.map((x, i) => x - a[i]!);
    const e2 = c.map((x, i) => x - a[i]!);
    const cross = (p: number[], q: number[]): number[] => [
      p[1]! * q[2]! - p[2]! * q[1]!,
      p[2]! * q[0]! - p[0]! * q[2]!,
      p[0]! * q[1]! - p[1]! * q[0]!,
    ];
    const dot = (p: number[], q: number[]): number => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
    const p = cross(d, e2);
    const det = dot(e1, p);
    if (det === 0) continue;
    const s = o.map((x, i) => x - a[i]!);
    const u = dot(s, p) / det;
    const q = cross(s, e1);
    const v = dot(d, q) / det;
    const at = dot(e2, q) / det;
    if (u >= 0 && v >= 0 && u + v <= 1 && at > 0) best = Math.min(best, at);
  }
  return best;
}

test.each(WAYS)(
  'A RAY MEETS WHAT IT WOULD MEET IF EVERY TRIANGLE WERE ASKED, and says so where it meets nothing: %s',
  (_name, raysOf) => {
    state = 1;
    const count = 700;
    const positions = new Float32Array(count * 9);
    for (let t = 0; t < count; t++) {
      const at = [next() * 10, next() * 10, next() * 10];
      for (let k = 0; k < 9; k++) positions[t * 9 + k] = at[k % 3]! + (next() - 0.5) * 1.5;
    }
    const indices = Uint32Array.from({ length: count * 3 }, (_, i) => i);
    const rays = raysOf(positions, indices);
    let met = 0;
    for (let i = 0; i < 1500; i++) {
      const o = [next() * 14 - 2, next() * 14 - 2, next() * 14 - 2];
      /* Some along an axis, where one over the direction is no number. */
      const d =
        i % 10 === 0
          ? [0, 0, 0].map((_, c) => (c === (i / 10) % 3 ? 1 : 0))
          : [next() - 0.5, next() - 0.5, next() - 0.5];
      const long = Math.hypot(...d);
      const [dx, dy, dz] = d.map((x) => x / long) as [number, number, number];
      const wanted = plain(positions, indices, o, [dx, dy, dz]);
      const hit = rays.closest(o[0]!, o[1]!, o[2]!, dx, dy, dz, Infinity);
      if (wanted === Infinity) expect(hit).toBe(-1);
      else {
        met += 1;
        expect(rays.t).toBeCloseTo(wanted, 3);
        expect(rays.any(o[0]!, o[1]!, o[2]!, dx, dy, dz, wanted * 1.01)).toBe(true);
        expect(rays.any(o[0]!, o[1]!, o[2]!, dx, dy, dz, wanted * 0.99)).toBe(false);
      }
    }
    expect(met).toBeGreaterThan(250);
  },
);

test.each(WAYS)(
  'NOTHING SLIPS BETWEEN TWO TRIANGLES THAT SHARE AN EDGE, however many there are in a wall: %s',
  (_name, raysOf) => {
    const n = 40;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let y = 0; y <= n; y++)
      for (let x = 0; x <= n; x++)
        positions.push(x / n + 0.003 * Math.sin(y * 9), y / n, 0.001 * Math.sin(x * 7 + y));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = y * (n + 1) + x;
        indices.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    const rays = raysOf(Float32Array.from(positions), Uint32Array.from(indices));
    for (let i = 0; i < 20_000; i++) {
      /* Aimed at a corner or an edge of the lattice, which is where a gap would be. */
      const v = Math.floor(next() * (n + 1) * (n - 1)) + n + 1;
      if (v % (n + 1) === 0 || v % (n + 1) === n) continue;
      const to = [positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!];
      const from = [next(), next(), 1 + next()];
      const d = to.map((x, c) => x - from[c]!);
      expect(rays.any(from[0]!, from[1]!, from[2]!, d[0]!, d[1]!, d[2]!, Infinity)).toBe(true);
    }
  },
);
