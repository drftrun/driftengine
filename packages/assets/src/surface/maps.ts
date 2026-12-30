/**
 * What pictures of a surface are worked out from: grids of numbers whose right edge meets their left and whose top meets their bottom.
 *
 * Noise, how high a place stands, which way it faces, where it is hollow and where it has an edge, and from those what gathers and what
 * wears off: dirt lies in hollows, paint goes from edges first, water leaves streaks under them. Every one of these is a function over a
 * grid, so whoever draws a surface of their own takes the ones they want, in whatever order.
 */
import { hashToUnit } from '@driftengine/core';

/** `size` × `size` numbers, a row after a row, that go on at the other side. */
export type SurfaceMap = Float32Array;

export const smooth = (t: number): number => t * t * (3 - 2 * t);
export const between = (a: number, b: number, t: number): number => a + (b - a) * t;
export const step = (a: number, b: number, t: number): number =>
  smooth(Math.max(0, Math.min(1, (t - a) / (b - a))));

/** A number from 0 to 1 for a pair, always the same for the same pair and seed. */
export const chance = (a: number, b: number, seed: number): number =>
  hashToUnit(
    Math.imul(a + 91, 374761393) ^ Math.imul(b + 17, 668265263) ^ Math.imul(seed + 1, 1274126177),
  );

/** Smooth noise from 0 to 1 that comes back to itself after so many cells each way. */
export function noise(u: number, v: number, across: number, up: number, seed: number): number {
  const [x, y] = [u * across, v * up];
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [smooth(x - ix), smooth(y - iy)];
  const at = (dx: number, dy: number): number =>
    chance((((ix + dx) % across) + across) % across, (((iy + dy) % up) + up) % up, seed);
  return between(between(at(0, 0), at(1, 0), a), between(at(0, 1), at(1, 1), a), b);
}
/** The same with finer and finer noise over it, `layers` times. */
export function layered(
  u: number,
  v: number,
  across: number,
  up: number,
  layers: number,
  seed: number,
): number {
  let [sum, weight, total] = [0, 1, 0];
  for (let i = 0; i < layers; i += 1) {
    sum += noise(u, v, across * 2 ** i, up * 2 ** i, seed + i * 13) * weight;
    total += weight;
    weight *= 0.5;
  }
  return sum / total;
}
/** How far a place is from the nearest stone and from the joint between two, and which stone it is on. */
export function cells(
  u: number,
  v: number,
  n: number,
  seed: number,
): { readonly near: number; readonly joint: number; readonly which: number } {
  const [x, y] = [u * n, v * n];
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  let [first, second, which] = [9, 9, 0];
  for (let dy = -1; dy <= 1; dy += 1)
    for (let dx = -1; dx <= 1; dx += 1) {
      const [cx, cy] = [(((ix + dx) % n) + n) % n, (((iy + dy) % n) + n) % n];
      const px = ix + dx + 0.5 + (chance(cx, cy, seed) - 0.5) * 0.62;
      const py = iy + dy + 0.5 + (chance(cx, cy, seed + 5) - 0.5) * 0.62;
      const far = Math.hypot(px - x, py - y);
      if (far < first) [second, first, which] = [first, far, chance(cx, cy, seed + 9)];
      else if (far < second) second = far;
    }
  return { near: first, joint: second - first, which };
}

/** A grid filled by a function of where a place is, each way from 0 to 1. */
export function surfaceMap(size: number, at: (u: number, v: number) => number): SurfaceMap {
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) out[y * size + x] = at((x + 0.5) / size, (y + 0.5) / size);
  return out;
}

/** The same with every place the mean of those within `radius` texels of it, across and then up. */
export function blurred(map: SurfaceMap, size: number, radius: number): SurfaceMap {
  const r = Math.max(1, Math.round(radius));
  const once = (from: SurfaceMap, stride: number, across: number): SurfaceMap => {
    const out = new Float32Array(from.length);
    for (let line = 0; line < size; line++) {
      const first = line * across;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += from[first + ((k + size * 8) % size) * stride] as number;
      for (let i = 0; i < size; i++) {
        out[first + i * stride] = sum / (r * 2 + 1);
        sum +=
          (from[first + ((i + r + 1) % size) * stride] as number) -
          (from[first + ((i - r + size * 8) % size) * stride] as number);
      }
    }
    return out;
  };
  return once(once(map, 1, size), size, 1);
}

