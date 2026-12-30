import { MeshBuilder } from '@driftengine/core';
import { expect, test } from 'vitest';
import { PARTS, about } from '../alive/fixture.ts';
import type { Q, V } from '../alive/fixture.ts';
import { at, joints, rest } from '../alive/handsFixture.ts';
import { places, standIn, turnInto, turns } from '../alive/standing.ts';
import { createPose } from '../pose.ts';
import { gripFrom, handOn } from './handOn.ts';
import { farFrom } from './thingOf.ts';

const box = new MeshBuilder().addBox([0, 0, 0], [0.1, 0.05, 0.2], [1, 1, 1]).build();
/* A handle of four centimetres across that runs along x. */
const handle = new MeshBuilder()
  .addTube([-0.2, 0, 0, 0.2, 0, 0], [0.02, 0.02], [1, 1, 1], 0, 24)
  .build();
const one = { joints, rest, person: PARTS };
/** One turn after another. */
const times = ([ax, ay, az, aw]: Q, b: ArrayLike<number>): Q => {
  const [bx, by, bz, bw] = [b[0]!, b[1]!, b[2]!, b[3]!];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};

test('HOW FAR A PLACE IS FROM A MESH, less than nought inside of it, by its faces, its edges and its corners', () => {
  const far = farFrom(box);
  expect(far(0, 0.09, 0)).toBeCloseTo(0.04, 6);
  expect(far(0, 0.03, 0)).toBeCloseTo(-0.02, 6);
  expect(far(0.13, 0.09, 0)).toBeCloseTo(0.05, 6);
  expect(far(0.12, 0.07, 0.21)).toBeCloseTo(0.03, 6);
  expect(far(0.099, 0.049, 0.199)).toBeCloseTo(-0.001, 6);
  /* What is too far to matter to a hand is that far and no nearer. */
  expect(far(2, 0, 0)).toBeGreaterThanOrEqual(0.16);
});

test('A HAND IS LAID ROUND A HANDLE: each finger touches it and none is in it, and all of it can be written down', () => {
  const found = handOn(one, 'right', handle, {
    at: [0.02, 0, 0],
    palm: [0, -1, 0],
    fingers: [0, 0, 1],
  });
  expect(found.gaps).toHaveLength(5);
  for (const { finger, mm } of found.gaps) {
    if (/Thumb/.test(finger)) continue;
    expect(mm, finger).toBeGreaterThan(-2.5);
    expect(mm, finger).toBeLessThan(6);
  }
  expect(found.deep).toBeLessThan(5);
  /* The wrist is over the handle and behind it, since the fingers point ahead. */
  expect(found.place[1]).toBeGreaterThan(0.02);
  expect(found.place[2]).toBeLessThan(-0.03);
  const kept = JSON.parse(JSON.stringify(found)) as typeof found;
  const pose = createPose(joints.length);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  gripFrom(joints, kept).apply(pose, 1);
  standIn(joints, pose);
  const tip = joints.findIndex(({ name }) => name === 'rightMiddle3') * 3;
  const hand = joints.findIndex(({ name }) => name === 'rightHand') * 3;
  const open = Math.hypot(...[0, 1, 2].map((c) => rest.translation[tip + c]!));
  expect(open).toBeGreaterThan(0);
  const reach = Math.hypot(...[0, 1, 2].map((c) => places[tip + c]! - places[hand + c]!));
  /* Shut round four centimetres it is nearer to the wrist than when it was open. */
  expect(reach).toBeLessThan(0.15);
});

test('on a flat thing it lies flat, and where there is nothing it says so', () => {
  const flat = handOn(one, 'left', box, {
    at: [0, 0.05, -0.05],
    palm: [0, -1, 0],
    fingers: [0, 0, 1],
  });
  for (const { finger, mm } of flat.gaps)
    if (!/Thumb/.test(finger)) expect(Math.abs(mm), finger).toBeLessThan(6);
  /* Its palm is on it, and the wrist of these hands stands over that by what the ball of a thumb is thick. */
  expect(flat.place[1]).toBeGreaterThan(0.06);
  expect(flat.place[1]).toBeLessThan(0.09);
  expect(() =>
    handOn(one, 'left', box, { at: [1, 0, 0], palm: [0, -1, 0], fingers: [0, 0, 1] }),
  ).toThrow(/nothing of the thing within twelve centimetres of 1, 0, 0/);
});

