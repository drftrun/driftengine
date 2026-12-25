/**
 * Arms that are crossed, as people have them: the forearms on the chest, one over the other, each hand straight on from its forearm and in under the
 * other arm.
 *
 * Told only to have their palms on each other, two arms do that out in the air, a forearm ahead of the chest with their wrists crossed, and no two times
 * the same. Nobody holds them there. So a pair that is crossed is asked of the body it is on and not of how it was animated, which only says which of
 * the two is on top. It is worked out once for a body, in the pose it was bound in, and is the same every time it is done.
 *
 * What it gives up is any other way to cross them: a hand laid on the outside of the other arm, for all to see, is a hand that rests on that arm alone.
 */
import type { Pose } from '../pose.ts';
import type { JointLimits } from '../limits.ts';
import type { Skeleton } from '../skeleton.ts';
import { mat4, quat, vec3 } from 'gl-matrix';

import { bindPose } from '../bindPose.ts';
import { solveTwoBone } from '../ik.ts';
import { ask, boundAt, nearSkin, rotated, turnIn } from './ground.ts';
import type { Ground, Points } from './ground.ts';
import { OFF, again, better, createLaying, forget } from './laying.ts';
import { FAR } from './solid.ts';

/** One of the two, as `BodyTouch` has a limb. */
export interface Arm {
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  /** The joint its root is out to the side from. */
  readonly beside: number;
  /** Back, for an elbow, in the model as it was bound. */
  readonly pole: ArrayLike<number>;
  /** Places on what is below its bend, whether each is on its end, and which parts of a body it is asked of. */
  readonly asks: Points;
  readonly isEnd: Uint8Array;
  readonly asked: Uint8Array;
  /** The middle of its palm, which way that looks and which way its fingers point, as its end is at rest. */
  readonly middle: vec3;
  readonly looks: vec3;
  readonly points: vec3;
}
/** The body they are on. */
export interface Trunk {
  readonly skeleton: Skeleton;
  readonly ground: Ground;
  /** Which of its parts are no limb. */
  readonly bare: Uint8Array;
  readonly limits?: JointLimits | undefined;
  /** Has the fingers of both as they are to be. */
  readonly hands?: (pose: Pose) => void;
}

/** How far down the other's upper arm a hand goes in under it: that of the arm on top, and that of the one below. */
const UNDER = { top: 0.62, below: 0.9 };
/** How the elbow of each is from its shoulder, in lengths of the upper arm: out to its side, up, ahead. */
const ELBOW = { top: [0.17, -0.62, 0.76], below: [0.2, -0.83, 0.52] } as const;
/** Where the wrist of the one on top begins from: so far past the middle and down from the shoulders, in lengths of the upper arm. */
const WRIST = { past: 0.1, down: 0.6 };
/** How far a joint goes in a step at the most, in radians: from where people have their arms there is only a little way to go. */
const STEP = 0.12;
/** Where along a forearm the air under it is asked, from its elbow to its wrist. */
const ALONG = [0.35, 0.65, 0.95];
/**
 * What is wrong with one of the two, each so that 1 is much. By the metre: `hand` from where it goes in, `over` that two wrists are nearer than they are
 * thick and `apart` that they are farther, `air` under a forearm, `elbow` from where people have it, `deep` in them. By the sine: `aside` and `bent`, a hand
 * off the line of its forearm, up or down and in toward the trunk, and `palm`, which looks away from it. And `turned`, a radian of any joint.
 */
const WRONG = {
  hand: 28,
  aside: 4,
  bent: 0.6,
  palm: 0.5,
  over: 40,
  apart: 20,
  air: 15,
  elbow: 12,
  deep: 60,
  turned: 0.03,
};
/** So many rounds of so many steps, one arm after the other: where each goes depends on where the other has come to. */
const ROUNDS = 5;
const STEPS = 4;
/** One in so many of a limb's places is asked of. */
const EVERY = 2;
/**
 * How far a hand that is in under an arm may be in the trunk, in metres: what it is thick, less what is left of one that is pressed flat. It is squeezed
 * there, and nobody sees it. That is next to nothing of a bare hand and most of a boxing glove. The arm that is over it is not asked at all.
 */
