import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { ArmReach } from './armReach.ts';
import type { ArmReachOptions, HowToReach } from './armReach.ts';
import {
  DEG,
  FRAME,
  JOINTS,
  PARTS,
  about,
  apart,
  at,
  copy,
  far,
  seenAt,
  standing,
  turnOf,
} from './fixture.ts';
import type { Q, V } from './fixture.ts';
import { standIn, turns } from './standing.ts';

const M = at(0, 0, 0);
const arm = (options?: ArmReachOptions): ArmReach =>
  new ArmReach(
    new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16)),
    PARTS,
    'left',
    standing(),
    options,
  );
function reached(
  target: V,
  how?: HowToReach,
  options?: ArmReachOptions,
): { pose: Pose; short: number } {
  const pose = standing();
  const short = arm(options).reach(pose, target, FRAME, how);
  return { pose, short };
}
const p = (pose: Pose, name: string): V => seenAt(pose, M, name);
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const angle = (a: V, b: V): number =>
  Math.acos(
    Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))),
  ) * DEG;
/** How far an elbow is from straight. */
const bent = (pose: Pose): number =>
  angle(
    less(p(pose, 'leftForearm'), p(pose, 'leftUpperArm')),
    less(p(pose, 'leftHand'), p(pose, 'leftForearm')),
  );
const inModel = (pose: Pose, name: string): Q => {
  standIn(JOINTS, pose);
  const j = JOINTS.findIndex((one) => one.name === name);
  return Array.from(turns.subarray(j * 4, j * 4 + 4)) as Q;
};
/** How far a hand is from going on as its forearm does, which it did as the body was built. */
function wrist(pose: Pose): number {
  const rest = standing();
  const along = less(p(rest, 'leftHand'), p(rest, 'leftForearm'));
  const [x, y, z, w] = inModel(pose, 'leftHand');
  const cross = (a: V, b: V): V => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const t = cross([x, y, z], along).map((v) => v * 2) as V;
  const u = cross([x, y, z], t);
  const hand = along.map((v, c) => v + w * t[c]! + u[c]!) as V;
  return angle(hand, less(p(pose, 'leftHand'), p(pose, 'leftForearm')));
}

