/**
 * Surfaces made from numbers: planks, bricks, asphalt and the rest, as the three pictures a material takes.
 *
 * A picture of a brick wall is a file somebody has to find, and most first games have none. These are drawn when the first
 * one is asked for and cost a download nothing. **Each is nearly white**, so the colour of a wall stays the one that was
 * picked and the pattern is what its joints and grain do to it. Every edge meets the opposite one, and every size is in
 * metres: a brick is as long on a garden wall as on a tower.
 */
import { hashToUnit } from '@driftengine/core';
import type { PatternName } from '../project/patternNames.ts';

export interface Pattern {
  readonly size: number;
  /** Metres one repeat covers, across and up. */
  readonly metres: readonly [number, number];
  /** RGBA: the share of the surface's own colour. */
  readonly color: Uint8ClampedArray<ArrayBuffer>;
  /** Which way each place faces, and in its alpha how high it stands, from the lowest there is to the highest. */
  readonly normal: Uint8ClampedArray<ArrayBuffer>;
  /** Occlusion, roughness and metalness, each a share of the surface's own. */
  readonly orm: Uint8ClampedArray<ArrayBuffer>;
  /** What gives off light at night, where anything does. */
  readonly light: Uint8ClampedArray<ArrayBuffer> | null;
}

/** One place of a surface: how high it stands in metres, its share of the colour, how rough and how metal, and its light. */
interface Place {
  h: number;
  r: number;
  g: number;
  b: number;
  rough: number;
  metal: number;
  lit: number;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const part = (t: number): number => t - Math.floor(t);
const between = (a: number, b: number, t: number): number => a + (b - a) * t;
const step = (a: number, b: number, t: number): number =>
  smooth(Math.max(0, Math.min(1, (t - a) / (b - a))));
const chance = (a: number, b: number, seed: number): number =>
  hashToUnit(
    Math.imul(a + 91, 374761393) ^ Math.imul(b + 17, 668265263) ^ Math.imul(seed + 1, 1274126177),
  );

/** Smooth noise from 0 to 1 that comes back to itself after so many cells each way. */
function noise(u: number, v: number, across: number, up: number, seed: number): number {
  const [x, y] = [u * across, v * up];
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [smooth(x - ix), smooth(y - iy)];
  const at = (dx: number, dy: number): number =>
    chance((((ix + dx) % across) + across) % across, (((iy + dy) % up) + up) % up, seed);
  return between(between(at(0, 0), at(1, 0), a), between(at(0, 1), at(1, 1), a), b);
}
function layered(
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
function cells(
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

const grey = (to: Place, tone: number): void => {
  to.r = to.g = to.b = tone;
};
/** Grain along u, as in a sawn board. */
const grain = (u: number, v: number, seed: number, up: number): number => {
  const bend = noise(u, v, 2, 6, seed) * 0.9;
  return (
    noise(u, part(v + bend * 0.02), 4, up, seed + 3) * 0.6 + noise(u, v, 12, up * 3, seed + 4) * 0.4
  );
};

type Draw = (u: number, v: number, to: Place) => void;
interface Recipe {
  readonly metres: readonly [number, number];
  readonly draw: Draw;
  readonly lit?: boolean;
}

const RECIPES: Readonly<Record<PatternName, Recipe>> = {
  planks: {
    metres: [2.4, 1.12],
    draw: (u, v, to) => {
      const row = Math.floor(v * 8);
      const along = part(u + chance(row, 1, 3));
      const board = row + (along < 0.5 ? 0 : 40);
      const across = part(v * 8);
      const gap = Math.min(
        step(0, 0.035, across),
        step(0, 0.035, 1 - across),
        step(0, 0.0018, part(along * 2) / 2),
        step(0, 0.0018, 0.5 - part(along * 2) / 2),
      );
      const lines = grain(part(u + chance(board, 2, 4)), v, board % 7, 64);
      const tone = between(0.66, 0.98, chance(board, 5, 1)) * (0.86 + lines * 0.2);
      to.h = gap * 0.0035 + lines * 0.0004;
      grey(to, tone * between(0.3, 1, gap));
      to.rough = between(1, 0.78, gap) + lines * 0.08;
    },
  },
  wood: {
    metres: [1.6, 0.8],
    draw: (u, v, to) => {
      const lines = grain(u, v, 2, 40);
      const rings = Math.abs(part(noise(u, v, 2, 4, 8) * 5 + v * 6) - 0.5) * 2;
      to.h = lines * 0.0003;
      grey(to, 0.74 + lines * 0.14 + rings * 0.1);
      to.rough = 0.82 + lines * 0.16;
    },
  },
  bricks: {
    metres: [0.96, 0.9],
    draw: (u, v, to) => {
      const row = Math.floor(v * 12);
      const x = part(u + (row % 2 === 0 ? 0 : 0.125)) * 4;
      const [a, b] = [part(x), part(v * 12)];
      const rough = layered(u, v, 24, 24, 3, 2);
      const edge = Math.min(a, 1 - a) * 0.24;
      const side = Math.min(b, 1 - b) * 0.075;
      const on = step(0.004, 0.0085, Math.min(edge, side) + (rough - 0.5) * 0.003);
      const tone = between(0.7, 1, chance(Math.floor(x), row, 4));
      to.h = on * 0.006 + rough * 0.0016;
      grey(to, between(0.62, tone * (0.84 + rough * 0.2), on));
      to.g *= between(1, 0.97, on);
      to.rough = 0.9 + rough * 0.1;
    },
  },
  cobbles: {
    metres: [1.2, 1.2],
    draw: (u, v, to) => {
      const { near, joint, which } = cells(u, v, 9, 6);
      const on = step(0.04, 0.2, joint);
      const rough = layered(u, v, 30, 30, 2, 7);
      to.h = on * 0.016 * (1 - near * 0.45) + rough * 0.0016;
      grey(to, between(0.42, between(0.68, 1, which), on) * (0.88 + rough * 0.14));
      to.rough = between(1, 0.74, on) + rough * 0.1;
    },
  },
  tiles: {
    metres: [1.2, 1.2],
    draw: (u, v, to) => {
      const [a, b] = [part(u * 4), part(v * 4)];
      const on = step(0.004, 0.013, Math.min(a, 1 - a, b, 1 - b));
      const cloud = layered(u, v, 5, 5, 3, 3);
      to.h = on * 0.0022;
      grey(
        to,
        between(
          0.55,
          0.9 + chance(Math.floor(u * 4), Math.floor(v * 4), 6) * 0.08 + cloud * 0.04,
          on,
        ),
      );
      to.rough = between(1, 0.3 + cloud * 0.12, on);
    },
  },
  concrete: {
    metres: [3, 3],
    draw: (u, v, to) => {
      const cloud = layered(u, v, 4, 4, 5, 2);
      const fine = layered(u, v, 90, 90, 2, 9);
      const pit = step(0.86, 0.95, noise(u, v, 210, 210, 4));
      to.h = cloud * 0.004 + fine * 0.0008 - pit * 0.0012;
      grey(to, (0.74 + cloud * 0.28 + (fine - 0.5) * 0.08) * (1 - pit * 0.22));
      to.rough = 0.88 + fine * 0.12;
    },
  },
  plaster: {
    metres: [2.4, 2.4],
    draw: (u, v, to) => {
      const cloud = layered(u, v, 5, 5, 3, 12);
      const fine = layered(u, v, 48, 48, 3, 13);
      to.h = cloud * 0.003 + fine * 0.0015;
      grey(to, 0.87 + cloud * 0.1 + (fine - 0.5) * 0.06);
      to.rough = 0.92 + fine * 0.08;
    },
  },
  asphalt: {
    metres: [2.5, 2.5],
    draw: (u, v, to) => {
      const stone = cells(u, v, 110, 3);
      const cloud = layered(u, v, 4, 4, 4, 21);
      const on = step(0.06, 0.4, stone.joint);
      to.h = on * 0.0009 + cloud * 0.002;
      grey(to, (0.66 + cloud * 0.22) * between(0.82, between(0.86, 1.2, stone.which), on));
      to.rough = between(1, 0.84, on * stone.which);
    },
  },
  plates: {
    metres: [2, 2],
    draw: (u, v, to) => {
      const [a, b] = [part(u * 2), part(v * 2)];
      const edge = Math.min(a, 1 - a, b, 1 - b);
      const on = step(0.004, 0.012, edge);
      const bolt = Math.hypot(Math.abs(a - 0.5) - 0.455, Math.abs(b - 0.5) - 0.455);
      const head = 1 - step(0.012, 0.017, bolt);
      const worn = layered(u, v, 6, 6, 5, 5);
      const brushed = noise(u, v, 6, 170, 6);
      to.h = on * 0.003 + head * 0.003;
      grey(to, between(0.4, 0.82 + worn * 0.14 + (brushed - 0.5) * 0.05 - head * 0.04, on));
      to.rough = between(1, 0.5 + worn * 0.36 + brushed * 0.1, on);
    },
  },
  /* The side of a container, a shed or a fence: folds as deep as a finger is long, and rust that has run down out of them. */
  corrugated: {
    metres: [4.48, 2.8],
    draw: (u, v, to) => {
      const fold = Math.abs(part(u * 16) - 0.5);
      const out = 1 - step(0.15, 0.28, fold);
      const worn = layered(u, v, 9, 6, 5, 15);
      const run = noise(u, v, 70, 2, 16) * 0.6 + noise(u, v, 190, 3, 17) * 0.4;
      const rust = step(0.7, 0.9, worn * 0.66 + run * 0.5) * 0.7;
      to.h = out * 0.034 + worn * 0.0006;
      const tone = (0.78 + worn * 0.2) * between(0.82, 1, out) * between(1, 0.94, run);
      to.r = tone * between(1, 0.96, rust);
      to.g = tone * between(1, 0.66, rust);
      to.b = tone * between(1, 0.5, rust);
      to.rough = between(0.62 + worn * 0.26, 1, rust);
      to.metal = 1 - rust;
    },
  },
  grass: {
    metres: [2.2, 2.2],
    draw: (u, v, to) => {
      const blade = noise(u, v, 160, 46, 2) * 0.6 + noise(u, v, 70, 130, 3) * 0.4;
      const patch = layered(u, v, 5, 5, 4, 4);
      to.h = blade * 0.012 + patch * 0.01;
      const tone = 0.48 + blade * 0.36 + patch * 0.22;
      to.r = tone * (0.86 + patch * 0.24);
      to.g = tone;
      to.b = tone * 0.84;
      to.rough = 1;
    },
  },
  dirt: {
    metres: [2.6, 2.6],
    draw: (u, v, to) => {
      const cloud = layered(u, v, 6, 6, 5, 31);
      const stone = cells(u, v, 22, 8);
      const on = stone.which > 0.72 ? 1 - step(0.12, 0.3, stone.near) : 0;
      to.h = cloud * 0.02 + on * 0.008;
      grey(to, (0.58 + cloud * 0.42) * between(1, 1.16, on));
      to.rough = between(1, 0.86, on);
    },
  },
  sand: {
    metres: [3, 3],
    draw: (u, v, to) => {
      const bend = layered(u, v, 3, 3, 3, 41);
      const ripple = 0.5 + 0.5 * Math.sin((v * 14 + bend * 3) * Math.PI * 2);
      const fine = noise(u, v, 220, 220, 42);
      to.h = ripple * 0.008 + fine * 0.0006;
      grey(to, 0.84 + ripple * 0.09 + (fine - 0.5) * 0.1);
      to.rough = 1;
    },
  },
  rock: {
    metres: [4, 4],
    draw: (u, v, to) => {
      const ridge = 1 - Math.abs(layered(u, v, 5, 5, 5, 51) * 2 - 1);
      const fine = layered(u, v, 34, 34, 3, 52);
      const bed = layered(u, v, 3, 12, 3, 53);
      to.h = ridge * 0.09 + fine * 0.012 + bed * 0.04;
      grey(to, 0.5 + ridge * 0.26 + fine * 0.16 + bed * 0.12);
      to.rough = 0.88 + fine * 0.12;
    },
  },
  cloth: {
    metres: [0.16, 0.16],
    draw: (u, v, to) => {
      const [x, y] = [u * 32, v * 32];
      const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
      const along = over ? part(y) : part(x);
      const across = over ? part(x) : part(y);
      const thread = Math.sin(across * Math.PI) * (0.65 + 0.35 * Math.sin(along * Math.PI));
      to.h = thread * 0.0005;
      grey(to, 0.7 + thread * 0.26 + (noise(u, v, 40, 40, 61) - 0.5) * 0.08);
      to.rough = 1;
    },
  },
  check: {
    metres: [1, 1],
    draw: (u, v, to) => {
      grey(to, (Math.floor(u * 2) + Math.floor(v * 2)) % 2 === 0 ? 1 : 0.32);
      to.rough = 0.7;
      to.h = 0;
    },
  },
  rooftiles: {
    metres: [1.2, 1.4],
    draw: (u, v, to) => {
      const row = Math.floor(v * 5);
      const x = part(u + (row % 2 === 0 ? 0 : 1 / 12)) * 6;
      const [a, b] = [part(x), part(v * 5)];
      const round = Math.sin(a * Math.PI);
      const rough = layered(u, v, 20, 20, 3, 71);
      to.h = round * 0.018 + (1 - b) * 0.022 + rough * 0.002;
      grey(
        to,
        between(0.6, 1, chance(Math.floor(x), row, 72)) *
          (0.72 + round * 0.26) *
          between(0.5, 1, step(0, 0.1, 1 - b)),
      );
      to.rough = 0.86 + rough * 0.14;
    },
  },
  windows: {
    metres: [16, 26],
    lit: true,
    draw: (u, v, to) => {
      const [x, y] = [u * 8, v * 8];
      const [a, b] = [part(x), part(y)];
      const inside = Math.min(
        step(0.14, 0.155, a),
        step(0.14, 0.155, 1 - a),
        step(0.26, 0.275, b),
        step(0.1, 0.115, 1 - b),
      );
      const bar = inside * (1 - Math.max(0, 1 - Math.abs(a - 0.5) / 0.018 > 0 ? 1 : 0));
      const floor = step(0, 0.03, b);
      const cloud = layered(u, v, 10, 10, 3, 81);
      const who = chance(Math.floor(x), Math.floor(y), 82);
      to.h = (1 - inside) * 0.12 + floor * 0.03;
      grey(to, between((0.78 + cloud * 0.2) * between(0.7, 1, floor), 0.07 + who * 0.04, bar));
      to.rough = between(0.94, 0.08, bar);
      to.lit =
        bar *
        (who > 0.56
          ? between(0.35, 1, chance(Math.floor(x), Math.floor(y), 83))
          : who > 0.5
            ? 0.12
            : 0.006);
      /* A lit room is lighter below than at its ceiling's edge, and one in three is cold light. */
      to.lit *= 0.8 + 0.2 * (1 - b);
    },
  },
};

const made = new Map<string, Pattern>();

/** A pattern's pictures, drawn the first time they are asked for. */
export function patternOf(name: PatternName, size = 512): Pattern {
  const key = `${name}|${size}`;
  const known = made.get(key);
  if (known !== undefined) return known;
  const { metres, draw, lit } = RECIPES[name];
  const [color, normal, orm] = [0, 0, 0].map(() => new Uint8ClampedArray(size * size * 4)) as [
    Uint8ClampedArray<ArrayBuffer>,
    Uint8ClampedArray<ArrayBuffer>,
    Uint8ClampedArray<ArrayBuffer>,
  ];
  const light = lit === true ? new Uint8ClampedArray(size * size * 4) : null;
  const heights = new Float32Array(size * size);
  const place: Place = { h: 0, r: 1, g: 1, b: 1, rough: 1, metal: 1, lit: 0 };
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      place.metal = 1;
      place.lit = 0;
      draw((x + 0.5) / size, (y + 0.5) / size, place);
      heights[i] = place.h;
      color.set([place.r * 255, place.g * 255, place.b * 255, 255], i * 4);
      orm.set([255, place.rough * 255, place.metal * 255, 255], i * 4);
      if (light !== null) {
        const cold =
          chance(Math.floor(((x + 0.5) / size) * 8), Math.floor(((y + 0.5) / size) * 8), 84) > 0.68;
        light.set(
          [
            place.lit * (cold ? 190 : 255),
            place.lit * (cold ? 220 : 196),
            place.lit * (cold ? 255 : 116),
            255,
          ],
          i * 4,
        );
      }
    }
  const [dx, dy] = [(2 * metres[0]) / size, (2 * metres[1]) / size];
  let [lowest, highest] = [Infinity, -Infinity];
  for (const h of heights) [lowest, highest] = [Math.min(lowest, h), Math.max(highest, h)];
  const range = highest - lowest;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const at = (ox: number, oy: number): number =>
        heights[((y + oy + size) % size) * size + ((x + ox + size) % size)] as number;
      const nx = -(at(1, 0) - at(-1, 0)) / dx;
      const ny = -(at(0, 1) - at(0, -1)) / dy;
      const length = Math.sqrt(nx * nx + ny * ny + 1);
      const i = (y * size + x) * 4;
      normal.set(
        [
          (nx / length) * 127.5 + 127.5,
          (ny / length) * 127.5 + 127.5,
          (1 / length) * 127.5 + 127.5,
          range > 0 ? (((heights[y * size + x] as number) - lowest) / range) * 255 : 255,
        ],
        i,
      );
      /* Where a place is lower than what is around it, less of the sky reaches it. */
      const round = (at(5, 0) + at(-5, 0) + at(0, 5) + at(0, -5)) / 4 - at(0, 0);
      orm[i] = 255 * Math.max(0.35, 1 - Math.max(0, round) * (90 / (1 + metres[0] * 2)));
    }
  const out: Pattern = { size, metres, color, normal, orm, light };
  made.set(key, out);
  return out;
}