const squeezed = (thick: number): number => Math.max(0.004, Math.min(0.05, thick - 0.012));
const GIVES = 0.004;
/** How far the front of a trunk goes round to its sides, as a cosine. */
const FRONT = 0.25;
/** How much of the two of them is left between two wrists that lie on each other: they give a little. */
const FLESH = 0.85;
/** How far up its forearm from a wrist, and down its hand half of that, tells how thick it is, in metres. */
const AT_WRIST = 0.06;
/** How far past the middle of the arm that a hand goes in under its fingers end, in how thick an arm is: they do not come out on the other side. */
const GOES_IN = 0.8;

/** The pose a body was bound in with two of its arms crossed, `top` over `below`, and how wrong the worse of them is: 1 is much, and 30 is none of it. */
export function crossed(trunk: Trunk, top: Arm, below: Arm): { pose: Pose; wrong: number } {
  const { skeleton, ground, bare, limits } = trunk;
  const pose = bindPose(skeleton.joints, skeleton.inverseBind);
  trunk.hands?.(pose);
  const pair = [below, top];
  const its = new Map(pair.map((arm) => [arm, measured(arm, skeleton)]));
  const places = (arm: Arm): Measured => its.get(arm) as Measured;
  const refresh = (): void => {
    skeleton.applyPose(pose);
    ground.into.forEach((into, k) => {
      const o = (ground.solid.joints[k] ?? 0) * 16;
      for (let i = 0; i < 16; i += 1) into[i] = skeleton.palette[o + i] ?? 0;
      mat4.invert(into, into);
    });
  };
  const whereIs = (joint: number): vec3 => {
    const w = skeleton.world;
    return vec3.fromValues(
      w[joint * 16 + 12] ?? 0,
      w[joint * 16 + 13] ?? 0,
      w[joint * 16 + 14] ?? 0,
    );
  };
  const { ahead: front } = axesOf(skeleton, top, below);
  /** The nearest place on the front of the trunk, and which way that faces: from beside an arm that is as near to a back as to a chest, it is the chest. */
  const onTrunk = (place: vec3): { at: vec3; out: vec3 } => {
    const { skin, skinPart } = ground.solid;
    const i = nearSkin(ground, bare, place, front, FRONT);
    const back = mat4.invert(mat4.create(), ground.into[skinPart[i] as number] as mat4) as mat4;
    const at = vec3.fromValues(...three(skin, i * 6));
    const out = vec3.fromValues(...three(skin, i * 6 + 3));
    rotated(out, back, 0);
    return { at: vec3.transformMat4(at, at, back), out: vec3.normalize(out, out) };
  };

  /** Where the middle of a hand goes, in under the other arm and on the trunk, and where its elbow does. */
  const goalOf = (arm: Arm): { hand: vec3; out: vec3; elbow: vec3 } => {
    const other = arm === top ? below : top;
    const which = arm === top ? 'top' : 'below';
    const { thickHand, long } = places(arm);
    const on = onTrunk(
      vec3.lerp(vec3.create(), whereIs(other.root), whereIs(other.mid), UNDER[which]),
    );
    const hand = vec3.scaleAndAdd(vec3.create(), on.at, on.out, thickHand - squeezed(thickHand));
    const { side, up, ahead } = axesOf(skeleton, arm, other);
    const [a, b, c] = ELBOW[which];
    const way = vec3.scale(vec3.create(), side, a);
    vec3.scaleAndAdd(way, way, up, b);
    vec3.normalize(way, vec3.scaleAndAdd(way, way, ahead, c));
    return {
      hand,
      out: on.out,
      elbow: vec3.scaleAndAdd(vec3.create(), whereIs(arm.root), way, long),
    };
  };
  /** The place in a hand that goes in under the other arm: near the ends of its fingers, and in the middle of what it is thick. */
  const handOf = (arm: Arm): vec3 => {
    const { thickHand, toHand } = places(arm);
    const v = vec3.scaleAndAdd(vec3.create(), arm.middle, arm.looks, -thickHand);
    vec3.scaleAndAdd(v, v, arm.points, toHand - vec3.dot(v, arm.points));
    vec3.transformQuat(v, v, turnIn(skeleton, arm.tip, quat.create()));
    return vec3.add(v, v, whereIs(arm.tip));
  };

  refresh();
  /* To begin with as people have them, whose arms are all much alike in this: the wrists on the chest, one over the other. */
  const middle = vec3.lerp(vec3.create(), whereIs(top.root), whereIs(below.root), 0.5);
  for (const arm of pair) {
    const other = arm === top ? below : top;
    const { side, up, ahead } = axesOf(skeleton, arm, other);
    const { long, thickWrist } = places(arm);
    const under = arm === top ? 0 : (thickWrist + places(other).thickWrist) * FLESH;
    const before = vec3.scaleAndAdd(vec3.create(), middle, side, -WRIST.past * long);
    vec3.scaleAndAdd(before, before, up, -WRIST.down * long - under);
    const { at, out } = onTrunk(vec3.scaleAndAdd(before, before, ahead, long));
    const wrist = vec3.scaleAndAdd(vec3.create(), at, out, thickWrist);
    const how = limits === undefined ? {} : { limits };
    solveTwoBone(skeleton, pose, arm.root, arm.mid, arm.tip, wrist, goalOf(arm).elbow, how);
    refresh();
  }
  const way = createLaying();
  const sums = new Map<Arm, number>();
  for (let round = 0; round < ROUNDS; round += 1)
    for (const arm of pair) {
      refresh();
      const other = arm === top ? below : top;
      const { hand, out: from, elbow } = goalOf(arm);
      const leans = ALONG.map((t) =>
        onTrunk(vec3.lerp(vec3.create(), whereIs(arm.mid), whereIs(arm.tip), t)),
      );
      const { thick, thickHand, thickWrist } = places(arm);
      const itsWrist = whereIs(other.tip);
      const apart = (thickWrist + places(other).thickWrist) * FLESH;
      const { up } = axesOf(skeleton, arm, other);
      const mine = squeezed(thickHand);
      /* A forearm is kept out of all of them but the hand that is in under it. */
      const besides = Uint8Array.from(ground.solid.joints, (joint, k) =>
        arm.asked[k] === 1 && !isUnder(skeleton, joint, other.tip) ? 1 : 0,
      );
      const joints = [arm.root, arm.mid, arm.tip];
      const kept = joints.map((j) => quat.fromValues(...four(pose.rotation, j * 4)));
      /** The arm turned so far from how it was as this round began, each joint as far as it goes. */
      const put = (off: Float64Array): void => {
        joints.forEach((joint, k) => {
          const v = vec3.fromValues(...three(off, k * 3));
          const angle = vec3.length(v);
          const turn = quat.setAxisAngle(quat.create(), angle > 1e-9 ? unit(v) : [1, 0, 0], angle);
          quat.normalize(turn, quat.multiply(turn, kept[k] as quat, turn));
          for (let c = 0; c < 4; c += 1) ONE[c] = turn[c] as number;
          limits?.hold(joint, ONE, 0);
          pose.rotation.set(ONE, joint * 4);
        });
        skeleton.applyPose(pose);
      };
      const wrong = (off: Float64Array, into: Float64Array): number => {
        put(off);
        let n = 0;
        const says = (v: vec3, much: number): void => {
          for (let c = 0; c < 3; c += 1) into[n + c] = (v[c] as number) * much;
          n += 3;
        };
        for (let i = 0; i < arm.asks.count; i += EVERY) {
          placed(arm.asks, i, skeleton.palette, PLACE);
          const isOfHand = arm.isEnd[i] === 1;
          const isDeep = ask(ground, isOfHand ? bare : besides, PLACE, HIT);
          const may = isOfHand ? mine : GIVES;
          into[n] = isDeep
            ? Math.max(0, -(HIT[FAR] as number) - may) * WRONG.deep * Math.sqrt(EVERY)
            : 0;
          n += 1;
        }
        const [bend, wrist] = [whereIs(arm.mid), whereIs(arm.tip)];
        leans.forEach(({ at, out }, k) => {
          const place = vec3.lerp(vec3.create(), bend, wrist, ALONG[k] as number);
          into[n] = Math.max(0, vec3.dot(vec3.subtract(place, place, at), out) - thick) * WRONG.air;
          n += 1;
        });
        /* The wrist of the one on top is as far over the other's as the two of them are thick, and lies on it. */
        const over = vec3.dot(vec3.subtract(PLACE, wrist, itsWrist), up) * (arm === top ? 1 : -1);
        into[n] = (apart - over) * (over < apart ? WRONG.over : WRONG.apart);
        n += 1;
        says(vec3.subtract(vec3.create(), handOf(arm), hand), WRONG.hand);
        says(vec3.subtract(vec3.create(), bend, elbow), WRONG.elbow);
        const turn = turnIn(skeleton, arm.tip, quat.create());
        const fore = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), wrist, bend));
        const fingers = vec3.transformQuat(vec3.create(), arm.points, turn);
        /* Up or down on its forearm is broken to look at. In toward the trunk is how a hand goes round it. */
        const square = vec3.cross(vec3.create(), from, fore);
        vec3.normalize(square, square);
        into[n] = vec3.dot(fingers, square) * WRONG.aside;
        const inward = vec3.dot(fingers, vec3.cross(vec3.create(), square, fore));
        into[n + 1] = inward * WRONG.bent;
        n += 2;
        says(
          vec3.add(vec3.create(), vec3.transformQuat(fingers, arm.looks, turn), from),
          WRONG.palm,
        );
        for (let k = 0; k < OFF; k += 1) into[n + k] = (off[k] as number) * WRONG.turned;
        return n + OFF;
      };
      forget(way);
      way.wrong = Infinity;
      again(way, wrong);
      for (let k = 0; k < STEPS; k += 1) if (!better(way, wrong, STEP)) break;
      put(way.at);
      sums.set(arm, way.wrong);
    }
  return { pose, wrong: Math.max(...sums.values()) };
}

