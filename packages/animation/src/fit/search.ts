/**
 * The search `fitClip` goes by: what a clip is in twenty pictures a second, what is wrong with each and what giving costs, and one step after another towards
 * less of both. At first a body is soft and gets out of its own way; it hardens as it goes, so that nothing is thrown.
 *
 * What a turn of each joint costs is how much it is seen: an upper arm that goes out by ten degrees is nobody's to notice, and a head that does is.
 */
import type { AnimationClip } from '@driftengine/drft';
import { mat4 } from 'gl-matrix';

import type { PersonJoints } from '../alive/standing.ts';
import {
  jointOf,
  places as stood,
  standIn,
  trunkOf,
  turns as stoodTurned,
} from '../alive/standing.ts';
import { sampleHeld } from '../clip.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { Contact } from './contact.ts';
import { Pushes, turnedBy } from './pushes.ts';
import { lineAt, lineBack, smoothLine } from './smoothLine.ts';
import type { SmoothLine } from './smoothLine.ts';

export interface Searching {
  readonly person: PersonJoints;
  readonly rest: Pose;
  readonly limits?: JointLimits;
  readonly keeps: readonly { readonly joint: number; readonly from: number; readonly to: number }[];
  readonly brush?: number;
  readonly gives?: 'arms' | 'all';
  readonly places: number;
}
/** What a radian of each costs, squared. */
const COSTS = {
  trunk: 3,
  neck: 5,
  head: 8,
  collar: 5,
  upperArm: 1,
  forearm: 1.2,
  hand: 3,
  thigh: 1.6,
  shin: 1.4,
  foot: 3,
} as const;
/** How many pictures a second it is looked for in. */
const LOOKS = 20;
/** What keeps a thing facing as it did, and what keeps it where it was. */
const FACES = { head: 5, chest: 2.5, hand: 3.2, foot: 4 } as const;
const STAYS = { foot: 900, swinging: 300, kept: 20000, keptTurn: 60 } as const;
/** What a radian past where a joint goes costs, squared, and one that an elbow or a knee gives any other way than it folds. */
const PAST = 16;
const HINGED = 8;
/** What the hips cost to move, along the ground and up, and what a change of the giving from one place to the next but one does. */
const HIPS = [60, 20, 60] as const;
const EVEN = 0.05;
/** A foot this near the lowest it comes to is on the ground, in metres. */
const LOW = 0.05;
/** How fast it goes, in radians a step, at first and at last. */
const QUICK = 0.022;
const SLOW = 0.0003;

/** One picture of what was recorded. */
interface Picture {
  readonly pose: Pose;
  readonly at: Float64Array;
  readonly turned: Float64Array;
  /** Which arms are crossed, and how much of a rest each hand has and on what. */
  readonly free: readonly boolean[];
  readonly rests: readonly {
    readonly arm: number;
    readonly on: readonly number[];
    readonly much: number;
  }[];
  readonly resting: readonly number[];
  readonly down: readonly number[];
  readonly keeps: readonly number[];
  /** What takes a place in the model into what the hips hang from. */
  readonly into: mat4;
}

/**
 * How much of a rest is looked for at a moment: all of it while it lasts, and none a tenth of a second before and after. `BodyTouch` lets go slower, since it has the
 * hand of a running game to bring there; here the clip brings it, and a hand that is lifted is not held down.
 */
const COMES = 0.1;
function laidAt(from: number, to: number, seconds: number): number {
  const t = Math.max(0, Math.min(1, (seconds - from) / COMES + 1, (to - seconds) / COMES + 1));
  return t * t * (3 - 2 * t);
}

/** What a clip has at a moment, over how somebody was built. */
export function sampled(clip: AnimationClip, seconds: number, rest: Pose): Pose {
  const pose = createPose(rest.translation.length / 3);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  pose.scale.set(rest.scale);
  sampleHeld(clip, seconds, pose);
  return pose;
}

