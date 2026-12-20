/**
 * Hair, brows and lashes as cards of strands, made from the lines a cut was grown as.
 *
 * A cut is a few hundred locks and each is one line, so how many cards a lock becomes, how wide they are and in how many
 * pieces is decided here and for whoever is drawn: many fine ones at a desk, a few broad ones on a phone, out of the same
 * cut. Fewer cards are wider, so a head is as covered either way. What a phone gives up is single hairs at the edge of it.
 */
import type { MeshData } from '@driftengine/drft';
import { indexOf } from '../rig.ts';
import type { PersonFile } from './file.ts';
import { dice } from './shape.ts';
import type { Stance } from './shape.ts';

type V = [number, number, number];

/** The two joints hair swings by: where it leaves the head, and half way down it. They come after the body's own. */
export const HAIR_JOINTS = ['hair', 'hairEnd'] as const;

/** How finely somebody is made: at a desk, on a phone, and where there is little to spare. */
export type Fineness = 0 | 1 | 2;

interface Strands {
  /** Cards to a lock, pieces to a card, and how much wider each is for how few there are. */
  readonly cards: number;
  readonly pieces: number;
  readonly wide: number;
  /** One lock in so many is left out, and the rest are broader for it. */
  readonly keep: number;
}
const STRANDS: readonly Strands[] = [
  { cards: 3.2, pieces: 8, wide: 0.94, keep: 1 },
  { cards: 1.7, pieces: 5, wide: 1.28, keep: 0.82 },
  { cards: 1, pieces: 3, wide: 1.9, keep: 0.5 },
];
/** The picture of strands has four columns, from a full lock to a few stray hairs, and the strands end this far up it. */
const [FULL, LOCK, THIN, STRAY] = [0, 1, 2, 3];
const TIPS = 0.9;

export interface HairLook {
  readonly cut: string;
  readonly beard: boolean;
  readonly color: readonly number[];
  /** How much lighter it is at the tips, from 0 to 1. */
  readonly tips: number;
  readonly fullness: number;
  readonly length: number;
}

const less = (a: ArrayLike<number>, b: ArrayLike<number>): V =>
  [0, 1, 2].map((k) => (a[k] as number) - (b[k] as number)) as V;
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): V => [
  (a[1] as number) * (b[2] as number) - (a[2] as number) * (b[1] as number),
  (a[2] as number) * (b[0] as number) - (a[0] as number) * (b[2] as number),
  (a[0] as number) * (b[1] as number) - (a[1] as number) * (b[0] as number),
];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const along = (a: ArrayLike<number>, b: ArrayLike<number>, t: number): V =>
  [0, 1, 2].map((k) => (a[k] as number) + ((b[k] as number) - (a[k] as number)) * t) as V;

/** Cards laid one after another into one mesh. */
class Cards {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly colors: number[] = [];
  readonly tangents: number[] = [];
  readonly uvs: number[] = [];
  readonly joints: number[] = [];
  readonly weights: number[] = [];
  readonly indices: number[] = [];

  /** One ribbon along `line`, as wide as `wide` says at each of its places and facing as `faces` does. */
  card(
    line: readonly V[],
    faces: readonly V[],
    wide: (t: number) => number,
    column: number,
    color: (t: number) => readonly number[],
    holds: (s: number) => readonly (readonly [joint: number, share: number])[],
    roll: number,
  ): void {
    const n = line.length - 1;
    for (let s = 0; s <= n; s += 1) {
      const t = s / n;
      const p = line[s] as V;
      const way = unit(less(line[Math.min(s + 1, n)] as V, line[Math.max(s - 1, 0)] as V));
      let side = unit(cross(way, faces[s] as V));
      const up = unit(cross(side, way));
      side = unit(
        [0, 1, 2].map(
          (k) => (side[k] as number) * Math.cos(roll) + (up[k] as number) * Math.sin(roll),
        ) as V,
      );
      const half = wide(t) / 2;
      const held = holds(s);
      const first = this.positions.length / 3;
      for (const way_ of [-1, 1]) {
        for (let k = 0; k < 3; k += 1)
          this.positions.push((p[k] as number) + (side[k] as number) * half * way_);
        this.normals.push(...up);
        this.tangents.push(...way, 1);
        this.colors.push(...color(t));
        this.uvs.push((column + (way_ < 0 ? 0.03 : 0.97)) / 4, 1 - (0.01 + t * TIPS));
        for (let q = 0; q < 4; q += 1) {
          this.joints.push(held[q]?.[0] ?? 0);
          this.weights.push(held[q]?.[1] ?? 0);
        }
      }
      if (s > 0) this.indices.push(first - 2, first - 1, first + 1, first - 2, first + 1, first);
    }
  }

