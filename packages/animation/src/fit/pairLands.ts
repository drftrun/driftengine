/**
 * A blow of one of the two that lands on the other at one moment. One responsibility: where it landed as the two were recorded, and that it does so on these two.
 *
 * **Nobody but whoever recorded it knows that a fist has to arrive.** Out of each other by the cheapest way, a fist that hit a chest was half a metre from it, and whoever took it bent double for nothing. So where it was on
 * them is remembered, told in the bones of both; it counts as a hold does while a way out is chosen; and at the end an arm or a leg goes the rest of the way itself, by the same way it came.
 *
 * What it gives up is that a hip or a shoulder that lands is brought there by all of whoever it is of, and by nothing else. What would make it wrong is a blow that missed as it was recorded: there is no place on them then,
 * and it is left as it is.
 */
import { solveTwoBone } from '../ik.ts';
import { jointOf } from '../alive/standing.ts';
import type { JointRef, PersonJoints } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import type { Holding } from './pairWays.ts';

/** One blow of `lands` in `fitPair`: whose it is, what with, and when. */
export interface PairLand {
  /** Whose blow: 0 is the first of the two. */
  readonly by: 0 | 1;
  /** With what: a hand, a forearm, a foot, a shin, or any other joint. */
  readonly joint: JointRef;
  /** When, in seconds of the clip. */
  readonly at: number;
  /** One that missed as it was recorded lands all the same, on the nearest of them, where that is no farther than this, in metres: 0.15 for a recording of somebody larger. Left as it is unless said. */
  readonly reach?: number;
}
/** One of the two as they are posed now. */
export interface Landing {
  readonly skeleton: Skeleton;
  readonly touch: BodyTouch;
  readonly person: PersonJoints;
  readonly rest: Pose;
  readonly pose: Pose;
  readonly at: Float32Array;
}
type V = [number, number, number];

/** How deep flesh gives, in metres. */
const GIVES = 0.02;
/** So long to either side of its moment it counts, and an arm is brought there and let go of over so long, in seconds. */
const COUNTS = 4 / 60;
const COMES = 0.16;
/** It is looked for where it is nearest within so long of when it is said to be, in seconds. */
const ABOUT = 2 / 60;
/** And one that missed is looked for by so much more at a time, in metres. */
const NEARER = 0.02;
/** Straighter than this no arm is counted on to go. */
const STRAIGHT = 0.98;

export class LandsOn implements Holding {
  readonly by: 0 | 1;
  readonly isExact = true;
  /** How far whoever reaches goes by themselves, in metres: none for what is no limb. */
  arm = 0;
  /** How far it was from where it landed at its moment, in metres; NaN for one that did not land as it was recorded. */
  off = Number.NaN;
  private readonly joint: number;
  private readonly chain: readonly [root: number, mid: number, tip: number] | null;
  private readonly isTip: boolean;
  /** The place on the limb and the one on the other, each in the space of its own joint, and which way is out of the other there. */
  private mine: V | null = null;
  private theirs: V = [0, 0, 0];
  private out: V = [0, 0, 0];
  private on = 0;
  private when = 0;
  private since = COMES;
  private until = COMES;
  private by3: V = [0, 0, 0];

  constructor(
    readonly land: PairLand,
    private readonly both: readonly [Landing, Landing],
  ) {
    this.by = land.by;
    const { skeleton, person } = both[land.by];
    const { joints } = skeleton;
    this.joint = jointOf(joints, land.joint);
    const chains = [person.left, person.right].flatMap(
      ({ upperArm, forearm, hand, thigh, shin, foot }) => [
        [upperArm, forearm, hand],
        [thigh, shin, foot],
      ],
    );
    const own = chains
      .map((refs) => refs.map((ref) => jointOf(joints, ref)) as [number, number, number])
      .find(([, mid, tip]) => this.joint === mid || this.isBelow(this.joint, tip));
    this.chain = own ?? null;
    this.isTip = own !== undefined && this.joint !== own[1];
  }

