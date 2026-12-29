/**
 * The last of it: a clip that is all but where it should be, put there. A line through four places a second passes near where a hand has to be and not through it, and a
 * palm that was laid flat took no heed of either end. So every picture is taken by itself once more: at the ends it is as it was, and what is fixed is where it belongs.
 *
 * **What is off is a few millimetres that change as smoothly as everything else does**, and that is why a picture may be put right without a look at the next one. It comes
 * in over a tenth of a second and goes the same way. What would make it wrong is a place far from where the search left it, and then `off` and a hand that is drawn there say so.
 */
import type { AnimationClip, Joint, JointTrack } from '@driftengine/drft';
import { quat } from 'gl-matrix';

import { places, standIn } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { FixedPlaces } from './fixedPlaces.ts';
import { turnedBy } from './pushes.ts';
import { sampled } from './search.ts';
import type { Moments } from './spans.ts';
import { duringAt, withinEnds } from './spans.ts';

export interface Placing {
  readonly joints: readonly Joint[];
  readonly rest: Pose;
  /** The movement as it came, which its ends are to be, and the one its fixed places are of. */
  readonly was: AnimationClip;
  readonly original: AnimationClip;
  readonly gives: readonly number[];
  readonly fixed: FixedPlaces;
  readonly keeps: readonly { readonly from: number; readonly to: number }[];
  readonly ends: number;
}

/** So near is there, in metres; so often it is tried, and as far as this a joint is turned at once, in radians. */
const THERE = 5e-5;
const TRIES = 24;
const AT_ONCE = 0.12;

/** `clip` with its ends as they were and every fixed place where it belongs, told at those moments. */
export function atItsPlaces(
  clip: AnimationClip,
  { seconds: moments, times }: Moments,
  { joints, rest, was, original, gives, fixed, keeps, ends }: Placing,
): AnimationClip {
  const values = gives.map(() => new Float32Array(times.length * 4));
  const isTurned = gives.map(() => false);
  const goals = new Float64Array(keeps.length * 3);
  const way = new Float64Array(goals.length);
  const step = new Float64Array(gives.length * 3);
  /** How far each fixed place still has to go in a pose, and the most of it. */
  const isOff = (pose: Pose, much: readonly number[]): number => {
    standIn(joints, pose);
    let most = 0;
    fixed.kept.forEach((joint, k) => {
      let far = 0;
      for (let c = 0; c < 3; c += 1) {
        const by = (goals[k * 3 + c] as number) - (places[joint * 3 + c] as number);
        way[k * 3 + c] = by;
        far += by * by;
      }
      if ((much[k] as number) > 0) most = Math.max(most, Math.sqrt(far));
    });
    return most;
  };
  /** A pose turned on until every fixed place is there. */
  const turnsOn = (pose: Pose, much: readonly number[]): void => {
    for (let round = 0; round < TRIES && isOff(pose, much) >= THERE; round += 1) {
      fixed.turnsFor(way, much, step);
      const most = Math.max(...step.map(Math.abs));
      if (most > AT_ONCE)
        for (let i = 0; i < step.length; i += 1) step[i] = ((step[i] as number) * AT_ONCE) / most;
      gives.forEach((joint, g) =>
        turnedBy(pose.rotation, joint * 4, step, g * 3, pose.rotation, joint * 4),
      );
    }
  };
  moments.forEach((seconds, f) => {
    const pose = sampled(clip, seconds, rest);
    const share = withinEnds(seconds, was.durationSec, ends);
    if (share < 1) between(sampled(was, seconds, rest), pose, share);
    const much = keeps.map(({ from, to }) => duringAt(from, to, seconds));
    if (much.some((one) => one > 0)) {
      standIn(joints, pose);
      const now = fixed.kept.map((joint) => [...places.subarray(joint * 3, joint * 3 + 3)]);
      standIn(joints, sampled(original, seconds, rest));
      fixed.kept.forEach((joint, k) => {
        for (let c = 0; c < 3; c += 1) {
          const is = (now[k] as number[])[c] as number;
          goals[k * 3 + c] = is + (much[k] as number) * ((places[joint * 3 + c] as number) - is);
        }
      });
      turnsOn(pose, much);
    }
    const { rotation } = sampled(clip, seconds, rest);
    gives.forEach((joint, g) => {
      const o = joint * 4;
      (values[g] as Float32Array).set(pose.rotation.subarray(o, o + 4), f * 4);
      for (let c = 0; c < 4; c += 1)
        if (rotation[o + c] !== pose.rotation[o + c]) isTurned[g] = true;
    });
  });
  const tracks: JointTrack[] = gives.flatMap((joint, g) =>
    isTurned[g] === true
      ? [{ joint, path: 'rotation', times, values: values[g] as Float32Array }]
      : [],
  );
  const isOld = ({ joint, path }: JointTrack): boolean =>
    path !== 'rotation' || !tracks.some((one) => one.joint === joint);
  return { ...clip, tracks: [...clip.tracks.filter(isOld), ...tracks] };
}

/** Every joint of `b` turned so much of the way to there from `a`, in place: as `a` has it to the last bit where that is none of it. */
function between(a: Pose, b: Pose, share: number): void {
  for (let o = 0; o < a.rotation.length; o += 4) {
    const [p, q] = [a, b].map(({ rotation }) => rotation.subarray(o, o + 4)) as [
      Float32Array,
      Float32Array,
    ];
    if (share <= 0) q.set(p);
    else quat.slerp(q as quat, p as quat, q as quat, share);
  }
}
