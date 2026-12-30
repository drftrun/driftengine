/**
 * How a clip fits the body it is on: how deep it is in itself and when, and how far each joint that is to be somewhere is from there. Asked of every picture
 * of what is handed out, and not of what was looked for: what is still in a body is there for somebody to see, whoever is to blame.
 */
import type { AnimationClip } from '@driftengine/drft';

import { places, standIn } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { Contact } from './contact.ts';
import { sampled } from './search.ts';

/** How it went with one of the joints that were to stay where they were. */
export interface Held {
  readonly joint: number;
  readonly name: string;
  /** How far it is from its place at most while it is kept there, in metres. */
  readonly off: number;
  /** How deep its arm is in the rest of them at most while it is, past what flesh and cloth give, in metres: what there is no room for. Of a head or a foot, how deep a thigh is in a belly. */
  readonly inside: number;
  /** When that is, in seconds. */
  readonly when: number;
}
/** How far the worst of the joints that may give is past where it goes, in degrees, which one that is, and when. */
export interface PastEnd {
  readonly far: number;
  /** Its name. Empty where none is past. */
  readonly joint: string;
  readonly when: number;
}
export interface Measured {
  readonly deep: number;
  readonly when: number;
  readonly held: readonly Held[];
  readonly past: PastEnd;
}

export function measured(
  clip: AnimationClip,
  moments: Float64Array,
  {
    skeleton,
    contact,
    rest,
    keeps,
    original,
    limits,
    gives,
  }: {
    readonly skeleton: Skeleton;
    readonly contact: Contact;
    readonly rest: Pose;
    readonly keeps: readonly {
      readonly joint: number;
      readonly from: number;
      readonly to: number;
    }[];
    readonly original: AnimationClip;
    readonly limits: JointLimits | undefined;
    /** The joints that may give, whose limits are asked: what a recording has of its own in a knee is no fault of a fit of arms. */
    readonly gives: readonly number[];
  },
): Measured {
  const { joints } = skeleton;
  const brushed = new Float32Array(contact.brushing);
  const worst = { deep: 0, when: 0 };
  const past = { far: 0, joint: '', when: 0 };
  const held = keeps.map(({ joint }) => ({
    joint,
    name: joints[joint]?.name ?? '',
    off: 0,
    inside: 0,
    when: 0,
  }));
  const placeOf = (joint: number): number[] =>
    [0, 1, 2].map((c) => places[joint * 3 + c] as number);
  for (const seconds of moments) {
    const pose = sampled(clip, seconds, rest);
    if (limits !== undefined)
      for (const joint of gives) {
        const far = limits.pastOf(joint, pose.rotation, joint * 4);
        if (far > past.far)
          Object.assign(past, { far, joint: joints[joint]?.name ?? '', when: seconds });
      }
    skeleton.applyPose(pose);
    contact.follow();
    const deep = contact.ask(null, 1, brushed, 0, contact.crossed(clip, seconds));
    if (deep > worst.deep) Object.assign(worst, { deep, when: seconds });
    const now = keeps.map(({ from, to }) => seconds >= from && seconds <= to);
    if (!now.includes(true)) continue;
    standIn(joints, pose);
    const are = keeps.map(({ joint }) => placeOf(joint));
    standIn(joints, sampled(original, seconds, rest));
    held.forEach((one, k) => {
      if (now[k] !== true) return;
      const was = placeOf(one.joint);
      one.off = Math.max(
        one.off,
        Math.hypot(...was.map((x, c) => x - ((are[k] as number[])[c] as number))),
      );
      const arm = contact.armOf(one.joint);
      const inside = contact.deepest[arm < 0 ? 2 : arm] as number;
      if (inside > one.inside) Object.assign(one, { inside, when: seconds });
    });
  }
  return {
    past,
    ...worst,
    held,
  };
}
