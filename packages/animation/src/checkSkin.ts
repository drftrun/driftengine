/**
 * How much of a model is lost to its own skinning: the least any of it is shrunk to while it moves, and where.
 *
 * A vertex held by two joints goes where the sum of their matrices puts it, and the sum of two turns is no turn: it is smaller, the more
 * so the farther they are apart, down to nothing at half a turn. Cloth and skin bear that and armour does not. Every vertex with the
 * same weights shrinks alike, so what is looked at is each set of weights there is and not each vertex, over every frame of every clip.
 *
 * Under 0.9 on something hard is what an eye catches.
 */
import type { AnimationClip } from '@driftengine/drft';

import { sampleHeld } from './clip.ts';
import type { JointFollowers } from './followers.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/** What a mesh is held by: four joints and four weights a vertex, and four more where it has them. */
export interface Weighted {
  readonly joints?: ArrayLike<number>;
  readonly weights?: ArrayLike<number>;
  readonly joints2?: ArrayLike<number>;
  readonly weights2?: ArrayLike<number>;
}
/** A set of weights at its worst. */
export interface Shrunk {
  /** How large what it holds is along its most shrunk way, of 1. */
  readonly least: number;
  readonly clip: string;
  readonly seconds: number;
  /** The joints that hold it, by name, and how much of it each does. */
  readonly held: readonly (readonly [joint: string, weight: number])[];
  /** One vertex that has these weights, and how many do. */
  readonly vertex: number;
  readonly vertices: number;
}
/** How a skin is looked at, as it will be posed. */
export interface SkinChecking {
  readonly limits?: JointLimits;
  readonly followers?: JointFollowers;
  /** How many times a second. 30 where absent. */
  readonly rate?: number;
  /** What is said: everything smaller than this. 0.9 where absent. */
  readonly under?: number;
}

/** Every set of weights of a mesh that is shrunk under a size by some moment of some clip, the smallest first. `rest` is the pose it is bound in. */
export function checkSkin(
  mesh: Weighted,
  skeleton: Skeleton,
  rest: Pose,
  clips: readonly AnimationClip[],
  { limits, followers, rate = 30, under = 0.9 }: SkinChecking = {},
): Shrunk[] {
  const sets = setsOf(mesh);
  const worst = sets.map(() => ({ least: 1, clip: '', seconds: 0 }));
  const pose = createPose(skeleton.jointCount);
  for (const clip of clips) {
    const last = Math.max(0, Math.round(clip.durationSec * rate));
    for (let f = 0; f <= last; f += 1) {
      const seconds = Math.min(f / rate, clip.durationSec);
      pose.translation.set(rest.translation);
      pose.rotation.set(rest.rotation);
      pose.scale.set(rest.scale);
      sampleHeld(clip, seconds, pose);
      limits?.apply(pose);
      followers?.apply(pose);
      skeleton.applyPose(pose);
      sets.forEach(({ held }, i) => {
        M.fill(0);
        for (const [joint, weight] of held)
          for (let c = 0; c < 3; c += 1)
            for (let r = 0; r < 3; r += 1)
              M[c * 3 + r] =
                (M[c * 3 + r] as number) +
                (skeleton.palette[joint * 16 + c * 4 + r] as number) * weight;
        const least = leastOf(M);
        const one = worst[i] as (typeof worst)[number];
        if (least < one.least) [one.least, one.clip, one.seconds] = [least, clip.name, seconds];
      });
    }
  }
  return sets
    .flatMap(({ held, vertex, vertices }, i): Shrunk[] => {
      const { least, clip, seconds } = worst[i] as (typeof worst)[number];
      if (least >= under) return [];
      const named = held.map(([j, w]) => [skeleton.joints[j]?.name ?? `joint ${j}`, w] as const);
      return [{ least, clip, seconds, held: named, vertex, vertices }];
    })
    .sort((a, b) => a.least - b.least);
}

/** The different sets of weights there are, to a hundredth, of those with more than one joint in them: one joint alone shrinks nothing. */
function setsOf({ joints, weights, joints2, weights2 }: Weighted): {
  readonly held: readonly (readonly [number, number])[];
  readonly vertex: number;
  vertices: number;
}[] {
  if (joints === undefined || weights === undefined) return [];
  const known = new Map<
    string,
    { held: (readonly [number, number])[]; vertex: number; vertices: number }
  >();
  for (let v = 0; v * 4 < weights.length; v += 1) {
    const by = new Map<number, number>();
    for (const [js, ws] of [
      [joints, weights],
      [joints2, weights2],
    ] as const)
      for (let k = v * 4; k < v * 4 + 4; k += 1) {
        const w = ws?.[k] ?? 0;
        if (w > 0) by.set(js?.[k] ?? 0, (by.get(js?.[k] ?? 0) ?? 0) + w);
      }
    if (by.size < 2) continue;
    const held = [...by].sort((a, b) => a[0] - b[0]);
    const key = held.map(([j, w]) => `${j}:${Math.round(w * 100)}`).join(' ');
    const one = known.get(key);
    if (one === undefined) known.set(key, { held, vertex: v, vertices: 1 });
    else one.vertices += 1;
  }
  return [...known.values()];
}

/** The least a three by three shrinks anything to: the root of the least of what `Mt M` stretches by, which three numbers under a root and an angle give. */
function leastOf(m: Float64Array): number {
  const [a, b, c] = [0, 3, 6].map(
    (i) => [m[i], m[i + 1], m[i + 2]] as [number, number, number],
  ) as [[number, number, number], [number, number, number], [number, number, number]];
  const dot = (p: readonly number[], q: readonly number[]): number =>
    (p[0] as number) * (q[0] as number) +
    (p[1] as number) * (q[1] as number) +
    (p[2] as number) * (q[2] as number);
  const [xx, yy, zz, xy, xz, yz] = [
    dot(a, a),
    dot(b, b),
    dot(c, c),
    dot(a, b),
    dot(a, c),
    dot(b, c),
  ];
  const mean = (xx + yy + zz) / 3;
  const off = xy * xy + xz * xz + yz * yz;
  const p = Math.sqrt(((xx - mean) ** 2 + (yy - mean) ** 2 + (zz - mean) ** 2 + 2 * off) / 6);
  if (p < 1e-9) return Math.sqrt(Math.max(0, mean));
  const [bx, by, bz] = [(xx - mean) / p, (yy - mean) / p, (zz - mean) / p];
  const [cxy, cxz, cyz] = [xy / p, xz / p, yz / p];
  const det =
    bx * (by * bz - cyz * cyz) - cxy * (cxy * bz - cyz * cxz) + cxz * (cxy * cyz - by * cxz);
  const angle = Math.acos(Math.max(-1, Math.min(1, det / 2))) / 3;
  return Math.sqrt(Math.max(0, mean + 2 * p * Math.cos(angle + (2 * Math.PI) / 3)));
}
const M = new Float64Array(9);