interface Measured {
  /** How long an upper arm is, and how far from its wrist a hand goes in under the other arm. */
  readonly long: number;
  readonly toHand: number;
  /** How thick what is below its bend is, and its hand, from the middle out. */
  readonly thick: number;
  readonly thickHand: number;
  readonly thickWrist: number;
}
function measured(arm: Arm, skeleton: Skeleton): Measured {
  const [root, mid, tip] = [arm.root, arm.mid, arm.tip].map((j) => boundAt(skeleton, j)) as [
    vec3,
    vec3,
    vec3,
  ];
  const inBind = quat.create();
  const turn = mat4.fromValues(
    ...(skeleton.inverseBind.subarray(arm.tip * 16, arm.tip * 16 + 16) as unknown as Parameters<
      typeof mat4.fromValues
    >),
  );
  mat4.getRotation(inBind, mat4.invert(turn, turn) as mat4);
  quat.normalize(inBind, inBind);
  const points = vec3.transformQuat(vec3.create(), arm.points, inBind);
  const looks = vec3.transformQuat(vec3.create(), arm.looks, inBind);
  const place = (i: number): vec3 => vec3.fromValues(...three(arm.asks.at, i * 3));
  const on = (is: 0 | 1): vec3[] =>
    [...arm.isEnd].flatMap((end, i) => (end === is ? [place(i)] : []));
  const hand = on(1);
  const far = Math.max(
    0.02,
    ...hand.map((v) => vec3.dot(vec3.subtract(vec3.create(), v, tip), points)),
  );
  const thick = thickness(on(0), mid, tip, 0.3);
  const fore = unit(vec3.subtract(vec3.create(), tip, mid));
  return {
    long: vec3.distance(root, mid),
    toHand: far - thick * GOES_IN,
    thick,
    thickWrist: thickness(
      [...on(0), ...hand],
      vec3.scaleAndAdd(vec3.create(), tip, fore, -AT_WRIST),
      vec3.scaleAndAdd(vec3.create(), tip, fore, AT_WRIST / 2),
      0,
    ),
    thickHand: flatness(hand, tip, points, looks, far),
  };
}
/** How far some places are from the line between two on the average, but for those before so much of the way. */
function thickness(places: readonly vec3[], from: vec3, to: vec3, begins: number): number {
  const line = vec3.subtract(vec3.create(), to, from);
  const long = vec3.length(line);
  vec3.normalize(line, line);
  const all = places.flatMap((place) => {
    const v = vec3.subtract(vec3.create(), place, from);
    const along = vec3.dot(v, line);
    if (along < long * begins || along > long * 0.95) return [];
    return [vec3.length(vec3.scaleAndAdd(v, v, line, -along))];
  });
  return all.length === 0 ? 0.02 : all.reduce((sum, x) => sum + x, 0) / all.length;
}

