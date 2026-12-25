/** A body that is never quite still, over a pose that is. */
import type { Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import {
  FRAME,
  JOINTS,
  PARTS,
  about,
  at,
  copy,
  far,
  of,
  seenAt,
  standing,
  turned,
  DEG,
  apart,
  inHalfASecond,
  turnOf,
} from './fixture.ts';
import type { Q } from './fixture.ts';
import { LIMBS } from './limbWeight.ts';
import { QuietBody } from './quietBody.ts';
import type { QuietNow } from './quietBody.ts';
import { standIn, turns } from './standing.ts';
import type { QuietAmounts } from './quietWaves.ts';
import { QUIET } from './quietWaves.ts';

const HERE = at(0, 0, 0);
const NOW: QuietNow = { amount: 1, worn: 0, stands: true, firm: 0 };
const GRIP = [
  { joint: 'leftFingers', about: [0, 0, -1] },
  { joint: 'rightFingers', about: [0, 0, 1] },
] as const;

const angle = (a: Pose, b: Pose, name: string): number => apart(turnOf(a, name), turnOf(b, name));
/** Somebody kept for so many seconds: each picture of them, over a pose that is made again for each. */
function kept(
  seconds: number,
  { pose = standing, now = NOW, seed = 1, dt = FRAME, amounts = {} } = {} as {
    pose?: (t: number) => Pose;
    now?: QuietNow;
    seed?: number;
    dt?: number;
    amounts?: Partial<QuietAmounts>;
  },
): Pose[] {
  const quiet = new QuietBody(JOINTS, PARTS, standing(), { seed, grip: GRIP, amounts });
  return Array.from({ length: Math.round(seconds / dt) }, (_, f) => {
    const one = copy(pose(f * dt));
    quiet.step(one, dt, now);
    return one;
  });
}
const halfSecond = (all: readonly Pose[], name: string): number =>
  inHalfASecond(all.map((pose) => turnOf(pose, name)));

describe('a body that stands', () => {
  it('GOES AS FAR IN HALF A SECOND AS PEOPLE DO WHO STAND AS STILL AS THEY CAN, in each part of it', () => {
    const all = kept(300);
    const near = (name: string, told: number): void => {
      const is = halfSecond(all, name);
      expect(is, name).toBeGreaterThan(told * 0.7);
      expect(is, name).toBeLessThan(told * 1.35);
    };
    /* A trunk is as many joints as its rig has, each with its share of the whole. */
    near('chest', QUIET.trunk / Math.SQRT2);
    near('spine', QUIET.trunk / Math.SQRT2);
    for (const side of ['left', 'right']) {
      near(`${side}Collar`, QUIET.collar);
      near(`${side}UpperArm`, QUIET.upperArm);
      near(`${side}Hand`, QUIET.hand);
      /* The legs give what the hips take, and nobody tells them how much. */
      expect(halfSecond(all, `${side}Thigh`)).toBeGreaterThan(0.4);
      expect(halfSecond(all, `${side}Shin`)).toBeGreaterThan(0.2);
    }
  });

  it('HAS ITS FEET WHERE THEY WERE, on bones as long as they were', () => {
    const [toe, foot] = ['leftToe', 'leftFoot'].map((one) => seenAt(standing(), HERE, one));
    for (const pose of kept(20)) {
      expect(far(seenAt(pose, HERE, 'leftToe'), toe as never)).toBeLessThan(1e-4);
      expect(far(seenAt(pose, HERE, 'leftFoot'), foot as never)).toBeLessThan(1e-3);
      expect(far(seenAt(pose, HERE, 'leftThigh'), seenAt(pose, HERE, 'leftShin'))).toBeCloseTo(
        far(seenAt(standing(), HERE, 'leftThigh'), seenAt(standing(), HERE, 'leftShin')),
        5,
      );
    }
  });

  it('BREATHES, DEEPER AND FASTER THE MORE WORN OUT IT IS, and lying down as well', () => {
    /* With nothing else in it: how far a collar bone goes, and how often it is on its way up. */
    const only = { trunk: 0, collar: 0, upperArm: 0, hand: 0, turns: 0, sways: 0 };
    const breath = (now: Partial<QuietNow>): { far: number; often: number } => {
      const all = kept(60, { now: { ...NOW, ...now }, amounts: only });
      const up = all.map((pose) => seenAt(pose, HERE, 'leftUpperArm')[1]);
      const middle = (Math.max(...up) + Math.min(...up)) / 2;
      let often = 0;
      for (let f = 1; f < up.length; f += 1)
        if ((up[f - 1] as number) < middle && (up[f] as number) >= middle) often += 1;
      return { far: Math.max(...up) - Math.min(...up), often };
    };
    /* And the head over it is as level as it was, however deep the breath. */
    let [nods, leans] = [0, 0];
    for (const pose of kept(20, { now: { ...NOW, worn: 1 }, amounts: only })) {
      standIn(JOINTS, pose);
      nods = Math.max(nods, Math.abs(turns[of('head') * 4] as number) * 2 * DEG);
      leans = Math.max(leans, Math.abs(turns[of('chest') * 4] as number) * 2 * DEG);
    }
    expect(leans).toBeGreaterThan(1);
    expect(nods).toBeLessThan(0.05);
    const [calm, worn, lying] = [breath({}), breath({ worn: 1 }), breath({ stands: false })];
    expect(calm.far).toBeGreaterThan(0.001);
    expect(calm.often).toBeGreaterThan(12);
    expect(calm.often).toBeLessThan(20);
    expect(worn.far).toBeGreaterThan(calm.far * 1.8);
    expect(worn.often).toBeGreaterThan(calm.often * 1.8);
    expect(lying.far).toBeGreaterThan(calm.far * 0.8);
  });

  it('NEVER ADDS UP: an hour of it is no farther from its pose than a minute', () => {
    const quiet = new QuietBody(JOINTS, PARTS, standing(), { seed: 3, grip: GRIP });
    const told = standing();
    let most = 0;
    for (let f = 0; f < 3600 * 20; f += 1) {
      const pose = copy(told);
      quiet.step(pose, 1 / 20, NOW);
      if (f < 3500 * 20) continue;
      for (const name of ['chest', 'leftUpperArm', 'rightHand', 'leftThigh', 'head'])
        most = Math.max(most, angle(pose, told, name));
    }
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThan(16);
  });

  it('LEAVES WHAT IS BUSY ALONE: an arm that swings is where it is told to be, and the other one is as it was', () => {
    const swings = (t: number): Pose =>
      turned(standing(), 'leftUpperArm', about([1, 0, 0], Math.sin(t * 6) * 0.8));
    const all = kept(20, { pose: swings });
    let [busy, idle] = [0, 0];
    all.slice(60).forEach((pose, f) => {
      const told = swings((f + 60) * FRAME);
      /* On its way, and not at either end, where it is slow for a moment and gives a little. */
      if (Math.abs(Math.cos((f + 60) * FRAME * 6)) > 0.7)
        busy = Math.max(busy, angle(pose, told, 'leftUpperArm'));
      idle = Math.max(idle, angle(pose, told, 'rightUpperArm'));
    });
    expect(busy).toBeLessThan(0.8);
    expect(idle).toBeGreaterThan(2);
  });

  it('A LIMB THAT IS FIRM IS HELD, and an amount of none leaves a pose to the last bit once it has come home', () => {
    const held = kept(20, { now: { ...NOW, firm: LIMBS.leftArm | LIMBS.rightArm } });
    for (const pose of held.slice(60)) {
      expect(angle(pose, standing(), 'leftUpperArm')).toBeLessThan(0.05);
      expect(angle(pose, standing(), 'rightHand')).toBeLessThan(0.05);
    }
    const quiet = new QuietBody(JOINTS, PARTS, standing());
    const none = copy(standing());
    expect(quiet.step(none, FRAME, { ...NOW, amount: 0 })).toBe(false);
    expect(none.rotation).toEqual(standing().rotation);
    for (let f = 0; f < 120; f += 1) quiet.step(copy(standing()), FRAME, NOW);
    let [was, jump, last] = [copy(standing()), 0, true];
    quiet.step(was, FRAME, NOW);
    for (let f = 0; f < 240; f += 1) {
      const pose = copy(standing());
      last = quiet.step(pose, FRAME, { ...NOW, amount: 0 });
      jump = Math.max(jump, angle(pose, was, 'leftUpperArm'));
      was = pose;
    }
    expect(jump).toBeLessThan(0.7);
    expect(last).toBe(false);
    expect(was.rotation).toEqual(standing().rotation);
    expect(was.translation).toEqual(standing().translation);
  });

  it('IS THE SAME FILM TWICE, another one for somebody else, and nearly the same at half as many pictures a second', () => {
    const [one, again, other, half] = [
      kept(20),
      kept(20),
      kept(20, { seed: 2 }),
      kept(20, { dt: FRAME * 2 }),
    ];
    expect(again.map((pose) => pose.rotation)).toEqual(one.map((pose) => pose.rotation));
    const between = (a: Pose[], b: Pose[], every: number): number =>
      Math.max(...b.map((pose, f) => angle(pose, a[(f + 1) * every - 1] as Pose, 'leftUpperArm')));
    expect(between(one, other, 1)).toBeGreaterThan(1.5);
    expect(between(one, half, 2)).toBeLessThan(0.35);
  });

  it('DOES THE SAME TO A RIG WHOSE JOINTS ARE TURNED ANY WAY AT REST', () => {
    /* Each joint built with a turn of its own, and everything below it told from there. */
    const own = (j: number): Q => about([0.6, 0, 0.8], 0.4 + j * 0.7);
    const times = (a: Q, b: Q): Q => [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
    ];
    const back = ([x, y, z, w]: Q): Q => [-x, -y, -z, w];
    const odd = (): Pose => {
      const pose = standing();
      JOINTS.forEach(({ parent }, j) => {
        const up: Q = parent < 0 ? [0, 0, 0, 1] : back(own(parent));
        pose.rotation.set(times(up, own(j)), j * 4);
        const [x, y, z] = pose.translation.slice(j * 3, j * 3 + 3) as unknown as [
          number,
          number,
          number,
        ];
        pose.translation.set(times(times(up, [x, y, z, 0]), back(up)).slice(0, 3), j * 3);
      });
      return pose;
    };
    const [plain, turnedOnes] = [
      new QuietBody(JOINTS, PARTS, standing(), { seed: 5 }),
      new QuietBody(JOINTS, PARTS, odd(), { seed: 5 }),
    ];
    for (let f = 0; f < 200; f += 1) {
      const [a, b] = [standing(), odd()];
      plain.step(a, FRAME, NOW);
      turnedOnes.step(b, FRAME, NOW);
      for (const name of ['head', 'leftHand', 'rightHand', 'leftShin', 'rightToe'])
        expect(far(seenAt(a, HERE, name), seenAt(b, HERE, name))).toBeLessThan(1e-4);
    }
  });

  it('FINGERS LET GO BY NO MORE THAN HALF OF WHAT THEY HOLD, so that an open hand is not bent back', () => {
    const shut = 1.6;
    const bent = (pose: Pose): number =>
      2 *
      Math.atan2(
        -(pose.rotation[of('leftFingers') * 4 + 2] as number),
        pose.rotation[of('leftFingers') * 4 + 3] as number,
      );
    const open = kept(60).map(bent);
    expect(Math.min(...open) * DEG).toBeGreaterThan(-2.5);
    const fist = kept(60, {
      pose: () => turned(standing(), 'leftFingers', about([0, 0, -1], shut)),
    }).map(bent);
    expect((shut - Math.min(...fist)) * DEG).toBeGreaterThan(5);
  });

  it('says so where a skeleton has not got what it is asked for', () => {
    const joints: Joint[] = JOINTS.map((one) => ({ ...one }));
    expect(() => new QuietBody(joints, { ...PARTS, neck: 'nape' }, standing())).toThrow('"nape"');
    expect(
      () =>
        new QuietBody(joints, PARTS, standing(), { grip: [{ joint: 'chest', about: [1, 0, 0] }] }),
    ).toThrow('chest');
  });
});
