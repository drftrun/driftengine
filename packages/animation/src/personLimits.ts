/**
 * How far a person's joints go, for whatever skeleton a person has: told from where the joints are and not from how they are turned,
 * so a rig bound with its arms out, down or half way, and with turns of its own in every bone, gets the same body.
 *
 * What comes back is plain data, for a file or for `JointLimits`. A contortionist, or somebody in armour, is the same list with
 * other numbers in it: `degrees` gives them by part.
 *
 * **The numbers were measured on people and not taken from a table of joints.** Held against the karate recordings that
 * `@driftengine/animator` ships, a shoulder, a hip, an elbow, a trunk or a neck is more than five degrees past them in less than one frame of a
 * thousand, a wrist in 15 and an ankle in 27. A knee is left where a knee is, and is past in 45: a marker on a kneecap sits so that a straight leg is
 * often read as bent ten degrees the wrong way.
 *
 * How far an arm is turned over depends on where it points, and is told so: one behind a back does not do what one in front of a chest
 * does. Where nobody was recorded it is as far as an arm goes at all, so what those people did not do is not taken for what nobody can.
 */
import type { Joint, JointDirection, JointLimit, TwistGrid } from '@driftengine/drft';

import type { JointRef, PersonJoints, SideJoints } from './alive/standing.ts';
import { jointOf, places, standIn, turns } from './alive/standing.ts';
import type { Pose } from './pose.ts';

/** How far a part of a person goes, in degrees: the four ways its bone swings, and how far it is turned about itself. */
export interface PersonDegrees {
  /** Toward the first way named below, away from it, and to the inside and the outside of the body, or to either side. */
  readonly swing: readonly [number, number, number, number];
  readonly twist: readonly [number, number];
  /** And where that depends on which way the bone points: see `TwistGrid`. */
  readonly twists?: TwistGrid;
}
/** The parts whose limits can be told, each from the one above it. */
export type PersonPart =
  'trunk' | 'neck' | 'collar' | 'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle' | 'toes';

/** How far an arm is turned over at all, in degrees: one that is lifted straight up by the front has gone 112 of these. */
const [NO_LESS, NO_MORE] = [-120, 95];
/**
 * How far an upper arm is turned over by where it points, as the karate recordings have it and twenty degrees more: the five rows and
 * six columns of nine by nine where at least a thousand of their frames were. `limits.test.ts` of the editor holds it to them.
 */
const ARM_FROM = [
  [NO_LESS, NO_LESS, -90, NO_LESS, NO_LESS, NO_LESS],
  [NO_LESS, -92, -82, -73, -64, NO_LESS],
  [NO_LESS, -91, -86, -76, -74, -68],
  [NO_LESS, -94, -94, -83, -81, -80],
  [NO_LESS, -77, -97, -84, -84, NO_LESS],
];
const ARM_TO = [
  [NO_MORE, NO_MORE, 45, NO_MORE, NO_MORE, NO_MORE],
  [NO_MORE, 65, 65, 60, 60, NO_MORE],
  [NO_MORE, 62, 72, 64, 59, 81],
  [NO_MORE, 42, 65, 73, 59, 65],
  [NO_MORE, 52, 72, 82, 74, NO_MORE],
];
const around = (rows: readonly (readonly number[])[], rest: number): number[] =>
  Array.from({ length: 81 }, (_, i) => rows[Math.floor(i / 9) - 1]?.[(i % 9) - 1] ?? rest);