test('SOMETHING ROUND LIES AT THE ROOTS OF THE FINGERS, and they go round it: in the middle of a palm it makes a claw of them', () => {
  const rail = (thick: number) =>
    new MeshBuilder().addTube([-0.2, 0, 0, 0.2, 0, 0], [thick, thick], [1, 1, 1], 0, 32).build();
  /** How far the middle joint of each finger is from the rail, in metres, and where the roots of the fingers are along the hand from its middle line. */
  const held = (thick: number, how: { at?: V; about?: V }) => {
    const found = handOn(one, 'right', rail(thick), {
      ...how,
      palm: [0, -1, 0],
      fingers: [0, 0, 1],
    });
    const pose = createPose(joints.length);
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    gripFrom(joints, found).apply(pose, 1);
    standIn(joints, pose);
    const h = at('rightHand');
    const back = [0, 1, 2, 3].map((c) => turns[h * 4 + c]! * (c === 3 ? 1 : -1));
    const place = (name: string): V => {
      const j = at(name);
      const p = [0, 1, 2].map((c) => places[j * 3 + c]! - places[h * 3 + c]!);
      const v = new Float64Array(3);
      turnInto(v, 0, back, 0, p[0]!, p[1]!, p[2]!);
      turnInto(v, 0, found.turn, 0, v[0]!, v[1]!, v[2]!);
      return [0, 1, 2].map((c) => v[c]! + found.place[c]!) as V;
    };
    const off = (name: string): number => {
      const [, y, z] = place(name);
      return Math.hypot(y, z) - thick;
    };
    return {
      found,
      joints: ['Index', 'Middle', 'Ring'].map((f) => off(`right${f}2`)),
      roots: ['Index', 'Middle', 'Ring'].map((f) => place(`right${f}1`)[2]),
    };
  };
  for (const thick of [0.0125, 0.019]) {
    const [palm, grip] = [held(thick, { at: [0, 0, 0] }), held(thick, { about: [0, 0, 0] })];
    for (const [k, joint] of grip.joints.entries()) {
      expect(joint).toBeLessThan(0.03);
      expect(joint).toBeLessThan(palm.joints[k]! - 0.003);
    }
    /* The roots are over the rail or a little beyond it, and not three centimetres on. */
    for (const root of grip.roots) {
      expect(root).toBeGreaterThan(-0.002);
      expect(root).toBeLessThan(0.016);
    }
    for (const { finger, mm } of grip.found.gaps)
      if (!/Thumb/.test(finger)) expect(Math.abs(mm), finger).toBeLessThan(3);
    expect(grip.found.deep).toBeLessThan(5);
  }
  /* Nearer to the palm the thicker it is. */
  expect(held(0.03, { about: [0, 0, 0] }).roots[1]!).toBeGreaterThan(
    held(0.0125, { about: [0, 0, 0] }).roots[1]! + 0.005,
  );
  expect(() => held(0.02, { about: [0, 0.1, 0] })).toThrow(/is not in the thing/);
  expect(() => held(0.02, {})).toThrow(/`at`.*`about`/);
});

test('A THUMB LIES ON WHAT THE HAND LIES ON, as near as the fingers do: it neither stands over a table nor goes into it', () => {
  /* As they were built, and with a thumb that hangs under the palm by so many degrees, as a broad hand has it. */
  for (const side of ['left', 'right'] as const)
    for (const hangs of [0, 25, -20]) {
      const bent = createPose(joints.length);
      bent.translation.set(rest.translation);
      bent.rotation.set(rest.rotation);
      bent.scale.set(rest.scale);
      const thumb = at(`${side}Thumb1`) * 4;
      /* About the line that is square to it and to the way this palm looks, which is in toward them. */
      const inward = side === 'left' ? -1 : 1;
      const q = about([0, inward * Math.SQRT1_2, inward * Math.SQRT1_2], (hangs * Math.PI) / 180);
      bent.rotation.set(times(q, bent.rotation.subarray(thumb, thumb + 4)), thumb);
      const { gaps } = handOn({ ...one, rest: bent }, side, box, {
        at: [0, 0.05, -0.05],
        palm: [0, -1, 0],
        fingers: [0, 0, 1],
      });
      const mm = gaps.find(({ finger }) => /Thumb/.test(finger))!.mm;
      expect(Math.abs(mm), `${side} thumb, ${hangs}°`).toBeLessThan(3);
    }
});
