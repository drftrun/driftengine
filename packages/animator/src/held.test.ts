import { describe, expect, it } from 'vitest';

import { checkMovement } from './check.ts';
import type { Limits } from './held.ts';
import { LET_BY, heldTo, pastEnds } from './held.ts';
import { makeMovement } from './make.ts';
import type { Movement } from './movement.ts';
import { placeOf, placesOf, turnAt } from './movement.ts';
import type { Part, PersonRig } from './person.ts';
import { PARTS, personRig } from './person.ts';
import type { Q, V } from './turns.ts';
import {
  DEG,
  RAD,
  about,
  across,
  apart,
  back,
  joined,
  long,
  minus,
  quat,
  twistOf,
  unit,
  vec,
} from './turns.ts';

/** Somebody standing, their arms a little out. */
function somebody(): PersonRig {
  const middle: readonly (readonly [string, string | null, V])[] = [
    ['hips', null, [0, 0.905, 0]],
    ['spine', 'hips', [0, 1.02, -0.01]],
    ['chest', 'spine', [0, 1.19, -0.018]],
    ['neck', 'chest', [0, 1.395, -0.026]],
    ['head', 'neck', [0, 1.5, 0.012]],
  ];
  const side: readonly (readonly [string, string, V])[] = [
    ['clavicle', 'chest', [0.022, 1.365, 0.02]],
    ['upperArm', 'clavicle', [0.183, 1.335, -0.018]],
    ['forearm', 'upperArm', [0.288, 1.105, -0.012]],
    ['hand', 'forearm', [0.378, 0.878, 0.055]],
    ['knuckle', 'hand', [0.41, 0.802, 0.111]],
    ['thigh', 'hips', [0.092, 0.865, 0.008]],
    ['shin', 'thigh', [0.138, 0.455, -0.006]],
    ['foot', 'shin', [0.172, 0.085, -0.062]],
    ['toe', 'foot', [0.213, 0.022, 0.06]],
  ];
  const rows: [string, string | null, V][] = middle.map(([n, up, at]) => [n, up, at]);
  for (const [s, k] of [
    ['L', 1],
    ['R', -1],
  ] as const)
    for (const [n, up, [x, y, z]] of side)
      rows.push([`${n}.${s}`, up === 'chest' || up === 'hips' ? up : `${up}.${s}`, [x * k, y, z]]);
  const names = rows.map(([n]) => n);
  return personRig({
    joints: rows.map(([name, up]) => ({ name, parent: up === null ? -1 : names.indexOf(up) })),
    at: rows.flatMap(([, , at]) => at),
    part: Object.fromEntries(PARTS.map((one) => [one, names.indexOf(one)])) as Record<Part, number>,
  });
}

/** Limits of a turn about one line each, in degrees: all that is asked of whoever says how far a joint goes. */
function twists(rig: PersonRig, ends: Partial<Record<Part, readonly [V, number, number]>>): Limits {
  const by = new Map(
    Object.entries(ends).map(([part, end]) => [rig.part[part as Part], end] as const),
  );
  const over = (joint: number, q: Q): readonly [V, number] | null => {
    const end = by.get(joint);
    if (end === undefined) return null;
    const [axis, from, to] = [unit(end[0]), end[1], end[2]];
    const now = twistOf(q, axis) * DEG;
    return [axis, now > to ? now - to : now < from ? now - from : 0];
  };
  return {
    has: (joint) => by.has(joint),
    pastOf: (joint, turn, at = 0) => Math.abs(over(joint, quat(turn, at))?.[1] ?? 0),
    hold(joint, turn, at = 0) {
      const found = over(joint, quat(turn, at));
      if (found === null || found[1] === 0) return 0;
      const kept = joined(quat(turn, at), about(found[0], -found[1] * RAD));
      kept.forEach((x, c) => (turn[at + c] = x));
      return Math.abs(found[1]);
    },
  };
}

const rig = somebody();
const bone = (from: Part, to: Part): V =>
  minus(vec(rig.at, rig.part[to] * 3), vec(rig.at, rig.part[from] * 3));
const at = (m: Movement, f: number, part: Part): V => placeOf(placesOf(m), m, f, rig.part[part]);
const moved = (a: Movement, b: Movement, part: Part): number => {
  const [p, q] = [placesOf(a), placesOf(b)];
  const off = (f: number): number =>
    long(minus(placeOf(p, a, f, rig.part[part]), placeOf(q, b, f, rig.part[part])));
  return Math.max(...Array.from({ length: a.frames }, (_, f) => off(f)));
};
const worst = (m: Movement, limits: Limits): number => Math.max(...pastEnds(m, limits));
/** A hand that goes from its side to the front of its face, with its elbow asked for straight out. */
const REACH = {
  rig,
  poses: [
    { at: 0, pose: {} },
    { at: 24, pose: { rightHand: { at: [-0.1, 1.4, 0.35], elbow: [-1, 0.6, 0] } } },
    { at: 40, pose: {} },
  ],
} as const;

