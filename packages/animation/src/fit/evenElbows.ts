/**
 * Elbows that go evenly through all of a movement. One responsibility: that no elbow is on the other side of its arm from one picture to the next.
 *
 * **A hand says where it is, and its elbow may be anywhere on a circle about the line from the shoulder to it.** Whatever keeps an arm out of somebody or puts its hand on them chooses a place on that circle for one picture, by the picture
 * before at the most, and where two places are as good as each other it is on the one in this picture and on the other in the next: thirty centimetres, with the hand where it was. Whoever fits a movement knows all of it. So where an elbow
 * leaps by more than it did as it was recorded, it goes the same way over some pictures to either side, round the same line, and the hand stays as it is in all of them. A hand that holds nothing and leaps itself is `evenHands`'.
 *
 * What it gives up is an arm that is in somebody for some of those pictures, on its way round. What would make it wrong is a leap that was meant: one that was recorded is let by.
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
import { LimbBlend } from '../limbBlend.ts';
import { createPose } from '../pose.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import type { Frames } from '../take/frames.ts';

/** By how much more than it was recorded an elbow may go otherwise than a sixtieth of a second ago, in metres. */
const LEAPS = 0.035;
/** It is evened over so long to either side, in seconds; and gone over so often at the most. */
const EVENS = 0.1;
const ROUNDS = 4;
/** So near to the line an elbow says little of which side it is on, in metres. */
const SAYS = 0.04;

const Q = new Float64Array(4);
const UPPER = new Float64Array(4);
const FORE = new Float64Array(4);
type V = [number, number, number];
const minus = (a: ArrayLike<number>, b: ArrayLike<number>): V => [
  a[0]! - b[0]!,
  a[1]! - b[1]!,
  a[2]! - b[2]!,
];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

interface Whose {
  readonly skeleton: Skeleton;
  readonly person: PersonJoints;
  readonly pose: Pose;
  readonly frames: Frames;
}

