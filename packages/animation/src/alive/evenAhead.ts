/**
 * A movement that is known in full when it begins, evened by looking both ways in time: a climb onto a ledge, a reach for a handle, a step over a log.
 *
 * Whatever evens a limb as it goes looks back, and what looks back comes late: a hand is behind its ledge, a foot behind its step. But a movement that is worked out, and not steered, is known to its end in the picture it begins in. So it is posed once at every seventieth of a second of it, each turn is taken as the middle of
 * those before and after it, as many on each side, and what comes out is early by nothing and late by nothing. A knee whose foot passes close to its own hip jerks by a third of what it did.
 *
 * **What stands is where it was told to stand.** A leg that is evened has its foot a finger off, so a foot on the ground is put back to where it was, with the evened knee showing the way it bends. And the ends are as they were told, for the movements before and after: there is less to look at toward them, and at them nothing.
 *
 * What it gives up is its beginning: some seventy poses are worked out in one picture, a third of a millisecond where a pose is a mix of clips. It also draws feet that pass each other closer together, and a knee that snaps because its leg is pulled straight off the ground snaps as it did. What would make it wrong is a movement that is steered on its way, whose end is not where it was going.
 */
import type { Joint } from '@driftengine/drft';

import { readTwoBone, solveTwoBone } from '../ik.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { JointRef, PersonJoints } from './standing.ts';
import { jointOf, places, standIn, trunkOf, turns } from './standing.ts';

/** A foot that stands from one second of the movement to another. */
export interface StandsFrom {
  readonly foot: 'left' | 'right';
  readonly from: number;
  readonly to: number;
}
/** What is evened, and how far each way it looks. */
export interface EvenOptions {
  /** How far each way it looks, in seconds: 0.075 where absent. */
  readonly wide?: number;
  /** For how long at each end it looks less far: 0.13 where absent. */
  readonly edge?: number;
  /** What is evened. Both legs and both arms where absent, to the foot and to the hand. */
  readonly joints?: readonly JointRef[];
}
const [WIDE, EDGE] = [0.075, 0.13];
/** How often a second it is posed. */
const RATE = 72;
/** How long before it stands, and after, a foot is on its way there, in seconds. Let go of sooner, a leg that was straight to its last moment snaps back to how it is evened. */
const PUTS = 0.15;

const smooth = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** One body's movements that are known when they begin. `begin` once, and `apply` in each picture of it. */
export class EvenAhead {
  private readonly hips: number;
  private readonly limbs: readonly number[];
  private readonly legs: Readonly<
    Record<'left' | 'right', readonly [thigh: number, shin: number, foot: number, toe: number]>
  >;
  /** Every evened joint's turn from the hips at every moment, as it was told and evened: four numbers each. */
  private told = new Float32Array(0);
  private even = new Float32Array(0);
  private count = 0;
  private seconds = 0;
  private stands: readonly StandsFrom[] = [];
  private readonly scratch: Pose;

  constructor(
    private readonly skeleton: Skeleton,
    person: PersonJoints,
    private readonly options: EvenOptions = {},
  ) {
    const { joints } = skeleton;
    this.hips = trunkOf(joints, person).hips;
    const own =
      options.joints ??
      [person.left, person.right].flatMap(({ thigh, shin, foot, toe, upperArm, forearm, hand }) => [
        thigh,
        shin,
        foot,
        toe,
        upperArm,
        forearm,
        hand,
      ]);
    /* From the hips outwards, so that what one hangs from is known before it is. */
    this.limbs = [...new Set(own.map((ref) => jointOf(joints, ref)))].sort((a, b) => a - b);
    const leg = ({
      thigh,
      shin,
      foot,
      toe,
    }: PersonJoints['left']): readonly [number, number, number, number] => [
      jointOf(joints, thigh),
      jointOf(joints, shin),
      jointOf(joints, foot),
      jointOf(joints, toe),
    ];
    this.legs = { left: leg(person.left), right: leg(person.right) };
    this.scratch = createPose(joints.length);
    if (joints.length > REL.length / 4) REL = new Float64Array(joints.length * 4);
  }

  /** Whether there is one. */
  get isKnown(): boolean {
    return this.count > 0;
  }
  /** It is over, or was broken off. */
  forget(): void {
    this.count = 0;
  }

