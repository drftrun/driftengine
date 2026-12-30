/**
 * Pictures of what happens to a surface, made from numbers as the surfaces themselves are (`surfacePattern`): one sheet with a square for each kind, in colour, relief and roughness, for the marks of a store (`Marks`).
 *
 * Colour has the shape of the mark in its alpha. A splash and a footprint are white in it, so that what was spilt or trodden in is said by a mark's tint. Relief is a normal map against a flat card: a hole is a hollow with a torn rim
 * wherever a lamp stands. Every square comes to nothing well before its edge, so no neighbour shows in a small one.
 */
import { normalsOf } from './maps.ts';

/** The marks that can be drawn from numbers. */
export const MARK_KINDS = ['hole', 'crack', 'scorch', 'splash', 'scrape', 'footprint'] as const;
/** One of `MARK_KINDS`. */
export type MarkKind = (typeof MARK_KINDS)[number];

/** A sheet of marks: colour, relief and roughness, and where on it each kind is. */
export interface MarkPictures {
  /** Texels a side of the whole sheet. */
  readonly size: number;
  readonly color: Uint8ClampedArray<ArrayBuffer>;
  readonly normal: Uint8ClampedArray<ArrayBuffer>;
  readonly orm: Uint8ClampedArray<ArrayBuffer>;
  /** Which part of the sheet each kind is: a mark's `cell`. */
  readonly cells: Readonly<Record<MarkKind, readonly [number, number, number, number]>>;
}