/** Which way each place faces, from how high it stands in metres: RGBA as a normal map is read, green up, and in its alpha the height. */
export function normalsOf(
  height: SurfaceMap,
  size: number,
  metres: readonly [number, number],
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * size * 4);
  const [dx, dy] = [(2 * metres[0]) / size, (2 * metres[1]) / size];
  let [lowest, highest] = [Infinity, -Infinity];
  for (const h of height) [lowest, highest] = [Math.min(lowest, h), Math.max(highest, h)];
  const range = highest - lowest;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const at = (ox: number, oy: number): number =>
        height[((y + oy + size) % size) * size + ((x + ox + size) % size)] as number;
      const nx = -(at(1, 0) - at(-1, 0)) / dx;
      const ny = -(at(0, 1) - at(0, -1)) / dy;
      const length = Math.sqrt(nx * nx + ny * ny + 1);
      out.set(
        [
          (nx / length) * 127.5 + 127.5,
          (ny / length) * 127.5 + 127.5,
          (1 / length) * 127.5 + 127.5,
          range > 0 ? (((height[y * size + x] as number) - lowest) / range) * 255 : 255,
        ],
        (y * size + x) * 4,
      );
    }
  return out;
}

/**
 * How hollow each place is, 0 to 1, or how much of an edge with `edges`: how far it lies under, or stands over, what is within `reach`
 * texels of it, against the most of that there is.
 */
export function hollowsOf(
  height: SurfaceMap,
  size: number,
  reach = size / 64,
  edges = false,
): SurfaceMap {
  const round = blurred(blurred(height, size, reach), size, reach);
  const out = new Float32Array(height.length);
  const sign = edges ? 1 : -1;
  let sum = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.max(0, sign * ((height[i] as number) - (round[i] as number)));
    sum += (out[i] as number) ** 2;
  }
  /* Three times what is usual is as hollow as it gets: the one deepest pit does not make all the others flat. */
  const most = Math.sqrt(sum / out.length) * 3 || 1;
  return out.map((x) => Math.min(1, x / most));
}

/** Thin lines across it, `count` of them, each its own way and length: 1 in the middle of one. */
export function scratches(
  size: number,
  count: number,
  seed: number,
  options: { readonly long?: number; readonly along?: number; readonly spread?: number } = {},
): SurfaceMap {
  const { long = 0.18, along = 0, spread = 1 } = options;
  const out = new Float32Array(size * size);
  for (let k = 0; k < count; k++) {
    const r = (n: number): number => chance(k, n, seed);
    const way = along + (r(3) - 0.5) * Math.PI * spread;
    const [cx, cy] = [Math.cos(way) / size, Math.sin(way) / size];
    const steps = Math.round(size * long * (0.3 + r(4)));
    const deep = 0.35 + r(5) * 0.65;
    let [u, v] = [r(1), r(2)];
    for (let i = 0; i < steps; i++) {
      /* It comes in and goes out, and wavers as a hand does. */
      const ends = Math.min(1, Math.min(i, steps - i) / (steps * 0.2 + 1));
      const [x, y] = [
        ((((u * size) | 0) % size) + size) % size,
        ((((v * size) | 0) % size) + size) % size,
      ];
      out[y * size + x] = Math.max(out[y * size + x] as number, deep * ends);
      u = (u + cx + (noise(i / steps, r(6), 8, 8, seed + k) - 0.5) * 0.3 * Math.abs(cy) + 1) % 1;
      v = (v + cy + (noise(i / steps, r(7), 8, 8, seed + k) - 0.5) * 0.3 * Math.abs(cx) + 1) % 1;
    }
  }
  return out;
}

/** What runs down out of edges and leaves a mark, thinner and thinner: 1 where most of it went. Down is v growing, as a picture has it. */
export function streaks(from: SurfaceMap, size: number, seed: number, long = 0.35): SurfaceMap {
  const out = new Float32Array(from.length);
  const keep = Math.exp(-1 / (size * long * 0.35));
  for (let x = 0; x < size; x++) {
    const wet = 0.35 + 0.65 * noise((x + 0.5) / size, 0.5, Math.max(8, size >> 2), 1, seed);
    let run = 0;
    /* Twice round, so that what runs off the bottom comes in at the top. */
    for (let y = 0; y < size * 2; y++) {
      const i = (y % size) * size + x;
      run = Math.max(run * keep, (from[i] as number) * wet);
      out[i] = run;
    }
  }
  return blurred(out, size, 1);
}
