/**
 * Legs of two people out of each other, where a limb of one goes through a limb of the other: brought round, knee first.
 *
 * **The knee goes and the foot stays.** Between a hip and an ankle a knee may be anywhere on a circle, and a leg hooked behind another goes past it on one part of that circle and through it on the other. So a foot that stands goes on standing and one that lands lands where it did. How far round is **asked at a dozen moments a second and
 * chosen for all of them at once**, as the cheapest path through what each way costs at each: legs that are in each other for a second go past each other on more than one side in that time, and one way for all of it was the wrong one for half.
 *
 * What it gives up is a leg that is straight, which has no circle to speak of, and a foot that is itself in the other one: a knee or a boot in somebody's trunk is a matter of how near they stand, which `fitPair` sees to before this. What would make it wrong is a hip that does not go there, which is
 * asked of its limits.
 */
import {
  aboutInto,
  joinInto,
  jointOf,
  places,
  standIn,
  turns,
  withinInto,
} from '../alive/standing.ts';
import type { PersonJoints } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { solveTwoBone } from '../ik.ts';
import type { OnGround } from '../take/footfalls.ts';
import type { Frames } from '../take/frames.ts';
import type { PairLegs } from './pairLegs.ts';
import type { Holding } from './pairWays.ts';

interface Swung {
  readonly skeleton: Skeleton;
  readonly person: PersonJoints;
  readonly limits?: JointLimits | undefined;
  readonly pose: Pose;
  readonly frames: Frames;
}

/** Legs press into each other by this much before a knee is moved for it, in metres. */
const FLESH = 0.012;
/** So many moments a second are asked. */
const MOMENTS = 12;
/** How far round a knee is tried, in radians, and then to either side of the best. */
const ROUND = [0.2, 0.4, 0.6, 0.8, 1, 1.25, 1.5];
/** What each costs, in metres of being wrong: a degree past where a hip, a knee or an ankle goes, a radian of knee, a metre a foot is aside, and a metre an arm is too short of what it holds. */
const COSTS = { past: 0.002, round: 0.008, aside: 0.12, turns: 0.05, goes: 4, short: 2 };
/** An arm holds what is no farther than this share of its length. */
const STRAIGHT = 0.98;
/** How far aside a foot that is free is tried, in metres, and how much there is to be left wrong for it. */
const ASIDE = [0.05, 0.09];
/** A knee is moved only where it takes off at least this share of what was wrong. */
const HELPS = 0.1;

const Q = new Float64Array(4);
const THIGH = new Float64Array(4);
const SHIN = new Float64Array(4);
const FOOT = new Float64Array(4);
type V = [number, number, number];

/** One leg swung about the line from its hip to its ankle, the foot as it was. */
export function swingKnee(
  { skeleton: { joints }, person, pose }: Pick<Swung, 'skeleton' | 'person' | 'pose'>,
  leg: 'left' | 'right',
  by: number,
): void {
  const { thigh, shin, foot } = person[leg];
  const [t, s, f] = [thigh, shin, foot].map((ref) => jointOf(joints, ref)) as [
    number,
    number,
    number,
  ];
  standIn(joints, pose);
  const way = [0, 1, 2].map(
    (c) => (places[f * 3 + c] as number) - (places[t * 3 + c] as number),
  ) as [number, number, number];
  const long = Math.hypot(...way) || 1;
  aboutInto(Q, 0, way[0] / long, way[1] / long, way[2] / long, by);
  joinInto(THIGH, 0, Q, 0, turns, t * 4);
  joinInto(SHIN, 0, Q, 0, turns, s * 4);
  const up = joints[t]?.parent ?? -1;
  if (up >= 0) withinInto(pose.rotation, t * 4, turns, up * 4, THIGH, 0);
  else pose.rotation.set(THIGH, t * 4);
  withinInto(pose.rotation, f * 4, SHIN, 0, turns, f * 4);
}

/** How a leg goes round: its knee by so much, and a foot that is free so far aside, in the space of whose it is. */
interface Way {
  readonly by: number;
  readonly aside: readonly [number, number, number];
}
/** Every way that is tried at a moment, the one as it is first; and what going from each to each costs. */
const WAYS: readonly Way[] = [
  { by: 0, aside: [0, 0, 0] },
  ...ROUND.flatMap((by) => [by, -by].map((one): Way => ({ by: one, aside: [0, 0, 0] }))),
  ...ASIDE.flatMap((far) =>
    Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4).flatMap((turn) =>
      [0, 0.5, -0.5].map((by): Way => ({
        by,
        aside: [Math.sin(turn) * far, 0, Math.cos(turn) * far],
      })),
    ),
  ),
];
const GOES = Float64Array.from({ length: WAYS.length ** 2 }, (_, i) => {
  const [a, b] = [WAYS[Math.floor(i / WAYS.length)] as Way, WAYS[i % WAYS.length] as Way];
  const aside = Math.hypot(...a.aside.map((x, c) => x - (b.aside[c] as number)));
  return COSTS.turns * (a.by - b.by) ** 2 + COSTS.goes * aside ** 2;
});

