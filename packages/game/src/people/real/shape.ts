/**
 * One person's own shape out of the one everybody shares: how much of a woman, how heavy, how strong, whose face, and then
 * stood on the skeleton the Studio makes for their proportions, so every motion, grip and fall that fits a simple person
 * fits them.
 */
import { JOINTS, makeRig } from '../rig.ts';
import type { Rig } from '../rig.ts';
import type { Look } from '../look.ts';
import type { PersonFile } from './file.ts';
import { eyesFeatured, featured } from './named.ts';
import type { Features } from './named.ts';

/** Numbers that are the same for a face every time it is asked for, between 0 and 1. */
export function dice(seed: number): () => number {
  let a = (Math.floor(seed * 1000) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How far somebody is along each shape there is, from the settings a person has. */
export interface Amounts {
  readonly woman: number;
  readonly heavy: number;
  readonly strong: number;
  /** How far along each of the ways that faces differ. */
  readonly ways: readonly number[];
  /** And what was asked for by name. */
  readonly features?: Features;
}

/** The middle of the sliders is the body as it was sculpted. Thinner than that goes less far than heavier does. */
const about = (value: number, middle: number, less: number): number =>
  value >= middle ? (value - middle) / (1 - middle) : ((value - middle) / middle) * less;

export function amountsOf(look: Look, ways: number): Amounts {
  const roll = dice(look.face);
  /* Two thrown together fall near the middle more often than at the ends, as people's faces do. Face 0 is nobody's: the average. */
  const own = Array.from({ length: ways }, () => (roll() + roll() - 1) * 1.9);
  return {
    woman: look.figure,
    heavy: about(look.build, 0.35, 0.42),
    strong: about(look.muscle, 0.4, 0.5),
    ways: own.map((one) => (look.face === 0 ? 0 : one)),
    ...(look.features === undefined ? {} : { features: look.features }),
  };
}

const ADDED = ['woman', 'heavy', 'strong'] as const;

/** A piece's points with each shape added by its amount: the body's own, or of something they wear (`piece` is its name and a dot). */
export function mixed(file: PersonFile, amounts: Amounts, piece = ''): Float32Array {
  const out = file.real(`${piece}at`).slice();
  for (const name of ADDED) {
    const much = amounts[name];
    if (much === 0) continue;
    const by = file.real(`${piece}${name}`);
    for (let i = 0; i < out.length; i += 1) out[i] = (out[i] as number) + (by[i] as number) * much;
  }
  if (piece === '') {
    const first = file.head.head * 3;
    amounts.ways.forEach((much, k) => {
      if (much === 0) return;
      const by = file.real(`way${k}`);
      for (let i = 0; i < by.length; i += 1)
        out[first + i] = (out[first + i] as number) + (by[i] as number) * much;
    });
    if (amounts.features !== undefined) featured(file, out, amounts.features);
  }
  return out;
}

/** What takes a point of the shared body to where this person's joint has it, one after another for every joint: 3 by 4, row by row. */
export interface Stance {
  readonly rig: Rig;
  readonly takes: Float32Array;
  /** Where each joint is on them, those of the fingers, the eyes and the lids with the rest. */
  readonly at: readonly (readonly [number, number, number])[];
  readonly names: readonly string[];
}

/** Where a limb ends, which says how long it is. */
const ENDS: Readonly<Record<string, string>> = {
  UpperArm: 'LowerArm',
  LowerArm: 'Hand',
  UpperLeg: 'LowerLeg',
  LowerLeg: 'Foot',
};
const TRUNK: Readonly<Record<string, string>> = { hips: 'spine', spine: 'chest', chest: 'neck' };
/** The slider's ordinary head is a little large, as a simple person's looks best. A real one's own size is that. */
const ORDINARY_HEAD = 1.12;

export function rigOfReal(look: Look): Rig {
  return makeRig({
    height: look.height,
    shoulders: look.shoulders * (1.04 - look.figure * 0.1),
    hips: 0.94 + look.figure * 0.16,
    legs: look.legs,
    arms: look.arms,
    head: look.head / ORDINARY_HEAD,
  });
}

export function stanceOf(file: PersonFile, look: Look, amounts: Amounts): Stance {
  const rig = rigOfReal(look);
  const names = file.head.joints;
  const { male, female } = file.head.bound;
  const from = male.map((p, j) =>
    p.map((one, k) => one + ((female[j]?.[k] ?? one) - one) * amounts.woman),
  );
  if (amounts.features !== undefined) {
    const [left, right] = eyesFeatured(file, amounts.features);
    names.forEach((name, j) => {
      if (/Eye|Lid/.test(name))
        (name.startsWith('left') ? left : right).forEach((by, k) => {
          (from[j] as number[])[k] = ((from[j] as number[])[k] as number) + by;
        });
    });
  }
  const index = (name: string): number => names.indexOf(name);
  const scale = rig.unit / 1.75;
  const size = scale * rig.proportions.head;
  const takes = new Float32Array(names.length * 12);
  const at: [number, number, number][] = [];
  const set = (
    j: number,
    m: readonly number[],
    to: readonly number[],
    pivot: readonly number[],
  ): void => {
    for (let r = 0; r < 3; r += 1) {
      let moved = to[r] as number;
      for (let c = 0; c < 3; c += 1) {
        const one = m[r * 3 + c] as number;
        takes[j * 12 + r * 4 + c] = one;
        moved -= one * (pivot[c] as number);
      }
      takes[j * 12 + r * 4 + 3] = moved;
    }
  };
  JOINTS.forEach((name, j) => {
    const to = rig.at[j] as readonly [number, number, number];
    const pivot = from[j] as readonly number[];
    const side = /^(left|right)/.exec(name)?.[0] ?? '';
    const next = side === '' ? TRUNK[name] : ENDS[name.slice(side.length)];
    const s = name === 'head' ? size : scale;
    const m = [s, 0, 0, 0, s, 0, 0, 0, s];
    if (next !== undefined) {
      /* Longer or shorter along itself, and as thick as the rest of them. */
      const child = side === '' ? next : side + next;
      const a = [0, 1, 2].map((k) => (from[index(child)]?.[k] ?? 0) - (pivot[k] as number));
      const b = [0, 1, 2].map((k) => (rig.at[index(child)]?.[k] ?? 0) - (to[k] as number));
      const [la, lb] = [Math.hypot(...a), Math.hypot(...b)];
      const more = lb / la - s;
      for (let r = 0; r < 3; r += 1)
        for (let c = 0; c < 3; c += 1)
          m[r * 3 + c] =
            (m[r * 3 + c] as number) + (((a[r] as number) * (a[c] as number)) / (la * la)) * more;
    }
    set(j, m, to, pivot);
    at.push([to[0], to[1], to[2]]);
  });
  /* A finger's end goes with its hand, and an eye and its lid with the head. */
  for (let j = JOINTS.length; j < names.length; j += 1) {
    const name = names[j] as string;
    const side = name.startsWith('left') ? 'left' : 'right';
    const up = /Eye|Lid/.test(name) ? index('head') : index(`${side}Hand`);
    takes.copyWithin(j * 12, up * 12, up * 12 + 12);
    const p = from[j] as readonly number[];
    at.push(
      [0, 1, 2].map(
        (r) =>
          (takes[j * 12 + r * 4] as number) * (p[0] as number) +
          (takes[j * 12 + r * 4 + 1] as number) * (p[1] as number) +
          (takes[j * 12 + r * 4 + 2] as number) * (p[2] as number) +
          (takes[j * 12 + r * 4 + 3] as number),
      ) as [number, number, number],
    );
  }
  return { rig, takes, at, names };
}

/** Points of the shared body stood as this person stands, in place. `joints` and `weights` are four to a point. */
export function stood(
  points: Float32Array,
  joints: ArrayLike<number>,
  weights: ArrayLike<number>,
  { takes }: Stance,
): void {
  for (let i = 0, k = 0; i < points.length; i += 3, k += 4) {
    const [x, y, z] = [points[i] as number, points[i + 1] as number, points[i + 2] as number];
    let [a, b, c] = [0, 0, 0];
    for (let q = 0; q < 4; q += 1) {
      const w = (weights[k + q] as number) / 255;
      if (w === 0) continue;
      const m = (joints[k + q] as number) * 12;
      const on = (r: number): number =>
        (takes[m + r] as number) * x +
        (takes[m + r + 1] as number) * y +
        (takes[m + r + 2] as number) * z +
        (takes[m + r + 3] as number);
      a += w * on(0);
      b += w * on(4);
      c += w * on(8);
    }
    points[i] = a;
    points[i + 1] = b;
    points[i + 2] = c;
  }
}

/** Which way each point faces, told from every triangle of the whole surface whatever is drawn of it. */
export function facing(points: Float32Array, corners: ArrayLike<number>): Float32Array {
  const out = new Float32Array(points.length);
  for (let t = 0; t < corners.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (corners[t + k] as number) * 3) as [
      number,
      number,
      number,
    ];
    const of = (v: number, k: number): number =>
      (points[v + k] as number) - (points[a + k] as number);
    const n = [
      of(b, 1) * of(c, 2) - of(b, 2) * of(c, 1),
      of(b, 2) * of(c, 0) - of(b, 0) * of(c, 2),
      of(b, 0) * of(c, 1) - of(b, 1) * of(c, 0),
    ];
    for (const v of [a, b, c])
      for (let k = 0; k < 3; k += 1) out[v + k] = (out[v + k] as number) + (n[k] as number);
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i] as number, out[i + 1] as number, out[i + 2] as number) || 1;
    for (let k = 0; k < 3; k += 1) out[i + k] = (out[i + k] as number) / l;
  }
  return out;
}
