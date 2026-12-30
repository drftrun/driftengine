/**
 * Two people who have to do with each other, on whatever two bodies they are given to: a hand on a shoulder, somebody helped up, a dance.
 *
 * Two clips that were recorded together fit the two who were recorded. On anybody else the hand is in the shoulder or beside it, and one's belly is in the other's. So what is kept is **what they do and not where that was**. It is gone over from beginning to end three times, since each needs all of the one before:
 *
 * 1. Both are drawn out of each other as far as their trunks need. **How far is known beforehand and so it comes in time**: it sets out before they meet and not in the picture they do, and a foot that stands stays where it stands while its owner is drawn over it.
 * 2. For every hold a place on whom they hold and a way for the elbow are chosen once, for all of its time, by how deep hand and arm are in the other one (`HoldOn`).
 * 3. The hands go there, and a hand that holds nothing is kept off.
 *
 * What comes out are two clips again, that are played in step and need nothing more done.
 *
 * What it gives up is weight: whoever is lifted goes where they were recorded to and not where these arms have them. What would make it wrong is a hold that nobody of that size can reach, which is told: `off` says how far each stayed from where it was to be, and `inside` how deep its hand and its arm are in whom it holds. **A hand that arrived says nothing of its arm.**
 */
import type { AnimationClip, MeshData } from '@driftengine/drft';
import type { JointRef, PersonJoints } from '../alive/standing.ts';
import { trunkOf } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { onGround } from '../take/footfalls.ts';
import type { OnGround } from '../take/footfalls.ts';
import type { Frames } from '../take/frames.ts';
import { clipOf, framesOf, placesIn } from '../take/frames.ts';
import { planted } from '../take/planted.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { KeptApart } from '../touch/keptApart.ts';
import { legsRound } from './legsRound.ts';
import { HoldOn } from './pairHold.ts';
import { PairLegs } from './pairLegs.ts';
import type { PairLeg } from './pairLegs.ts';

/** One of the two: their movement, and the body that does it. */
export interface PairSide {
  readonly clip: AnimationClip;
  readonly skeleton: Skeleton;
  readonly rest: Pose;
  readonly person: PersonJoints;
  readonly touch: BodyTouch;
  readonly limits?: JointLimits;
  /** What they are drawn with, skin and clothes and no hair: then a palm is laid on what is seen. By `touch` alone it may hover by as much as a shoulder changes when its arm comes down. */
  readonly drawn?: readonly MeshData[];
  /** How heavy they are beside the other, who goes the farther for it. 1 unless said, and 0 is not moved at all. */
  readonly weight?: number;
}
/** A hand of one of them on the other. */
export interface PairHold {
  /** Whose hand: 0 is the first of the two. */
  readonly by: 0 | 1;
  readonly hand: 'left' | 'right';
  /** The joint of the other whose part of the body it is on, and how far along the bone to the next: 0 is at the joint and 1 at its end. */
  readonly on: JointRef;
  readonly along?: number;
  /** From which side the hand comes, as the other stands built, looking along +z: `[0, 0, -1]` is on their back. */
  readonly from: readonly [number, number, number];
  /** Which way its fingers point, the same way told. On from the forearm along their skin unless said. */
  readonly fingers?: readonly [number, number, number];
  /** From when to when it is there, in seconds of the clip. It comes and goes over `ease` before and after. All the while unless said. */
  readonly starts?: number;
  readonly ends?: number;
}
/** Where the two stand to each other, and what one of them holds of the other. */
export interface PairOptions {
  /** Where the second stands as it begins, from the first: to their left, ahead, and how far turned to the left, in metres and radians. */
  readonly place: readonly [number, number, number];
  readonly holds?: readonly PairHold[];
  readonly ease?: number;
  readonly rate?: number;
}
/** Two clips that fit each other on these two bodies, and by how much they were off before. */
export interface PairFitted {
  readonly clips: readonly [AnimationClip, AnimationClip];
  /** How far each hold was from its place at most while it was wholly there, in metres. */
  readonly off: readonly number[];
  /** How deep its hand and its forearm were in whom it holds then, at most, in metres: a centimetre is flesh, and three are a hand in somebody. */
  readonly inside: readonly { readonly hand: number; readonly arm: number }[];
  /** How deep each leg of the two is in the other one, before and after: the first's left and right, and then the second's. */
  readonly legs: readonly PairLeg[];
  /** How deep the two were in each other at most, before and after, in metres. */
  readonly before: number;
  readonly after: number;
  /** How far they were drawn apart at most. */
  readonly apart: number;
}

