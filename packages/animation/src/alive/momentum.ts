/**
 * The last word on every joint: nobody is turned another way from one picture to the next by more than a body can do.
 *
 * `CarryOver` has one movement go on into another where somebody says so. This is for where nobody did: a state that changed in the middle of a stride, a target that jumped, two parts that
 * are each smooth and together are not. **It asks what a joint is told, and never what it is shown**: a joint with a long way to go looks like one that leaps in every picture of it, and asked by that it
 * never arrives. What is told smoothly goes through to the last bit. What leaps goes on as it was going and comes round to what it is told, as a spring without a swing does, and is there a third of a
 * second later.
 *
 * **What is held stays where it is told**: a foot that stands, a hand that has hold of something. Hips that come later than they were told would take both along, so each such limb is bent to
 * where its end was to be, and the hips wait no longer than a standing leg is long.
 *
 * What is held is not judged either: a knee that is thrown by where its foot was put is right by its foot and is none of this one's (`EvenKnee`). And a joint may turn by forty-eight degrees more in a picture before anything is caught of somebody who strikes, and a twitch of a knee is eighteen.
 *
 * `caught` counts what it had to catch that nobody had begun, and `who` says which joint that was last. It is a sign of something wrong further up and is 0 in somebody who only walks and runs: count it in a test.
 * What it gives up is a third of a second of anything that is meant to be sudden, so an arm that strikes is held as well. What would make it wrong is to keep hands out of a body before it: do that after.
 */
import { quat } from 'gl-matrix';