  /** One hair by itself: as wide as `wide` where it grows, and a point where it ends. */
  hair(
    line: readonly V[],
    ahead: V,
    wide: number,
    color: readonly number[],
    holds: readonly (readonly [joint: number, share: number])[],
  ): void {
    const n = line.length - 1;
    const first = this.positions.length / 3;
    line.forEach((p, s) => {
      const way = unit(less(line[Math.min(s + 1, n)] as V, line[Math.max(s - 1, 0)] as V));
      const side = unit(cross(way, ahead));
      for (const to of s === n ? [0] : [-1, 1]) {
        for (let k = 0; k < 3; k += 1)
          this.positions.push(
            (p[k] as number) + ((side[k] as number) * to * wide * (1 - s / n)) / 2,
          );
        this.normals.push(...ahead);
        this.tangents.push(...way, 1);
        this.colors.push(...color);
        this.uvs.push(0.5, 0.022);
        for (let q = 0; q < 4; q += 1) {
          this.joints.push(holds[q]?.[0] ?? 0);
          this.weights.push(holds[q]?.[1] ?? 0);
        }
      }
    });
    for (let s = 0; s < n; s += 1) {
      const a = first + s * 2;
      if (s === n - 1) this.indices.push(a, a + 1, a + 2);
      else this.indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }

  mesh(): MeshData | null {
    if (this.indices.length === 0) return null;
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      colors: new Float32Array(this.colors),
      emissive: new Float32Array(this.positions.length / 3),
      roughness: new Float32Array(this.positions.length / 3).fill(0.52),
      tangents: new Float32Array(this.tangents),
      uvs: new Float32Array(this.uvs),
      joints: new Float32Array(this.joints),
      weights: new Float32Array(this.weights),
      indices: new Uint32Array(this.indices),
    };
  }
}

/** A line through fewer or more places than it has, and shorter or longer than it is. */
function drawn(line: readonly V[], pieces: number, long: number): V[] {
  const n = line.length - 1;
  return Array.from({ length: pieces + 1 }, (_, s) => {
    const t = (s / pieces) * Math.min(1, long) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const p = along(line[i] as V, line[i + 1] as V, t - i);
    if (long <= 1) return p;
    /* Longer than it was grown: the same way, farther. */
    return along(line[0] as V, p, 1 + (long - 1) * (s / pieces));
  });
}

/**
 * The hair of somebody whose points are `points`, standing as `stance` says, with their brows and lashes: one mesh, or null.
 * `swing` is where it hangs from, for the joints it swings by.
 */
