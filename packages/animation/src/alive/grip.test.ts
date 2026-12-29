import type { Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { DEG } from './fixture.ts';
import type { V } from './fixture.ts';
import { Grip, barOf, gripOn } from './grip.ts';
import { PoseShapes } from './poseShapes.ts';
import { places, standIn, turnInto, turns } from './standing.ts';

/* A left hand that points down with its palm to −x, four fingers and a thumb of three joints each, and the end of each. */
const FINGERS = [
  ['index', 0.03],
  ['middle', 0.01],
  ['ring', -0.01],
  ['pinky', -0.03],
] as const;
const BUILT: readonly (readonly [string, string | null, V])[] = [
  ['hand', null, [0.3, 0.9, 0]],
  ...FINGERS.flatMap(([name, z]): [string, string, V][] => [
    [`${name}1`, 'hand', [0, -0.09, z]],
    [`${name}2`, `${name}1`, [0, -0.045, 0]],
    [`${name}3`, `${name}2`, [0, -0.028, 0]],
  ]),
  ['thumb1', 'hand', [-0.01, -0.03, 0.035]],
  ['thumb2', 'thumb1', [-0.01, -0.03, 0.025]],
  ['thumb3', 'thumb2', [-0.005, -0.025, 0.012]],
];
const NAMES = BUILT.map(([name]) => name);
const JOINTS: readonly Joint[] = BUILT.map(([name, up]) => ({
  name,
  parent: up === null ? -1 : NAMES.indexOf(up),
}));
const of = (name: string): number => NAMES.indexOf(name);
const open = (): Pose => {
  const pose = createPose(JOINTS.length);
  BUILT.forEach(([, , at], j) => pose.translation.set(at, j * 3));
  return pose;
};
const HAND = {
  hand: 'hand',
  palm: [-1, 0, 0],
  fingers: ['index', 'middle', 'ring', 'pinky', 'thumb'].map((name) =>
    [1, 2, 3].map((k) => `${name}${k}`),
  ),
} as const;
/** Every place there is along the bones of one finger, with half a finger beyond its last joint. */
function along(pose: Pose, name: string): V[] {
  standIn(JOINTS, pose);
  const at = [1, 2, 3].map(
    (k) => [...places.slice(of(`${name}${k}`) * 3, of(`${name}${k}`) * 3 + 3)] as V,
  );
  return at
    .slice(1)
    .flatMap((b, i) =>
      [0, 0.25, 0.5, 0.75, 1].map((t) => at[i]!.map((x, c) => x + (b[c]! - x) * t) as V),
    );
}

/** And along the last of them, which goes on from its joint nearly as far as the one before. */
function last(pose: Pose, name: string): V[] {
  standIn(JOINTS, pose);
  const j = of(`${name}3`);
  const bone = new Float64Array(3);
  const [x, y, z] = BUILT[j]![2];
  turnInto(bone, 0, turns, j * 4, x * 0.8, y * 0.8, z * 0.8);
  return [0.35, 0.7, 1].map((t) => [0, 1, 2].map((c) => places[j * 3 + c]! + bone[c]! * t) as V);
}
describe('a hand round a thing', () => {
  /* A bar across the palm, two and four centimetres thick, told in the hand. */
  const bar = (thick: number) =>
    barOf([-0.012 - thick, -0.085, -0.1], [-0.012 - thick, -0.085, 0.1], thick);

  it('CLOSES UNTIL IT TOUCHES, each finger by itself, round what is thin farther than round what is thick', () => {
    const closed = [0.012, 0.025].map((thick) => {
      const thing = bar(thick);
      const grip = gripOn(JOINTS, open(), HAND, thing);
      const pose = open();
      grip.apply(pose, 1);
      for (const name of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
        const far = along(pose, name).map(([x, y, z]) => thing(x - 0.3, y - 0.9, z));
        /* Its flesh is about its bones, so none of those is nearer than that, and some of it is there. */
        expect(Math.min(...far), `${name} of ${thick}`).toBeGreaterThan(0.005);
        expect(Math.min(...far), `${name} of ${thick}`).toBeLessThan(0.013);
      }
      /* It lies along it with more than one of its bones. */
      const nearest = (all: readonly V[]): number =>
        Math.min(...all.map(([x, y, z]) => thing(x - 0.3, y - 0.9, z)));
      expect(nearest(along(pose, 'middle').slice(0, 5))).toBeLessThan(0.013);
      expect(nearest(last(pose, 'middle'))).toBeLessThan(0.013);
      expect(nearest(last(pose, 'middle'))).toBeGreaterThan(0.005);
      return 2 * Math.acos(Math.abs(pose.rotation[of('middle2') * 4 + 3]!)) * DEG;
    });
    expect(closed[0]).toBeGreaterThan(closed[1]! + 5);
  });

  it('IS A FIST WHERE THERE IS NOTHING IN IT, and as much of either as it is told', () => {
    const fist = gripOn(JOINTS, open(), HAND, null);
    const tip = (weight: number): V => {
      const pose = open();
      fist.apply(pose, weight);
      return along(pose, 'middle').at(-1)!;
    };
    const palm: V = [0.3, 0.84, 0.01];
    const far = (p: V): number => Math.hypot(...p.map((x, c) => x - palm[c]!));
    expect(far(tip(1))).toBeLessThan(0.045);
    expect(far(tip(0.5))).toBeLessThan(far(tip(0)) - 0.01);
    expect(far(tip(0.5))).toBeGreaterThan(far(tip(1)) + 0.005);
    expect(tip(0)).toEqual(along(open(), 'middle').at(-1));
  });

  it('CLOSES A MITTEN TOO, a hand with one joint for all its fingers', () => {
    const mitten = { hand: 'hand', palm: [-1, 0, 0], fingers: [['middle1']] } as const;
    const pose = open();
    gripOn(JOINTS, open(), mitten, null).apply(pose, 1);
    const [, , z, w] = [...pose.rotation.slice(of('middle1') * 4, of('middle1') * 4 + 4)] as [
      number,
      number,
      number,
      number,
    ];
    /* Toward the palm, which looks to −x, by a right angle nearly. */
    expect(-2 * Math.atan2(z, w) * DEG).toBeGreaterThan(80);
    const round = open();
    gripOn(JOINTS, open(), mitten, bar(0.025)).apply(round, 1);
    const by =
      -2 *
      Math.atan2(round.rotation[of('middle1') * 4 + 2]!, round.rotation[of('middle1') * 4 + 3]!) *
      DEG;
    expect(by).toBeGreaterThan(10);
    expect(by).toBeLessThan(70);
  });

  it('GOES FROM ONE GRIP TO ANOTHER BY FINGER, one that pulls a trigger while the rest hold', () => {
    const [holds, pulls] = [
      gripOn(JOINTS, open(), HAND, bar(0.02)),
      gripOn(JOINTS, open(), HAND, null),
    ];
    const pose = open();
    holds.apply(pose, 1);
    const middle = pose.rotation.slice(of('middle1') * 4, of('middle1') * 4 + 4);
    const index = pose.rotation.slice(of('index2') * 4, of('index2') * 4 + 4);
    pulls.apply(pose, 0.5, 0);
    expect(pose.rotation.slice(of('middle1') * 4, of('middle1') * 4 + 4)).toEqual(middle);
    expect(pose.rotation.slice(of('index2') * 4, of('index2') * 4 + 4)).not.toEqual(index);
    expect(holds).toBeInstanceOf(Grip);
  });
});

it('A SHAPE COMES WITH THE POSE IT IS FOR: knuckles as a hand closes, between how far it begins and how far it is all there', () => {
  const shapes = new PoseShapes(JOINTS, open(), [
    { of: ['middle1', 'middle2'], from: 20, to: 140 },
    { of: ['thumb1'], from: 0, to: 40 },
  ]);
  const out = new Float32Array(3).fill(9);
  const pose = open();
  const bend = (name: string, degrees: number): void => {
    const half = degrees / DEG / 2;
    pose.rotation.set([0, 0, Math.sin(half), Math.cos(half)], of(name) * 4);
  };
  shapes.weights(pose, out, 1);
  expect([...out]).toEqual([9, 0, 0]);
  bend('middle1', 40);
  bend('middle2', -40);
  bend('thumb1', 90);
  shapes.weights(pose, out, 1);
  expect(out[1]).toBeCloseTo(0.5, 5);
  expect(out[2]).toBe(1);
});
