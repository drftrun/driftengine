import { expect, it } from 'vitest';

import { JOINTS, PARTS, of, standing } from './fixture.ts';
import type { Outline } from './overGround.ts';
import { personBars } from './personBars.ts';

/** Places all round each joint: so far to its sides, so far ahead and behind, and so far on toward what hangs from it. */
const outline = (sides: Readonly<Record<string, readonly [number, number]>>): Outline =>
  JOINTS.map(({ name }) => {
    const found = Object.entries(sides).find(([part]) => name.includes(part));
    if (found === undefined) return new Float32Array(0);
    const [x, z] = found[1];
    return new Float32Array([
      x,
      0,
      0,
      -x,
      0,
      0,
      0,
      0,
      z,
      0,
      0,
      -z,
      x,
      -0.1,
      0,
      -x,
      0.05,
      0,
      0,
      0.05,
      z,
    ]);
  });

it('A PERSON IS LINES AS THICK AS THEY ARE: a trunk that is wider than it is deep is two, side by side', () => {
  const bars = personBars(
    JOINTS,
    PARTS,
    standing(),
    outline({
      hips: [0.17, 0.1],
      spine: [0.1, 0.1],
      Arm: [0.045, 0.045],
      Thigh: [0.08, 0.08],
      head: [0.08, 0.1],
    }),
  );
  const from = (name: string) => bars.filter((bar) => bar.from === of(name));
  const hips = from('hips');
  expect(hips).toHaveLength(2);
  for (const bar of hips) {
    expect(bar.thick).toBeCloseTo(0.1, 2);
    expect(Math.abs(bar.begins![0]!)).toBeCloseTo(0.07, 2);
    expect(bar.to).toBe(of('spine'));
  }
  expect(hips[0]!.begins![0]! * hips[1]!.begins![0]!).toBeLessThan(0);
  expect(from('spine')).toHaveLength(1);
  expect(from('leftUpperArm')[0]?.thick).toBeCloseTo(0.045, 2);
  expect(from('leftUpperArm')[0]?.to).toBe(of('leftForearm'));
  expect(from('rightThigh')[0]?.thick).toBeCloseTo(0.08, 2);
  expect(from('head')).toHaveLength(1);
  /* And what has nothing about it is nothing to lie on. */
  expect(from('chest')).toHaveLength(0);
});