  private isBelow(joint: number, tip: number): boolean {
    const { joints } = this.both[this.by].skeleton;
    for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) if (j === tip) return true;
    return false;
  }
  /** Whether it is with that arm, and that arm is on its way there or back in that second. */
  isWith(by: 0 | 1, hand: 'left' | 'right', now: number): boolean {
    const { skeleton, person } = this.own;
    if (by !== this.by || this.chain?.[0] !== jointOf(skeleton.joints, person[hand].upperArm))
      return false;
    return Math.abs(now - this.land.at) < COMES + COUNTS;
  }
  private get other(): Landing {
    return this.both[this.by === 0 ? 1 : 0];
  }
  private get own(): Landing {
    return this.both[this.by];
  }

  /** Where it lands, by the two as they were recorded: `pose` has both stand as they do in a picture. */
  finds(pose: (picture: number) => void, count: number, rate: number): void {
    const about = Math.round(ABOUT * rate);
    const middle = Math.round(this.land.at * rate);
    const [from, to] = [Math.max(0, middle - about), Math.min(count - 1, middle + about)];
    const { reach = 0 } = this.land;
    /* As they were recorded, and then as if the other one were so much nearer, until it is on them. */
    for (let nearer = 0; this.mine === null && nearer <= reach + 1e-6; nearer += NEARER) {
      let least = Infinity;
      for (let f = from; f <= to; f += 1) {
        pose(f);
        least = this.meets(nearer, f / rate, least);
      }
    }
  }

  /** Whether it is nearer to them in this picture than `least`, with them moved so far toward it: remembered where it is, and how near answered. */
  private meets(nearer: number, now: number, least: number): number {
    const { touch, at } = this.own;
    const model = Float32Array.from(this.other.at);
    const moved: V = [0, 0, 0];
    if (nearer > 0) {
      const limb = placed(this.own, this.joint);
      const near = placed(this.other, nearestJoint(this.other, limb));
      const way = limb.map((x, c) => x - near[c]!) as V;
      const long = Math.hypot(...way) || 1;
      way.forEach((x, c) => {
        moved[c] = (x / long) * nearer;
        model[12 + c]! += moved[c]!;
      });
    }
    const met = touch.meets(this.joint, { touch: this.other.touch, model, mine: at });
    if (met === null || met.far >= least) return least;
    const place = inRoom(at, met.place);
    const way = turned(at, met.out);
    /* On their skin, straight out of them from there, where that is without having been moved. */
    const skin = place.map((x, c) => x - way[c]! * met.far - moved[c]!) as V;
    this.mine = local(this.own, this.joint, place);
    this.on = nearestJoint(this.other, skin);
    this.theirs = local(this.other, this.on, skin);
    this.out = localWay(this.other, this.on, way);
    this.when = now;
    this.arm = this.reaches(place);
    return met.far;
  }

  /** How far from its root that place of the limb gets. */
  private reaches(place: V): number {
    if (this.chain === null) return 0;
    const [root, mid, tip] = this.chain;
    const { translation } = this.own.rest;
    const long = (j: number): number => Math.hypot(...translation.subarray(j * 3, j * 3 + 3));
    const from = placed(this.own, root);
    if (!this.isTip) return Math.hypot(...place.map((x, c) => x - from[c]!));
    const wrist = placed(this.own, tip);
    return (long(mid) + long(tip)) * STRAIGHT + Math.hypot(...place.map((x, c) => x - wrist[c]!));
  }

  /** From where the limb begins, or from the place itself for what is none, to where it lands: null while it is not about to. */
  toward = (now: number): readonly [number, number, number] | null => {
    if (this.mine === null || Math.abs(now - this.when) > COUNTS + 1e-6) return null;
    const to = this.goal();
    const from =
      this.chain === null
        ? global(this.own, this.joint, this.mine)
        : placed(this.own, this.chain[0]);
    return to.map((x, c) => x - from[c]!) as V;
  };

  /** A little under their skin, in the room. */
  private goal(): V {
    const skin = global(this.other, this.on, this.theirs);
    const way = globalWay(this.other, this.on, this.out);
    return skin.map((x, c) => x - way[c]! * GIVES) as V;
  }

  /** How far the limb has to go for it at its moment, both posed for that. */
  aims(pose: (picture: number) => void, rate: number): void {
    if (this.mine === null) return;
    pose(Math.round(this.when * rate));
    const place = global(this.own, this.joint, this.mine);
    this.by3 = this.goal().map((x, c) => x - place[c]!) as V;
  }

  /** No longer than to the blow before it and the one after of the same limb: over each other both went twice as far. */
  makesWay(others: readonly LandsOn[]): void {
    for (const { chain, when, mine } of others) {
      if (mine === null || this.chain === null || chain?.[0] !== this.chain[0]) continue;
      if (when < this.when) this.since = Math.min(this.since, this.when - when);
      if (when > this.when) this.until = Math.min(this.until, when - this.when);
    }
  }

  /** The limb by as much of that as there is of it at `now`. Whether anything was moved. */
  lands(now: number): boolean {
    const t = 1 - Math.abs(now - this.when) / (now < this.when ? this.since : this.until);
    if (this.mine === null || this.chain === null || t <= 0) return false;
    const share = t * t * (3 - 2 * t);
    const { skeleton, pose, at } = this.own;
    const by = turnedBack(at, this.by3).map((x) => x * share) as V;
    if (Math.hypot(...by) < 1e-5) return false;
    const [root, mid, tip] = this.chain;
    const w = skeleton.world;
    const place = (j: number): V => [w[j * 16 + 12]!, w[j * 16 + 13]!, w[j * 16 + 14]!];
    skeleton.applyPose(pose);
    const pole = place(mid);
    if (this.isTip) {
      const [a, b] = [place(root), place(tip)];
      /* An elbow that is on the line says nothing of where it goes: a little farther out the way it is. */
      const line = b.map((x, c) => x - a[c]!);
      const l = Math.hypot(...line) || 1;
      const on = line.reduce((sum, x, c) => sum + (x / l) * (pole[c]! - a[c]!), 0);
      const aside = pole.map((x, c) => x - a[c]! - (line[c]! / l) * on);
      const out = pole.map((x, c) => x + aside[c]! * 2) as V;
      solveTwoBone(skeleton, pose, root, mid, tip, b.map((x, c) => x + by[c]!) as V, out, {
        isPosed: true,
      });
    } else swung(skeleton, pose, root, place(root), global3(skeleton, this.joint, this.mine), by);
    skeleton.applyPose(pose);
    return true;
  }

  /** What is left of the way at its moment, in metres. */
  told(now: number, rate: number): void {
    if (this.mine === null || Math.abs(now - this.when) > 0.5 / rate) return;
    const place = global(this.own, this.joint, this.mine);
    const skin = global(this.other, this.on, this.theirs);
    this.off = Math.max(0, Math.hypot(...skin.map((x, c) => x - place[c]!)) - GIVES);
  }
}