export class Search {
  /** Every joint that gives, how its giving is told, and the hips, which move. */
  readonly gives: readonly number[];
  readonly hips: number;
  readonly isRound: boolean;
  readonly stretches: number;
  readonly turnsAt: Float64Array;
  readonly movesAt: Float64Array;
  private readonly skeleton: Skeleton;
  private readonly contact: Contact;
  private readonly pushes: Pushes;
  private readonly pictures: readonly Picture[];
  private readonly brushed: Float32Array;
  private readonly line: SmoothLine;
  private readonly costs: readonly number[];
  private readonly lines: readonly (readonly number[] | null)[];
  private readonly faces: readonly (readonly [joint: number, much: number, arm: number])[];
  private readonly feet: readonly number[];
  private readonly limits: JointLimits | undefined;
  private readonly pose: Pose;
  private readonly by: Float64Array;
  private readonly move = new Float64Array(3);
  private readonly wanted: Float64Array;
  private readonly wantedMove = new Float64Array(3);
  private readonly slope: Descent;
  private readonly slopeMove: Descent;

  constructor(
    clip: AnimationClip,
    touch: BodyTouch,
    { person, rest, limits, keeps, brush = 0.035, gives = 'arms', places }: Searching,
  ) {
    const { skeleton } = touch;
    const { joints } = skeleton;
    this.skeleton = skeleton;
    this.limits = limits;
    this.contact = new Contact(skeleton, touch, person);
    this.pushes = new Pushes(joints);
    this.pose = createPose(joints.length);
    const at = (ref: string | number): number => jointOf(joints, ref);
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    const costs = new Map<number, number>();
    this.isAll = gives === 'all';
    if (this.isAll) {
      for (const joint of trunk) costs.set(joint, COSTS.trunk);
      costs.set(at(person.neck), COSTS.neck).set(at(person.head), COSTS.head);
    }
    for (const side of [person.left, person.right]) {
      const above = joints[at(side.upperArm)]?.parent ?? -1;
      if (above >= 0 && !trunk.includes(above) && above !== hips) costs.set(above, COSTS.collar);
      for (const part of ['upperArm', 'forearm', 'hand'] as const)
        costs.set(at(side[part]), COSTS[part]);
      if (this.isAll)
        for (const part of ['thigh', 'shin', 'foot'] as const)
          costs.set(at(side[part]), COSTS[part]);
    }
    this.gives = [...costs.keys()].sort((a, b) => a - b);
    this.costs = this.gives.map((joint) => costs.get(joint) ?? 1);
    const hands = [at(person.left.hand), at(person.right.hand)];
    this.feet = [at(person.left.foot), at(person.right.foot)];
    const chest = trunk[trunk.length - 1] ?? hips;
    this.faces = [
      [at(person.head), FACES.head, -1],
      [chest, FACES.chest, -1],
      ...hands.map((hand, k) => [hand, FACES.hand, k] as const),
      ...this.feet.map((foot) => [foot, FACES.foot, -1] as const),
    ];

    const count = Math.max(2, Math.ceil(clip.durationSec * LOOKS) + 1);
    const secondsOf = (f: number): number => (f / (count - 1)) * clip.durationSec;
    const names = touch.names;
    const arms = hands.map((hand) => names.find((name) => touch.jointsOf(name)[2] === hand));
    const poses = Array.from({ length: count }, (_, f) => sampled(clip, secondsOf(f), rest));
    const read = poses.map((pose) => {
      standIn(joints, pose);
      return {
        at: stood.slice(0, joints.length * 3),
        turned: stoodTurned.slice(0, joints.length * 4),
      };
    });
    const lowest = this.feet.map((foot) => {
      const all = read.map((one) => one.at[foot * 3 + 1] as number).sort((a, b) => a - b);
      return all[Math.floor(all.length / 20)] as number;
    });
    this.brushed = new Float32Array(count * Math.max(1, this.contact.brushing));
    const above = joints[hips]?.parent ?? -1;
    this.pictures = poses.map((pose, f) => {
      const seconds = secondsOf(f);
      skeleton.applyPose(pose);
      this.contact.follow();
      this.contact.brushed(this.brushed, f * this.contact.brushing, brush);
      const free = arms.map((name) => name !== undefined && touch.areCrossed(clip, name, seconds));
      const rests = (clip.rests ?? []).flatMap(({ joint, on, from, to }) => {
        const arm = hands.indexOf(joint);
        const much = laidAt(from, to, seconds);
        return arm >= 0 && much > 0 && free[arm] !== true ? [{ arm, on, much }] : [];
      });
      const into = mat4.create();
      if (above >= 0) {
        for (let i = 0; i < 16; i += 1) into[i] = skeleton.world[above * 16 + i] as number;
        mat4.invert(into, into);
      }
      const one = read[f] as (typeof read)[number];
      return {
        pose,
        ...one,
        free,
        rests,
        resting: hands.map((_, arm) =>
          rests.reduce((m, r) => (r.arm === arm ? Math.max(m, r.much) : m), 0),
        ),
        down: this.feet.map((foot, k) =>
          (one.at[foot * 3 + 1] as number) - (lowest[k] as number) < LOW ? 1 : 0,
        ),
        keeps: keeps.map(({ from, to }) => (seconds >= from && seconds <= to ? 1 : 0)),
        into,
      };
    });
    this.keeps = keeps.map(({ joint }) => joint);
    this.isRound = goesRound(poses[0] as Pose, poses[count - 1] as Pose);
    this.stretches = Math.max(this.isRound ? 4 : 1, Math.round(clip.durationSec * places));
    this.line = smoothLine(
      Array.from({ length: count }, (_, f) => f / (count - 1)),
      this.stretches,
      this.isRound,
    );
    const wide = this.gives.length * 3;
    this.turnsAt = new Float64Array(this.line.count * wide);
    this.movesAt = new Float64Array(this.line.count * 3);
    this.by = new Float64Array(wide);
    this.wanted = new Float64Array(wide);
    this.slope = new Descent(this.turnsAt);
    this.slopeMove = new Descent(this.movesAt);
    const hinges = [person.left, person.right].flatMap((side) => [at(side.forearm), at(side.shin)]);
    this.lines = this.gives.map((joint) => (hinges.includes(joint) ? foldOf(poses, joint) : null));
  }
  private readonly keeps: readonly number[];
  /** Whether the hips may move and the back, the head and the legs may turn, or arms alone. */
  private readonly isAll: boolean;

