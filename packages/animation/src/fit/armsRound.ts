/**
 * Arms that hold nobody out of whom they go through. One responsibility: an arm swung aside about its shoulder for as long as it would be in the other one.
 *
 * Kept off in each picture by itself, an arm that falls past somebody is where it may be until it is deep in them and then on their other side (`LowHands` says why it does not follow that), so for three pictures of a throw a
 * whole forearm was in a back. **Here all of the time it is in them is known beforehand**, and one way aside for every moment of it is chosen so that all of them together cost least: it sets out before it would touch.
 *
 * What it gives up is the way that arm was recorded, for a few tenths of a second. What would make it wrong is an arm that is meant to be there: one that holds or strikes is told, and left as it is.
 */
import { aboutInto, joinInto, jointOf, standIn, turns, withinInto } from '../alive/standing.ts';
import type { PersonJoints } from '../alive/standing.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { Frames } from '../take/frames.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';
import { groundOf, pointsOf } from '../touch/ground.ts';
import type { Ground, Points } from '../touch/ground.ts';
import { farsOf, follows } from './inOther.ts';
import { lowerHalf } from './pairHold.ts';
import { amongst, cheapest, momentsOf, timesOf } from './waysThrough.ts';

interface Armed {
  readonly skeleton: Skeleton;
  readonly person: PersonJoints;
  readonly limits?: JointLimits | undefined;
  readonly touch: BodyTouch;
  readonly pose: Pose;
  readonly at: Float32Array;
  readonly frames: Frames;
}
type V = readonly [number, number, number];

/** A sleeve presses in by this much before an arm is moved for it, and is as good as out where it is no more than the second, in metres. */
const [FLESH, OUT] = [0.03, 0.012];
/** So many moments a second are asked: what falls goes past a back in a twentieth of one. */
const MOMENTS = 24;
/** What each costs, in metres of being wrong: a degree past where a shoulder goes, a radian aside, and a radian from one moment to the next, squared. */
const COSTS = { past: 0.002, aside: 0.012, turns: 0.08, own: 1 };
/** An arm is moved only where that takes off at least this share of what was wrong. */
const HELPS = 0.25;
/** Every way aside that is tried, as a turn about the shoulder in radians: none, and in every direction by four lengths. */
const WAYS: readonly V[] = [
  [0, 0, 0],
  ...[-1, 0, 1]
    .flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z): V => [x, y, z])))
    .filter((v) => v.some((x) => x !== 0))
    .flatMap((v) =>
      [0.2, 0.4, 0.65, 0.95].map((by) => v.map((x) => (x * by) / Math.hypot(...v)) as unknown as V),
    ),
];
const GOES = Float64Array.from({ length: WAYS.length ** 2 }, (_, i) => {
  const [a, b] = [WAYS[Math.floor(i / WAYS.length)] as V, WAYS[i % WAYS.length] as V];
  return COSTS.turns * a.reduce((sum, x, c) => sum + (x - (b[c] as number)) ** 2, 0);
});
const Q = new Float64Array(4);
const UPPER = new Float64Array(4);
const FARS = new Float64Array(256);

/** An arm swung about its shoulder, all of it as it is bent, from how `standIn` was last told that body stands. */
function swing({ skeleton: { joints }, pose }: Armed, shoulder: number, by: V): void {
  const far = Math.hypot(...by);
  if (far < 1e-6) return;
  aboutInto(Q, 0, by[0] / far, by[1] / far, by[2] / far, far);
  joinInto(UPPER, 0, Q, 0, turns, shoulder * 4);
  const up = joints[shoulder]?.parent ?? -1;
  if (up >= 0) withinInto(pose.rotation, shoulder * 4, turns, up * 4, UPPER, 0);
  else pose.rotation.set(UPPER, shoulder * 4);
}

/** One arm, and how deep it is in the other one and in whose it is. */
class Arm {
  readonly shoulder: number;
  private readonly lower: Points;
  private readonly upper: Points;
  private readonly rest: Uint8Array;

  constructor(
    private readonly mine: Armed,
    private readonly other: Armed,
    private readonly theirs: Ground,
    private readonly own: Ground,
    hand: 'left' | 'right',
  ) {
    const { joints } = mine.skeleton;
    const { solid } = mine.touch;
    const [root, mid] = [mine.person[hand].upperArm, mine.person[hand].forearm].map((ref) =>
      jointOf(joints, ref),
    ) as [number, number];
    const under = (joint: number, top: number): boolean => {
      for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) if (j === top) return true;
      return false;
    };
    this.shoulder = root;
    this.lower = pointsOf(solid, new Set(solid.joints.filter((j) => under(j, mid))), 90);
    this.upper = lowerHalf(pointsOf(solid, new Set([root]), 60), mine.skeleton, root, mid);
    /* Of its own body all but this arm, and what that hangs from: a shoulder is always in its chest. */
    const from = joints[root]?.parent ?? -1;
    this.rest = Uint8Array.from(solid.joints, (j) => (under(j, root) || j === from ? 0 : 1));
  }

  /** Have both be where they are posed: once for a picture, since an arm that is swung moves nothing that is asked. */
  stands(): void {
    follows(this.theirs, this.other.skeleton);
    follows(this.own, this.mine.skeleton);
  }

  /** How deep it is in the other one, in metres. */
  deep(): number {
    const all = ALL.subarray(0, this.theirs.into.length);
    return Math.max(
      this.most(this.lower, this.other, this.theirs, all),
      this.most(this.upper, this.other, this.theirs, all),
    );
  }

  inOwn(): number {
    return this.most(this.lower, this.mine, this.own, this.rest);
  }

  private most(points: Points, of: Armed, ground: Ground, parts: Uint8Array): number {
    if (points.count === 0) return 0;
    farsOf(points, this.mine, of, ground, parts, FARS);
    let most = 0;
    for (let i = 0; i < points.count; i += 1) most = Math.max(most, -(FARS[i] as number));
    return most;
  }
}
const ALL = new Uint8Array(256).fill(1);

