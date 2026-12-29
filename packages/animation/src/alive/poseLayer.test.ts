import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import {
  DEG,
  FRAME,
  JOINTS,
  PARTS,
  about,
  apart,
  of,
  seenAt,
  standing,
  turnOf,
  turned,
  at,
} from './fixture.ts';
import type { Q } from './fixture.ts';
import { PoseLayer } from './poseLayer.ts';
import { standIn, turns } from './standing.ts';
import { StrideTurn } from './strideTurn.ts';

const inBody = (pose: Pose, name: string): Q => {
  standIn(JOINTS, pose);
  return Array.from(turns.subarray(of(name) * 4, of(name) * 4 + 4)) as Q;
};
/** Which way a joint faces round the vertical, in degrees. */
const faces = (pose: Pose, name: string): number => {
  const [x, y, z, w] = inBody(pose, name);
  return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) * DEG;
};

describe('an upper body that does something else than the legs', () => {
  const walk = (): Pose =>
    turned(turned(standing(), 'hips', about([0, 1, 0], 0.4)), 'leftThigh', about([1, 0, 0], -0.5));
  const throws = turned(
    turned(standing(), 'chest', about([0, 1, 0], -0.6)),
    'leftUpperArm',
    about([1, 0, 0], -2),
  );

  it('TAKES EVERYTHING FROM A JOINT UP AND LEAVES THE REST, and is turned as it was made and not as the hips happen to be', () => {
    const pose = walk();
    new PoseLayer(JOINTS, 'spine').over(pose, throws, 1);
    expect(turnOf(pose, 'hips')).toEqual(turnOf(walk(), 'hips'));
    expect(turnOf(pose, 'leftThigh')).toEqual(turnOf(walk(), 'leftThigh'));
    expect(apart(turnOf(pose, 'leftUpperArm'), turnOf(throws, 'leftUpperArm'))).toBeLessThan(0.1);
    expect(apart(inBody(pose, 'chest'), inBody(throws, 'chest'))).toBeLessThan(0.1);
    const along = walk();
    new PoseLayer(JOINTS, 'spine', { isLevel: false }).over(along, throws, 1);
    expect(faces(along, 'chest') - faces(throws, 'chest')).toBeCloseTo(0.4 * DEG, 0);
    const none = walk();
    new PoseLayer(JOINTS, 'spine').over(none, throws, 0);
    expect([...none.rotation]).toEqual([...walk().rotation]);
  });

  it('KEEPS TO THE WAY ROUND IT SET OUT ON, where what is under it passes half a turn from it', () => {
    const layer = new PoseLayer(JOINTS, 'spine');
    let last: Q | null = null;
    for (let k = 0; k <= 60; k += 1) {
      /* The arm under it goes on from a little less than half a turn away to a little more. */
      const pose = turned(standing(), 'leftUpperArm', about([1, 0, 0], 1.0 + (k / 60) * 0.4));
      layer.over(pose, throws, 0.1 + 0.4 * (k / 60));
      const now = turnOf(pose, 'leftUpperArm');
      if (last !== null) expect(apart(now, last), `${k}`).toBeLessThan(4);
      last = now;
    }
  });
});

describe('somebody who walks one way and faces another', () => {
  const run = (
    way: number,
    seconds = 1,
    one = new StrideTurn(JOINTS, PARTS),
  ): { pose: Pose; one: StrideTurn } => {
    let pose = standing();
    for (let k = 0; k < seconds * 60; k += 1) one.step((pose = standing()), way / DEG, FRAME);
    return { pose, one };
  };

  it('HAS THEIR LEGS GO WHERE THEY GO AND THEIR CHEST FACE WHERE THEY FACE', () => {
    for (const way of [45, -80]) {
      const { pose, one } = run(way);
      expect(faces(pose, 'leftThigh')).toBeCloseTo(way, 0);
      expect(faces(pose, 'hips')).toBeCloseTo(way / 2, 0);
      expect(faces(pose, 'chest')).toBeCloseTo(0, 0);
      expect(one.pace).toBe(1);
    }
  });

  it('WALKS BACKWARDS PAST SQUARE TO IT, which is the same steps the other way about, and does not dither there', () => {
    const { pose, one } = run(150);
    expect(one.pace).toBe(-1);
    expect(faces(pose, 'leftThigh')).toBeCloseTo(-30, 0);
    /* Square to it either would do, so it is whichever it was. */
    expect(run(92, 1, one).one.pace).toBe(-1);
    expect(run(92).one.pace).toBe(1);
  });

  it('GOES OVER FROM ONE TO THE OTHER WITHIN A STEP and not within a frame', () => {
    const one = new StrideTurn(JOINTS, PARTS);
    run(80, 1, one);
    let last = 80;
    for (let k = 0; k < 40; k += 1) {
      const pose = standing();
      one.step(pose, -80 / DEG, FRAME);
      const now = faces(pose, 'leftThigh');
      expect(Math.abs(now - last)).toBeLessThan(30);
      last = now;
    }
    expect(last).toBeCloseTo(-80, 0);
    const pose = standing();
    new StrideTurn(JOINTS, PARTS).step(pose, 0, FRAME);
    expect(seenAt(pose, at(0, 0, 0), 'leftToe')).toEqual(
      seenAt(standing(), at(0, 0, 0), 'leftToe'),
    );
  });
});
