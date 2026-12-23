/**
 * How a sheet of cloth that hangs from somebody's hips goes with them, such as the skirt of a coat: what of a body each of its points rides, how
 * near it that point may come and how far from it it may stray. All that `clothSheet` does not know, since it knows nobody.
 *
 * **A point is held to where it would be bent to, and that has to be near where it will hang.** Ridden by the hips alone, a front that belongs
 * over a thigh had its place straight down: whoever sat down left it behind or had it between their legs. So the front goes with the thighs, the
 * sides by more than half, and the middle of the back stays with the hips, where a seam between two legs would open.
 *
 * **What it is held by is what the garment is held by there.** A garment is drawn by joints of its own above where it begins to hang, and a sheet
 * that began by others came away from it whenever a leg went up: that is where nearly all that tore in a coat was torn.
 *
 * **A trunk is kept out by where the cloth is and not by a solid.** A ball in a seat parts two points to its two sides and they stay parted; a
 * back stop behind each has no sides. Below the trunk there are legs, which come and go, so there it lets go, down to a wall through their middle:
 * what fell between somebody's legs came out behind them and stayed there.
 *
 * What it gives up is any garment that hangs from anywhere but the hips. A cape rides its shoulders, and wants no more than one joint.
 */
import { lengthOf } from './lengthOf.ts';
import type { LimbMesh } from './limbColliders.ts';
import type { ClothSheet } from './clothSheet.ts';
import type { ClothLimits, SkinnedClothParameters } from './skinnedClothSetup.ts';
import { cross, dot, less, placeOf, unit } from './threes.ts';
import type { V } from './threes.ts';

/** Who wears it, as they were modelled. */
export interface SheetWearer {
  /** Sixteen floats a joint, as `SkinnedClothSetup` has them. */
  readonly inverseBind: Float32Array;
  readonly hips: number;
  /** The joints their thighs begin at: their own left, then their right. */
  readonly thighs: readonly [left: number, right: number];
  /** The garment the sheet is laid in, by itself: what holds it where it begins to hang holds the sheet. Absent, the hips do. */
  readonly garment?: LimbMesh;
  /** Which way they face. Down +Z where absent. */
  readonly ahead?: readonly [x: number, y: number, z: number];
}

/** What ties a sheet to a body: together with a `ClothSheet` it is a `SkinnedClothSetup` but for what else it is kept out of. */
export interface WornSheet {
  readonly joints: Float32Array;
  readonly weights: Float32Array;
  readonly joints2: Float32Array;
  readonly weights2: Float32Array;
  readonly inverseBind: Float32Array;
  readonly limits: ClothLimits & {
    readonly maxDistance: Float32Array;
    readonly thickness: Float32Array;
    readonly backstop: Float32Array;
  };
  readonly parameters: SkinnedClothParameters;
}

/** How much of it goes with a thigh, ahead of it and beside it. */
const AHEAD = 0.95;
const BESIDE = 0.6;
/** By the cosine of the way round from ahead: up to here it is ahead, from here beside, and from here on it is behind and goes with the hips. */
const IS_AHEAD = 0.87;
const IS_BESIDE = 0.17;
const IS_BEHIND = -0.77;
/** All that follows is in as many times as their two thighs are apart, so that it is right for a doll. */
const THIGHS_BY = 1;
/** Down to here it is held as the garment is, and from here on not at all. */
const HELD = 0.17;
const FREE = 1.7;
/** From so near a point of the garment says what holds the sheet, the nearer the more. */
const NEAR = 0.3;
/** So far under where the thighs begin a trunk ends, and so much farther down nothing but the wall through their middle is left. */
const TRUNK = 0.4;
const WALL = 1.15;
/** A ball so large is all but flat over the width of a seat. */
const BALL = 3.4;
/** How far it may stray, as a share of how far a sheet may that rides one joint, but for the play it has at its seam. */
const STRAYS = 0.45;
const PLAY = 0.012;
/** How much of whoever wears it going somewhere the cloth has to catch up with. All of it at a run is a coat that stands out behind like a flag. */
const INERTIA = 0.4;

