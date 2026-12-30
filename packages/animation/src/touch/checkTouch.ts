/**
 * What a clip does with its hands that nobody could: one that is inside of the body it belongs to, one that is said to rest and is in the air,
 * and one that jumps. For a build, as `checkClip` is, and `refuseClips` stops it with what either of them found.
 */
import type { AnimationClip } from '@driftengine/drft';

import { bindPose } from '../bindPose.ts';
import { sampleHeld } from '../clip.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { BodyTouch } from './bodyTouch.ts';
import { TOUCHING_SHARE, restWeight } from './bodyTouch.ts';

/** Something that is wrong with where a hand is in a clip, where it is worst. */
export interface TouchFound {
  readonly clip: string;
  readonly limb: string;
  readonly kind: 'inside' | 'hovers' | 'jumps';
  readonly frame: number;
  readonly seconds: number;
  /** Millimetres in, percent of the palm that touches, or millimetres it jumps from the way it was going. */
  readonly past: number;
  readonly frames: number;
  /** The same in a sentence. */
  readonly says: string;
}
/** How closely it is looked at. */
export interface TouchChecking {
  /** The pose of whatever the clip says nothing of. As the skeleton was built unless said. */
  readonly rest?: Pose;
  /** How many times a second. 60 where absent. */
  readonly rate?: number;
  /** How deep is wrong, in metres, and for how many frames together. 0.014 and 3 where absent: one or two are a blur. */
  readonly deep?: number;
  readonly frames?: number;
  /** How far a hand or an elbow may be from where it was going, in a sixtieth of a second. 0.3 metres where absent. */
  readonly jump?: number;
}

const OUTSIDE = { depth: 0, into: -1, by: -1 };

/** Everything that is wrong with where a clip has its hands, worst first. */
export function checkTouch(
  clip: AnimationClip,
  touch: BodyTouch,
  { rest: told, rate = 60, deep = 0.014, frames = 3, jump = 0.3 }: TouchChecking = {},
): TouchFound[] {
  const { skeleton } = touch;
  const rest = told ?? bindPose(skeleton.joints, skeleton.inverseBind);
  const pose = createPose(skeleton.jointCount);
  const last = Math.max(0, Math.round(clip.durationSec * rate));
  const names = touch.names;
  const limbs = names.map((name) => ({
    name,
    joints: touch.jointsOf(name),
    rests: (clip.rests ?? [])
      .filter(({ joint }) => joint === touch.jointsOf(name)[2])
      .map((one) => ({ ...one, shares: [] as (readonly [number, number])[] })),
    inside: { depth: 0, frame: 0, into: -1, by: -1, run: 0, longest: 0 },
    jumps: { by: 0, frame: 0, joint: -1, many: 0 },
    ways: [[], []] as [number[], number[]],
  }));
  for (let f = 0; f <= last; f += 1) {
    const seconds = Math.min(f / rate, clip.durationSec);
    copy(rest, pose);
    sampleHeld(clip, seconds, pose);
    skeleton.applyPose(pose);
    for (const { name, joints, rests, inside, jumps, ways } of limbs) {
      /* A hand of two that are crossed is in under the other arm, squeezed there and on nothing with its palm: that is how arms are crossed. */
      const isCrossed = touch.areCrossed(clip, name, seconds);
      const { depth, into, by } = isCrossed ? OUTSIDE : touch.deepest(name);
      inside.run = depth > deep ? inside.run + 1 : 0;
      inside.longest = Math.max(inside.longest, inside.run);
      if (depth > inside.depth) Object.assign(inside, { depth, frame: f, into, by });
      for (const one of rests)
        if (!isCrossed && restWeight(one.from, one.to, seconds) >= 1)
          one.shares.push([touch.share(name, one.on), f]);
      [joints[1], joints[2]].forEach((joint, k) => {
        const way = ways[k] as number[];
        const { world } = skeleton;
        const at = [0, 1, 2].map((c) => world[joint * 16 + 12 + c] ?? 0);
        if (way.length === 6) {
          /* From where it was going: what it did in the frame before, done again. */
          const by_ =
            Math.hypot(...at.map((x, c) => x - 2 * (way[c] ?? 0) + (way[3 + c] ?? 0))) *
            (rate / 60);
          if (by_ > jump) jumps.many += 1;
          if (by_ > jumps.by) Object.assign(jumps, { by: by_, frame: f, joint });
        }
        ways[k] = [...at, ...way.slice(0, 3)];
      });
    }
  }
  const nameOf = (joint: number): string => skeleton.joints[joint]?.name ?? 'nothing';
  const found: TouchFound[] = [];
  const say = (
    limb: string,
    kind: TouchFound['kind'],
    frame: number,
    past: number,
    many: number,
    what: string,
  ): void => {
    const seconds = frame / rate;
    found.push({
      clip: clip.name,
      limb,
      kind,
      frame,
      seconds,
      past,
      frames: many,
      says: `${clip.name}: ${what} at frame ${frame} (${seconds.toFixed(2)} s), for ${many} frame${many === 1 ? '' : 's'}`,
    });
  };
  for (const { name, rests, inside, jumps } of limbs) {
    if (inside.longest >= frames)
      say(
        name,
        'inside',
        inside.frame,
        inside.depth * 1000,
        inside.longest,
        `"${nameOf(inside.by)}" is ${(inside.depth * 1000).toFixed(0)} mm inside of "${nameOf(inside.into)}"`,
      );
    if (jumps.many > 0)
      say(
        name,
        'jumps',
        jumps.frame,
        jumps.by * 1000,
        jumps.many,
        `"${nameOf(jumps.joint)}" jumps ${(jumps.by * 1000).toFixed(0)} mm from the way it was going`,
      );
    for (const { shares, on } of rests) {
      /* By the worst tenth of the time it is there, so that one frame of it does not say it all. */
      const sorted = [...shares].sort(([a], [b]) => a - b);
      const worst = sorted[Math.floor(sorted.length / 10)];
      if (worst === undefined || worst[0] >= TOUCHING_SHARE) continue;
      const many = shares.filter(([share]) => share < TOUCHING_SHARE).length;
      say(
        name,
        'hovers',
        worst[1],
        worst[0] * 100,
        many,
        `the hand of "${name}" is said to rest on "${nameOf(on[0] ?? -1)}", and ${(worst[0] * 100).toFixed(0)} % of its palm touches it`,
      );
    }
  }
  return found.sort((a, b) => b.frames - a.frames);
}