  /** How deep the deepest is in anything past what it may be, as the search stands. */
  deepest(): number {
    let worst = 0;
    this.pictures.forEach((picture, f) => {
      this.stand(picture, f);
      const { contact, brushed } = this;
      worst = Math.max(worst, contact.ask(null, 1, brushed, f * contact.brushing, picture.free));
    });
    return worst;
  }

  /** How far any joint is past where it goes, in degrees. */
  furthest(): number {
    const { limits, gives, pictures } = this;
    if (limits === undefined) return 0;
    return Math.max(
      0,
      ...pictures.flatMap(({ pose }) =>
        gives
          .filter((joint) => limits.keeps(joint))
          .map((joint) => limits.pastOf(joint, pose.rotation, joint * 4)),
      ),
    );
  }

  /** One step, `share` of the way there. */
  step(share: number): void {
    const { slope, slopeMove, pictures, line, gives, costs, turnsAt, movesAt } = this;
    const firm = 0.15 + 3.6 * share ** 1.5;
    slope.begin();
    slopeMove.begin();
    const wide = gives.length * 3;
    pictures.forEach((picture, f) => {
      this.wants(picture, f, firm);
      lineBack(line, f, this.wanted, wide, slope.wanted);
      lineBack(line, f, this.wantedMove, 3, slopeMove.wanted);
    });
    /* As if of one picture, however many there are; and what it gives changes evenly. */
    const each = 1 / pictures.length;
    for (let i = 0; i < slope.wanted.length; i += 1)
      slope.wanted[i] = (slope.wanted[i] as number) * each;
    for (let i = 0; i < slopeMove.wanted.length; i += 1)
      slopeMove.wanted[i] = (slopeMove.wanted[i] as number) * each;
    evened(turnsAt, wide, this.isRound, slope.wanted, EVEN * each);
    evened(movesAt, 3, this.isRound, slopeMove.wanted, EVEN * each);
    const quick = SLOW + QUICK * (0.5 + 0.5 * Math.cos(Math.PI * share));
    slope.go(quick);
    if (this.isAll) slopeMove.go(quick * 0.5);
    void costs;
  }

