import { describe, expect, it } from 'vitest';

import { solveTwoBone } from '../ik.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { DEG, PARTS } from './fixture.ts';
import type { V } from './fixture.ts';
import { at, joints, pinches, rest } from './handsFixture.ts';
import { Reading } from './reading.ts';
import { turnInto } from './standing.ts';

const copy = (pose: Pose): Pose => ({
  translation: pose.translation.slice(),
  rotation: pose.rotation.slice(),
  scale: pose.scale.slice(),
});
/** Them with a hand somewhere, its elbow down and out. */
function holding(side: 'left' | 'right', place: V) {
  const skeleton = new Skeleton(joints, new Float32Array(joints.length * 16));
  const pose = copy(rest);
  skeleton.applyPose(pose);
  const s = side === 'left' ? 1 : -1;
  solveTwoBone(
    skeleton,
    pose,
    at(`${side}UpperArm`),
    at(`${side}Forearm`),
    at(`${side}Hand`),
    place,
    [0.5 * s, 0.6, -0.4],
  );
  skeleton.applyPose(pose);
  return { skeleton, pose };
}
const EYES: V = [0, 1.62, 0.1];

describe('a card shown to whoever reads it', () => {
  for (const side of ['left', 'right'] as const) {
    const s = side === 'left' ? 1 : -1;
    const place: V = [0.12 * s, 1.2, 0.32];

    it(`IS TURNED TO THEIR OWN EYES WITH THE WRIST HARDLY BENT: the ${side} hand`, () => {
      const { skeleton, pose } = holding(side, place);
      const reading = new Reading(joints, rest, PARTS, side);
      const out = new Float64Array(4);
      reading.turn(pose, pinches[side], EYES, out);
      expect(reading.slant).toBeLessThan(10);
      /* As far as this elbow leaves it: `PersonBody` has the elbow come along, and it is less. */
      expect(Math.abs(reading.bent)).toBeLessThan(58);
      expect(Math.abs(reading.sideways)).toBeLessThan(14);
      expect(Math.abs(reading.rolled)).toBeLessThan(84);
      /* And it is so in a pose whose hand is turned like that. */
      solveTwoBone(
        skeleton,
        pose,
        at(`${side}UpperArm`),
        at(`${side}Forearm`),
        at(`${side}Hand`),
        place,
        [0.5 * s, 0.6, -0.4],
        { tipTurn: out },
      );
      const [where, turned] = [new Float64Array(3), new Float64Array(4)];
      reading.holds(pose, pinches[side], where, turned);
      const [front, up] = [new Float64Array(3), new Float64Array(3)];
      turnInto(front, 0, turned, 0, 0, 0, 1);
      turnInto(up, 0, turned, 0, 0, 1, 0);
      const to = EYES.map((x, c) => x - where[c]!);
      const long = Math.hypot(...to);
      const facing = to.reduce((sum, x, c) => sum + (x / long) * front[c]!, 0);
      expect(Math.acos(facing) * DEG).toBeLessThan(11);
      /* Upright: its top is up, by more than it leans aside. */
      expect(up[1]).toBeGreaterThan(0.6);
      const across = new Float64Array(3);
      turnInto(across, 0, turned, 0, 1, 0, 0);
      expect(Math.abs(across[1]!)).toBeLessThan(0.16);
    });

    it(`IS SPARED BY THE ANGLE IN THE PINCH: held straight out of the hand the same card bends the ${side} wrist farther`, () => {
      const { pose } = holding(side, place);
      const out = new Float64Array(4);
      const free = new Reading(joints, rest, PARTS, side);
      free.turn(pose, pinches[side], EYES, out);
      const worst = Math.max(
        ...[-80, 80].map((angle) => {
          const told = new Reading(joints, rest, PARTS, side);
          told.turn(pose, pinches[side], EYES, out, angle / DEG);
          return Math.abs(told.bent) / 30 + Math.abs(told.sideways) / 9 + told.slant / 10;
        }),
      );
      expect(Math.abs(free.bent) / 30 + Math.abs(free.sideways) / 9 + free.slant / 10).toBeLessThan(
        worst * 0.6,
      );
    });
  }

  it('KEEPS HOW IT STANDS IN THE PINCH WHILE IT IS READ, and moves with nothing sudden in it as the arm moves', () => {
    const reading = new Reading(joints, rest, PARTS, 'right');
    const angles: number[] = [];
    const bends: number[] = [];
    for (let f = 0; f < 90; f += 1) {
      const t = f / 60;
      const { pose } = holding('right', [
        -0.12 + 0.05 * Math.sin(t * 3),
        1.2 + 0.04 * Math.sin(t * 2),
        0.32,
      ]);
      reading.turn(pose, pinches.right, EYES, new Float64Array(4));
      angles.push(reading.angle);
      bends.push(reading.bent, reading.rolled);
    }
    expect(new Set(angles).size).toBe(1);
    for (let f = 2; f < 90; f += 1)
      for (const k of [0, 1])
        expect(
          Math.abs(bends[f * 2 + k]! - 2 * bends[f * 2 - 2 + k]! + bends[f * 2 - 4 + k]!),
        ).toBeLessThan(0.4);
    /* The next one is found for itself. */
    reading.begin();
    const { pose } = holding('right', [-0.35, 1.05, 0.25]);
    reading.turn(pose, pinches.right, EYES, new Float64Array(4));
    expect(reading.angle).not.toBe(angles[0]);
  });

  it('IS SHOWN TO SOMEBODY ELSE FROM THE SIDE OF THE FINGERS, whose upright it stands by', () => {
    const { pose } = holding('left', [0.15, 1.35, 0.4]);
    const reading = new Reading(joints, rest, PARTS, 'left');
    reading.turn(pose, pinches.left, [0.2, 1.6, 1.6], new Float64Array(4), undefined, true);
    expect(reading.slant).toBeLessThan(12);
    expect(Math.abs(reading.bent)).toBeLessThan(40);
  });
});