/** A leg posed that much of a way round, and its foot turned as it was. */
function goes(side: Swung, leg: 'left' | 'right', { by, aside }: Way, much: number): void {
  if (by !== 0) swingKnee(side, leg, by * much);
  if (aside.every((x) => x === 0) || much === 0) return;
  const { skeleton, person, pose } = side;
  const { joints } = skeleton;
  const [t, s, f] = [person[leg].thigh, person[leg].shin, person[leg].foot].map((ref) =>
    jointOf(joints, ref),
  ) as [number, number, number];
  standIn(joints, pose);
  const at = (j: number): V => [0, 1, 2].map((c) => places[j * 3 + c] as number) as V;
  const [hip, knee, ankle] = [at(t), at(s), at(f)];
  FOOT.set(turns.subarray(f * 4, f * 4 + 4));
  /* Its knee on the side it is, and well out there: a hint that lies on the line says nothing. */
  const pole = knee.map((x, c) => x + (x - ((hip[c] as number) + (ankle[c] as number)) / 2)) as V;
  const goal = ankle.map((x, c) => x + (aside[c] as number) * much) as V;
  solveTwoBone(skeleton, pose, t, s, f, goal, pole);
  standIn(joints, pose);
  withinInto(pose.rotation, f * 4, turns, s * 4, FOOT, 0);
}

/**
 * Every leg that is in a limb of the other brought round it, in both their frames. `ease` is over how many pictures that comes and goes, and `down` when each foot of each of them stands.
 *
 * `holds` are the hands of either on the other: **a leg that somebody has hold of does not go out of that hand**, whatever it is in.
 *
 * A foot that neither stands nor lands on anybody, one that is hooked behind a calf, may be in that calf itself. It goes a hand's breadth aside at the most, where its knee alone does not do.
 */
export function legsRound(
  both: readonly [Swung, Swung],
  legs: PairLegs,
  down: readonly OnGround['down'][],
  count: number,
  ease: number,
  poseBoth: (picture: number) => void,
  rate = 60,
  holds: readonly Holding[] = [],
): void {
  /* What is wrong in a picture as both are posed: legs in each other, and hands that no longer get to what they hold. */
  const wrong = (f: number): number =>
    holds.reduce((sum, hold) => {
      const way = hold.toward(f / rate);
      const short = way === null ? 0 : Math.hypot(...way) - hold.arm * STRAIGHT;
      return sum + COSTS.short * Math.max(0, short);
    }, inEachOther(legs));
  legs.legs.forEach((leg) => {
    const side = both[leg.by] as Swung;
    const { joints } = side.skeleton;
    const own = side.person[leg.leg];
    const limited = [own.thigh, own.shin, own.foot].map((ref) => jointOf(joints, ref));
    const past = (): number =>
      side.limits === undefined
        ? 0
        : limited.reduce((sum, j) => sum + side.limits!.pastOf(j, side.pose.rotation, j * 4), 0);
    const lands = new Uint8Array(count);
    const deep = Array.from({ length: count }, (_, f) => {
      poseBoth(f);
      legs.follow();
      if (legs.deepInTrunk(leg) > 0) lands[f] = 1;
      return legs.deep(leg);
    });
    const n = joints.length * 4;
    for (const [from, to] of times(deep, ease * 2)) {
      const [a, b] = [Math.max(0, from - ease), Math.min(count - 1, to + ease)];
      const moments = momentsOf(a, b, Math.max(1, Math.round(rate / MOMENTS)));
      /* What each way round costs at each moment: how far they are in each other then, and how far past where a leg goes. */
      const costs = moments.map((f, m) => {
        const isEnd = (m === 0 && a > 0) || (m === moments.length - 1 && b < count - 1);
        const isFree = !isEnd && isOff(down[leg.by]![leg.leg], lands, f, ease);
        return Float64Array.from(WAYS, (way) => {
          const isStill = way.by === 0 && way.aside.every((x) => x === 0);
          if (!isStill && (isEnd || (!isFree && way.aside.some((x) => x !== 0)))) return Infinity;
          poseBoth(f);
          const was = past();
          goes(side, leg.leg, way, 1);
          side.skeleton.applyPose(side.pose);
          legs.follow();
          return (
            wrong(f) +
            COSTS.past * Math.max(0, past() - was) +
            COSTS.round * Math.abs(way.by) +
            COSTS.aside * Math.hypot(...way.aside)
          );
        });
      });
      const path = cheapest(costs);
      if (path.every((way) => way === WAYS[0])) continue;
      const kept = side.frames.turns.slice(a * n, (b + 1) * n);
      let [was, is, wasMost, isMost] = [0, 0, 0, 0];
      for (let f = a; f <= b; f += 1) {
        poseBoth(f);
        legs.follow();
        const before = wrong(f);
        goes(side, leg.leg, along(path, moments, f), 1);
        side.skeleton.applyPose(side.pose);
        legs.follow();
        const after = wrong(f);
        was += before;
        is += after;
        wasMost = Math.max(wasMost, before);
        isMost = Math.max(isMost, after);
        side.frames.turns.set(side.pose.rotation, f * n);
      }
      /* Between two moments it may go through what it was not in: then it is left where it was. */
      if (is > was * (1 - HELPS) || isMost > wasMost + FLESH) side.frames.turns.set(kept, a * n);
    }
  });
}