  /** The hips of a pose moved by so much of the model. */
  moveHips(pose: Pose, move: Float64Array, into?: mat4): void {
    const { hips, skeleton } = this;
    const above = skeleton.joints[hips]?.parent ?? -1;
    let m = into;
    if (m === undefined && above >= 0) {
      skeleton.applyPose(pose);
      m = mat4.create();
      for (let i = 0; i < 16; i += 1) m[i] = skeleton.world[above * 16 + i] as number;
      mat4.invert(m, m);
    }
    const [x, y, z] = move as unknown as [number, number, number];
    for (let c = 0; c < 3; c += 1)
      pose.translation[hips * 3 + c] =
        (pose.translation[hips * 3 + c] as number) +
        (m === undefined
          ? (move[c] as number)
          : (m[c] as number) * x + (m[4 + c] as number) * y + (m[8 + c] as number) * z);
  }

  /** Have the skeleton and the body be as one picture is with what is given in it. */
  private stand({ pose: was, into }: Picture, f: number): void {
    const { pose, gives, by, move, line, turnsAt, movesAt, skeleton } = this;
    pose.translation.set(was.translation);
    pose.rotation.set(was.rotation);
    pose.scale.set(was.scale);
    lineAt(line, f, turnsAt, by.length, by);
    lineAt(line, f, movesAt, 3, move);
    for (let k = 0; k < gives.length; k += 1) {
      const o = (gives[k] as number) * 4;
      turnedBy(was.rotation, o, by, k * 3, pose.rotation, o);
    }
    this.moveHips(pose, move, into);
    skeleton.applyPose(pose);
    this.contact.follow();
  }

  /** What is wrong with one picture and what its giving costs, as what each joint is asked for by it. */
  private wants(picture: Picture, f: number, firm: number): void {
    this.stand(picture, f);
    const { pushes, contact, gives, costs, by, move, wanted, wantedMove, skeleton, limits, pose } =
      this;
    standIn(skeleton.joints, pose);
    pushes.clear();
    contact.ask(pushes, firm, this.brushed, f * contact.brushing, picture.free);
    for (const { arm, on, much } of picture.rests) contact.bring(pushes, arm, on, much);
    for (const [joint, much, arm] of this.faces)
      this.face(picture, joint, much * (arm < 0 ? 1 : 1 - 0.9 * (picture.resting[arm] as number)));
    this.feet.forEach((foot, k) =>
      this.stay(picture, foot, picture.down[k] === 1 ? STAYS.foot : STAYS.swinging),
    );
    this.keeps.forEach((joint, k) => {
      if (picture.keeps[k] !== 1) return;
      this.stay(picture, joint, STAYS.kept);
      this.face(picture, joint, STAYS.keptTurn);
    });
    pushes.gather();
    wanted.fill(0);
    pushes.moves(this.hips, wantedMove, 0);
    for (let c = 0; c < 3; c += 1)
      wantedMove[c] = (wantedMove[c] as number) + 2 * (HIPS[c] as number) * (move[c] as number);
    for (let k = 0; k < gives.length; k += 1) {
      const joint = gives[k] as number;
      const o = k * 3;
      pushes.turns(joint, by, o, wanted);
      const arm = this.armOf(joint);
      const cost =
        2 * (costs[k] as number) * (arm < 0 ? 1 : 1 - 0.93 * (picture.resting[arm] as number));
      for (let c = 0; c < 3; c += 1)
        wanted[o + c] = (wanted[o + c] as number) + cost * (by[o + c] as number);
      const line = this.lines[k] ?? null;
      if (line !== null) {
        const along = line.reduce((sum, x, c) => sum + x * (by[o + c] as number), 0);
        for (let c = 0; c < 3; c += 1)
          wanted[o + c] =
            (wanted[o + c] as number) +
            2 * HINGED * ((by[o + c] as number) - along * (line[c] as number));
      }
      if (limits?.keeps(joint) === true) past(limits, joint, pose.rotation, wanted, o);
    }
  }