/** Half of how thick a hand is from its palm to its back, which is not how wide it is: that of most of its places from its palm's end on. */
function flatness(
  hand: readonly vec3[],
  wrist: vec3,
  points: vec3,
  looks: vec3,
  far: number,
): number {
  const across = hand
    .map((place) => vec3.subtract(vec3.create(), place, wrist))
    .filter((v) => vec3.dot(v, points) > far * 0.35 && vec3.dot(v, points) < far * 0.8)
    .map((v) => vec3.dot(v, looks))
    .sort((a, b) => a - b);
  const at = (share: number): number => across[Math.floor(share * (across.length - 1))] ?? 0;
  return Math.max(0.008, (at(0.9) - at(0.1)) / 2);
}

/** To its own side, up and ahead, for one of two arms, in the body as it was bound. */
function axesOf(skeleton: Skeleton, arm: Arm, other: Arm): { side: vec3; up: vec3; ahead: vec3 } {
  const at = (joint: number): vec3 => boundAt(skeleton, joint);
  const side = unit(vec3.subtract(vec3.create(), at(arm.root), at(other.root)));
  let first = arm.beside;
  while ((skeleton.joints[first]?.parent ?? -1) >= 0) first = skeleton.joints[first]?.parent ?? 0;
  const up = across(vec3.subtract(vec3.create(), at(arm.beside), at(first)), side);
  const back = vec3.fromValues(...three(arm.pole, 0));
  const ahead = across(across(vec3.negate(back, back), side), up);
  return { side, up, ahead };
}

