/**
 * Loose ground on a floor: sand, snow, dust or rubble that lies thick in the middle, comes to nothing where the floor ends and thins out against a wall, as what is walked and blown about does.
 *
 * It asks one thing of the place, how high the floor is somewhere or that there is none, so it lies on whatever answers that: a level made of boxes (`Level.floorAt`), a hall out of a model, a terrain. A floor that steps down is one
 * that ends; one that steps up is a wall.
 *
 * What it gives up is an edge finer than its own grid: it stops within a step of where the floor does and never past it. What would make it wrong is a slope that rises more in a step than `climb`, which it takes for a wall.
 *
 * Made at load or bake time.
 */
import type { MeshData } from '../../render/mesh.ts';
import type { Solid } from '../solid.ts';
import { solidIcosphere } from '../solidRound.ts';
import { smoothstep } from '../../math/scalar.ts';
import { LevelSurface } from './levelSurface.ts';

/** Where it lies, on what, how deep and of which kind. */
export interface LooseGroundOptions {
  /** The part of the floor it is looked for in: x and z, in metres. */
  readonly min: readonly [number, number];
  readonly max: readonly [number, number];
  /** How high the floor is at a place; null where there is none, `Infinity` where something stands on it. */
  floorAt(x: number, z: number): number | null;
  /** How deep it lies where nothing is near: 0.05 m where absent. */
  readonly depth?: number;
  /** Over how many metres it comes to nothing before the end of a floor, and before a wall: 0.35 and 0.6 where absent. */
  readonly edge?: number;
  readonly wall?: number;
  /** Metres from one of its points to the next: 0.12 where absent. */
  readonly step?: number;
  /** How far the floor may rise or fall from one point to the next and still be the same floor: 0.04 m where absent. */
  readonly climb?: number;
  /** How uneven it lies, 0 to 1: 0.5 where absent. Near 1 there are bare places. */
  readonly uneven?: number;
  readonly colour?: readonly [number, number, number];
  /** Stones in it: how many to a square metre, and how large, in metres. */
  readonly stones?: { readonly each: number; readonly size: readonly [number, number] };
  readonly seed?: number;
}
/** A cover of loose stuff: its mesh, its stones and how deep it is. */
export interface LooseGround {
  readonly mesh: MeshData;
  /** Where its stones lie, sixteen numbers to each, for `drawInstanced` with one of `looseStone`. */
  readonly stones: Float32Array;
  /** How deep it is at a place: for a foot that sinks in, or a sound. */
  depthAt(x: number, z: number): number;
}

/** Below this it is not there. */
const NOTHING = 0.0015;