/** One bone turned about where it begins so that a place on it goes by so much. */
function swung(skeleton: Skeleton, pose: Pose, joint: number, from: V, place: V, by: V): void {
  const a = place.map((x, c) => x - from[c]!) as V;
  const b = a.map((x, c) => x + by[c]!) as V;
  const [la, lb] = [Math.hypot(...a) || 1, Math.hypot(...b) || 1];
  const [ax, ay, az] = a.map((x) => x / la) as V;
  const [bx, by2, bz] = b.map((x) => x / lb) as V;
  /* The short way from the one to the other, in the model, and before what the joint above has done. */
  const q = [
    ay * bz - az * by2,
    az * bx - ax * bz,
    ax * by2 - ay * bx,
    1 + ax * bx + ay * by2 + az * bz,
  ];
  const l = Math.hypot(...q) || 1;
  const [x, y, z, w] = q.map((c) => c / l) as [number, number, number, number];
  const parent = skeleton.joints[joint]?.parent ?? -1;
  const m = skeleton.world;
  const o = parent * 16;
  const axis: V =
    parent < 0
      ? [x, y, z]
      : ([0, 1, 2].map(
          (c) => m[o + c * 4]! * x + m[o + c * 4 + 1]! * y + m[o + c * 4 + 2]! * z,
        ) as V);
  const r = pose.rotation;
  const [px, py, pz, pw] = [r[joint * 4]!, r[joint * 4 + 1]!, r[joint * 4 + 2]!, r[joint * 4 + 3]!];
  const [ux, uy, uz] = axis;
  r[joint * 4] = w * px + ux * pw + uy * pz - uz * py;
  r[joint * 4 + 1] = w * py - ux * pz + uy * pw + uz * px;
  r[joint * 4 + 2] = w * pz + ux * py - uy * px + uz * pw;
  r[joint * 4 + 3] = w * pw - ux * px - uy * py - uz * pz;
}

const times = (m: ArrayLike<number>, o: number, v: ArrayLike<number>, w: 0 | 1): V =>
  [0, 1, 2].map(
    (c) => m[o + c]! * v[0]! + m[o + 4 + c]! * v[1]! + m[o + 8 + c]! * v[2]! + m[o + 12 + c]! * w,
  ) as V;
const back = (m: ArrayLike<number>, o: number, v: ArrayLike<number>, w: 0 | 1): V => {
  const d = [0, 1, 2].map((c) => v[c]! - m[o + 12 + c]! * w);
  return [0, 1, 2].map(
    (c) => m[o + c * 4]! * d[0]! + m[o + c * 4 + 1]! * d[1]! + m[o + c * 4 + 2]! * d[2]!,
  ) as V;
};
const inRoom = (at: Float32Array, v: ArrayLike<number>): V => times(at, 0, v, 1);
const turned = (at: Float32Array, v: ArrayLike<number>): V => times(at, 0, v, 0);
const turnedBack = (at: Float32Array, v: ArrayLike<number>): V => back(at, 0, v, 0);
const local = ({ skeleton, at }: Landing, j: number, v: V): V =>
  back(skeleton.world, j * 16, back(at, 0, v, 1), 1);
const localWay = ({ skeleton, at }: Landing, j: number, v: V): V =>
  back(skeleton.world, j * 16, back(at, 0, v, 0), 0);
const global3 = (skeleton: Skeleton, j: number, v: V): V => times(skeleton.world, j * 16, v, 1);
const global = ({ skeleton, at }: Landing, j: number, v: V): V =>
  inRoom(at, global3(skeleton, j, v));
const globalWay = ({ skeleton, at }: Landing, j: number, v: V): V =>
  turned(at, times(skeleton.world, j * 16, v, 0));
const placed = (who: Landing, j: number): V => global(who, j, [0, 0, 0]);

/** Whose bone a place on somebody is by: the joint that is nearest to it, of those that have skin. */
function nearestJoint(who: Landing, place: V): number {
  let [best, least] = [0, Infinity];
  for (const j of who.touch.solid.joints) {
    const far = Math.hypot(...placed(who, j).map((x, c) => x - place[c]!));
    if (far < least) [best, least] = [j, far];
  }
  return best;
}