  private armOf(joint: number): number {
    const { joints } = this.skeleton;
    for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) {
      if (j === (this.faces[2] as readonly number[])[0]) return 0;
      if (j === (this.faces[3] as readonly number[])[0]) return 1;
    }
    return this.arms.findIndex((arm) => arm.includes(joint));
  }
  private get arms(): readonly (readonly number[])[] {
    return (this.armsFound ??= [2, 3].map((k) => {
      const { joints } = this.skeleton;
      const hand = (this.faces[k] as readonly number[])[0] as number;
      const mid = joints[hand]?.parent ?? -1;
      return [joints[mid]?.parent ?? -1, mid, hand];
    }));
  }
  private armsFound: readonly (readonly number[])[] | null = null;

  /** Have a joint face the way it was recorded. */
  private face({ turned }: Picture, joint: number, much: number): void {
    const o = joint * 4;
    const ax = stoodTurned[o] as number;
    const ay = stoodTurned[o + 1] as number;
    const az = stoodTurned[o + 2] as number;
    const aw = stoodTurned[o + 3] as number;
    const bx = -(turned[o] as number);
    const by = -(turned[o + 1] as number);
    const bz = -(turned[o + 2] as number);
    const bw = turned[o + 3] as number;
    const w = 8 * much * (aw * bw - ax * bx - ay * by - az * bz);
    this.pushes.twist(
      joint,
      w * (aw * bx + ax * bw + ay * bz - az * by),
      w * (aw * by - ax * bz + ay * bw + az * bx),
      w * (aw * bz + ax * by - ay * bx + az * bw),
    );
  }

  /** Have a joint be where it was recorded. */
  private stay({ at }: Picture, joint: number, much: number): void {
    const o = joint * 3;
    const x = stood[o] as number;
    const y = stood[o + 1] as number;
    const z = stood[o + 2] as number;
    this.pushes.push(
      joint,
      x,
      y,
      z,
      2 * much * (x - (at[o] as number)),
      2 * much * (y - (at[o + 1] as number)),
      2 * much * (z - (at[o + 2] as number)),
    );
  }
}

const HELD = new Float64Array(4);
/** What a joint is past where it goes, asked of it and of nothing it hangs from. */
function past(
  limits: JointLimits,
  joint: number,
  rotation: Float32Array,
  wanted: Float64Array,
  at: number,
): void {
  const o = joint * 4;
  for (let c = 0; c < 4; c += 1) HELD[c] = rotation[o + c] as number;
  if (!(limits.hold(joint, HELD, 0, 'hard') > 0)) return;
  const [bx, by, bz, bw] = rotation.subarray(o, o + 4) as unknown as [
    number,
    number,
    number,
    number,
  ];
  const [ax, ay, az, aw] = [
    -(HELD[0] as number),
    -(HELD[1] as number),
    -(HELD[2] as number),
    HELD[3] as number,
  ];
  const x = aw * bx + ax * bw + ay * bz - az * by;
  const y = aw * by - ax * bz + ay * bw + az * bx;
  const z = aw * bz + ax * by - ay * bx + az * bw;
  const w = aw * bw - ax * bx - ay * by - az * bz;
  const s = Math.hypot(x, y, z);
  if (s < 1e-9) return;
  const much = (2 * PAST * 2 * Math.atan2(s, Math.abs(w)) * Math.sign(w || 1)) / s;
  wanted[at] = (wanted[at] as number) + much * x;
  wanted[at + 1] = (wanted[at + 1] as number) + much * y;
  wanted[at + 2] = (wanted[at + 2] as number) + much * z;
}

