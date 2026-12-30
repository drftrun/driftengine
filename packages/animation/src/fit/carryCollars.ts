/**
 * Collar bones that go with the arms. Of all that an arm is lifted a third is its shoulder's: past the first thirty degrees two of three are the arm's own, and one its shoulder blade's
 * and its collar bone's (Inman, Saunders and Abbott, 1944). A movement recorded with a few markers has none of it, nor has one from a skeleton without collar bones, and it is seen
 * at every sleeve: the arm goes up, and the shoulder stays behind as a bulge.
 *
 * **Arms point where they pointed**, and what hangs from them comes along, so a hand over a head is as much higher as its shoulder is. Where a hand has to stay, that is
 * for `fitClip` afterwards, whose `keeps` go by the clip from before this one: its `original`.
 *
 * It goes by the pose alone and by nothing before or after it. So two clips that meet in one pose still do, whether they are done together or a year apart, and one with
 * nothing to carry is given back. What that gives up is a shoulder that comes a moment after its arm, as a tired one does.
 *
 * What a movement has of it already is taken off, so one that knows of shoulders is not given twice as much; and of how far ahead they come it is given nothing at all, where its own collar bones are moved: that was added to clips that had it from whoever they were recorded of, seven to fourteen degrees of it. `PersonRetarget` carries them by itself where the other
 * skeleton had none. What would make it wrong is a skeleton with a shoulder blade of its own: here a collar bone stands for all of the shoulder.
 */
import type { AnimationClip, Joint } from '@driftengine/drft';

import type { JointRef, PersonJoints } from '../alive/standing.ts';
import {
  joinInto,
  jointOf,
  places,
  standIn,
  turnOfAxis,
  turns,
  withinInto,
} from '../alive/standing.ts';
import { cross, dot, inFrame, inModel, unit } from '../alive/threes.ts';
import type { Pose } from '../pose.ts';
import { sampled } from './search.ts';
import { momentsOf } from './spans.ts';

/** Whose collar bones `carryCollars` brings along, and how far. Angles in degrees. */
export interface CarriedCollars {
  readonly person: PersonJoints;
  /** How they were built, standing upright. Whatever a clip says nothing of is as it is here. */
  readonly rest: Pose;
  /** Which joints the collar bones are. Those that the upper arms hang from unless said. */
  readonly collars?: { readonly left: JointRef; readonly right: JointRef };
  /** How much of what an arm is lifted past `from` its collar bone goes up. A third unless said. */
  readonly share?: number;
  /** How far an arm is lifted by itself, from hanging straight down. 30 unless said. */
  readonly from?: number;
  /** How far up a collar bone goes at most. 26 unless said, which brings a shoulder up by the five to seven centimetres that are measured on people. */
  readonly most?: number;
  /** How far ahead a collar bone goes for an arm that reaches straight ahead. 17 unless said. */
  readonly ahead?: number;
  /** How many times a second it is told. 60 unless said. */
  readonly rate?: number;
}

const DEG = 180 / Math.PI;
/** Over how many degrees each begins and comes to its end, so that nothing sets off or stops at once. */
const BEGINS = 20;
const STOPS = 6;
/** Less than this is nothing, in degrees. */
const TOLD = 0.01;
/** A collar bone that is this far from how it was built was moved by the recording itself, in degrees. */
const KNOWS = 10;

/** `x` where it is more than nought and nought where it is less, with a bend `wide` long between the two. */
const past = (x: number, wide: number): number =>
  x <= 0 ? 0 : x < wide ? (x * x) / (2 * wide) : x - wide / 2;
/** `x` and never more than `most`, bent the same way. */
const upTo = (x: number, most: number): number => {
  const wide = Math.min(STOPS, most);
  return Math.min(most, x <= most - wide ? x : x - past(x - (most - wide), 2 * wide));
};