/** All of a trunk, from the hips to the chest, and all of a neck, to the head, however many joints either is made of. */
const PERSON: Readonly<Record<PersonPart, PersonDegrees>> = {
  /* Bent ahead, back, and to either side. */
  trunk: { swing: [75, 35, 36, 36], twist: [-45, 45] },
  neck: { swing: [60, 65, 48, 48], twist: [-85, 85] },
  /* Up, down, and ahead and back. */
  collar: { swing: [35, 14, 24, 24], twist: [-20, 20] },
  /* From an arm held out and ahead of its shoulder, a little low: up, down, across the chest, and back. */
  shoulder: {
    swing: [115, 105, 95, 105],
    twist: [NO_LESS, NO_MORE],
    twists: { side: 9, from: around(ARM_FROM, NO_LESS), to: around(ARM_TO, NO_MORE) },
  },
  /*
   * From a straight arm: folded, the wrong way, and out of the plane it folds in. Half of a palm's turning over is here in most rigs, and all of it in some: from palm up to palm down is 170. Each is asked by itself, however far it is folded (`BallLimit.folds`): as a ball it had 20 to its sides straight and next to nothing folded,
   * and a guard that is held up at 140 with its forearm 15 out was told as 41 past, and put right by 13 centimetres of wrist.
   */
  elbow: { swing: [155, 5, 20, 20], twist: [-90, 90] },
  /* From in line with the forearm: to the palm, to the back of the hand, to the little finger, to the thumb. */
  wrist: { swing: [80, 80, 50, 55], twist: [-100, 75] },
  /* From a thigh half lifted: farther ahead, back, across the other, and out. */
  hip: { swing: [95, 90, 60, 135], twist: [-60, 60] },
  /* `swing` is folded and the wrong way, from a straight leg, and the play it has to its sides. */
  knee: { swing: [155, 8, 15, 15], twist: [0, 0] },
  /* From a foot flat under its shin: pointed, drawn up, and turned out and in. Rolled over is its twist. */
  ankle: { swing: [60, 40, 45, 50], twist: [-35, 35] },
  /*
   * Curled under, and up. **Up as far as somebody's weight bends them and not as far as they lift them by themselves**, which is 65 and was the
   * limit: a foot up on its ball is past that, so walks and runs of people who were recorded were said to be past what anybody can do. The
   * farthest of those runs has 91.
   */
  toes: { swing: [40, 95, 0, 0], twist: [0, 0] },
};
/** Where the middle of a shoulder's room is, and of a hip's: out from the body, up, ahead. */
const REACHES: V = [0.62, -0.35, 0.7];
const LIFTS: V = [0.3, -0.72, 0.62];
/**
 * Which way a left elbow folds with its arm in the middle of that room and not turned over at all, and a left knee, out from the body, up and
 * ahead. A twist is counted from there: from how a body was built, one with its arms out and one with them down would not mean the same.
 */
const ELBOW_FOLDS: V = [-0.574, 0.405, 0.711];
const KNEE_FOLDS: V = [0.166, -0.603, -0.78];
/** Under this much of a forearm across its upper arm, an arm was built straight and says nothing of which way it folds. */
const STRAIGHT = 0.1;

type V = readonly [number, number, number];

/**
 * A person's limits, a joint after a joint. `rest` is the pose the skeleton was bound in, standing upright, and `parts` which joint
 * is which. The joints of the spine and the collar bones are found between those that are named.
 */