function chance(a: number, b: number, c: number): number {
  let h =
    Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** Soft hills, 0 to 1, one to a metre. */
function hills(x: number, z: number, seed: number): number {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [fx, fz] = [smoothstep(0, 1, x - ix), smoothstep(0, 1, z - iz)];
  const at = (i: number, k: number): number => chance(ix + i, iz + k, seed);
  const near = at(0, 0) + (at(1, 0) - at(0, 0)) * fx;
  const far = at(0, 1) + (at(1, 1) - at(0, 1)) * fx;
  return near + (far - near) * fz;
}

/** Lay sand, snow, dust or rubble on a floor. */
export function looseGround(options: LooseGroundOptions): LooseGround {
  const {
    min,
    max,
    depth = 0.05,
    edge = 0.35,
    wall = 0.6,
    step = 0.12,
    climb = 0.04,
    uneven = 0.5,
    colour = [0.46, 0.38, 0.26],
    stones,
    seed = 1,
  } = options;
  const wide = Math.max(1, Math.ceil((max[0] - min[0]) / step)) + 1;
  const long = Math.max(1, Math.ceil((max[1] - min[1]) / step)) + 1;
  const x = (i: number): number => min[0] + ((max[0] - min[0]) * i) / (wide - 1);
  const z = (k: number): number => min[1] + ((max[1] - min[1]) * k) / (long - 1);
  const [dx, dz] = [x(1) - x(0), z(1) - z(0)];
  const floor = new Float32Array(wide * long).fill(NaN);
  for (let k = 0; k < long; k += 1)
    for (let i = 0; i < wide; i += 1) floor[k * wide + i] = options.floorAt(x(i), z(k)) ?? NaN;

  /** How far a place is from where its floor ends, and from where something stands on it, less the step nobody has looked at. */
  const reach = Math.ceil(Math.max(edge, wall) / Math.min(dx, dz)) + 1;
  const thick = new Float32Array(wide * long);
  for (let k = 0; k < long; k += 1)
    for (let i = 0; i < wide; i += 1) {
      const own = floor[k * wide + i] as number;
      if (!Number.isFinite(own)) continue;
      let [end, stands] = [Infinity, Infinity];
      for (let b = -reach; b <= reach; b += 1)
        for (let a = -reach; a <= reach; a += 1) {
          const far = Math.hypot(a * dx, b * dz);
          if (far >= end && far >= stands) continue;
          const [p, q] = [i + a, k + b];
          /* Past what was asked for is nobody's word: it goes on there. */
          if (p < 0 || q < 0 || p >= wide || q >= long) continue;
          const other = floor[q * wide + p] as number;
          /* As much higher or lower as a slope may be by there. */
          const may = climb * Math.max(Math.abs(a), Math.abs(b));
          if (Number.isNaN(other) || other < own - may) end = Math.min(end, far);
          else if (other > own + may) stands = Math.min(stands, far);
        }
      const left = Math.max(dx, dz);
      const share = smoothstep(0, edge, end - left) * smoothstep(0, wall, stands - left);
      const lies =
        hills(x(i) * 0.9, z(k) * 0.9, seed) * 0.6 + hills(x(i) * 2.7, z(k) * 2.7, seed + 1) * 0.4;
      thick[k * wide + i] = Math.max(0, depth * share * (1 + uneven * (lies * 2 - 1) * 1.15));
    }

  const at = (i: number, k: number): number =>
    thick[Math.max(0, Math.min(long - 1, k)) * wide + Math.max(0, Math.min(wide - 1, i))] as number;
  const depthAt = (px: number, pz: number): number => {
    const [u, v] = [(px - min[0]) / dx, (pz - min[1]) / dz];
    if (u < 0 || v < 0 || u > wide - 1 || v > long - 1) return 0;
    const [i, k] = [Math.floor(u), Math.floor(v)];
    const near = at(i, k) + (at(i + 1, k) - at(i, k)) * (u - i);
    const far = at(i, k + 1) + (at(i + 1, k + 1) - at(i, k + 1)) * (u - i);
    return near + (far - near) * (v - k);
  };

  const out = new LevelSurface();
  const corners = new Int32Array(wide * long).fill(-1);
  const corner = (i: number, k: number): number => {
    const n = k * wide + i;
    if ((corners[n] as number) >= 0) return corners[n] as number;
    const t = thick[n] as number;
    const high = (a: number, b: number): number => {
      const m = Math.max(0, Math.min(long - 1, b)) * wide + Math.max(0, Math.min(wide - 1, a));
      const is = floor[m] as number;
      return Math.abs(is - (floor[n] as number)) <= climb
        ? is + (thick[m] as number)
        : (floor[n] as number);
    };
    const [sx, sz] = [
      (high(i + 1, k) - high(i - 1, k)) / (2 * dx),
      (high(i, k + 1) - high(i, k - 1)) / (2 * dz),
    ];
    const l = Math.hypot(sx, 1, sz);
    const tone = 0.88 + 0.24 * chance(i, k, seed + 3);
    /* Where it comes to nothing it goes in under the floor, so the two are never at one height. */
    const y = (floor[n] as number) + (t > NOTHING ? t : -0.004);
    return (corners[n] = out.corner(
      x(i),
      y,
      z(k),
      -sx / l,
      1 / l,
      -sz / l,
      colour[0] * tone,
      colour[1] * tone,
      colour[2] * tone,
      x(i),
      z(k),
    ));
  };
  for (let k = 0; k + 1 < long; k += 1)
    for (let i = 0; i + 1 < wide; i += 1) {
      const cell = [k * wide + i, k * wide + i + 1, (k + 1) * wide + i + 1, (k + 1) * wide + i];
      if (
        cell.some((n) => !Number.isFinite(floor[n] as number)) ||
        !cell.some((n) => (thick[n] as number) > NOTHING)
      )
        continue;
      const heights = cell.map((n) => floor[n] as number);
      if (Math.max(...heights) - Math.min(...heights) > climb * 2) continue;
      const [a, b, c, d] = [corner(i, k), corner(i + 1, k), corner(i + 1, k + 1), corner(i, k + 1)];
      out.triangle(a, d, c);
      out.triangle(a, c, b);
    }

  const placed: number[] = [];
  if (stones !== undefined) {
    const [small, large] = stones.size;
    const wanted = Math.round((max[0] - min[0]) * (max[1] - min[1]) * stones.each);
    for (let n = 0; n < wanted; n += 1) {
      const px = min[0] + (max[0] - min[0]) * chance(n, 1, seed + 7);
      const pz = min[1] + (max[1] - min[1]) * chance(n, 2, seed + 7);
      const t = depthAt(px, pz);
      const base = options.floorAt(px, pz);
      if (base === null || t < depth * 0.25) continue;
      /* The ledge of a joint in a wall looks up as well, and is no floor. */
      const near = floor[
        Math.round((pz - min[1]) / dz) * wide + Math.round((px - min[0]) / dx)
      ] as number;
      if (!(Math.abs(base - near) <= climb)) continue;
      /* Few large ones among many small ones, the larger where there is more of it. */
      const size =
        (small + (large - small) * chance(n, 3, seed + 7) ** 3) *
        Math.min(1, 0.4 + (0.6 * t) / depth);
      const [a, b] = [chance(n, 4, seed + 7) * Math.PI * 2, (chance(n, 5, seed + 7) - 0.5) * 0.7];
      const [c, s, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      const flat = 0.6 + 0.4 * chance(n, 6, seed + 7);
      /* A third of it is in the ground. */
      placed.push(
        c * size,
        0,
        -s * size,
        0,
        s * sb * size * flat,
        cb * size * flat,
        c * sb * size * flat,
        0,
        s * cb * size,
        -sb * size,
        c * cb * size,
        0,
        px,
        base + t + size * flat * 0.18,
        pz,
        1,
      );
    }
  }
  return { mesh: out.finish(), stones: Float32Array.from(placed), depthAt };
}

/** A broken stone about a metre across, all faces: a ball that a few planes were struck off. */
export function looseStone(seed = 1, planes = 9): Solid {
  const ball = solidIcosphere(0.5, 1, false);
  const positions = ball.positions.slice();
  const ways = Array.from({ length: planes }, (_, n) => {
    const y = chance(n, 11, seed) * 2 - 1;
    const turn = chance(n, 12, seed) * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    return [Math.cos(turn) * r, y, Math.sin(turn) * r, 0.24 + chance(n, 13, seed) * 0.2] as const;
  });
  for (let i = 0; i < positions.length; i += 3) {
    const p = [positions[i], positions[i + 1], positions[i + 2]] as [number, number, number];
    let share = 1;
    for (const [x, y, z, far] of ways) {
      const along = p[0] * x + p[1] * y + p[2] * z;
      if (along > far) share = Math.min(share, far / along);
    }
    for (let c = 0; c < 3; c += 1) positions[i + c] = (p[c] as number) * share;
  }
  const normals = new Float32Array(positions.length);
  for (let t = 0; t < ball.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (ball.indices[t + k] as number) * 3) as [
      number,
      number,
      number,
    ];
    const e = [0, 1, 2].map((k) => (positions[b + k] as number) - (positions[a + k] as number)) as [
      number,
      number,
      number,
    ];
    const f = [0, 1, 2].map((k) => (positions[c + k] as number) - (positions[a + k] as number)) as [
      number,
      number,
      number,
    ];
    const n = [
      e[1] * f[2] - e[2] * f[1],
      e[2] * f[0] - e[0] * f[2],
      e[0] * f[1] - e[1] * f[0],
    ] as const;
    const l = Math.hypot(...n) || 1;
    for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) normals[v + k] = (n[k] as number) / l;
  }
  return { ...ball, positions, normals };
}