/**
 * A clip whose hands are out of the body and on what they are said to rest on, wherever a game plays it: for a build, so that nothing is left to do for
 * it in a frame. What was changed is evened out over time, a little more each try, and the first that nothing is found wrong with is what
 * is given, or the best of them. The joints of its limbs are told sixty times a second after, and every other one as it was.
 */
export function settleClip(
  clip: AnimationClip,
  touch: BodyTouch,
  checking: TouchChecking = {},
): AnimationClip {
  const { skeleton } = touch;
  const { rest = bindPose(skeleton.joints, skeleton.inverseBind), rate = 60 } = checking;
  const n = skeleton.jointCount;
  const last = Math.max(1, Math.round(clip.durationSec * rate));
  const pose = createPose(n);
  const was: Float32Array[] = [];
  const now: Float32Array[] = [];
  /* Twice round for one that goes round, so that its first frame comes after its last, as it will. */
  for (const isKept of [false, true])
    for (let f = 0; f <= last; f += 1) {
      const seconds = Math.min(f / rate, clip.durationSec);
      copy(rest, pose);
      sampleHeld(clip, seconds, pose);
      if (isKept) was.push(pose.rotation.slice());
      touch.restIn(clip, seconds);
      touch.settle(pose, isKept || f > 0 ? 1 / rate : 10, true);
      if (isKept) now.push(pose.rotation.slice());
    }
  const moved = Array.from({ length: n }, (_, j) => j).filter((j) =>
    now.some((turns, f) =>
      [0, 1, 2, 3].some(
        (c) => Math.abs((turns[j * 4 + c] ?? 0) - (was[f]?.[j * 4 + c] ?? 0)) > 1e-5,
      ),
    ),
  );
  if (moved.length === 0) return clip;
  let best: { clip: AnimationClip; found: number } | null = null;
  for (const wide of [0, 1.5, 3, 5]) {
    const tracks = moved.map((joint) => ({
      joint,
      path: 'rotation' as const,
      times: Float32Array.from({ length: last + 1 }, (_, f) =>
        Math.min(f / rate, clip.durationSec),
      ),
      values: evened(was, now, joint, wide),
    }));
    const left = clip.tracks.filter(
      ({ joint, path }) => path !== 'rotation' || !moved.includes(joint),
    );
    const tried = { ...clip, tracks: [...left, ...tracks] };
    const found = checkTouch(tried, touch, checking).length;
    if (best === null || found < best.found) best = { clip: tried, found };
    if (found === 0) break;
  }
  return best?.clip ?? clip;
}

/** One joint's turns as they were, each turned on by what was changed of it, evened out over so many frames. */
function evened(
  was: readonly Float32Array[],
  now: readonly Float32Array[],
  joint: number,
  wide: number,
): Float32Array {
  const o = joint * 4;
  const count = was.length;
  /* What was changed, as a turn from the one to the other: conj(was) · now, all of them on one side. */
  const by = was.map((a, f) => {
    const b = now[f] as Float32Array;
    const [ax, ay, az, aw] = [-(a[o] ?? 0), -(a[o + 1] ?? 0), -(a[o + 2] ?? 0), a[o + 3] ?? 1];
    const [bx, by_, bz, bw] = [b[o] ?? 0, b[o + 1] ?? 0, b[o + 2] ?? 0, b[o + 3] ?? 1];
    const q = product(ax, ay, az, aw, bx, by_, bz, bw);
    return (q[3] ?? 0) < 0 ? q.map((x) => -x) : q;
  });
  const out = new Float32Array(count * 4);
  const reach = Math.ceil(wide * 3);
  for (let f = 0; f < count; f += 1) {
    const sum = [0, 0, 0, 0];
    for (let k = -reach; k <= reach; k += 1) {
      const w = wide > 0 ? Math.exp(-0.5 * (k / wide) ** 2) : 1;
      (by[Math.max(0, Math.min(count - 1, f + k))] as number[]).forEach(
        (x, c) => (sum[c] = (sum[c] ?? 0) + x * w),
      );
    }
    const long = Math.hypot(...sum) || 1;
    const [x, y, z, w] = sum.map((v) => v / long) as [number, number, number, number];
    const a = was[f] as Float32Array;
    const q = product(a[o] ?? 0, a[o + 1] ?? 0, a[o + 2] ?? 0, a[o + 3] ?? 1, x, y, z, w);
    out.set(q, f * 4);
  }
  return out;
}
const product = (
  ax: number,
  ay: number,
  az: number,
  aw: number,
  bx: number,
  by: number,
  bz: number,
  bw: number,
): number[] => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
function copy(from: Pose, to: Pose): void {
  to.translation.set(from.translation);
  to.rotation.set(from.rotation);
  to.scale.set(from.scale);
}