/** `clip` with the collar bones brought along by its arms, as anybody's are: of `joints`, and as far as `share` says. The clip itself where no arm asks for it. */
export function carryCollars(
  clip: AnimationClip,
  joints: readonly Joint[],
  {
    person,
    rest,
    collars,
    share = 1 / 3,
    from = 30,
    most = 26,
    ahead = 17,
    rate = 60,
  }: CarriedCollars,
): AnimationClip {
  standIn(joints, rest);
  const way = (a: number, b: number): Float64Array =>
    Float64Array.from(
      [0, 1, 2],
      (c) => (places[b * 3 + c] as number) - (places[a * 3 + c] as number),
    );
  const [left, right] = [person.left, person.right].map((side) =>
    jointOf(joints, side.upperArm),
  ) as [number, number];
  /* To their left, up, and the way they look, as they were built. */
  const aside = way(right, left);
  aside[1] = 0;
  unit(aside);
  const front = new Float64Array(3);
  cross(aside, Float64Array.of(0, 1, 0), front);
  const sides = [person.left, person.right].map((side, k) => {
    const arm = jointOf(joints, side.upperArm);
    const own = (k === 0 ? collars?.left : collars?.right) ?? joints[arm]?.parent ?? -1;
    const collar = jointOf(joints, own);
    const chest = joints[collar]?.parent ?? -1;
    if (chest < 0)
      throw new Error(
        `"${joints[collar]?.name}" hangs from nothing, and a collar bone from a chest`,
      );
    const s = k === 0 ? 1 : -1;
    const told = (v: ArrayLike<number>, by: number): Float64Array =>
      inFrame(chest, (v[0] as number) * by, (v[1] as number) * by, (v[2] as number) * by);
    const one = {
      arm,
      elbow: jointOf(joints, side.forearm),
      collar,
      chest,
      /* As the chest has them, to be told in the model again in every picture. */
      out: told(aside, s),
      up: told([0, 1, 0], 1),
      front: told(front, 1),
      lies: [0, 0] as readonly [number, number],
    };
    return { ...one, lies: liesOf(one) };
  });

  const { seconds, times } = momentsOf(clip.durationSec, rate);
  const values = sides.map(() => ({
    collar: new Float32Array(times.length * 4),
    arm: new Float32Array(times.length * 4),
    most: 0,
  }));
  seconds.forEach((at, f) => {
    const pose = sampled(clip, at, rest);
    standIn(joints, pose);
    sides.forEach((side, k) => {
      const { arm, elbow, collar, chest } = side;
      const one = values[k] as (typeof values)[number];
      const points = way(arm, elbow);
      unit(points);
      const [out, up, before] = [side.out, side.up, side.front].map((v) => {
        const now = new Float64Array(3);
        inModel(chest, v, now);
        return now;
      }) as [Float64Array, Float64Array, Float64Array];
      const lifted = Math.acos(Math.max(-1, Math.min(1, -dot(points, up)))) * DEG;
      const [high, fore] = liesOf(side);
      const is = { up: high - side.lies[0], ahead: fore - side.lies[1] };
      const rises = lacks(upTo(share * past(lifted - from, BEGINS), most), is.up);
      /* One that moved this collar bone knew how far ahead it was, and one that brought it up and not ahead saw it stay. */
      const knows = Math.min(1, Math.hypot(is.up, is.ahead) / KNOWS);
      const comes =
        lacks(ahead * Math.max(0, dot(points, before)) ** 2, is.ahead) * (1 - knows) ** 2;
      one.most = Math.max(one.most, rises, comes);
      /* Its outer end up, about the way they look, and to the front, about their own height. */
      const [a, b] = [new Float64Array(3), new Float64Array(3)];
      cross(out, up, a);
      cross(out, before, b);
      const by = a.map((x, c) => (x * rises + (b[c] as number) * comes) / DEG);
      const turn = new Float64Array(4);
      turnOfAxis(turn, 0, by[0] as number, by[1] as number, by[2] as number);
      const now = new Float64Array(4);
      joinInto(now, 0, turn, 0, turns, collar * 4);
      withinInto(one.collar, f * 4, turns, chest * 4, now, 0);
      /* What the arm hangs from has turned as well, and the arm has not. */
      joinInto(now, 0, turn, 0, turns, (joints[arm] as Joint).parent * 4);
      withinInto(one.arm, f * 4, now, 0, turns, arm * 4);
    });
  });
  const tracks = sides.flatMap(({ collar, arm }, k) => {
    const one = values[k] as (typeof values)[number];
    if (one.most < TOLD) return [];
    return [
      { joint: collar, path: 'rotation' as const, times, values: one.collar },
      { joint: arm, path: 'rotation' as const, times, values: one.arm },
    ];
  });
  if (tracks.length === 0) return clip;
  const isOld = clip.tracks.filter(
    ({ joint, path }) => path !== 'rotation' || !tracks.some((one) => one.joint === joint),
  );
  return { ...clip, tracks: [...isOld, ...tracks] };
}

/** How much of what is wanted is not there yet: all of it for a shoulder that hangs, since one that is drawn down is no less lifted for that. */
const lacks = (wanted: number, is: number): number => Math.max(0, wanted - Math.max(0, is));

/** How far up and how far ahead a collar bone points in the pose that was read last, as its chest has it, in degrees. */
function liesOf({
  arm,
  collar,
  chest,
  out,
  up,
  front,
}: {
  readonly arm: number;
  readonly collar: number;
  readonly chest: number;
  readonly out: Float64Array;
  readonly up: Float64Array;
  readonly front: Float64Array;
}): readonly [up: number, ahead: number] {
  const [x, y, z] = [0, 1, 2].map(
    (c) => (places[arm * 3 + c] as number) - (places[collar * 3 + c] as number),
  ) as [number, number, number];
  const v = inFrame(chest, x, y, z);
  const wide = dot(v, out);
  return [
    Math.atan2(dot(v, up), Math.hypot(wide, dot(v, front))) * DEG,
    Math.atan2(dot(v, front), wide) * DEG,
  ];
}