/** How far all four legs are in whom they are not of, beyond flesh. **All of them and not the one that is moved**, or it comes out of one by going into the next. */
const inEachOther = (legs: PairLegs): number =>
  legs.legs.reduce((sum, one) => sum + Math.max(0, legs.deep(one) - FLESH), 0);

/** From when to when it is in the other one: two times that are nearer than `apart` are one. */
function times(deep: readonly number[], apart: number): (readonly [number, number])[] {
  const found: [number, number][] = [];
  deep.forEach((much, f) => {
    if (much <= FLESH) return;
    const last = found.at(-1);
    if (last !== undefined && f - last[1] <= apart) last[1] = f;
    else found.push([f, f]);
  });
  return found;
}

/** The moments a leg is asked at: from the first picture to the last, some way apart. */
function momentsOf(from: number, to: number, step: number): readonly number[] {
  const count = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: count + 1 }, (_, m) => Math.round(from + ((to - from) * m) / count));
}

/** Whether a foot neither stands nor lands on anybody for a while to either side of a picture. */
const isOff = (down: ArrayLike<number>, lands: Uint8Array, f: number, wide: number): boolean => {
  for (
    let k = Math.max(0, f - (wide >> 1));
    k <= Math.min(lands.length - 1, f + (wide >> 1));
    k += 1
  )
    if (down[k] === 1 || lands[k] === 1) return false;
  return true;
};

/** Of all paths through the moments the one that costs least: a leg goes from one way round to the next at the price of how far that is. */
function cheapest(costs: readonly Float64Array[]): readonly Way[] {
  let sums = costs[0] as Float64Array;
  const from: Uint16Array[] = [];
  for (const cost of costs.slice(1)) {
    const next = new Float64Array(WAYS.length).fill(Infinity);
    const best = new Uint16Array(WAYS.length);
    for (let i = 0; i < WAYS.length; i += 1) {
      if (cost[i] === Infinity) continue;
      for (let k = 0; k < WAYS.length; k += 1) {
        const sum = (sums[k] as number) + (GOES[i * WAYS.length + k] as number);
        if (sum < (next[i] as number)) [next[i], best[i]] = [sum, k];
      }
      next[i] = (next[i] as number) + (cost[i] as number);
    }
    from.push(best);
    sums = next;
  }
  let at = 0;
  for (let i = 1; i < sums.length; i += 1) if ((sums[i] as number) < (sums[at] as number)) at = i;
  const path = [at];
  for (let m = from.length - 1; m >= 0; m -= 1)
    path.push((at = (from[m] as Uint16Array)[at] as number));
  return path.reverse().map((i) => WAYS[i] as Way);
}

/** Where the path is at a picture: by and by from one moment to the next. */
function along(path: readonly Way[], moments: readonly number[], f: number): Way {
  let m = 0;
  while (m < moments.length - 2 && f >= (moments[m + 1] as number)) m += 1;
  const [from, to] = [moments[m] as number, moments[m + 1] ?? (moments[m] as number) + 1];
  const u = Math.max(0, Math.min(1, (f - from) / (to - from)));
  const t = u * u * (3 - 2 * u);
  const [a, b] = [path[m] as Way, path[m + 1] ?? (path[m] as Way)];
  return {
    by: a.by + (b.by - a.by) * t,
    aside: a.aside.map((x, c) => x + ((b.aside[c] as number) - x) * t) as unknown as Way['aside'],
  };
}