describe('an arm that reaches', () => {
  it('IS THERE BY ITSELF WHERE IT CAN BE, and leaves the trunk as it was to the last bit', () => {
    const target: V = [0.2, 1.2, 0.35];
    const { pose, short } = reached(target);
    expect(far(p(pose, 'leftHand'), target)).toBeLessThan(0.001);
    expect(short).toBe(0);
    for (const name of ['spine', 'chest', 'neck', 'leftCollar', 'rightUpperArm'])
      expect(turnOf(pose, name)).toEqual(turnOf(standing(), name));
  });

  it('LEANS AND TURNS ITS TRUNK FOR WHAT IS FARTHER THAN THE ARM IS LONG, and goes on looking where it looked', () => {
    for (const target of [
      [0.15, 1.3, 0.62],
      [0.72, 1.2, 0.2],
      [-0.2, 1.25, 0.42],
      [0.3, 1.86, 0.15],
    ] as V[]) {
      const { pose, short } = reached(target);
      expect(far(p(pose, 'leftHand'), target), `${target}`).toBeLessThan(0.004);
      expect(short).toBeLessThan(0.004);
      expect(apart(inModel(pose, 'head'), inModel(standing(), 'head'))).toBeLessThan(0.3);
      /* Never pulled out straight for it. */
      expect(bent(pose), `${target}`).toBeGreaterThan(12);
    }
  });

  it('SAYS HOW FAR IT FALLS SHORT OF WHAT IT CANNOT COME TO, and is as near as it goes', () => {
    const target: V = [0.2, 1.3, 1.4];
    const { pose, short } = reached(target);
    expect(short).toBeGreaterThan(0.3);
    expect(short).toBeCloseTo(far(p(pose, 'leftHand'), target), 2);
    expect(bent(pose)).toBeGreaterThan(12);
    /* On the way from the shoulder to it, and not somewhere beside. */
    expect(
      angle(
        less(target, p(pose, 'leftUpperArm')),
        less(p(pose, 'leftHand'), p(pose, 'leftUpperArm')),
      ),
    ).toBeLessThan(0.5);
    expect(reached(target, { trunk: 0 }).short).toBeGreaterThan(short + 0.05);
  });

  it('TURNS ITS ELBOW OUT OF THE WAY OF ITS WRIST, and bends a wrist no farther than one goes', () => {
    const target: V = [0.12, 1.15, 0.35];
    /* A hand that points up, held before the chest, as one that shows its palm. */
    const turn = about([1, 0, 0], -2.4);
    const spared = reached(target, { turn });
    const other = reached(target, { turn }, { spares: 0 });
    expect(far(p(spared.pose, 'leftHand'), target)).toBeLessThan(0.001);
    expect(wrist(spared.pose)).toBeLessThan(wrist(other.pose) - 5);
    /* And one that would have to be bent right back is not. */
    const back = reached([0.2, 1.0, 0.4], { turn: about([1, 0, 0], 1.4) }, { wrist: 60 });
    expect(wrist(back.pose)).toBeLessThan(60.5);
    expect(far(p(back.pose, 'leftHand'), [0.2, 1.0, 0.4])).toBeLessThan(0.001);
  });

  it('KEEPS ITS ELBOW OUT OF ITS OWN BELLY, however the hand before it is held', () => {
    const spots: V[] = [
      [0, 1.1, 0.2],
      [-0.05, 1.05, 0.2],
      [0.05, 1, 0.18],
      [0, 1.25, 0.2],
    ];
    for (const target of spots)
      for (const axis of [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ] as V[])
        for (const by of [-1.6, -0.8, 0.8, 1.6]) {
          const { pose } = reached(target, { turn: about(axis, by) });
          const [x, , z] = p(pose, 'leftForearm');
          expect(
            Math.hypot(x / 0.16, z / 0.12),
            `${target} about ${axis} by ${by}`,
          ).toBeGreaterThan(1);
        }
  });

  it('BRINGS ITS ELBOW OVER WITHIN A MOVEMENT and not within a frame, where a hand is turned at once', () => {
    const one = arm();
    let last: V | null = null;
    let most = 0;
    let went = 0;
    for (let k = 0; k < 60; k += 1) {
      const pose = standing();
      one.reach(pose, [0.12, 1.15, 0.33], FRAME, { turn: about([0, 1, 0], k < 5 ? 1.2 : -1.2) });
      const elbow = p(pose, 'leftForearm');
      if (last !== null) most = Math.max(most, far(elbow, last));
      if (last !== null) went += far(elbow, last);
      last = elbow;
    }
    expect(went).toBeGreaterThan(0.05);
    expect(most).toBeLessThan(0.013);
  });

  it('GOES THERE AND BACK WITHOUT A JOLT, past what it reaches and back again', () => {
    const one = arm();
    let last: Pose | null = null;
    let most = 0;
    for (let k = 0; k <= 180; k += 1) {
      const s = Math.sin((k / 180) * Math.PI);
      const pose = standing();
      one.reach(pose, [0.25 - 0.3 * s, 1.0 + 0.4 * s, 0.25 + 0.75 * s], FRAME, {
        turn: about([1, 0, 0], -1.5 * s),
      });
      if (last !== null)
        for (const { name } of JOINTS)
          most = Math.max(most, apart(turnOf(pose, name), turnOf(last, name)));
      last = copy(pose);
    }
    /* The hand goes at three quarters of a metre a second, for which an elbow that is nearly out opens by seven degrees a frame. */
    expect(most).toBeLessThan(8);
  });

  it('GOES ONLY PART OF THE WAY WHERE IT IS TOLD TO, from nothing at all', () => {
    const none = reached([0.15, 1.3, 0.62], { weight: 0 });
    expect([...none.pose.rotation]).toEqual([...standing().rotation]);
    let last = 0;
    for (const weight of [0.25, 0.5, 0.75, 1]) {
      const { pose } = reached([0.15, 1.3, 0.62], { weight });
      const went = far(p(pose, 'leftHand'), p(standing(), 'leftHand'));
      expect(went).toBeGreaterThan(last + 0.05);
      last = went;
    }
  });

  /** A hand turned over about its own forearm by so much from where that has it. */
  function turnedOver(target: V, by: number): Q {
    const plain = reached(target).pose;
    const ahead = less(p(plain, 'leftHand'), p(plain, 'leftForearm'));
    const long = Math.hypot(...ahead);
    const [x, y, z, w] = about(ahead.map((v) => v / long) as V, by);
    const [a, b, c, d] = inModel(plain, 'leftHand');
    return [
      w * a + x * d + y * c - z * b,
      w * b - x * c + y * d + z * a,
      w * c + x * b - y * a + z * d,
      w * d - x * a - y * b - z * c,
    ];
  }

  it('TURNS A HAND OVER WITH ITS FOREARM, and not by its wrist alone', () => {
    const target: V = [0.2, 1.15, 0.38];
    const turn = turnedOver(target, 1.9);
    const { pose } = reached(target, { turn });
    expect(apart(inModel(pose, 'leftHand'), turn)).toBeLessThan(1);
    expect(far(p(pose, 'leftHand'), target)).toBeLessThan(0.001);
    expect(apart(turnOf(pose, 'leftHand'), [0, 0, 0, 1])).toBeLessThan(85);
  });

  it('and does not throw its forearm from one side to the other where a hand goes right round', () => {
    const target: V = [0.2, 1.15, 0.38];
    const one = arm({ spares: 0 });
    let last: Q | null = null;
    for (let k = 0; k <= 120; k += 1) {
      const pose = standing();
      one.reach(pose, target, FRAME, { turn: turnedOver(target, (k / 120) * 2 * Math.PI) });
      const now = turnOf(pose, 'leftForearm');
      if (last !== null) expect(apart(now, last), `${k}`).toBeLessThan(6);
      last = now;
    }
  });
});
