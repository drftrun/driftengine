/**
 * Legs of two people out of each other, where a limb of one goes through a limb of the other: brought round, knee first.
 *
 * **The knee goes and the foot stays.** Between a hip and an ankle a knee may be anywhere on a circle, and a leg hooked behind another goes past it on one part of that circle and through it on the other. So a foot that stands goes on standing and one that lands lands where it did. How far round is **chosen once for all the
 * time they are in each other**, as an elbow is for a hold, and comes and goes beforehand and after.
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

interface Swung {
  readonly skeleton: Skeleton;
  readonly person: PersonJoints;
  readonly limits?: JointLimits | undefined;
  readonly pose: Pose;
  readonly frames: Frames;
}

/** Legs press into each other by this much before a knee is moved for it, in metres. */
const FLESH = 0.012;
/** In so many pictures of the time they are in each other it is asked how it goes. */
const ASKED = 7;
/** How far round a knee is tried, in radians, and then to either side of the best. */
const ROUND = [0.2, 0.4, 0.6, 0.8, 1, 1.25, 1.5];
const NEARER = [0.1, 0.05];
/** What each costs, in metres of being wrong: a degree past where a hip, a knee or an ankle goes, a radian of knee, and a metre a foot is aside. */
const COSTS = { past: 0.002, round: 0.012, aside: 0.12 };
/** How far aside a foot that is free is tried, in metres, and how much there is to be left wrong for it. */
const ASIDE = [0.03, 0.06, 0.09];
const LEFT = 0.006;
/** A knee is moved only where it takes off at least this share of what was wrong. */
const HELPS = 0.4;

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
const NONE: Way = { by: 0, aside: [0, 0, 0] };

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
 * A foot that neither stands nor lands on anybody, one that is hooked behind a calf, may be in that calf itself. It goes a hand's breadth aside at the most, where its knee alone does not do.
 */
export function legsRound(
  both: readonly [Swung, Swung],
  legs: PairLegs,
  down: readonly OnGround['down'][],
  count: number,
  ease: number,
  poseBoth: (picture: number) => void,
): void {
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
    for (const [from, to] of times(deep, ease * 2)) {
      const pictures = asked(deep, from, to);
      let [least, best] = [Infinity, NONE];
      /* How wrong it is that way round, and how wrong as it is. */
      const wrong = (way: Way): number => {
        let sum = 0;
        for (const f of pictures) {
          poseBoth(f);
          const was = past();
          goes(side, leg.leg, way, 1);
          side.skeleton.applyPose(side.pose);
          legs.follow();
          sum += inEachOther(legs) + COSTS.past * Math.max(0, past() - was);
        }
        return (
          sum / pictures.length +
          COSTS.round * Math.abs(way.by) +
          COSTS.aside * Math.hypot(...way.aside)
        );
      };
      const tries = (way: Way): void => {
        const is = wrong(way);
        if (is < least) [least, best] = [is, way];
      };
      tries(NONE);
      const as = least;
      for (const by of ROUND) for (const way of [by, -by]) tries({ ...best, by: way });
      const [a, b] = [Math.max(0, from - ease), Math.min(count - 1, to + ease)];
      const isFree = !down[leg.by]![leg.leg].subarray(a, b + 1).includes(1);
      if (isFree && !lands.subarray(a, b + 1).includes(1) && least > LEFT)
        for (const far of ASIDE) {
          const { by } = best;
          for (let k = 0; k < 8; k += 1) {
            const turn = (k * Math.PI) / 4;
            for (const more of [0, 0.4, -0.4])
              tries({ by: by + more, aside: [Math.sin(turn) * far, 0, Math.cos(turn) * far] });
          }
        }
      for (const by of NEARER)
        for (const way of [best.by + by, best.by - by]) tries({ ...best, by: way });
      if (best === NONE || least > as * (1 - HELPS)) continue;
      const n = joints.length * 4;
      const kept = side.frames.turns.slice(a * n, (b + 1) * n);
      let [was, is] = [0, 0];
      for (let f = a; f <= b; f += 1) {
        const u = Math.max(0, Math.min(1, 1 - Math.max(from - f, f - to) / ease));
        poseBoth(f);
        legs.follow();
        was = Math.max(was, inEachOther(legs));
        goes(side, leg.leg, best, u * u * (3 - 2 * u));
        side.skeleton.applyPose(side.pose);
        legs.follow();
        is = Math.max(is, inEachOther(legs));
        side.frames.turns.set(side.pose.rotation, f * n);
      }
      /* On its way there it may go through what it was not in: then it is left where it was. */
      if (is > was) side.frames.turns.set(kept, a * n);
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

/** Some pictures of a stretch, with the deepest of it among them. */
function asked(deep: readonly number[], from: number, to: number): readonly number[] {
  const all = Array.from({ length: ASKED }, (_, k) =>
    Math.round(from + ((to - from) * k) / (ASKED - 1)),
  );
  let worst = from;
  for (let f = from; f <= to; f += 1) if ((deep[f] as number) > (deep[worst] as number)) worst = f;
  return [...new Set([...all, worst])];
}