export function hairOf(
  file: PersonFile,
  look: HairLook,
  points: Float32Array,
  stance: Stance,
  fineness: Fineness,
  lashes: { readonly much: number },
): { readonly mesh: MeshData | null; readonly from: V } {
  const cards = new Cards();
  const { names } = stance;
  const head = names.indexOf('head');
  const [chest, hair, end] = [indexOf('chest'), names.length, names.length + 1];
  const size = stance.takes[head * 12] as number;
  const neck = stance.at[indexOf('neck')] as V;
  const from: V = [0, 0, 0];
  let hangs = 0;
  const strands = STRANDS[fineness] as Strands;
  const { steps } = file.head;
  for (const cut of [look.cut, ...(look.beard ? ['beard'] : [])]) {
    const name = `hair.${cut}`;
    if (!file.has(`${name}.at`)) continue;
    const full = cut === 'beard' ? 1 : look.fullness;
    const long = cut === 'beard' ? 1 : look.length;
    const roll = dice(17);
    const [at, normal] = [file.real(`${name}.at`), file.real(`${name}.normal`)];
    const [on, wide] = [file.whole(`${name}.on`), file.real(`${name}.wide`)];
    const [shade, swings, many] = [
      file.real(`${name}.shade`),
      file.real(`${name}.swings`),
      file.real(`${name}.cards`),
    ];
    for (let k = 0; k < on.length; k += 1) {
      const skip = roll() > strands.keep;
      const root = (on[k] as number) * 3;
      const first = k * (steps + 1) * 3;
      const place = (s: number): V =>
        [0, 1, 2].map(
          (c) => (points[root + c] as number) + (at[first + s * 3 + c] as number) * size,
        ) as V;
      const facing = (s: number): V =>
        unit([0, 1, 2].map((c) => normal[first + s * 3 + c] as number) as V);
      const whole = Array.from({ length: steps + 1 }, (_, s) => place(s));
      const free = swings[(k + 1) * (steps + 1) - 1] as number;
      if (free > 0.5) {
        for (let c = 0; c < 3; c += 1)
          from[c] = (from[c] as number) + ((whole[0] as V)[c] as number);
        hangs += 1;
      }
      const wish = (many[k] as number) * strands.cards * full;
      const count = skip ? 0 : Math.max(1, Math.floor(wish + roll()));
      if (skip || wish * 1.6 < roll()) continue;
      const [a, b] = [(wide[k * 2] as number) * size, (wide[k * 2 + 1] as number) * size];
      if (cut === 'beard') {
        /* So short that each hair is seen, and is its own. */
        const own = [4, 2, 1][fineness] as number;
        for (let c = 0; c < own; c += 1) {
          const [dx, dz] = [(roll() - 0.5) * 0.0075 * size, (roll() - 0.5) * 0.0075 * size];
          const ends = 0.7 + roll() * 0.3;
          const line = [0, 0.5, 1].map((s) => {
            const p = place(Math.round(s * ends * steps));
            return [p[0] + dx * (1 + s * 0.4), p[1], p[2] + dz * (1 + s * 0.4)] as V;
          });
          const lit = 0.5 + roll() * 0.5;
          cards.hair(
            line,
            facing(0),
            0.00062 * size * ([1, 1.5, 2.8][fineness] as number),
            look.color.map((one) => one * lit),
            [[head, 1]],
          );
        }
        continue;
      }
      const pieces = Math.max(2, Math.min(steps, strands.pieces));
      const guide = drawn(whole, pieces, long);
      const faces = drawn(
        Array.from({ length: steps + 1 }, (_, s) => facing(s)),
        pieces,
        Math.min(1, long),
      ).map(unit);
      const across = a * 0.8 * strands.wide * Math.min(1.35, Math.max(0.8, 0.7 + 0.3 * full));
      for (let c = 0; c < count; c += 1) {
        const [angle, far] = [roll() * Math.PI * 2, c === 0 ? roll() * 0.3 : Math.sqrt(roll())];
        const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
        const ends = c === 0 ? 1 : 1 - roll() * 0.24;
        const [goes, lifts] = [(roll() + roll() - 1) * 0.006 * size, roll() * 0.0035 * size];
        const line = guide.map((_, s) => {
          const t = (s / pieces) * ends;
          const i = Math.min(pieces - 1, Math.floor(t * pieces));
          const p = along(guide[i] as V, guide[i + 1] as V, t * pieces - i);
          const n = faces[i] as V;
          const way = unit(less(guide[i + 1] as V, guide[i] as V));
          const side = unit(cross(way, n));
          const r = (a * (1 - t) ** 0.8 + b * t) * 0.5 * (0.75 + 0.25 * full);
          const up = (y * 0.5 + 0.35) * r * 0.9 + lifts * t * t;
          return [0, 1, 2].map(
            (q) =>
              (p[q] as number) +
              (side[q] as number) * (x * r + goes * t * t) +
              (n[q] as number) * up,
          ) as V;
        });
        const turned = faces.map((n, s) => {
          const i = Math.min(pieces - 1, s);
          const side = unit(cross(less(guide[i + 1] as V, guide[i] as V), n));
          return unit([0, 1, 2].map((q) => (n[q] as number) + (side[q] as number) * x * 0.5) as V);
        });
        /* What lies deep in it has little light, and what has been out in the sun the longest is the lightest. */
        const deep =
          ((shade[k] as number) * (0.74 + 0.26 * (y * 0.5 + 0.5)) * (0.92 + roll() * 0.16)) ** 1.35;
        const column =
          (many[k] as number) < 0.5
            ? roll() < 0.66
              ? THIN
              : STRAY
            : ([FULL, LOCK, LOCK, THIN][Math.floor(roll() * 4)] ?? LOCK);
        const taper = b / a;
        cards.card(
          line,
          turned,
          (t) => across * (1 - (1 - Math.max(0.2, taper * 0.8)) * t ** 1.6),
          column as number,
          (t) => {
            const grown = Math.min(1, Math.max(0, (t - 0.1) / 0.6));
            const lit = deep * (0.7 + 0.3 * Math.min(1, t * 3));
            return look.color.map(
              (one) => (one + (Math.min(1, one * 2.6 + 0.06) - one) * look.tips * grown) * lit,
            );
          },
          (s) => {
            const t = (s / pieces) * steps;
            const i = Math.min(steps - 1, Math.floor(t));
            const own = (j: number): number => swings[k * (steps + 1) + j] as number;
            const w = own(i) + (own(i + 1) - own(i)) * (t - i);
            /* Below the shoulders' line it lies on them, and goes with them more than with the head. */
            const low = Math.min(
              0.7,
              Math.max(0, ((neck[1] as number) - ((line[s] as V)[1] as number)) / (0.16 * size)),
            );
            return [
              [head, (1 - w) * (1 - low)],
              [hair, w * (1 - w * 0.6) * (1 - low)],
              [end, w * w * 0.6 * (1 - low)],
              [chest, low],
            ];
          },
          (roll() + roll() - 1) * 0.45,
        );
      }
    }
  }
  if (hangs > 0) for (let c = 0; c < 3; c += 1) from[c] = (from[c] as number) / hangs;

  const mark = (k: number): V => {
    const v = (file.head.marks[k] as number) * 3;
    return [points[v] as number, points[v + 1] as number, points[v + 2] as number];
  };
  const dark = look.color.map((one) => one * 0.72 + 0.004);
  const roll = dice(5);
  for (const side of [0, 1]) {
    /* From beside the nose outwards. */
    const brow = side === 0 ? [21, 20, 19, 18, 17].map(mark) : [22, 23, 24, 25, 26].map(mark);
    const brows = [190, 90, 34][fineness] as number;
    const broad = [1, 1.5, 2.6][fineness] as number;
    const out = side === 0 ? -1 : 1;
    for (let c = 0; c < brows; c += 1) {
      const t = ((c + roll()) / brows) ** 0.95;
      /* Thin where it comes out of nothing beside the nose. */
      if (roll() > 0.35 + t * 5) continue;
      const i = Math.min(3, Math.floor(t * 4));
      const p = along(brow[i] as V, brow[i + 1] as V, t * 4 - i);
      const way = unit(less(brow[i + 1] as V, brow[i] as V));
      const across = roll() + roll() - 1;
      const thick = (0.0034 + 0.0032 * Math.sin(Math.min(1, t * 1.25 + 0.2) * Math.PI)) * size;
      /* Up beside the nose and outwards along it, the lower ones rising into the upper, which come down to meet them. */
      const up =
        1.5 * Math.max(0, 1 - t * 3.2) + 0.16 - 0.32 * across - 0.2 * t + (roll() - 0.5) * 0.28;
      const ahead: V = unit([out * 0.5 * t, 0.2, 1]);
      const goes = unit([way[0], way[1] + up, way[2]]);
      const long =
        (0.0058 + 0.0034 * Math.sin(Math.min(1, t * 1.4) * Math.PI)) * (0.75 + roll() * 0.4) * size;
      const at = [0, 1, 2].map(
        (q) =>
          (p[q] as number) +
          (q === 1 ? across * thick * 0.5 - 0.0012 * size : 0) +
          (ahead[q] as number) * 0.0003 * size,
      ) as V;
      const line = [0, 0.5, 1].map(
        (s) =>
          [0, 1, 2].map(
            (q) =>
              (at[q] as number) +
              (goes[q] as number) * long * s +
              (ahead[q] as number) * 0.0009 * size * Math.sin(s * 2.6) -
              (q === 1 ? long * 0.16 * s * s : 0),
          ) as V,
      );
      cards.hair(line, ahead, 0.00052 * size * broad, dark, [[head, 1]]);
    }
    /* Along the edge of the upper lid, longest towards the outer corner. */
    const lid = side === 0 ? [39, 38, 37, 36].map(mark) : [42, 43, 44, 45].map(mark);
    const joint = names.indexOf(side === 0 ? 'rightLid' : 'leftLid');
    const eye = stance.at[names.indexOf(side === 0 ? 'rightEye' : 'leftEye')] as V;
    const fans = [62, 34, 14][fineness] as number;
    for (let c = 0; c < fans; c += 1) {
      const t = (c + roll() * 0.8 + 0.1) / fans;
      const i = Math.min(2, Math.floor(t * 3));
      const p = along(lid[i] as V, lid[i + 1] as V, t * 3 - i);
      const away = unit(less(p, eye));
      const aside = out * (t - 0.35) * 1.1 + (roll() - 0.5) * 0.2;
      const long = (0.0052 + 0.0032 * t) * (0.8 + roll() * 0.35) * size * lashes.much;
      const line = [0, 0.4, 0.75, 1].map(
        (s) =>
          [
            p[0] + (away[0] * 0.6 + aside) * long * s,
            p[1] + (0.75 * s * s - 0.18 * s) * long,
            p[2] + away[2] * long * s * (1 - 0.25 * s),
          ] as V,
      );
      cards.hair(
        line,
        unit([away[0], 0.9, away[2]]),
        0.0004 * size * broad,
        [0.012, 0.009, 0.008],
        [[joint, 1]],
      );
    }
  }
  return { mesh: cards.mesh(), from };
}
