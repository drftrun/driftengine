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

/** All of somebody but their arms below the shoulder. */
const NO_ARMS = JOINTS.filter((name) => !/Arm|Hand|Finger|Thumb/.test(name));
const LIMB: ReadonlyMap<number, StoppedBy> = new Map([
  [LIMBS.leftArm, { leftArm: NO_ARMS }],
  [LIMBS.rightArm, { rightArm: NO_ARMS }],
  [LIMBS.leftLeg, { leftLeg: NO_ARMS }],
  [LIMBS.rightLeg, { rightLeg: NO_ARMS }],
]);

/**
 * What stops the limb that strikes: all of them but their arms, which are kept off it instead and give way; and those as well where they guard with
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

/** How far trunks press into each other before they are drawn apart, in metres: two who lean on each other do. */
const PRESS = 0.035;
/** As far as either is drawn from where they stand, and how often it is looked for how far that has to be. */
const MOST = 0.2;
const TIMES = 6;
/** How long that takes to come and to go, in seconds. */
const COMES = 0.035;
const GOES = 0.16;
/**
 * How fast the line they are drawn apart along may turn, in radians a second. Where one passes the other close by, the line between their middles is over
 * on its other side within two pictures, and both came out there. It gives up that they are drawn apart the shortest way for as long as it is behind.
 */
const TURNS = 3 * Math.PI;
/** Drawn apart by less than this they may as well be so along any line, in metres. */
const HARDLY = 0.002;

/** How far two are drawn from where they stand, each by half, and along which line in the level. Kept by whoever draws them. */
export interface Aside {
  much: number;
  speed: number;
  x: number;
  z: number;
}

/** The line two are drawn apart along, turned toward the one between their middles: at once while they are hardly apart, and else in its own time. */
function follow(aside: Aside, x: number, z: number, dt: number): void {
  const far = Math.sqrt(x * x + z * z);
  const isNew = aside.x === 0 && aside.z === 0;
  if (far < 1e-3) {
    if (isNew) aside.x = 1;
    return;
  }
  const over = Math.atan2(aside.x * z - aside.z * x, aside.x * x + aside.z * z);
  const most = TURNS * dt;
  if (isNew || aside.much < HARDLY || Math.abs(over) <= most) {
    aside.x = x / far;
    aside.z = z / far;
    return;
  }
  const by = over < 0 ? -most : most;
  const c = Math.cos(by);
  const s = Math.sin(by);
  const was = aside.x;
  aside.x = was * c - aside.z * s;
  aside.z = was * s + aside.z * c;
}

/** Bring the trunks of two out of each other, by drawing both a little away from each other. What of their limbs is in the other is for `keepOff`. */
export function drawApart(
  one: Parted,
  two: Parted,
  aside: Aside,
  isStanding: boolean,
  dt: number,
): void {
  follow(
    aside,
    (one.at[12] as number) - (two.at[12] as number),
    (one.at[14] as number) - (two.at[14] as number),
    dt,
  );
  const { x, z } = aside;
  WHO.touch = two.touch;
  WHO.model = two.at;
  WHO.mine = one.at;
  let wants = 0;
  /* How far apart they are drawn already in this frame. */
  let put = 0;
  if (isStanding)
    for (let k = 0; k < TIMES && wants < MOST; k += 1) {
      moved(one.at, two.at, x * (wants - put), z * (wants - put));
      put = wants;
      const deep = one.touch.overlaps(WHO) - PRESS;
      if (deep < 0.002) break;
      wants = Math.min(MOST, wants + Math.max(0.01, deep / 2));
    }
  /* Out at once and back in its own time, as a spring does that never goes past. */
  const w = 2 / (wants > aside.much ? COMES : GOES);
  const step = w * dt;
  const e = 1 / (1 + step + 0.48 * step * step + 0.235 * step * step * step);
  const change = aside.much - wants;
  const by = (aside.speed + w * change) * dt;
  aside.speed = (aside.speed - w * by) * e;
  aside.much = wants + (change + by) * e;
  moved(one.at, two.at, x * (aside.much - put), z * (aside.much - put));
}
/** Bring the limbs of one out of the other, by how they are bent. */
export function keepOff(one: Parted, two: Parted): void {
  WHO.touch = two.touch;
  WHO.model = two.at;
  WHO.mine = one.at;
  if (one.pose !== null) one.touch.keepOff(one.pose, WHO, one.stoppedBy);
}
/** Whoever a limb is kept off, handed on: nobody keeps it. */
const WHO = {} as { touch: BodyTouch; model: Float32Array; mine: Float32Array };

/** One a little one way and the other as far the other. */
function moved(one: Float32Array, two: Float32Array, x: number, z: number): void {
  one[12] = (one[12] as number) + x;
  one[14] = (one[14] as number) + z;
  two[12] = (two[12] as number) - x;
  two[14] = (two[14] as number) - z;
}