const EIGHT = 8;
/** From nothing at one number to one at another, without a corner. */
const between = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Tie a sheet to whoever wears it. Spread over the sheet it is a set-up: `clothFitted({ ...sheet, ...wornSheet(sheet, who), colliders })`. */
export function wornSheet(
  sheet: Pick<ClothSheet, 'positions' | 'inverseMass' | 'limits' | 'parameters'>,
  who: SheetWearer,
): WornSheet {
  const { positions, inverseMass, limits } = sheet;
  const { inverseBind, garment } = who;
  const count = inverseMass.length;
  for (const [name, joint] of [
    ['hips', who.hips],
    ['thighs', who.thighs[0]],
    ['thighs', who.thighs[1]],
  ] as const)
    if (!(joint >= 0 && (joint + 1) * 16 <= inverseBind.length))
      throw new Error(`worn sheet: its ${name} ride joint ${joint}, which has no inverse bind`);

  const middle = placeOf(inverseBind, who.hips);
  const [left, right] = who.thighs.map((joint) => placeOf(inverseBind, joint)) as [V, V];
  const wide = lengthOf(...less(left, right));
  if (!(wide > 0)) throw new Error('worn sheet: its two thighs are at one place');
  const ahead = unit(who.ahead ?? [0, 0, 1]);
  const toLeft = unit(less(left, right));
  const up = unit(cross(ahead, toLeft));
  const begins = dot(less(left, middle), up);
  const point = (v: number): V => [
    positions[v * 3] as number,
    positions[v * 3 + 1] as number,
    positions[v * 3 + 2] as number,
  ];
  let seam = -Infinity;
  for (let v = 0; v < count; v += 1)
    if (inverseMass[v] === 0) seam = Math.max(seam, dot(less(point(v), middle), up));

  const joints = [new Float32Array(count * 4), new Float32Array(count * 4)] as const;
  const weights = [new Float32Array(count * 4), new Float32Array(count * 4)] as const;
  const backstop = new Float32Array(count * 2);
  for (let v = 0; v < count; v += 1) {
    const o = less(point(v), middle);
    const [height, front, side] = [dot(o, up), dot(o, ahead), dot(o, toLeft)];
    const out = Math.sqrt(front * front + side * side) || 1;
    const below = (seam - height) / wide;

    const goes = new Map<number, number>();
    const add = (joint: number, much: number): void => {
      if (much > 0) goes.set(joint, (goes.get(joint) ?? 0) + much);
    };
    const own = 1 - between(HELD, FREE, below);
    const by =
      garment === undefined || own === 0
        ? null
        : heldBy(garment, inverseBind.length / 16, point(v), NEAR * wide);
    const held = by === null ? 0 : own;
    for (const [joint, much] of by ?? []) add(joint, held * much);
    const round = front / out;
    const thigh =
      (AHEAD + (BESIDE - AHEAD) * (1 - between(IS_BESIDE, IS_AHEAD, round))) *
      between(-1, IS_BEHIND, round) *
      between(0, THIGHS_BY, below);
    /* What is ahead of both goes with both, and what is behind them with neither, so the two sides meet in either place. */
    const lefts = between(-0.5, 0.5, side / out);
    const rest = 1 - held;
    add(who.hips, rest * (1 - thigh));
    add(who.thighs[0], rest * thigh * lefts);
    add(who.thighs[1], rest * thigh * (1 - lefts));
    const most = [...goes].sort((a, b) => b[1] - a[1]).slice(0, EIGHT);
    const whole = most.reduce((sum, [, much]) => sum + much, 0);
    most.forEach(([joint, much], k) => {
      const half = k < 4 ? 0 : 1;
      joints[half][v * 4 + (k % 4)] = joint;
      weights[half][v * 4 + (k % 4)] = much / whole;
    });

    const under = (begins - height) / wide - TRUNK;
    backstop.set([between(0, WALL, under) * out, BALL * wide], v * 2);
  }
  return {
    joints: joints[0],
    weights: weights[0],
    joints2: joints[1],
    weights2: weights[1],
    inverseBind,
    limits: {
      ...limits,
      maxDistance: limits.maxDistance.map((far) => Math.max(Math.min(far, PLAY), far * STRAYS)),
      backstop,
    },
    parameters: { ...sheet.parameters, linearInertia: INERTIA },
  };
}

/** What holds a garment round a place, by its points no farther than that from it: how much each joint, one together, or null where no point is. */
function heldBy(
  { positions, joints, weights }: LimbMesh,
  known: number,
  at: V,
  far: number,
): [joint: number, much: number][] | null {
  const found = new Map<number, number>();
  let sum = 0;
  for (let p = 0; p < positions.length / 3; p += 1) {
    const x = (positions[p * 3] as number) - at[0];
    const y = (positions[p * 3 + 1] as number) - at[1];
    const z = (positions[p * 3 + 2] as number) - at[2];
    const share = 1 - (x * x + y * y + z * z) / (far * far);
    if (share <= 0) continue;
    for (let q = p * 4; q < p * 4 + 4; q += 1) {
      const much = share * share * share * (weights[q] as number);
      const joint = joints[q] as number;
      if (!(much > 0) || joint >= known) continue;
      found.set(joint, (found.get(joint) ?? 0) + much);
      sum += much;
    }
  }
  return sum === 0 ? null : [...found].map(([joint, much]) => [joint, much / sum]);
}