describe('a movement kept to how far joints go', () => {
  it('HAS ITS ELBOW SWUNG ROUND AND ITS HAND WHERE IT WAS, turned as it was', () => {
    const { movement: plain } = makeMovement(REACH);
    const all = Array.from({ length: plain.frames }, (_, f) => {
      const own = joined(
        back(turnAt(plain, f, rig.part['clavicle.R'])),
        turnAt(plain, f, rig.part['upperArm.R']),
      );
      return twistOf(own, unit(bone('upperArm.R', 'forearm.R'))) * DEG;
    });
    /* As far as that arm is turned over at most, less thirty degrees: on whichever side that is. */
    const most = all.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
    const end = most - Math.sign(most) * 30;
    const limits = twists(rig, {
      'upperArm.R': [
        bone('upperArm.R', 'forearm.R'),
        Math.min(end, -180 * Number(most > 0)),
        Math.max(end, 180 * Number(most < 0)),
      ],
    });
    expect(worst(plain, limits)).toBeCloseTo(30, 0);
    const now = heldTo(plain, limits);
    expect(worst(now, limits)).toBeLessThan(LET_BY + 1);
    expect(moved(plain, now, 'hand.R')).toBeLessThan(0.004);
    expect(moved(plain, now, 'forearm.R')).toBeGreaterThan(0.03);
    for (let f = 0; f < now.frames; f += 1)
      expect(
        apart(turnAt(now, f, rig.part['hand.R']), turnAt(plain, f, rig.part['hand.R'])),
      ).toBeLessThan(1e-6);
    /* Nothing else is touched, and no elbow jumps from one frame to the next. */
    for (const part of ['hand.L', 'foot.L', 'foot.R', 'head'] as const)
      expect(moved(plain, now, part)).toBe(0);
    for (let f = 1; f < now.frames; f += 1)
      expect(long(minus(at(now, f, 'forearm.R'), at(now, f - 1, 'forearm.R')))).toBeLessThan(0.06);
  });

  it('A CHEST TURNS NO FARTHER ON ITS HIPS, and both hands stay where they are', () => {
    const { movement: plain } = makeMovement({
      rig,
      poses: [
        { at: 0, pose: {} },
        { at: 20, pose: { chest: [70, 0, 0], leftHand: { at: [0.1, 1.2, 0.35], held: 1 } } },
        { at: 40, pose: {} },
      ],
    });
    const limits = twists(rig, {
      chest: [[0, 1, 0], -20, 20],
      'forearm.L': [[1, 0, 0], -180, 180],
    });
    expect(worst(plain, limits)).toBeGreaterThan(8);
    const now = heldTo(plain, limits);
    expect(worst(now, limits)).toBeLessThan(LET_BY + 1);
    expect(moved(plain, now, 'hand.L')).toBeLessThan(0.01);
    expect(moved(plain, now, 'hand.R')).toBeLessThan(0.01);
    for (const part of ['hand.L', 'hand.R', 'knuckle.L'] as const)
      expect(
        apart(turnAt(now, 20, rig.part[part]), turnAt(plain, 20, rig.part[part])),
      ).toBeLessThan(1e-6);
    expect(moved(plain, now, 'foot.L')).toBeLessThan(1e-9);
  });

  it('what no way round puts right is stopped at its own joint', () => {
    const grip = (much: number) => ({ rightHand: { at: [-0.2, 1.2, 0.4] as const, grip: much } });
    const { movement: plain } = makeMovement({
      rig,
      poses: [
        { at: 0, pose: grip(0) },
        { at: 20, pose: grip(1) },
        { at: 40, pose: grip(0) },
      ],
    });
    const along = unit(bone('hand.R', 'knuckle.R'));
    const row = unit(across([0, 0, 1], along));
    const limits = twists(rig, { 'knuckle.R': [row, -20, 20] });
    expect(worst(plain, limits)).toBeGreaterThan(30);
    const now = heldTo(plain, limits);
    expect(worst(now, limits)).toBeLessThan(LET_BY + 1);
    expect(moved(plain, now, 'hand.R')).toBeLessThan(1e-9);
  });

  it('is the very same movement where nothing is past, or where what is past has no end', () => {
    const { movement: plain } = makeMovement(REACH);
    expect(heldTo(plain, twists(rig, { 'upperArm.R': [[0, 1, 0], -180, 180] }))).toBe(plain);
    expect(heldTo(plain, twists(rig, {}))).toBe(plain);
  });

  it('AND WHAT IS LEFT PAST IS SAID BY WHAT A PERSON CALLS IT, where it is worst, with what to do', () => {
    const { movement: plain } = makeMovement(REACH);
    const limits = twists(rig, { 'forearm.R': [[1, 0, 0], -5, 5], neck: [[0, 1, 0], -180, 180] });
    const found = checkMovement(plain, { limits }).filter(({ wrong }) => wrong === 'past');
    expect(found).toHaveLength(1);
    expect(found[0]?.part).toBe('right elbow');
    expect(found[0]?.says).toMatch(
      /right elbow is turned \d+ degrees farther than one goes at frame \d+/,
    );
    expect(checkMovement(plain).some(({ wrong }) => wrong === 'past')).toBe(false);
  });

  it('a movement that is made with them comes out within them', () => {
    const limits = twists(rig, { chest: [[0, 1, 0], -12, 12] });
    const poses = [
      { at: 0, pose: {} },
      { at: 20, pose: { chest: [60, 0, 0] as const } },
      { at: 40, pose: {} },
    ];
    expect(worst(makeMovement({ rig, poses }).movement, limits)).toBeGreaterThan(8);
    const { movement, findings } = makeMovement({ rig, poses, limits });
    expect(worst(movement, limits)).toBeLessThan(LET_BY * 2);
    expect(findings).toEqual([]);
  });
});