/**
 * Every arm of either that goes through the other one swung out of them, in both their frames. `ease` is over how many pictures it comes and goes, and `isFree` whether an arm neither holds nor strikes in a picture.
 */
export function armsRound(
  both: readonly [Armed, Armed],
  { count, ease, rate }: { readonly count: number; readonly ease: number; readonly rate: number },
  isFree: (by: 0 | 1, hand: 'left' | 'right', picture: number) => boolean,
  poseBoth: (picture: number) => void,
): void {
  const grounds = both.map(({ touch, skeleton }) => groundOf(touch.solid, skeleton)) as [
    Ground,
    Ground,
  ];
  for (const by of [0, 1] as const)
    for (const hand of ['left', 'right'] as const) {
      const [side, other] = [both[by], both[by === 0 ? 1 : 0]];
      const arm = new Arm(side, other, grounds[by === 0 ? 1 : 0], grounds[by], hand);
      const { limits, pose, frames, skeleton } = side;
      const n = skeleton.joints.length * 4;
      const past = (): number => limits?.pastOf(arm.shoulder, pose.rotation, arm.shoulder * 4) ?? 0;
      const deep = Array.from({ length: count }, (_, f) => {
        if (!isFree(by, hand, f)) return 0;
        poseBoth(f);
        arm.stands();
        return arm.deep();
      });
      for (const [from, to] of timesOf(deep, FLESH, ease)) {
        const [a, b] = [Math.max(0, from - ease), Math.min(count - 1, to + ease)];
        const moments = momentsOf(a, b, Math.max(1, Math.round(rate / MOMENTS)));
        const costs = moments.map((f, m) => {
          const isStill =
            (m === 0 && a > 0) ||
            (m === moments.length - 1 && b < count - 1) ||
            !isFree(by, hand, f);
          poseBoth(f);
          arm.stands();
          standIn(skeleton.joints, pose);
          const [was, own] = [past(), arm.inOwn()];
          const stood = pose.rotation.slice(arm.shoulder * 4, arm.shoulder * 4 + 4);
          return Float64Array.from(WAYS, (way, i) => {
            if (i > 0 && isStill) return Infinity;
            pose.rotation.set(stood, arm.shoulder * 4);
            swing(side, arm.shoulder, way);
            skeleton.applyPose(pose, arm.shoulder);
            return (
              Math.max(0, arm.deep() - OUT) +
              COSTS.own * Math.max(0, arm.inOwn() - Math.max(own, OUT)) +
              COSTS.past * Math.max(0, past() - was) +
              COSTS.aside * Math.hypot(...way)
            );
          });
        });
        const path = cheapest(costs, GOES).map((i) => WAYS[i] as V);
        if (path.every((way) => way === WAYS[0])) continue;
        const kept = frames.turns.slice(a * n, (b + 1) * n);
        const goes = evened(path, moments, a, b);
        let [was, is, wasMost, isMost] = [0, 0, 0, 0];
        for (let f = a; f <= b; f += 1) {
          poseBoth(f);
          arm.stands();
          standIn(skeleton.joints, pose);
          const before = arm.deep();
          swing(side, arm.shoulder, goes[f - a] as V);
          skeleton.applyPose(pose, arm.shoulder);
          const after = arm.deep();
          [was, is] = [was + Math.max(0, before - OUT), is + Math.max(0, after - OUT)];
          [wasMost, isMost] = [Math.max(wasMost, before), Math.max(isMost, after)];
          frames.turns.set(pose.rotation, f * n);
        }
        /* Between two moments it may go through what it was not in: then it is left where it was. */
        if (is > was * (1 - HELPS) || isMost > wasMost) frames.turns.set(kept, a * n);
      }
    }
}

/** How an arm is swung in every picture of a path: by and by from one moment to the next, and then evened over as long as a moment to either side, or it goes in steps. Nothing at both ends. */
function evened(
  path: readonly V[],
  moments: readonly number[],
  a: number,
  b: number,
): readonly V[] {
  const goes = Array.from({ length: b - a + 1 }, (_, k): V => {
    const [m, t] = amongst(moments, a + k);
    const [v, w] = [path[m] as V, path[m + 1] ?? (path[m] as V)];
    return [0, 1, 2].map((c) => (v[c] as number) * (1 - t) + (w[c] as number) * t) as unknown as V;
  });
  const wide = Math.max(1, Math.round((b - a) / Math.max(1, moments.length - 1)));
  return goes.map((_, k) => {
    const near = Math.min(wide, k, goes.length - 1 - k);
    const some = goes.slice(k - near, k + near + 1);
    return [0, 1, 2].map(
      (c) => some.reduce((sum, v) => sum + (v[c] as number), 0) / some.length,
    ) as unknown as V;
  });
}
