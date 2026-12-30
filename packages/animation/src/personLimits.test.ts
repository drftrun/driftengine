import type { Joint } from '@driftengine/drft';
import { quat, vec3 } from 'gl-matrix';
import type { mat3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import type { PersonJoints } from './alive/standing.ts';
import { JointLimits } from './limits.ts';
import { personLimits } from './personLimits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';

type V = [number, number, number];
const RAD = Math.PI / 180;

/** Somebody standing and facing +z, their left to +x: arms down and a little out, or straight out to their sides. */
function somebody(arms: 'down' | 'out'): { names: string[]; up: number[]; at: V[] } {
  const rows: [string, string | null, V][] = [
    ['hips', null, [0, 0.95, 0]],
    ['belly', 'hips', [0, 1.05, 0]],
    ['chest', 'belly', [0, 1.2, 0]],
    ['neck', 'chest', [0, 1.45, 0]],
    ['head', 'neck', [0, 1.55, 0.01]],
  ];
  for (const [side, s] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const arm = (far: number): V =>
      arms === 'out' ? [s * (0.18 + far), 1.4, 0] : [s * (0.18 + far * 0.3), 1.4 - far * 0.954, 0];
    rows.push(
      [`collar.${side}`, 'chest', [s * 0.03, 1.41, 0]],
      [`arm.${side}`, `collar.${side}`, arm(0)],
      [`fore.${side}`, `arm.${side}`, arm(0.28)],
      [`hand.${side}`, `fore.${side}`, arm(0.53)],
      [`finger.${side}`, `hand.${side}`, arm(0.63)],
      [`thigh.${side}`, 'hips', [s * 0.09, 0.9, 0]],
      [`shin.${side}`, `thigh.${side}`, [s * 0.09, 0.48, 0]],
      [`foot.${side}`, `shin.${side}`, [s * 0.09, 0.08, 0]],
      [`toe.${side}`, `foot.${side}`, [s * 0.09, 0.02, 0.13]],
    );
  }
  const names = rows.map(([name]) => name);
  return {
    names,
    up: rows.map(([, up]) => (up === null ? -1 : names.indexOf(up))),
    at: rows.map(([, , at]) => at),
  };
}
const sideOf = (s: string) => ({
  upperArm: `arm.${s}`,
  forearm: `fore.${s}`,
  hand: `hand.${s}`,
  thigh: `thigh.${s}`,
  shin: `shin.${s}`,
  foot: `foot.${s}`,
  toe: `toe.${s}`,
});
const PARTS: PersonJoints = { neck: 'neck', head: 'head', left: sideOf('L'), right: sideOf('R') };

/**
 * Their skeleton, and how to pose it: turns told in the body's own axes about the joint above, whatever its bones are bound with.
 * `wild` binds every joint with a turn of its own.
 */
function body(
  arms: 'down' | 'out',
  wild = false,
  degrees: Parameters<typeof personLimits>[3] = {},
) {
  const { names, up, at } = somebody(arms);
  const joints: Joint[] = names.map((name, j) => ({ name, parent: up[j] as number }));
  const bound = names.map((_, j) => {
    const q = quat.create();
    if (wild) quat.fromEuler(q, j * 37, j * 71 - 40, j * 113);
    return q;
  });
  const rest = createPose(names.length);
  names.forEach((_, j) => {
    const p = up[j] as number;
    const above = p < 0 ? quat.create() : (bound[p] as quat);
    const away = quat.conjugate(quat.create(), above);
    const off = vec3.subtract(vec3.create(), at[j] as V, p < 0 ? [0, 0, 0] : (at[p] as V));
    rest.translation.set(vec3.transformQuat(off, off, away), j * 3);
    rest.rotation.set(quat.multiply(quat.create(), away, bound[j] as quat), j * 4);
  });
  const posed = (turns: Record<string, readonly [axis: V, degrees: number]>): Pose => {
    const pose = createPose(names.length);
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    for (const [name, [axis, degrees]] of Object.entries(turns)) {
      const j = names.indexOf(name);
      /* In the joint above: brought into the body's axes, turned, and back. */
      const p = up[j] as number;
      const above = p < 0 ? quat.create() : (bound[p] as quat);
      const inAbove = vec3.transformQuat(vec3.create(), axis, quat.conjugate(quat.create(), above));
      const by = quat.setAxisAngle(quat.create(), inAbove, degrees * RAD);
      const own = quat.fromValues(
        ...(rest.rotation.subarray(j * 4, j * 4 + 4) as unknown as [
          number,
          number,
          number,
          number,
        ]),
      );
      pose.rotation.set(quat.multiply(by, by, own), j * 4);
    }
    return pose;
  };
  const limits = new JointLimits(
    joints,
    rest,
    personLimits(joints, rest, PARTS, degrees),
    'report',
  );
  /** The joints that are past, by name, and how far, to the degree. */
  const past = (turns: Parameters<typeof posed>[0]): Record<string, number> => {
    limits.apply(posed(turns));
    return Object.fromEntries(
      names.flatMap((name, j) => {
        const far = Math.round(limits.past[j] as number);
        return far > 0 ? [[name, far] as const] : [];
      }),
    );
  };
  return { joints, rest, past, names };
}
const [LEFT, UP, AHEAD]: V[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as V[] as [V, V, V];

describe('how far a person goes', () => {
  const kinds = [
    ['bound with no turns, their arms down', body('down')],
    ['bound with a turn in every bone', body('down', true)],
    ['bound with their arms out', body('out')],
    ['bound with their arms out and a turn in every bone', body('out', true)],
  ] as const;

  it.each(kinds)('STANDING IS NOTHING TO SAY ANYTHING ABOUT, %s', (_, { past }) => {
    expect(past({})).toEqual({});
  });

  it.each(kinds)('A KNEE AND AN ELBOW FOLD ONE WAY, %s', (_, { past }) => {
    /* A thigh lifted and its shin under it; and a leg bent the wrong way, 8 of which are let by. */
    expect(past({ 'thigh.L': [LEFT, -80], 'shin.L': [LEFT, 120] })).toEqual({});
    expect(past({ 'shin.L': [LEFT, -40] })).toEqual({ 'shin.L': 32 });
    expect(past({ 'shin.R': [LEFT, -40] })).toEqual({ 'shin.R': 32 });
    expect(past({ 'shin.L': [AHEAD, 40] })).toEqual({ 'shin.L': 25 });
  });

  it.each(kinds)(
    'a trunk and a neck are turned so far between all of their joints, %s',
    (_, { past }) => {
      expect(past({ belly: [UP, 20], chest: [UP, 20], neck: [UP, 40], head: [UP, 40] })).toEqual(
        {},
      );
      /* 45 in two joints is 22.5 each. */
      expect(past({ chest: [UP, 90] })).toEqual({ chest: 68 });
      expect(past({ head: [UP, -130] })).toEqual({ head: 88 });
      expect(past({ belly: [LEFT, 35], chest: [LEFT, 35] })).toEqual({});
      expect(past({ chest: [LEFT, -60.2] })).toEqual({ chest: 43 });
    },
  );

  it.each(kinds)('a foot is pointed and not rolled right over, %s', (_, { past }) => {
    expect(past({ 'foot.L': [LEFT, 55] })).toEqual({});
    expect(past({ 'foot.L': [AHEAD, 70] })).toEqual({ 'foot.L': 35 });
    expect(past({ 'foot.R': [AHEAD, 70] })).toEqual({ 'foot.R': 35 });
  });

  it('an elbow folds ahead of whoever has their arms down, and not behind them', () => {
    for (const { past } of [kinds[0][1], kinds[1][1]])
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        /* The line it folds about lies across the arm, which hangs a little out. */
        const line: V = [-0.954, -0.3 * s, 0];
        expect(past({ [`fore.${side}`]: [line, 140] })).toEqual({});
        expect(past({ [`fore.${side}`]: [line, -50] })).toEqual({ [`fore.${side}`]: 45 });
      }
  });

  it('A FOREARM GIVES 20 TO ITS SIDE HOWEVER FAR THE ARM IS FOLDED: where a guard is held as well as where it hangs', () => {
    for (const { past } of [kinds[0][1], kinds[1][1]])
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ] as const)
        for (const fold of [0, 45, 90, 110, 125, 140, 150])
          for (const [out, far] of [
            [15, 0],
            [-15, 0],
            [19, 0],
            [30, 10],
            [-30, 10],
          ] as const) {
            /* Leant to its side about the line across it and across that it folds about, and then folded. As a ball, 140 and 15 was 41 past. */
            const lean = quat.setAxisAngle(quat.create(), AHEAD, out * RAD);
            const both = quat.setAxisAngle(quat.create(), [-0.954, -0.3 * s, 0], fold * RAD);
            const axis: V = [0, 0, 0];
            const by = quat.getAxisAngle(axis, quat.multiply(both, both, lean)) / RAD;
            expect([side, fold, out, past({ [`fore.${side}`]: [axis, by] })]).toEqual([
              side,
              fold,
              out,
              far === 0 ? {} : { [`fore.${side}`]: far },
            ]);
          }
  });

  it('AN ARM GOES UP AND ACROSS AND NOT THROUGH ITS OWN BACK, the left one as the right', () => {
    const { past } = kinds[0][1];
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      const arm = `arm.${side}`;
      expect(past({ [arm]: [LEFT, -170] }), 'straight up, by the front').toEqual({});
      expect(past({ [arm]: [AHEAD, 80 * s] }), 'out to the side').toEqual({});
      expect(past({ [arm]: [LEFT, 40] }), 'back').toEqual({});
      expect(past({ [arm]: [LEFT, 110] })[arm], 'up behind the back').toBeGreaterThan(20);
    }
  });

  it.each([
    ['as people were recorded', {}],
    [
      'with one range wherever it points',
      { shoulder: { swing: [115, 105, 95, 105], twist: [-60, 40] } },
    ],
  ] as const)(
    'AN ARM HELD THE SAME WAY IS AS FAR PAST ON EVERY BODY, and on either side of it, %s',
    (_, degrees) => {
      /** The turn that takes how an arm points and folds as it was built to how it is to point and fold, as its axis and degrees. */
      const from = (a: V, fold: V, b: V, folds: V): readonly [V, number] => {
        const frame = (x: V, y: V): quat => {
          const z = vec3.cross(vec3.create(), x, y);
          const m = [...x, ...y, ...(z as unknown as V)] as unknown as mat3;
          return quat.normalize(quat.create(), quat.fromMat3(quat.create(), m));
        };
        const q = quat.multiply(
          quat.create(),
          frame(b, folds),
          quat.invert(quat.create(), frame(a, fold)),
        );
        const axis = vec3.create();
        const angle = quat.getAxisAngle(axis, q);
        return [[...(axis as unknown as V)] as V, angle / RAD];
      };
      const length = Math.hypot(0.3, 0.954);
      const seen: number[][] = [];
      const bodies = (['down', 'out'] as const).flatMap((arms) =>
        [false, true].map((wild) => body(arms, wild, degrees)),
      );
      for (const [kind, { past }] of bodies.entries())
        for (const s of [1, -1] as const) {
          const built: V = kind < 2 ? [(0.3 * s) / length, -0.954 / length, 0] : [s, 0, 0];
          const arm = `arm.${s > 0 ? 'L' : 'R'}`;
          const row: number[] = [];
          for (const [out, high, ahead] of [
            [0.3, -0.2, 0.93],
            [0.8, 0.1, 0.59],
            [0.1, -0.9, -0.42],
          ] as const) {
            const along = vec3.normalize(vec3.create(), [out, high, ahead]) as unknown as V;
            /* Folded every way round it there is, thirty degrees at a time, told as a left one has it and then on its own side. */
            const across = vec3.cross(vec3.create(), along, [0.9, 0.3, -0.3]);
            vec3.normalize(across, across);
            for (let k = 0; k < 12; k += 1) {
              const round = quat.setAxisAngle(quat.create(), along, k * 30 * RAD);
              const [x, y, z] = vec3.transformQuat(vec3.create(), across, round) as unknown as V;
              const turned = from(
                built,
                [0, 0, 1],
                [along[0] * s, along[1], along[2]],
                [x * s, y, z],
              );
              row.push(past({ [arm]: turned })[arm] ?? 0);
            }
          }
          seen.push(row);
        }
      const [first] = seen as [number[]];
      expect(first.filter((x) => x > 5).length).toBeGreaterThan(8);
      expect(first.filter((x) => x === 0).length).toBeGreaterThan(8);
      for (const row of seen)
        row.forEach((x, i) =>
          expect(Math.abs(x - (first[i] as number)), `${i}`).toBeLessThanOrEqual(1),
        );
    },
  );

  it('a leg goes far ahead and out, and little back or across', () => {
    const { past } = kinds[0][1];
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      const thigh = `thigh.${side}`;
      expect(past({ [thigh]: [LEFT, -120] }), 'to the chest').toEqual({});
      expect(past({ [thigh]: [AHEAD, 80 * s] }), 'out').toEqual({});
      expect(past({ [thigh]: [LEFT, 35] }), 'back').toEqual({});
      expect(past({ [thigh]: [LEFT, 90] })[thigh], 'straight back').toBeGreaterThan(25);
      expect(past({ [thigh]: [AHEAD, -80 * s] })[thigh], 'across the other').toBeGreaterThan(15);
    }
  });

  it('TOES BEND UP AS FAR AS A FOOT THAT PUSHES OFF BENDS THEM, on whatever bones, and not to the shin', () => {
    for (const [, { past }] of kinds)
      for (const side of ['L', 'R']) {
        const toe = `toe.${side}`;
        /* Somebody who runs, as they were recorded, has 91 as their foot leaves the ground. */
        expect(past({ [toe]: [LEFT, -91] }), 'pushing off').toEqual({});
        expect(past({ [toe]: [LEFT, -115] })[toe], 'to the shin').toBeCloseTo(20, 0);
        expect(past({ [toe]: [LEFT, 35] }), 'curled').toEqual({});
        expect(past({ [toe]: [LEFT, 60] })[toe], 'under the sole').toBeCloseTo(20, 0);
      }
  });

  it('is somebody else where a part is told in other degrees', () => {
    const { joints, rest } = kinds[0][1];
    const made = personLimits(joints, rest, PARTS, {
      knee: { swing: [100, 0, 0, 0], twist: [0, 0] },
    });
    const knee = made.find(({ joint }) => joints[joint]?.name === 'shin.L');
    expect(knee).toMatchObject({ kind: 'hinge', from: -0, to: 100, play: 0 });
    expect(made).toHaveLength(4 + 2 * 8);
  });
});