import { readTwoBone, solveTwoBone } from '../ik.ts';
import { placedTurn, sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { smooth } from './footing.ts';
import { LIMBS } from './limbWeight.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, trunkOf } from './standing.ts';

const RAD = Math.PI / 180;
/** How soon a joint is where it is told: a tenth of the way is left after 0.18 seconds. */
const HASTE = 21;
/**
 * By how much the way a joint turns may change in a sixtieth of a second, in degrees: a back, a neck and a head, collar bones, and limbs; and where the hips are, in metres. Somebody who walks and runs is under it, by
 * half. A blow is not: a sweep has a shin turn by 47 degrees more in one picture than in the one before, which is what `leaps` is for.
 *
 * In twice as long a picture what is smooth has four times as much of it, and in half as long a corner between two poses has half: so it grows with the square of the time over a sixtieth and with the time under it, up
 * to `MOST`, which nothing does at any rate.
 */
const LEAPS = { trunk: 6, collar: 8, limb: 16, hips: 0.045 } as const;
const MOST = 4;
/** What goes on does so no faster than this, in radians a second: a kick that is broken off is not carried round. */
const GOES_ON = 660 * RAD;
/** Less than this is nothing left, in radians or metres. */
const NOTHING = 1e-5;
/** How long a limb takes to be held where it was not, in seconds, and to be let go of. */
const HOLDS = 0.15;
/** How much of its length a standing leg is stretched to at most. */
const STRETCH = 0.995;

/** What `Momentum` keeps to while a body's weight carries it on. */
export interface MomentumOptions {
  /** What keeps the joints of a limb that is held to how far they go. */
  readonly limits?: JointLimits;
  /** How sudden what they are told may be before it is a leap: 1, unless said, for somebody who walks and runs, and 3 for one who strikes, kicks and is struck. */
  readonly leaps?: number;
}
interface Limb {
  readonly bit: number;
  readonly isLeg: boolean;
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  /** Where its end is told to be, and how that is turned. */
  readonly at: Float64Array;
  readonly turn: quat;
  /** How much it is held. */
  held: number;
}

const step = new Float64Array(3);
const rest = new Float64Array(3);
const came = new Float64Array(4);
const mid = new Float64Array(3);
const pole = new Float64Array(3);
const placed = new Float32Array(16);
/** Where the hips are told to be, in the world and in the body. */
const place = new Float64Array(3);
const was = new Float64Array(3);
const HERE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const HOW: { limits?: JointLimits; tipTurn: quat; isPosed: boolean; weight: number } = {
  tipTurn: quat.create(),
  isPosed: true,
  weight: 1,
};

/** A body whose joints have weight. `step` each picture, after everything that poses it and before hands are kept out of it. */
export class Momentum {
  /** How often a joint leapt that nobody had begun a movement for, and which it was last: −1 for where the hips are. */
  caught = 0;
  who = 0;
  /** Whether any of it is still on its way to what it is told. */
  isBusy = false;
  private readonly joints: readonly number[];
  private readonly leaps: Float64Array;
  /** For each joint which limb it is of, as a bit of `LIMBS`, or 0. */
  private readonly whose: Uint8Array;
  private readonly hips: number;
  private readonly limbs: readonly Limb[];
  /** Per joint: how it was shown and told last, how far it is from what it is told and how fast that goes, and what it and what it is told turned by. */
  private readonly shown: Float64Array;
  private readonly told: Float64Array;
  private readonly off: Float64Array;
  private readonly runs: Float64Array;
  private readonly went: Float64Array;
  private readonly steps: Float64Array;
  private readonly fresh: Uint8Array;
  /** For how many pictures they were seen, up to two: in the first there is nothing to go by, and in the second nobody knows how fast anything goes. */
  private seen = 0;
  private last = 1 / 60;
  private model: ArrayLike<number> = HERE;
  private readonly limits: JointLimits | undefined;
  private readonly allows: number;

  constructor(
    private readonly skeleton: Skeleton,
    person: PersonJoints,
    { limits, leaps = 1 }: MomentumOptions = {},
  ) {
    const { joints } = skeleton;
    this.limits = limits;
    this.allows = leaps;
    const at = (ref: string | number): number => jointOf(joints, ref);
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    const kinds = new Map<number, readonly [leap: number, limb: number]>();
    for (const joint of [hips, ...trunk, at(person.neck), at(person.head)])
      kinds.set(joint, [LEAPS.trunk, 0]);
    const limbs: Limb[] = [];
    for (const [side, arm, leg] of [
      [person.left, LIMBS.leftArm, LIMBS.leftLeg],
      [person.right, LIMBS.rightArm, LIMBS.rightLeg],
    ] as const) {
      const above = joints[at(side.upperArm)]?.parent ?? -1;
      if (above >= 0 && !kinds.has(above)) kinds.set(above, [LEAPS.collar, 0]);
      for (const joint of [side.upperArm, side.forearm, side.hand])
        kinds.set(at(joint), [LEAPS.limb, arm]);
      for (const joint of [side.thigh, side.shin, side.foot, side.toe])
        kinds.set(at(joint), [LEAPS.limb, leg]);
      limbs.push(
        limbOf(arm, false, at(side.upperArm), at(side.forearm), at(side.hand)),
        limbOf(leg, true, at(side.thigh), at(side.shin), at(side.foot)),
      );
    }
    this.limbs = limbs;
    this.joints = [...kinds.keys()].sort((a, b) => a - b);
    this.leaps = Float64Array.from(this.joints, (joint) => (kinds.get(joint)?.[0] ?? 0) * RAD);
    this.whose = Uint8Array.from(this.joints, (joint) => kinds.get(joint)?.[1] ?? 0);
    /* The hips' place is one more, at the end. */
    const n = this.joints.length + 1;
    this.shown = new Float64Array(n * 4);
    this.told = new Float64Array(n * 4);
    this.off = new Float64Array(n * 3);
    this.runs = new Float64Array(n * 3);
    this.went = new Float64Array(n * 3);
    this.steps = new Float64Array(n * 3);
    this.fresh = new Uint8Array(n);
  }

  /** They are somewhere else altogether, or are seen for the first time in a while. */
  forget(): void {
    this.seen = 0;
    this.isBusy = false;
    this.off.fill(0);
    this.runs.fill(0);
    this.went.fill(0);
    this.steps.fill(0);
    this.fresh.fill(0);
    for (const one of this.limbs) one.held = 0;
  }

  /**
   * On by `dtSec`, in place. The skeleton is posed as `pose` is, before and after. `holds` are the limbs whose ends are where they are told whatever the rest does: see `LIMBS`. `isBegun` says that
   * another movement was begun, which is then no fault. `model` is where they are drawn, and with it the hips are looked at in the world: whoever is put up a stair in one picture and has their hips kept calm for it has them leap in
   * the body and stay where they are. Answers whether anything of the pose was changed.
   */
  step(
    pose: Pose,
    dtSec: number,
    holds = 0,
    isBegun = false,
    model: ArrayLike<number> = HERE,
  ): boolean {
    this.model = model;
    const { skeleton, limbs, joints } = this;
    const n = joints.length;
    const isFirst = this.seen === 0;
    for (const one of limbs) {
      const to = (holds & one.bit) !== 0 ? 1 : 0;
      one.held = isFirst ? to : toward(one.held, to, dtSec / HOLDS);
      if (one.held > 0) this.readEnd(one);
    }
    const share = dtSec > 0 ? dtSec / this.last : 0;
    const long = dtSec * 60;
    const wide = Math.max(1e-3, Math.min(MOST, long > 1 ? long * long : long)) * this.allows;
    const e = Math.exp(-HASTE * dtSec);
    this.isBusy = false;
    for (let k = 0; k < n; k += 1) {
      const isHeld = (holds & (this.whose[k] as number)) !== 0;
      this.turn(pose, k, dtSec, share, wide, e, isHeld, isBegun);
    }
    this.move(pose, n, dtSec, share, wide, e, isBegun);
    if (isFirst) this.seen = 1;
    else if (dtSec > 0) this.seen = 2;
    if (dtSec > 0) this.last = dtSec;
    if (!this.isBusy) return false;
    this.reachable(pose);
    skeleton.applyPose(pose);
    for (const one of limbs) if (one.held > 0) this.putBack(pose, one);
    return true;
  }

  /** One joint's turn. */
  private turn(
    pose: Pose,
    k: number,
    dt: number,
    share: number,
    wide: number,
    e: number,
    isHeld: boolean,
    isBegun: boolean,
  ): void {
    const { shown, told, off, runs, went, steps, fresh } = this;
    const { rotation } = pose;
    const q = (this.joints[k] as number) * 4;
    const o = k * 4;
    const v = k * 3;
    if (this.seen === 0) {
      for (let c = 0; c < 4; c += 1) shown[o + c] = told[o + c] = rotation[q + c] as number;
      return;
    }
    if (!(dt > 0)) {
      if (isLeft(off, v)) {
        turnOn(off, v, 1, rotation, q, came, 0);
        for (let c = 0; c < 4; c += 1) rotation[q + c] = came[c] as number;
        this.isBusy = true;
      }
      return;
    }
    turnFrom(told, o, rotation, q, step);
    let leaps = false;
    if (fresh[k] === 1) {
      /* How fast what it is told goes by itself is only known now, a picture after it leapt. */
      fresh[k] = 0;
      for (let c = 0; c < 3; c += 1)
        runs[v + c] = ((went[v + c] as number) - (step[c] as number)) / dt;
    } else if (this.seen > 1)
      leaps =
        sizeOf(
          (step[0] as number) - (steps[v] as number) * share,
          (step[1] as number) - (steps[v + 1] as number) * share,
          (step[2] as number) - (steps[v + 2] as number) * share,
        ) >
        (this.leaps[k] as number) * wide;
    for (let c = 0; c < 3; c += 1) {
      steps[v + c] = step[c] as number;
      told[o + c] = rotation[q + c] as number;
    }
    told[o + 3] = rotation[q + 3] as number;
    if (isHeld) {
      /* It is where it is told, and what of the way there was left is let go of. */
      for (let c = 0; c < 3; c += 1) off[v + c] = runs[v + c] = 0;
      leaps = false;
    }
    fall(off, runs, v, dt, e);
    if (leaps) {
      const goes = sizeOf(went[v] as number, went[v + 1] as number, went[v + 2] as number);
      const on = share * Math.min(1, (GOES_ON * dt) / Math.max(1e-9, goes * share));
      turnOn(went, v, on, shown, o, came, 0);
      turnFrom(rotation, q, came, 0, rest);
      for (let c = 0; c < 3; c += 1) {
        off[v + c] = rest[c] as number;
        runs[v + c] = 0;
      }
      fresh[k] = 1;
      if (!isBegun) {
        this.caught += 1;
        this.who = this.joints[k] as number;
      }
    } else if (isLeft(off, v)) turnOn(off, v, 1, rotation, q, came, 0);
    else for (let c = 0; c < 4; c += 1) came[c] = rotation[q + c] as number;
    turnFrom(shown, o, came, 0, rest);
    for (let c = 0; c < 3; c += 1) went[v + c] = rest[c] as number;
    if (leaps || isLeft(off, v)) {
      this.isBusy = true;
      for (let c = 0; c < 4; c += 1) rotation[q + c] = came[c] as number;
    }
    for (let c = 0; c < 4; c += 1) shown[o + c] = came[c] as number;
  }

  /** And where the hips are, the same way, in the world. */
  private move(
    pose: Pose,
    k: number,
    dt: number,
    share: number,
    wide: number,
    e: number,
    isBegun: boolean,
  ): void {
    const { shown, told, off, runs, went, steps, fresh } = this;
    const o = k * 4;
    const v = k * 3;
    this.placeHips(pose);
    if (this.seen === 0 || !(dt > 0)) {
      if (this.seen === 0)
        for (let c = 0; c < 3; c += 1) shown[o + c] = told[o + c] = place[c] as number;
      else if (isLeft(off, v)) {
        this.isBusy = true;
        this.putHips(pose, 1);
      }
      return;
    }
    let by = 0;
    for (let c = 0; c < 3; c += 1) {
      step[c] = (place[c] as number) - (told[o + c] as number);
      if (fresh[k] === 1) runs[v + c] = ((went[v + c] as number) - (step[c] as number)) / dt;
      else by += ((step[c] as number) - (steps[v + c] as number) * share) ** 2;
      steps[v + c] = step[c] as number;
      told[o + c] = place[c] as number;
    }
    fresh[k] = 0;
    fall(off, runs, v, dt, e);
    /* A leg that is nearly straight has its knee a hand's breadth ahead for a finger's of the hips, so they are allowed less of what is sudden than a limb is. */
    const leaps =
      this.seen > 1 && Math.sqrt(by) > (LEAPS.hips * wide * (1 + this.allows)) / (2 * this.allows);
    if (leaps) {
      fresh[k] = 1;
      if (!isBegun) {
        this.caught += 1;
        this.who = -1;
      }
      for (let c = 0; c < 3; c += 1) {
        off[v + c] =
          (shown[o + c] as number) + (went[v + c] as number) * share - (place[c] as number);
        runs[v + c] = 0;
      }
    }
    for (let c = 0; c < 3; c += 1) {
      const now = (place[c] as number) + (off[v + c] as number);
      went[v + c] = now - (shown[o + c] as number);
      shown[o + c] = now;
    }
    if (!isLeft(off, v)) return;
    this.isBusy = true;
    this.putHips(pose, 1);
  }

  /** Where the hips are told to be in the world, into `place`; and by how many of the pose's own a metre there is. */
  private placeHips({ translation }: Pose): void {
    const { model, hips } = this;
    const x = translation[hips * 3] as number;
    const y = translation[hips * 3 + 1] as number;
    const z = translation[hips * 3 + 2] as number;
    for (let c = 0; c < 3; c += 1) {
      place[c] =
        (model[c] as number) * x +
        (model[4 + c] as number) * y +
        (model[8 + c] as number) * z +
        (model[12 + c] as number);
      was[c] = translation[hips * 3 + c] as number;
    }
  }
  /** The hips so much of the way back to where they were seen, from where they are told: turned back from the world into the body. */
  private putHips({ translation }: Pose, share: number): void {
    const { model, hips, off } = this;
    const v = this.joints.length * 3;
    const size2 =
      (model[0] as number) ** 2 + (model[1] as number) ** 2 + (model[2] as number) ** 2 || 1;
    for (let c = 0; c < 3; c += 1)
      translation[hips * 3 + c] =
        (was[c] as number) +
        (share *
          ((model[c * 4] as number) * (off[v] as number) +
            (model[c * 4 + 1] as number) * (off[v + 1] as number) +
            (model[c * 4 + 2] as number) * (off[v + 2] as number))) /
          size2;
  }

  /** Where the end of a limb is told to be. */
  private readEnd({ tip, at, turn }: Limb): void {
    const { world } = this.skeleton;
    for (let i = 0; i < 16; i += 1) placed[i] = world[tip * 16 + i] as number;
    for (let c = 0; c < 3; c += 1) at[c] = placed[12 + c] as number;
    placedTurn(turn, placed);
  }

  /** Have the hips wait no longer than a leg that stands can reach: as much of the way back as is left within that. */
  private reachable(pose: Pose): void {
    const { off, limbs, skeleton } = this;
    const v = this.joints.length * 3;
    if (!isLeft(off, v) || !limbs.some(({ isLeg, held }) => isLeg && held > 0)) return;
    let [low, high] = [0, 1];
    const put = (share: number): void => {
      this.putHips(pose, share);
      skeleton.applyPose(pose);
    };
    const reaches = (): boolean => {
      const { world } = skeleton;
      for (const { isLeg, held, root, mid: bend, tip, at } of limbs) {
        if (!isLeg || !(held > 0)) continue;
        const long = between(world, root, bend) + between(world, bend, tip);
        const far = sizeOf(
          (world[root * 16 + 12] as number) - (at[0] as number),
          (world[root * 16 + 13] as number) - (at[1] as number),
          (world[root * 16 + 14] as number) - (at[2] as number),
        );
        if (far > long * STRETCH + (1 - held) * long) return false;
      }
      return true;
    };
    put(1);
    if (reaches()) return;
    for (let k = 0; k < 7; k += 1) {
      const half = (low + high) / 2;
      put(half);
      if (reaches()) low = half;
      else high = half;
    }
    put(low);
    for (let c = 0; c < 3; c += 1) {
      off[v + c] = (off[v + c] as number) * low;
      this.shown[this.joints.length * 4 + c] =
        (this.told[this.joints.length * 4 + c] as number) + (off[v + c] as number);
    }
  }

  /** The end of a limb where it was told to be, and turned so. */
  private putBack(pose: Pose, one: Limb): void {
    const { skeleton } = this;
    readTwoBone(skeleton, one.root, one.mid, one.tip, mid, pole);
    quat.copy(HOW.tipTurn, one.turn);
    HOW.weight = smooth(one.held);
    if (this.limits !== undefined) HOW.limits = this.limits;
    solveTwoBone(skeleton, pose, one.root, one.mid, one.tip, one.at, pole, HOW);
    skeleton.applyPose(pose, one.root);
  }
}

const limbOf = (bit: number, isLeg: boolean, root: number, mid: number, tip: number): Limb => ({
  bit,
  isLeg,
  root,
  mid,
  tip,
  at: new Float64Array(3),
  turn: quat.create(),
  held: 0,
});
const isLeft = (off: Float64Array, v: number): boolean =>
  Math.abs(off[v] as number) > NOTHING ||
  Math.abs(off[v + 1] as number) > NOTHING ||
  Math.abs(off[v + 2] as number) > NOTHING;
const between = (world: ArrayLike<number>, a: number, b: number): number =>
  sizeOf(
    (world[a * 16 + 12] as number) - (world[b * 16 + 12] as number),
    (world[a * 16 + 13] as number) - (world[b * 16 + 13] as number),
    (world[a * 16 + 14] as number) - (world[b * 16 + 14] as number),
  );
const toward = (from: number, to: number, by: number): number =>
  from < to ? Math.min(to, from + by) : Math.max(to, from - by);

/** What is left of a way, `dt` later: a spring without a swing. Nothing where there is hardly any. */
function fall(off: Float64Array, runs: Float64Array, v: number, dt: number, e: number): void {
  let is = 0;
  for (let c = 0; c < 3; c += 1) {
    const x = off[v + c] as number;
    const j = (runs[v + c] as number) + HASTE * x;
    off[v + c] = (x + j * dt) * e;
    runs[v + c] = ((runs[v + c] as number) - HASTE * j * dt) * e;
    is += Math.abs(off[v + c] as number) + 0.05 * Math.abs(runs[v + c] as number);
  }
  if (is > NOTHING * 3) return;
  for (let c = 0; c < 3; c += 1) off[v + c] = runs[v + c] = 0;
}

/** What takes one turn to another, as a line and how far about it, told outside of both. */
function turnFrom(
  a: ArrayLike<number>,
  i: number,
  b: ArrayLike<number>,
  k: number,
  out: Float64Array,
): void {
  const ax = -(a[i] as number);
  const ay = -(a[i + 1] as number);
  const az = -(a[i + 2] as number);
  const aw = a[i + 3] as number;
  const bx = b[k] as number;
  const by = b[k + 1] as number;
  const bz = b[k + 2] as number;
  const bw = b[k + 3] as number;
  let x = bw * ax + bx * aw + by * az - bz * ay;
  let y = bw * ay - bx * az + by * aw + bz * ax;
  let z = bw * az + bx * ay - by * ax + bz * aw;
  const w = bw * aw - bx * ax - by * ay - bz * az;
  if (w < 0) [x, y, z] = [-x, -y, -z];
  const s = Math.sqrt(x * x + y * y + z * z);
  const m = s < 1e-9 ? 2 : (2 * Math.atan2(s, Math.abs(w))) / s;
  out[0] = x * m;
  out[1] = y * m;
  out[2] = z * m;
}
/** A turn turned on by a line and so much of how far about it. */
function turnOn(
  v: Float64Array,
  at: number,
  share: number,
  q: ArrayLike<number>,
  i: number,
  out: Float64Array,
  o: number,
): void {
  const x = (v[at] as number) * share;
  const y = (v[at + 1] as number) * share;
  const z = (v[at + 2] as number) * share;
  const a = Math.sqrt(x * x + y * y + z * z);
  const m = a < 1e-9 ? 0.5 : Math.sin(a / 2) / a;
  const ax = x * m;
  const ay = y * m;
  const az = z * m;
  const aw = Math.cos(a / 2);
  const bx = q[i] as number;
  const by = q[i + 1] as number;
  const bz = q[i + 2] as number;
  const bw = q[i + 3] as number;
  out[o] = aw * bx + ax * bw + ay * bz - az * by;
  out[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
