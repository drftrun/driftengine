import { expect, it } from 'vitest';
import { JOINTS, indexOf } from '../people/rig.ts';
import { Homing, standing } from './homing.ts';

const WORLD = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, 1, 1];
/** Somebody whose hips are upright and whose left knee is where it is told, from the hip. */
const with_ = (x: number, y: number, z: number): Float32Array => {
  const out = new Float32Array(JOINTS.length * 16);
  out[indexOf('hips') * 16 + 5] = 1;
  out.set([0, -0.4, 0], indexOf('rightLowerLeg') * 16 + 12);
  out.set([x, y, z], indexOf('leftLowerLeg') * 16 + 12);
  return out;
};

it('stands by the hips and by the knees, whichever is less, however whoever it is is turned', () => {
  expect(standing(with_(0, -0.4, 0), WORLD)).toBeCloseTo(1, 6);
  expect(standing(with_(0, 0, 0.4), WORLD)).toBeCloseTo(0, 6);
  expect(standing(with_(0, 0.4, 0), WORLD)).toBeCloseTo(-1, 6);
  /* Laid on their back by where they are: their own up is along the ground. */
  expect(
    standing(with_(0, -0.4, 0), [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]),
  ).toBeCloseTo(0, 6);
});

it("DRAWS THEIR CLOTHES HOME ONCE THEY STAND AGAIN, and lets them go, and nobody's who never fell", () => {
  const homing = new Homing();
  const over = (seconds: number, stands: number): number[] =>
    Array.from({ length: Math.round(seconds * 60) }, () => homing.update(stands, 1 / 60));
  expect(Math.min(...over(3, 0.9))).toBe(1);
  expect(Math.min(...over(1, -0.1))).toBe(1);
  /* On a knee it waits. */
  expect(Math.min(...over(1, 0.4))).toBe(1);
  const up = over(1, 0.95);
  expect(Math.min(...up)).toBeLessThan(0.06);
  expect(up.at(-1)).toBe(1);
  /* It goes in and out without a jump. */
  expect(Math.max(...up.slice(1).map((one, i) => Math.abs(one - (up[i] as number))))).toBeLessThan(
    0.13,
  );
  expect(Math.min(...over(3, 0.95))).toBe(1);
});