export function personLimits(
  joints: readonly Joint[],
  rest: Pose,
  parts: PersonJoints,
  degrees: Partial<Readonly<Record<PersonPart, PersonDegrees>>> = {},
): JointLimit[] {
  const told = { ...PERSON, ...degrees };
  standIn(joints, rest);
  /* What is read of a pose is good until the next one is. */
  const [at, turned] = [places.slice(), turns.slice()];
  const of = (ref: JointRef): number => jointOf(joints, ref);
  const p = (j: number): V => [
    at[j * 3] as number,
    at[j * 3 + 1] as number,
    at[j * 3 + 2] as number,
  ];
  /** A direction of the body as it stands, in a joint's own frame. */
  const own = (j: number, v: V): JointDirection => {
    const [x, y, z, w] = [0, 1, 2, 3].map((c) => turned[j * 4 + c] as number) as [
      number,
      number,
      number,
      number,
    ];
    const t = times(cross([-x, -y, -z], v), 2);
    return plus(plus(v, t, w), cross([-x, -y, -z], t));
  };

  const [neck, head] = [of(parts.neck), of(parts.head)];
  const thighs = [of(parts.left.thigh), of(parts.right.thigh)] as const;
  const left = unit(minus(p(thighs[0]), p(thighs[1])));
  const middle = times(plus(p(thighs[0]), p(thighs[1])), 0.5);
  const up = unit(flat(minus(p(neck), middle), left));
  const ahead = cross(left, up);
  /** So far to its own side, up and ahead, for a left one or a right one. */
  const way = (v: V, side: 1 | -1): V =>
    unit(plus(plus(times(left, v[0] * side), up, v[1]), ahead, v[2]));

  const out: JointLimit[] = [];
  /** A ball with its bone and its ways in the body as it stands, and its numbers as a left one has them. */
  const ball = (
    j: number,
    bone: V,
    toward: V,
    { swing: [a, b, c, d], twist: [from, to], twists }: PersonDegrees,
    side: 1 | -1 = 1,
    about?: V,
    off = 0,
    folds = false,
  ): void => {
    const far = (x: number): number => Math.max(-180, Math.min(180, x));
    out.push({
      joint: j,
      kind: 'ball',
      axis: own(j, bone),
      ...(about === undefined ? {} : { about: own(j, about) }),
      toward: own(j, toward),
      swing: side > 0 ? [a, b, c, d] : [a, b, d, c],
      twist: side > 0 ? [far(from - off), far(to - off)] : [far(off - to), far(off - from)],
      ...(twists === undefined ? {} : { twists: gridOf(twists, side, off, far) }),
      ...(folds ? { folds } : {}),
    });
  };
  /** How far a limb is turned over as it was built and lifted to the middle of its room, from what is counted as not at all, in degrees. */
  const built = (bone: V, folds: V, about: V, none: V, side: 1 | -1): number => {
    const told = (v: V): V => [dot(v, left) * side, dot(v, up), dot(v, ahead)];
    const middle = unit(about);
    const its = flat(lifted(told(bone), middle, told(folds)), middle);
    const zero = flat(none, middle);
    return (180 / Math.PI) * Math.atan2(dot(cross(zero, its), middle), dot(zero, its));
  };
  /** The joints from one down to another that hangs from it, the first left out and the last in. */
  const chain = (from: number, to: number): number[] => {
    const all: number[] = [];
    for (let j = to; j >= 0 && j !== from; j = (joints[j] as Joint).parent) all.unshift(j);
    return all;
  };
  const above = (j: number): number[] => chain(-1, j);
  /** The nearest joint that both of two hang from. */
  const meet = (a: number, b: number): number => {
    const mine = new Set(above(a));
    return (
      above(b)
        .filter((j) => mine.has(j))
        .pop() ?? -1
    );
  };
  const shared = (d: PersonDegrees, n: number): PersonDegrees => ({
    swing: d.swing.map((x) => x / n) as unknown as PersonDegrees['swing'],
    twist: [d.twist[0] / n, d.twist[1] / n],
  });

  const hips = meet(thighs[0], thighs[1]);
  const chest = meet(of(parts.left.upperArm), neck);
  const limbs = (one: SideJoints, side: 1 | -1): void => {
    const [upper, fore, hand] = [of(one.upperArm), of(one.forearm), of(one.hand)];
    const collars = chain(chest, upper).slice(0, -1);
    for (const j of collars)
      ball(j, minus(p(upper), p(j)), up, shared(told.collar, collars.length), side);
    const [arm, lower] = [unit(minus(p(fore), p(upper))), unit(minus(p(hand), p(fore)))];
    const bent = flat(lower, arm);
    const folds = long(bent) > STRAIGHT ? bent : ahead;
    const over = built(arm, folds, REACHES, ELBOW_FOLDS, side);
    ball(upper, arm, up, told.shoulder, side, way(REACHES, side), over);
    ball(fore, lower, folds, told.elbow, side, arm, 0, true);
    /* A hand goes where its first finger bone that is not a thumb's does, which is as near to its middle as a list tells. */
    const fingers = joints.flatMap(({ parent }, j) => (parent === hand ? [j] : []));
    const far = Math.max(0, ...fingers.map((j) => long(minus(p(j), p(hand)))));
    const reach = fingers.find((j) => long(minus(p(j), p(hand))) >= far * 0.8);
    const palm = reach === undefined || far < 1e-4 ? lower : unit(minus(p(reach), p(hand)));
    ball(hand, palm, cross(flat(ahead, palm), times(palm, -1)), told.wrist, side);

    const [thigh, shin, foot, toe] = [of(one.thigh), of(one.shin), of(one.foot), of(one.toe)];
    const [high, low] = [unit(minus(p(shin), p(thigh))), unit(minus(p(foot), p(shin)))];
    const round = built(high, times(ahead, -1), LIFTS, KNEE_FOLDS, side);
    ball(thigh, high, ahead, told.hip, side, way(LIFTS, side), round);
    const line = unit(flat(left, high));
    /* How far the leg was built bent, which is how far it is from straight before it turns at all. */
    const bend = (180 / Math.PI) * Math.atan2(dot(cross(high, low), line), dot(high, low));
    const [most, back, play] = told.knee.swing;
    out.push({
      joint: shin,
      kind: 'hinge',
      axis: own(shin, line),
      from: -back - bend,
      to: most - bend,
      play,
    });
    const sole = unit(flat(minus(p(toe), p(foot)), up));
    ball(foot, sole, times(up, -1), told.ankle, side);
    const [curl, lift] = told.toes.swing;
    /* A shoe gives to its sides as well, a little. */
    out.push({
      joint: toe,
      kind: 'hinge',
      axis: own(toe, cross(up, sole)),
      from: -lift,
      to: curl,
      play: 10,
    });
  };

  const spine = chain(hips, chest);
  for (const j of spine) ball(j, up, ahead, shared(told.trunk, spine.length));
  const necks = chain(chest, head);
  for (const j of necks) ball(j, up, ahead, shared(told.neck, necks.length));
  for (const [name, side] of [
    ['left', 1],
    ['right', -1],
  ] as const)
    limbs(parts[name], side);
  return out;
}