/** Both arms of somebody in all of their frames. `told` is how they were recorded, in the same frames, `pose` has them stand as they do in a picture, and an arm that `stays` in one is left there: somebody has hold of it. */
export function evenElbows(
  { skeleton: { joints }, person, pose, frames }: Whose,
  told: Float32Array,
  count: number,
  rate: number,
  poses: (picture: number) => void,
  stays: (side: 'left' | 'right', picture: number) => boolean = () => false,
): void {
  const n = joints.length * 4;
  const wide = Math.max(1, Math.round(EVENS * rate));
  for (const name of ['left', 'right'] as const) {
    const side = person[name];
    const [root, mid, tip] = [side.upperArm, side.forearm, side.hand].map((ref) =>
      jointOf(joints, ref),
    ) as [number, number, number];
    const placesOf = (): { root: V; mid: V; tip: V } => {
      standIn(joints, pose);
      const at = (j: number): V => [places[j * 3]!, places[j * 3 + 1]!, places[j * 3 + 2]!];
      return { root: at(root), mid: at(mid), tip: at(tip) };
    };
    /* How otherwise it went as it was recorded, at most in some pictures about each. */
    const recorded = Array.from({ length: count }, (_, f) => {
      poses(f);
      pose.rotation.set(told.subarray(f * n, (f + 1) * n));
      return placesOf().mid;
    });
    const was = leapsOf(recorded).map((_, f, all) =>
      Math.max(...all.slice(Math.max(0, f - 3), f + 4)),
    );
    for (let round = 0; round < ROUNDS; round += 1) {
      const arms = Array.from({ length: count }, (_, f) => {
        poses(f);
        return placesOf();
      });
      const leaps = leapsOf(arms.map(({ mid: at }) => at));
      const hands = leapsOf(arms.map(({ tip: at }) => at));
      const isLeap = leaps.map((by, f) => by > was[f]! + LEAPS && by > hands[f]! * 0.8);
      if (!isLeap.includes(true)) break;
      /* Which side it is on, told from a line that goes along with the arm and turns no more than that does. */
      const angles = new Float64Array(count);
      const sure = new Float64Array(count);
      let [line, a]: [V, V] = [
        [0, 0, 1],
        [1, 0, 0],
      ];
      arms.forEach((arm, f) => {
        const next = unit(minus(arm.tip, arm.root));
        a =
          f === 0
            ? unit(cross(next, Math.abs(next[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))
            : carried(a, line, next);
        line = next;
        const out = minus(arm.mid, arm.root);
        const [x, y] = [dot(out, a), dot(out, cross(line, a))];
        sure[f] = Math.min(1, (Math.hypot(x, y) / SAYS) ** 2);
        const last = f === 0 ? 0 : angles[f - 1]!;
        const by = Math.atan2(y, x) - last;
        angles[f] = last + by - Math.PI * 2 * Math.round(by / (Math.PI * 2));
      });
      for (let f = 0; f < count; f += 1) {
        /* All of it at a leap, and less and less to where an elbow is as it was found. */
        let much = 0;
        for (let k = -2 * wide; k <= 2 * wide; k += 1)
          if (isLeap[f + k] === true)
            much = Math.max(much, Math.min(1, (2 * wide + 1 - Math.abs(k)) / wide));
        if (much === 0 || stays(name, f)) continue;
        let [sum, all] = [0, 0];
        for (let k = -wide; k <= wide; k += 1) {
          const g = Math.max(0, Math.min(count - 1, f + k));
          const w = (wide + 1 - Math.abs(k)) * (0.02 + sure[g]!);
          sum += w * angles[g]!;
          all += w;
        }
        const by = (sum / all - angles[f]!) * much * much * (3 - 2 * much);
        if (Math.abs(by) < 1e-4) continue;
        poses(f);
        swings(joints, pose, root, mid, tip, by);
        frames.turns.set(pose.rotation, f * n);
      }
    }
    /*
     * And what is left by where the elbow is in the room. A hand that is drawn past its own shoulder turns the line between the two by eighty degrees in two pictures, and an elbow that keeps its side of that is
     * thrown about by it: there it goes where it was on its way to, as near as its hand lets it. Kept where that made it less.
     */
    const over = (
      from: number,
      to: number,
    ): { arms: ReturnType<typeof placesOf>[]; most: number } => {
      const [a, b] = [Math.max(0, from - 1), Math.min(count - 1, to + 1)];
      const arms = Array.from({ length: b - a + 1 }, (_, k) => {
        poses(a + k);
        return placesOf();
      });
      const leaps = leapsOf(arms.map(({ mid: at }) => at));
      return { arms, most: Math.max(...leaps.map((by, k) => by - was[a + k]! - LEAPS)) };
    };
    const all = over(0, count - 1).arms;
    const leaps = leapsOf(all.map(({ mid: at }) => at));
    for (let f = 0; f < count; f += 1) {
      if (leaps[f]! <= was[f]! + LEAPS) continue;
      /* One leap is two or three pictures that are off, one after the other. */
      let end = f;
      for (let k = f; k < count && k - end <= wide; k += 1)
        if (leaps[k]! > was[k]! + LEAPS) end = k;
      const [a, b] = [Math.max(1, f - wide), Math.min(count - 2, end + wide)];
      for (let round = 0; round < ROUNDS; round += 1) {
        const before = over(a - wide, b + wide);
        const first = Math.max(0, a - wide - 1);
        const kept = frames.turns.slice(a * n, (b + 1) * n);
        for (let g = a; g <= b; g += 1) {
          if (stays(name, g)) continue;
          const much = Math.min(1, (Math.min(g - a, b - g) + 1) / wide);
          const mean: V = [0, 0, 0];
          let weights = 0;
          for (let k = -wide; k <= wide; k += 1) {
            const one = before.arms[Math.max(0, Math.min(before.arms.length - 1, g + k - first))]!;
            const w = wide + 1 - Math.abs(k);
            for (let c = 0; c < 3; c += 1) mean[c] = mean[c]! + w * one.mid[c]!;
            weights += w;
          }
          poses(g);
          const by = toward(before.arms[g - first]!, mean.map((x) => x / weights) as V) * much;
          if (Math.abs(by) < 1e-4) continue;
          swings(joints, pose, root, mid, tip, by);
          frames.turns.set(pose.rotation, g * n);
        }
        if (over(a - wide, b + wide).most < before.most * 0.98) continue;
        frames.turns.set(kept, a * n);
        break;
      }
      f = b;
    }
  }
}

/** By how much an elbow has to go round the line from its shoulder to its hand to be as near a place as it gets, in radians. */
function toward({ root, mid, tip }: { root: V; mid: V; tip: V }, place: V): number {
  const line = unit(minus(tip, root));
  const across = (at: V): V => {
    const v = minus(at, root);
    const on = dot(v, line);
    return [v[0] - on * line[0], v[1] - on * line[1], v[2] - on * line[2]];
  };
  const [is, wants] = [across(mid), across(place)];
  if (Math.hypot(...is) < 0.01 || Math.hypot(...wants) < 0.01) return 0;
  return Math.atan2(dot(cross(is, wants), line), dot(is, wants));
}

/** By how much more than it was recorded a hand may, and over so long to either side it is taken from where it was to where it is, in seconds. */
const HAND_LEAPS = 0.05;
const TAKES = 0.085;

/**
 * Hands that hold nothing and leap all the same, by what kept them out of somebody in the one picture and not in the next: from some pictures before to some after they go the straight way beside their trunk, elbow and all. `holds` says
 * whether an arm holds in a picture, and there it stays.
 */
export function evenHands(
  { skeleton, person, pose, frames }: Whose,
  told: Float32Array,
  count: number,
  rate: number,
  poses: (picture: number) => void,
  holds: (side: 'left' | 'right', picture: number) => boolean,
): void {
  const { joints } = skeleton;
  const n = joints.length * 4;
  const wide = Math.max(2, Math.round(TAKES * rate));
  const [from, to] = [createPose(joints.length), createPose(joints.length)];
  for (const name of ['left', 'right'] as const) {
    const [root, mid, tip] = [person[name].upperArm, person[name].forearm, person[name].hand].map(
      (ref) => jointOf(joints, ref),
    ) as [number, number, number];
    const blend = new LimbBlend(skeleton, { root, mid, tip });
    const handsOf = (turns: Float32Array): V[] =>
      Array.from({ length: count }, (_, f) => {
        poses(f);
        pose.rotation.set(turns.subarray(f * n, (f + 1) * n));
        standIn(joints, pose);
        return [places[tip * 3]!, places[tip * 3 + 1]!, places[tip * 3 + 2]!];
      });
    const was = leapsOf(handsOf(told)).map((_, f, all) =>
      Math.max(...all.slice(Math.max(0, f - 3), f + 4)),
    );
    for (let round = 0; round < 2; round += 1) {
      const leaps = leapsOf(handsOf(frames.turns));
      for (let f = 1; f < count - 1; f += 1) {
        if (leaps[f]! <= was[f]! + HAND_LEAPS || holds(name, f)) continue;
        let [a, b] = [f, f];
        while (a > 0 && f - a < wide && !holds(name, a)) a -= 1;
        while (b < count - 1 && b - f < wide && !holds(name, b)) b += 1;
        if (b - a < 3) continue;
        for (const [one, g] of [
          [from, a],
          [to, b],
        ] as const) {
          poses(g);
          one.rotation.set(pose.rotation);
          one.translation.set(pose.translation);
          one.scale.set(pose.scale);
        }
        for (let g = a + 1; g < b; g += 1) {
          poses(g);
          blend.blend(pose, from, to, (g - a) / (b - a));
          frames.turns.set(pose.rotation, g * n);
        }
        f = b;
      }
    }
  }
}

/** By how much each place is off the way it was going, in metres. */
function leapsOf(line: readonly V[]): number[] {
  return line.map((at, f) => {
    const [a, b] = [line[f - 1], line[f + 1]];
    return a === undefined || b === undefined
      ? 0
      : Math.hypot(at[0] * 2 - a[0] - b[0], at[1] * 2 - a[1] - b[1], at[2] * 2 - a[2] - b[2]);
  });
}

/** A way across one line taken along to the next by the short turn from the one to the other. */
function carried(a: V, from: V, to: V): V {
  const axis = cross(from, to);
  const c = dot(from, to);
  if (c < -0.9999) return a;
  const by = dot(axis, a) / (1 + c);
  const more = cross(axis, a);
  const turned: V = [
    a[0] * c + more[0] + axis[0] * by,
    a[1] * c + more[1] + axis[1] * by,
    a[2] * c + more[2] + axis[2] * by,
  ];
  const on = dot(turned, to);
  return unit([turned[0] - to[0] * on, turned[1] - to[1] * on, turned[2] - to[2] * on]);
}

/** An arm turned about the line from its shoulder to its hand, the hand as it was. */
function swings(
  joints: Skeleton['joints'],
  pose: Pose,
  root: number,
  mid: number,
  tip: number,
  by: number,
): void {
  standIn(joints, pose);
  const way = unit([0, 1, 2].map((c) => places[tip * 3 + c]! - places[root * 3 + c]!) as V);
  aboutInto(Q, 0, way[0], way[1], way[2], by);
  joinInto(UPPER, 0, Q, 0, turns, root * 4);
  joinInto(FORE, 0, Q, 0, turns, mid * 4);
  const up = joints[root]?.parent ?? -1;
  if (up >= 0) withinInto(pose.rotation, root * 4, turns, up * 4, UPPER, 0);
  else pose.rotation.set(UPPER, root * 4);
  withinInto(pose.rotation, tip * 4, FORE, 0, turns, tip * 4);
}