  /** A movement of so many seconds begins. `poseAt` has to write all of a pose, the same one whenever it is asked for a second; `stands` says when which foot is on something. */
  begin(
    seconds: number,
    poseAt: (seconds: number, out: Pose) => void,
    stands: readonly StandsFrom[] = [],
  ): void {
    if (!(seconds > 0)) throw new Error(`EvenAhead: a movement of ${seconds} seconds is none`);
    const { limbs, scratch, skeleton, hips } = this;
    const n = Math.max(2, Math.ceil(seconds * RATE));
    const row = limbs.length * 4;
    if (this.told.length < (n + 1) * row) {
      this.told = new Float32Array((n + 1) * row);
      this.even = new Float32Array((n + 1) * row);
    }
    const { told, even } = this;
    this.count = n;
    this.seconds = seconds;
    this.stands = stands;
    for (let k = 0; k <= n; k += 1) {
      poseAt((seconds * k) / n, scratch);
      standIn(skeleton.joints, scratch);
      limbs.forEach((j, i) => {
        fromHips(hips, j, Q);
        const o = k * row + i * 4;
        /* One turn is said by two sets of four numbers, and the middle of the two is none. */
        let dot = 0;
        if (k > 0) for (let c = 0; c < 4; c += 1) dot += Q[c]! * told[o - row + c]!;
        for (let c = 0; c < 4; c += 1) told[o + c] = dot < 0 ? -Q[c]! : Q[c]!;
      });
    }
    const step = seconds / n;
    const { wide: most = WIDE, edge = EDGE } = this.options;
    for (let k = 0; k <= n; k += 1) {
      const wide = most * smooth(Math.min(k, n - k) * (step / edge));
      /* As many before as after, or it is early at one end and late at the other. */
      const reach = Math.min(k, n - k, Math.ceil((wide * 2.4) / step));
      for (let i = 0; i < limbs.length; i += 1) {
        const o = k * row + i * 4;
        Q.fill(0);
        for (let d = -reach; d <= reach; d += 1) {
          const share = wide > 0 ? Math.exp(-0.5 * ((d * step) / wide) ** 2) : 1;
          for (let c = 0; c < 4; c += 1) Q[c]! += told[o + d * row + c]! * share;
        }
        const long = Math.hypot(Q[0]!, Q[1]!, Q[2]!, Q[3]!) || 1;
        for (let c = 0; c < 4; c += 1) even[o + c] = Q[c]! / long;
      }
    }
  }

  /** Even the pose of `seconds` after it began: the same one `poseAt` gives for then, which is changed where it is. */
  apply(pose: Pose, seconds: number): void {
    const { limbs, even, count, skeleton, hips } = this;
    if (count === 0) return;
    const { joints } = skeleton;
    standIn(joints, pose);
    for (const side of SIDES) this.stood(side, seconds);
    for (let j = 0; j < joints.length; j += 1) {
      fromHips(hips, j, Q);
      for (let c = 0; c < 4; c += 1) REL[j * 4 + c] = Q[c]!;
    }
    const row = limbs.length * 4;
    const at = Math.max(0, Math.min(1, seconds / this.seconds)) * count;
    const k = Math.min(count - 1, Math.floor(at));
    const f = at - k;
    for (let i = 0; i < limbs.length; i += 1) {
      const j = limbs[i]!;
      const o = k * row + i * 4;
      let long = 0;
      for (let c = 0; c < 4; c += 1) {
        const x = even[o + c]! * (1 - f) + even[o + row + c]! * f;
        REL[j * 4 + c] = x;
        long += x * x;
      }
      long = Math.sqrt(long) || 1;
      for (let c = 0; c < 4; c += 1) REL[j * 4 + c]! /= long;
      const { parent } = joints[j] as Joint;
      if (parent < 0) continue;
      undone(REL, parent * 4, REL, j * 4, Q);
      for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = Q[c]!;
    }
    for (const side of SIDES) this.put(side, pose);
  }

  /** How much of a foot stands now, where it is and how it is turned, as the pose was given. */
  private stood(side: 'left' | 'right', seconds: number): void {
    const stand = STANDS[side];
    stand.weight = 0;
    for (const { foot, from, to } of this.stands) {
      if (foot !== side) continue;
      const off = Math.max(from - seconds, seconds - to, 0);
      stand.weight = Math.max(stand.weight, 1 - smooth(off / PUTS));
    }
    if (stand.weight === 0) return;
    const [, , foot] = this.legs[side];
    for (let c = 0; c < 3; c += 1) stand.at[c] = places[foot * 3 + c]!;
    for (let c = 0; c < 4; c += 1) stand.turn[c] = turns[foot * 4 + c]!;
  }
  private put(side: 'left' | 'right', pose: Pose): void {
    const stand = STANDS[side];
    if (stand.weight === 0) return;
    const { skeleton } = this;
    const [thigh, shin, foot] = this.legs[side];
    skeleton.applyPose(pose);
    readTwoBone(skeleton, thigh, shin, foot, THERE, POLE);
    REACH.weight = stand.weight;
    REACH.tipTurn = stand.turn;
    solveTwoBone(skeleton, pose, thigh, shin, foot, stand.at, POLE, REACH);
  }
}

/** How a joint of the pose that was read last is turned as the hips have it. */
function fromHips(hips: number, j: number, out: Float64Array): void {
  undone(turns, hips * 4, turns, j * 4, out);
}
/** One turn with another undone before it. */
function undone(a: Float64Array, at: number, b: Float64Array, bt: number, out: Float64Array): void {
  const [ax, ay, az, aw] = [-a[at]!, -a[at + 1]!, -a[at + 2]!, a[at + 3]!];
  const [bx, by, bz, bw] = [b[bt]!, b[bt + 1]!, b[bt + 2]!, b[bt + 3]!];
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
}

const SIDES = ['left', 'right'] as const;
const standsAt = (): {
  weight: number;
  readonly at: Float64Array;
  readonly turn: Float64Array;
} => ({ weight: 0, at: new Float64Array(3), turn: new Float64Array(4) });
/* Module scope, claimed once. */
const STANDS = { left: standsAt(), right: standsAt() };
const REACH: { weight: number; tipTurn: ArrayLike<number> } = { weight: 1, tipTurn: [0, 0, 0, 1] };
const Q = new Float64Array(4);
const THERE = new Float64Array(3);
const POLE = new Float64Array(3);
let REL = new Float64Array(128 * 4);
