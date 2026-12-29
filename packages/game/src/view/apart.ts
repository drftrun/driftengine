/**
 * Two who fight, kept out of each other as they are drawn: a fist stops at whom it hits, and so does a shin.
 *
 * **Drawing only.** Where they stand, what met whom and when are the fight's, which judges by how far apart they are, and a replay holds none of this.
 * A move is animated for nobody in particular, and whoever it meets is nearer, broader or leaning in: every blow went through to the middle of a trunk.
 */
import { BodyTouch, LIMBS } from '@driftengine/animation';
import type {
  BodySolid,
  JointLimits,
  JointRef,
  Pose,
  Skeleton,
  TouchLimb,
} from '@driftengine/animation';
import { PERSON_PARTS } from '../people/limits.ts';
import { JOINTS } from '../people/rig.ts';

/** The limbs a blow is struck with, or stopped by. */
export type Limb = 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';
/** Who is kept off whom: each as they are posed and where they stand. */
/** One object a body, written to again in every frame. */
export interface Parted {
  readonly touch: BodyTouch<Limb>;
  /** Null for who is not to be moved, and is there all the same: somebody who falls. */
  pose: Pose | null;
  readonly at: Float32Array;
  /** What of the other stops each of their limbs, where that is not all of them: see `aimedAt`. */
  stoppedBy: StoppedBy | undefined;
}
export type StoppedBy = Readonly<Partial<Record<Limb, readonly JointRef[]>>>;

/** All of somebody but their arms from the elbow down. An upper arm that is up before them does not give: what is below its bend does. */
const NO_ARMS = JOINTS.filter((name) => !/LowerArm|Hand|Finger|Thumb/.test(name));
const LIMB: ReadonlyMap<number, StoppedBy> = new Map([
  [LIMBS.leftArm, { leftArm: NO_ARMS }],
  [LIMBS.rightArm, { rightArm: NO_ARMS }],
  [LIMBS.leftLeg, { leftLeg: NO_ARMS }],
  [LIMBS.rightLeg, { rightLeg: NO_ARMS }],
]);

/**
 * What stops the limb that strikes: all of them but their forearms and hands, which are kept off it instead and give way; and those as well where they guard with
 * them. Undefined is all of them, as for a limb that does not strike.
 */
export const aimedAt = (limb: number, isGuarded: boolean): StoppedBy | undefined =>
  isGuarded ? undefined : LIMB.get(limb);

/** Their arms and legs, each from its bend to its end. */
export function limbsOf(
  skeleton: Skeleton,
  solid: BodySolid,
  limits: JointLimits | null,
): BodyTouch<Limb> {
  const limb = (side: 'left' | 'right', isLeg: boolean): TouchLimb => {
    const one = PERSON_PARTS[side];
    return isLeg
      ? { root: one.thigh, mid: one.shin, tip: one.foot, pole: [0, 0, 1] }
      : { root: one.upperArm, mid: one.forearm, tip: one.hand, pole: [0, 0, -1] };
  };
  return new BodyTouch(
    skeleton,
    solid,
    {
      leftArm: limb('left', false),
      rightArm: limb('right', false),
      leftLeg: limb('left', true),
      rightLeg: limb('right', true),
    },
    limits === null ? {} : { limits },
  );
}

/** Bring the limbs of one out of the other, by how they are bent. */
export function keepOff(one: Parted, two: Parted, dt: number): void {
  WHO.touch = two.touch;
  WHO.model = two.at;
  WHO.mine = one.at;
  if (one.pose !== null) one.touch.keepOff(one.pose, WHO, one.stoppedBy, dt);
}
/** Whoever a limb is kept off, handed on: nobody keeps it. */
const WHO = {} as { touch: BodyTouch; model: Float32Array; mine: Float32Array };