/** A grid of twists for one side of the body, counted from how that side was built: the other way about for a right one. */
function gridOf(
  { side: n, from, to }: TwistGrid,
  side: 1 | -1,
  off: number,
  far: (x: number) => number,
): TwistGrid {
  if (side > 0)
    return { side: n, from: from.map((x) => far(x - off)), to: to.map((x) => far(x - off)) };
  const other = (i: number): number => i - (i % n) + (n - 1 - (i % n));
  return {
    side: n,
    from: to.map((_, i) => far(off - (to[other(i)] as number))),
    to: from.map((_, i) => far(off - (from[other(i)] as number))),
  };
}
/** A direction taken along by the shortest turn that brings one onto another. */
function lifted(from: V, onto: V, v: V): V {
  const w = 1 + dot(from, onto);
  if (w < 1e-9) return times(v, -1);
  const u = times(cross(from, onto), 1 / w);
  /* v + 2 u x (u x v + v) / (1 + u2), with u the tangent of half the angle along its axis. */
  const t = times(plus(cross(u, v), v), 2 / (1 + dot(u, u)));
  return plus(v, cross(u, t));
}
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const long = (a: V): number => Math.sqrt(dot(a, a));
const times = (a: V, by: number): V => [a[0] * by, a[1] * by, a[2] * by];
const plus = (a: V, b: V, by = 1): V => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const minus = (a: V, b: V): V => plus(a, b, -1);
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => times(a, 1 / Math.max(long(a), 1e-12));
/** What is left of `a` across `along`, which is of length one. */
const flat = (a: V, along: V): V => plus(a, along, -dot(a, along));