function chance(a: number, b: number, seed: number): number {
  let h =
    Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(seed | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const soft = (t: number): number => t * t * (3 - 2 * t);
const step = (a: number, b: number, x: number): number =>
  soft(Math.max(0, Math.min(1, (x - a) / (b - a))));
function noise(x: number, y: number, seed: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [soft(x - i), soft(y - j)];
  const at = (a: number, b: number): number => chance(i + a, j + b, seed);
  const low = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
  return low + (at(0, 1) + (at(1, 1) - at(0, 1)) * u - low) * v;
}
const layered = (x: number, y: number, seed: number): number =>
  noise(x, y, seed) * 0.55 +
  noise(x * 2.1, y * 2.1, seed + 1) * 0.28 +
  noise(x * 4.3, y * 4.3, seed + 2) * 0.17;
/** Something that goes round: how large it is that way. */
const round = (turn: number, many: number, seed: number): number => {
  const at = ((turn / (Math.PI * 2) + 1) % 1) * many;
  const [i, t] = [Math.floor(at), soft(at - Math.floor(at))];
  return chance(i, 0, seed) * (1 - t) + chance((i + 1) % many, 0, seed) * t;
};

/** One place of a mark: what it is there, height in parts of the mark's own width. */
interface Place {
  alpha: number;
  tone: number;
  warm: number;
  height: number;
  rough: number;
}
/** `x` and `y` from -1 to 1 across the square, `r` how far out, `a` which way. */
type Draw = (x: number, y: number, r: number, a: number, seed: number, to: Place) => void;

const DRAWN: Readonly<Record<MarkKind, Draw>> = {
  hole(x, y, r, a, seed, to) {
    const torn = 0.2 + 0.1 * round(a, 9, seed) + 0.035 * round(a, 23, seed + 1);
    const chipped = torn + 0.12 + 0.2 * round(a, 7, seed + 2) ** 2;
    const inside = 1 - step(torn * 0.75, torn, r);
    const chips = 1 - step(chipped - 0.03, chipped, r);
    const dust = (1 - step(0.2, 0.85, r)) * layered(x * 5, y * 5, seed + 3);
    to.alpha = Math.max(inside, chips * 0.92, dust * 0.4);
    to.tone = 0.5 * (1 - inside) * (0.75 + 0.5 * layered(x * 9, y * 9, seed + 4)) + 0.02;
    to.height =
      -0.16 * inside -
      0.05 * chips * (0.6 + 0.8 * noise(x * 12, y * 12, seed + 5)) +
      0.02 * (1 - Math.min(1, Math.abs(r - chipped) / 0.05));
    to.rough = 0.95;
  },
  crack(x, y, r, a, seed, to) {
    let near = 99;
    for (let k = 0; k < 7; k += 1) {
      const way = ((k + chance(k, 1, seed) * 0.8) / 7) * Math.PI * 2;
      const long = 0.45 + 0.42 * chance(k, 2, seed);
      const along = x * Math.cos(way) + y * Math.sin(way);
      if (along < 0 || along > long) continue;
      const off =
        -x * Math.sin(way) +
        y * Math.cos(way) -
        (layered(along * 4, k * 7.3, seed + 6) - 0.5) * 0.3 * along;
      near = Math.min(near, Math.abs(off) / (0.004 + 0.022 * (1 - along / long)));
    }
    const line = 1 - step(0.5, 1.4, near);
    const middle = 1 - step(0.02, 0.07 + 0.05 * round(a, 7, seed + 7), r);
    to.alpha = Math.max(line, middle) * 0.95;
    to.tone = 0.03;
    to.height = -0.05 * Math.max(line, middle * 1.4);
    to.rough = 0.9;
  },
  scorch(x, y, r, a, seed, to) {
    const reach = 0.5 + 0.4 * round(a, 15, seed) + 0.1 * round(a, 37, seed + 1);
    const burnt = (1 - step(0.05, reach, r)) * (0.65 + 0.7 * layered(x * 4, y * 4, seed + 8));
    to.alpha = Math.min(0.96, burnt * 1.15);
    to.tone = 0.012 + 0.03 * step(0.2, 0.7, r);
    to.warm = 0.25 * step(0.25, 0.7, r);
    to.rough = 1;
  },
  splash(x, y, r, a, seed, to) {
    const body = 0.24 + 0.16 * round(a, 11, seed) + 0.34 * round(a, 17, seed + 1) ** 5;
    let wet = 1 - step(body - 0.03, body, r);
    let high = wet * step(0, 0.09, body - r);
    for (let k = 0; k < 26; k += 1) {
      const [way, far] = [chance(k, 3, seed) * Math.PI * 2, 0.36 + 0.5 * chance(k, 4, seed)];
      const size = 0.012 + 0.04 * chance(k, 5, seed) ** 2;
      const d = Math.hypot(x - Math.cos(way) * far, y - Math.sin(way) * far);
      wet = Math.max(wet, 1 - step(size * 0.8, size, d));
      high = Math.max(high, 1 - step(0, size, d));
    }
    to.alpha = wet;
    to.tone = 1;
    to.height = 0.012 * high;
    to.rough = 0.12;
  },
  scrape(x, y, _r, _a, seed, to) {
    let deep = 0;
    for (let k = 0; k < 9; k += 1) {
      const across = (chance(k, 6, seed) - 0.5) * 0.5;
      const [from, until] = [-0.85 + 0.6 * chance(k, 7, seed), 0.2 + 0.65 * chance(k, 8, seed)];
      const off = Math.abs(y - across - (noise(x * 2, k * 5.1, seed + 9) - 0.5) * 0.06);
      const wide = 0.008 + 0.028 * chance(k, 9, seed) ** 2;
      const there = step(from, from + 0.15, x) * (1 - step(until - 0.3, until, x));
      deep = Math.max(
        deep,
        there * (1 - step(wide * 0.4, wide, off)) * (0.5 + 0.5 * chance(k, 10, seed)),
      );
    }
    to.alpha = deep * 0.95;
    to.tone = 0.42;
    to.height = -0.03 * deep;
    to.rough = 0.55;
  },
  footprint(x, y, _r, _a, seed, to) {
    /* A sole and a heel, longer than wide: up is where it went. */
    const waist = 0.2 + 0.07 * Math.sin((y + 0.15) * 3.1);
    const sole = Math.max(Math.abs(x - 0.02 * y) / waist, Math.abs(y + 0.2) / 0.52);
    const heel = Math.max(Math.abs(x) / 0.17, Math.abs(y - 0.6) / 0.2);
    const corner = (v: number, wide: number): number => 1 - step(1 - wide, 1, v);
    const inSole =
      corner(
        Math.hypot(
          Math.max(0, Math.abs(x) - waist * 0.4) / (waist * 0.6),
          Math.max(0, Math.abs(y + 0.2) - 0.3) / 0.22,
        ),
        0.12,
      ) * (sole < 1.05 ? 1 : 0);
    const inHeel =
      corner(
        Math.hypot(
          Math.max(0, Math.abs(x) - 0.08) / 0.09,
          Math.max(0, Math.abs(y - 0.6) - 0.09) / 0.11,
        ),
        0.16,
      ) * (heel < 1.05 ? 1 : 0);
    const inside = Math.max(inSole, inHeel);
    const tread =
      inside * step(0.35, 0.5, Math.abs(((((y * 9 + Math.abs(x) * 5) % 1) + 1) % 1) - 0.5) * 2);
    const worn = 0.45 + 0.75 * layered(x * 5, y * 5, seed + 10);
    to.alpha = Math.min(1, inside * (0.35 + 0.65 * tread) * worn);
    to.tone = 1;
    to.height = -0.02 * inside * (0.5 + 0.5 * tread);
    to.rough = 0.95;
  },
};

/** The sheet, `cell` texels to a square: 256 where absent. A sixth of a second of arithmetic each: made once, off the page's thread or kept. */
export function markPictures({
  cell = 256,
  seed = 1,
}: { readonly cell?: number; readonly seed?: number } = {}): MarkPictures {
  const across = Math.ceil(Math.sqrt(MARK_KINDS.length));
  const size = across * cell;
  const [color, normal, orm] = [0, 1, 2].map(() => new Uint8ClampedArray(size * size * 4)) as [
    Uint8ClampedArray<ArrayBuffer>,
    Uint8ClampedArray<ArrayBuffer>,
    Uint8ClampedArray<ArrayBuffer>,
  ];
  /* Where there is no mark it is flat, and what is beside a mark in a small picture is its own colour and not black. */
  for (let i = 0; i < normal.length; i += 4) {
    normal.set([128, 128, 255, 255], i);
    orm.set([255, 230, 0, 255], i);
  }
  const cells: Partial<Record<MarkKind, readonly [number, number, number, number]>> = {};
  const heights = new Float32Array(cell * cell);
  const place: Place = { alpha: 0, tone: 0, warm: 0, height: 0, rough: 1 };
  MARK_KINDS.forEach((kind, n) => {
    const [ox, oy] = [(n % across) * cell, Math.floor(n / across) * cell];
    cells[kind] = [1 / across, 1 / across, (n % across) / across, Math.floor(n / across) / across];
    for (let y = 0; y < cell; y += 1)
      for (let x = 0; x < cell; x += 1) {
        const [px, py] = [((x + 0.5) / cell) * 2 - 1, ((y + 0.5) / cell) * 2 - 1];
        const r = Math.hypot(px, py);
        Object.assign(place, { alpha: 0, tone: 0, warm: 0, height: 0, rough: 1 });
        DRAWN[kind](px, py, r, Math.atan2(py, px), seed + n * 31, place);
        /* To nothing before the edge of the square, whatever was drawn. */
        const rim = 1 - step(0.86, 0.97, Math.max(Math.abs(px), Math.abs(py)));
        heights[y * cell + x] = place.height * rim;
        const at = ((oy + y) * size + ox + x) * 4;
        const tone = Math.max(0, Math.min(1, place.tone));
        color.set(
          [
            shown(tone * (1 + place.warm)),
            shown(tone),
            shown(tone * (1 - place.warm)),
            place.alpha * rim * 255,
          ],
          at,
        );
        orm[at + 1] = place.rough * 255;
      }
    const relief = normalsOf(heights, cell, [1, 1]);
    for (let y = 0; y < cell; y += 1)
      normal.set(relief.subarray(y * cell * 4, (y + 1) * cell * 4), ((oy + y) * size + ox) * 4);
  });
  return { size, color, normal, orm, cells: cells as MarkPictures['cells'] };
}
/** Light as a screen has it. */
const shown = (light: number): number =>
  255 * (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);
