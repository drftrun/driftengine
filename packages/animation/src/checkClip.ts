/**
 * What a clip does that its skeleton's joints cannot, found when it is made: the one place where it can still be turned away.
 *
 * A game that keeps a pose every frame hides a bad movement and does not mend it, and a line in a log is not read. So a build
 * asks here, and `refuseClips` stops it with every joint that is past, in which clip, when, and by how much.
 */
import type { AnimationClip } from '@driftengine/drft';

import type { JointRef } from './alive/standing.ts';
import { jointOf } from './alive/standing.ts';
import { sampleHeld } from './clip.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';

/** One joint that goes past its limit in a clip, where it is worst. */
export interface PastLimit {
  readonly clip: string;
  readonly joint: number;
  readonly name: string;
  readonly frame: number;
  readonly seconds: number;
  /** How far, in degrees. */
  readonly past: number;
  /** For how many of its frames it is past at all. */
  readonly frames: number;
  /** The same in a sentence. */
  readonly says: string;
}

/** How closely a clip is looked at. */
export interface ClipChecking {
  /** The pose of whatever the clip says nothing of. A pose with no turns in it where absent. */
  readonly rest?: Pose;
  /** How many times a second. 60 where absent. */
  readonly rate?: number;
  /** How many degrees past are let by. None where absent. */
  readonly slack?: number;
  /** For how many frames a joint is past before it is said: 3 lets a blur by. 1 where absent. */
  readonly frames?: number;
  /** Joints that are past on purpose in this one: an arm that is broken in it. */
  readonly except?: readonly JointRef[];
}

/** Every joint that goes past its limit in a clip, worst first. A joint whose mode is `off` is not looked at. */
export function checkClip(
  clip: AnimationClip,
  limits: JointLimits,
  { rest, rate = 60, slack = 0, frames = 1, except = [] }: ClipChecking = {},
): PastLimit[] {
  const { joints } = limits;
  const pose = createPose(joints.length);
  const left = new Set(except.map((one) => jointOf(joints, one)));
  const looked = joints.flatMap((_, j) =>
    limits.has(j) && !left.has(j) && limits.modeOf(j) !== 'off' ? [j] : [],
  );
  const worst = looked.map(() => ({ past: 0, frame: 0, frames: 0 }));
  const last = Math.max(0, Math.round(clip.durationSec * rate));
  for (let f = 0; f <= last; f += 1) {
    if (rest !== undefined) {
      pose.translation.set(rest.translation);
      pose.rotation.set(rest.rotation);
      pose.scale.set(rest.scale);
    }
    sampleHeld(clip, Math.min(f / rate, clip.durationSec), pose);
    looked.forEach((j, i) => {
      const past = limits.pastOf(j, pose.rotation, j * 4);
      const one = worst[i] as (typeof worst)[number];
      if (past <= slack) return;
      one.frames += 1;
      if (past > one.past) [one.past, one.frame] = [past, f];
    });
  }
  return looked
    .flatMap((joint, i): PastLimit[] => {
      const { past, frame, frames: many } = worst[i] as (typeof worst)[number];
      if (many < frames || many === 0) return [];
      const { name } = joints[joint] as (typeof joints)[number];
      const seconds = frame / rate;
      const says = `${clip.name}: "${name}" is ${past.toFixed(0)} degrees past where it goes at frame ${frame} (${seconds.toFixed(2)} s), and past it for ${many} frame${many === 1 ? '' : 's'}`;
      return [{ clip: clip.name, joint, name, frame, seconds, past, frames: many, says }];
    })
    .sort((a, b) => b.past - a.past);
}

/** Throw with everything that `checkClip` or `checkTouch` found, worst first. For a build: nothing is written that a body cannot do. */
export function refuseClips(
  found: readonly { readonly past: number; readonly says: string }[],
): void {
  if (found.length === 0) return;
  const lines = [...found].sort((a, b) => b.past - a.past).map(({ says }) => `  ${says}`);
  throw new Error(
    `${found.length} thing${found.length === 1 ? ' is' : 's are'} done that this body does not do:\n${lines.join('\n')}`,
  );
}