const ease3 = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
/** So long before and after they are in each other they are drawn apart, in seconds. */
const BEFORE = 0.2;
/** How far a palm is pressed in is evened over so long to either side, in seconds. */
const PRESSES = 0.1;
/** In so many pictures of a hold it is asked how it goes. */
const ASKED = 5;

/** Bring two movements that were recorded together onto two other bodies, so that a hand is on the shoulder and not in it. */
export function fitPair(
  one: PairSide,
  two: PairSide,
  { place, holds = [], ease = 0.18, rate = 60 }: PairOptions,
): PairFitted {
  if (one.skeleton === two.skeleton || one.touch === two.touch)
    throw new Error(
      'fitPair: two people of one kind need a skeleton and a touch each, or each is posed as the other',
    );
  const both = [one, two].map((side, i) => {
    const { joints } = side.skeleton;
    return {
      ...side,
      joints,
      frames: framesOf(side.clip, side.rest, { rate }),
      base: i === 0 ? ([0, 0, 0] as const) : place,
      hips: trunkOf(joints, side.person).hips,
      pose: createPose(joints.length),
      at: new Float32Array(16),
    };
  }) as unknown as readonly [Side, Side];
  const [a, b] = both;
  const count = Math.min(a.frames.count, b.frames.count);
  for (const side of both) side.frames.count = count;
  const dt = 1 / rate;

  const legs = new PairLegs(both);
  const poseBoth = (f: number): void => {
    for (const side of both) poses(side, f);
  };
  const legsBefore = legs.deepest(count, poseBoth);

  const stood = both.map(({ frames, joints, rest, person }) =>
    onGround(frames, placesIn(frames, joints, rest), joints, person),
  );
  const { before, most } = drawnApart(both, count, rate, legs, stood);
  legsRound(
    both,
    legs,
    stood.map(({ down }) => down),
    count,
    Math.round(BEFORE * rate),
    poseBoth,
  );

  /* Hands off whom they are in, as they go. What holds is put where it holds after this. */
  let after = 0;
  for (let f = 0; f < count; f += 1) {
    for (const side of both) poses(side, f);
    after = Math.max(after, a.touch.overlaps({ touch: b.touch, model: b.at, mine: a.at }));
    a.touch.keepOff(a.pose, { touch: b.touch, model: b.at, mine: a.at }, undefined, dt);
    b.touch.keepOff(b.pose, { touch: a.touch, model: a.at, mine: b.at }, undefined, dt);
    for (const { frames, joints, pose } of both)
      frames.turns.set(pose.rotation, f * joints.length * 4);
  }

  const last = (count - 1) / rate;
  const grips = holds.map((hold) => ({
    on: new HoldOn(hold, both[hold.by], both[hold.by === 0 ? 1 : 0]),
    starts: hold.starts ?? -Infinity,
    ends: hold.ends ?? Infinity,
    isChosen: false,
  }));
  /* An arm that reaches takes the trunk along, and the other arm with it: where somebody holds with both, each is chosen once more with the other one where it is. */
  for (const grip of [
    ...grips,
    ...grips.filter(({ on }, i) => grips.some((o, k) => k !== i && o.on.hold.by === on.hold.by)),
  ]) {
    const { on, starts, ends } = grip;
    const [from, to] = [Math.max(0, starts), Math.min(last, ends)];
    if (to < from) continue;
    const pictures = Array.from({ length: ASKED }, (_, k) =>
      Math.round((from + ((to - from) * (k + 0.5)) / ASKED) * rate),
    );
    on.choose([...new Set(pictures)], (f) => {
      for (const side of both) poses(side, f);
      for (const other of grips) {
        const now = f / rate;
        if (other === grip || !other.isChosen || now < other.starts || now > other.ends) continue;
        other.on.follow();
        other.on.reach(1, dt, true);
      }
    });
    grip.isChosen = true;
  }
  /* Gone over twice to find how far each palm is to be pressed in, in every picture, and once more to put it there. */
  const wide = Math.max(1, Math.round(PRESSES * rate));
  for (const pass of grips.length > 0 ? [0, 1, 2] : []) {
    const isLast = pass === 2;
    const needs = grips.map(() => new Float64Array(count).fill(NaN));
    grips.forEach(({ on, starts, ends }) => {
      on.begin();
      if (pass > 0) return;
      const middle = (Math.max(0, starts) + Math.min(last, ends)) / 2;
      for (const side of both)
        poses(side, Math.max(0, Math.min(count - 1, Math.round(middle * rate))));
      on.follow();
      on.reach(1, dt, true);
      on.sees();
      on.begin();
    });
    for (let f = 0; f < count; f += 1) {
      const now = f / rate;
      for (const side of both) poses(side, f);
      const there = grips.map(({ on, starts, ends }, i) => ({
        on,
        needs: needs[i] as Float64Array,
        weight: Math.min(ease3((now - starts + ease) / ease), ease3((ends + ease - now) / ease)),
      }));
      const holding = there.filter(({ weight }) => weight > 0);
      /* Twice where both hands of somebody hold: the second takes the trunk along, and the first with it. */
      for (const trunk of [0.6, 0])
        for (const { on, weight } of holding) {
          on.follow();
          const short = on.reach(weight, trunk > 0 ? dt : 0, false, trunk, f);
          if (!isLast || trunk > 0 || weight < 1) continue;
          on.off = Math.max(on.off, short);
        }
      /* Asked some ten times a second: what is between is evened over more than that. */
      for (const { on, weight, needs: own } of f % wide === 0 ? holding : []) {
        if (weight < 1) continue;
        on.follow();
        if (isLast) on.remembers();
        else own[f] = on.wants();
      }
      if (!isLast) continue;
      for (const { frames, joints, pose } of both) {
        frames.turns.set(pose.rotation, f * joints.length * 4);
        frames.moves.set(pose.translation, f * joints.length * 3);
      }
    }
    if (!isLast) grips.forEach(({ on }, i) => on.presses(needs[i] as Float64Array, wide));
  }
  const clips = both.map(({ frames, clip, rest }) =>
    clipOf({ ...frames, count }, clip.name, rest),
  ) as unknown as readonly [AnimationClip, AnimationClip];
  return {
    clips,
    off: grips.map(({ on }) => on.off),
    inside: grips.map(({ on: { inside } }) => ({
      hand: Math.max(0, inside.hand),
      arm: Math.max(0, inside.arm),
    })),
    legs: legs.told(legsBefore, legs.deepest(count, poseBoth), rate),
    before,
    after,
    apart: most,
  };
}