const unit = (v: vec3): vec3 => vec3.normalize(vec3.create(), v);
/** What is left of a direction square to another, as long as 1. */
const across = (v: vec3, line: vec3): vec3 =>
  unit(vec3.scaleAndAdd(vec3.create(), v, line, -vec3.dot(v, line)));
const three = (from: ArrayLike<number>, o: number): [number, number, number] => [
  from[o] ?? 0,
  from[o + 1] ?? 0,
  from[o + 2] ?? 0,
];
const four = (from: ArrayLike<number>, o: number): [number, number, number, number] => [
  ...three(from, o),
  from[o + 3] ?? 1,
];
function isUnder(skeleton: Skeleton, joint: number, above: number): boolean {
  for (let up = joint; up >= 0; up = skeleton.joints[up]?.parent ?? -1)
    if (up === above) return true;
  return false;
}
/** Where a place on a body is in the pose its skeleton is in. */
function placed({ at, joints }: Points, i: number, palette: Float32Array, out: vec3): void {
  const m = palette.subarray((joints[i] ?? 0) * 16, (joints[i] ?? 0) * 16 + 16);
  vec3.transformMat4(out, three(at, i * 3), m as unknown as mat4);
}
const PLACE = vec3.create();
const HIT = new Float64Array(5);
const ONE = new Float32Array(4);