/** Whether the last picture of a clip is its first again: every joint turned as it was, wherever they have come to. */
function goesRound(a: Pose, b: Pose): boolean {
  for (let o = 0; o < a.rotation.length; o += 4) {
    let same = 0;
    for (let c = 0; c < 4; c += 1)
      same += (a.rotation[o + c] as number) * (b.rotation[o + c] as number);
    if (Math.abs(same) < 0.99999) return false;
  }
  return true;
}

/** The line a joint folds about in a clip, told in the joint: the one its own turns are most about. Null for one that is never bent. */
function foldOf(poses: readonly Pose[], joint: number): readonly number[] | null {
  const first = poses[0] as Pose;
  const o = joint * 4;
  const about: number[][] = [];
  for (const { rotation } of poses) {
    const q = [...rotation.subarray(o, o + 4)] as [number, number, number, number];
    const p = [...first.rotation.subarray(o, o + 4)] as [number, number, number, number];
    void p;
    const s = Math.sign(q[3]) || 1;
    about.push([q[0] * s, q[1] * s, q[2] * s]);
  }
  let line = about.reduce((a, b) => (Math.hypot(...a) > Math.hypot(...b) ? a : b), [0, 0, 0]);
  if (Math.hypot(...line) < 0.02) return null;
  for (let k = 0; k < 12; k += 1) {
    const next = [0, 0, 0];
    for (const v of about) {
      const by = v.reduce((sum, x, c) => sum + x * (line[c] as number), 0);
      v.forEach((x, c) => (next[c] = (next[c] as number) + by * x));
    }
    const long = Math.hypot(...next) || 1;
    line = next.map((x) => x / long);
  }
  return line;
}

/** What a line costs for how unevenly it goes from place to place, as what each place is asked for by it. */
function evened(
  places: Float64Array,
  wide: number,
  isRound: boolean,
  wanted: Float64Array,
  much: number,
): void {
  const count = places.length / wide;
  for (let k = isRound ? 0 : 1; k < (isRound ? count : count - 1); k += 1) {
    const [a, b, c] = [(k + count - 1) % count, k, (k + 1) % count].map((p) => p * wide) as [
      number,
      number,
      number,
    ];
    for (let i = 0; i < wide; i += 1) {
      const by =
        2 *
        much *
        ((places[a + i] as number) - 2 * (places[b + i] as number) + (places[c + i] as number));
      wanted[a + i] = (wanted[a + i] as number) + by;
      wanted[b + i] = (wanted[b + i] as number) - 2 * by;
      wanted[c + i] = (wanted[c + i] as number) + by;
    }
  }
}

/** Down a slope by steps that are as long for what is asked for a little as for what is asked for much. */
class Descent {
  readonly wanted: Float64Array;
  private readonly mean: Float64Array;
  private readonly spread: Float64Array;
  private steps = 0;

  constructor(private readonly places: Float64Array) {
    this.wanted = new Float64Array(places.length);
    this.mean = new Float64Array(places.length);
    this.spread = new Float64Array(places.length);
  }
  begin(): void {
    this.wanted.fill(0);
  }
  go(quick: number): void {
    const { places, wanted, mean, spread } = this;
    this.steps += 1;
    const a = 1 - 0.9 ** this.steps;
    const b = 1 - 0.999 ** this.steps;
    for (let i = 0; i < places.length; i += 1) {
      const g = wanted[i] as number;
      const m = (mean[i] = 0.9 * (mean[i] as number) + 0.1 * g);
      const s = (spread[i] = 0.999 * (spread[i] as number) + 0.001 * g * g);
      places[i] = (places[i] as number) - (quick * (m / a)) / (Math.sqrt(s / b) + 1e-8);
    }
  }
}