interface Side extends PairSide {
  readonly joints: Skeleton['joints'];
  readonly frames: Frames;
  readonly base: readonly [number, number, number];
  readonly hips: number;
  readonly pose: Pose;
  readonly at: Float32Array;
}

/** One of them as they are in a picture, from where they stand as it begins. */
function poses({ frames, joints, pose, rest, base, at, skeleton }: Side, f: number): void {
  const n = joints.length;
  pose.rotation.set(frames.turns.subarray(f * n * 4, (f + 1) * n * 4));
  pose.translation.set(frames.moves.subarray(f * n * 3, (f + 1) * n * 3));
  pose.scale.set(rest.scale);
  const [c, s] = [Math.cos(base[2]), Math.sin(base[2])];
  at.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, base[0], 0, base[1], 1]);
  skeleton.applyPose(pose);
}

/** Both drawn out of each other in all of their pictures, in time and evenly, with their feet where they stand. Answers how deep they were and how far apart they were drawn at most. */
function drawnApart(
  both: readonly [Side, Side],
  count: number,
  rate: number,
  legs: PairLegs,
  stood: readonly OnGround[],
): { before: number; most: number } {
  const [a, b] = both;
  const apart = new KeptApart();
  let [before, most] = [0, 0];
  const goes = both.map(() => new Float64Array(count * 2));
  const under = both.map(() => new Float32Array(16));
  for (let f = 0; f < count; f += 1) {
    both.forEach((side, i) => {
      const { hips, at, pose } = side;
      poses(side, f);
      /* What is drawn apart is where they are, which is under their hips. */
      const [x, z] = [
        pose.translation[hips * 3] as number,
        pose.translation[hips * 3 + 2] as number,
      ];
      pose.translation[hips * 3] = pose.translation[hips * 3 + 2] = 0;
      for (const [r, k] of [
        [12, 0],
        [14, 2],
      ] as const)
        at[r] = (at[r] as number) + (at[k] as number) * x + (at[8 + k] as number) * z;
      under[i]!.set(at);
      side.skeleton.applyPose(pose);
    });
    before = Math.max(before, a.touch.overlaps({ touch: b.touch, model: b.at, mine: a.at }));
    apart.step(
      { touch: a.touch, at: a.at, weight: a.weight ?? 1 },
      { touch: b.touch, at: b.at, weight: b.weight ?? 1 },
      1 / rate,
    );
    landed(both, legs);
    both.forEach(({ at }, i) => {
      goes[i]![f * 2] = (at[12] as number) - (under[i]![12] as number);
      goes[i]![f * 2 + 1] = (at[14] as number) - (under[i]![14] as number);
    });
  }
  both.forEach((side, i) => {
    const { frames, joints, rest, person, hips, base } = side;
    const by = inTime(goes[i] as Float64Array, Math.round(BEFORE * rate));
    const n = joints.length;
    const [c, s] = [Math.cos(base[2]), Math.sin(base[2])];
    let far = 0;
    for (let f = 0; f < count; f += 1) {
      const [x, z] = [by[f * 2] as number, by[f * 2 + 1] as number];
      const o = (f * n + hips) * 3;
      frames.moves[o] = (frames.moves[o] as number) + c * x - s * z;
      frames.moves[o + 2] = (frames.moves[o + 2] as number) + s * x + c * z;
      far = Math.max(far, Math.hypot(x, z));
    }
    most += far;
    /* A foot that stood in the recording stands, wherever the rest of them is drawn. */
    if (far > 1e-4)
      planted(frames, placesIn(frames, joints, rest), stood[i]!, joints, person, rest);
  });
  return { before, most };
}

/** A knee or a boot that lands goes into them by this, in metres. */
const LANDS = 0.012;
/** Both a little farther apart in this picture, until no leg of either is in the trunk of the other by more than one that lands. Left as they were where that is no way out: a leg that is round somebody's back. */
function landed(both: readonly [Side, Side], legs: PairLegs): void {
  const [a, b] = both.map(({ at }) => at) as [Float32Array, Float32Array];
  const [x, z] = [(a[12] as number) - (b[12] as number), (a[14] as number) - (b[14] as number)];
  const long = Math.hypot(x, z);
  if (long < 1e-3) return;
  const [mine, theirs] = both.map(({ weight = 1 }) => weight) as [number, number];
  /* Shared as their trunks are: whoever weighs nothing here is not moved. */
  const goes = mine > 0 ? (theirs > 0 ? theirs / (mine + theirs) : 1) : 0;
  const other = theirs > 0 ? 1 - goes : 0;
  if (goes + other === 0) return;
  const move = (by: number): void => {
    for (const [at, share] of [
      [a, goes],
      [b, -other],
    ] as const) {
      at[12] = (at[12] as number) + (x / long) * by * share;
      at[14] = (at[14] as number) + (z / long) * by * share;
    }
  };
  legs.follow();
  let deep = legs.inTrunk();
  for (let k = 0; k < 6 && deep > LANDS + 0.002; k += 1) {
    const by = deep - LANDS;
    move(by);
    const now = legs.inTrunk();
    if (now > deep - by * 0.25) {
      move(-by);
      return;
    }
    deep = now;
  }
}

/** As far as it has to be in every picture and before it: the most there is within so many pictures, evened out over as many. */
function inTime(goes: Float64Array, wide: number): Float64Array {
  const count = goes.length / 2;
  const far = Array.from({ length: count }, (_, f) => Math.hypot(goes[f * 2]!, goes[f * 2 + 1]!));
  const round = (f: number): number[] =>
    Array.from({ length: wide * 2 + 1 }, (_, k) => Math.max(0, Math.min(count - 1, f + k - wide)));
  /* The most within twice that and then the mean of it twice within half: never less than what is needed. */
  const top = far.map((_, f) => Math.max(...round(f).map((k) => far[k] as number)));
  const half = Math.max(1, wide >> 1);
  const even = (line: readonly number[]): number[] =>
    line.map((_, f) => {
      let sum = 0;
      for (let k = -half; k <= half; k += 1)
        sum += line[Math.max(0, Math.min(count - 1, f + k))] as number;
      return sum / (half * 2 + 1);
    });
  const much = even(even(top));
  const out = new Float64Array(goes.length);
  for (let f = 0; f < count; f += 1) {
    /* Along the way they went round about then. */
    let [x, z] = [0, 0];
    for (const k of round(f)) {
      x += goes[k * 2] as number;
      z += goes[k * 2 + 1] as number;
    }
    const long = Math.hypot(x, z);
    if (long < 1e-9) continue;
    out[f * 2] = (x / long) * (much[f] as number);
    out[f * 2 + 1] = (z / long) * (much[f] as number);
  }
  return out;
}
