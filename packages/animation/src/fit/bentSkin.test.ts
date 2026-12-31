import { describe, expect, it } from 'vitest';

import { farFrom } from '../touch/thingOf.ts';
import { BentSkin } from './bentSkin.ts';

/** A ball of so many rings, whose seam is cut as a skin's is: its first and last column are in one place. */
function ball(
  rings: number,
  wide: (y: number) => number,
): { positions: Float32Array; indices: Uint32Array } {
  const at: number[] = [];
  const indices: number[] = [];
  const round = rings * 2;
  for (let r = 0; r <= rings; r += 1)
    for (let c = 0; c <= round; c += 1) {
      const [up, turn] = [(Math.PI * r) / rings, (2 * Math.PI * c) / round];
      const w = 0.1 * wide(Math.cos(up));
      at.push(
        w * Math.sin(up) * Math.cos(turn),
        0.1 * Math.cos(up),
        w * Math.sin(up) * Math.sin(turn),
      );
      if (r === rings || c === round) continue;
      const v = r * (round + 1) + c;
      indices.push(v, v + 1, v + round + 1, v + 1, v + round + 2, v + round + 1);
    }
  return { positions: Float32Array.from(at), indices: Uint32Array.from(indices) };
}

describe('a piece of skin that is bent anew', () => {
  it('ANSWERS AS A THING THAT WAS MADE OF IT DOES, in the pose it began in and in the next', () => {
    const [round, bent] = [ball(12, () => 1), ball(12, (y) => 1 + 0.6 * y)];
    const skin = new BentSkin(round.positions, round.indices);
    for (const pose of [round, bent]) {
      skin.bends(pose.positions);
      const far = farFrom(pose, 0.05);
      let asked = 0;
      for (let x = -0.14; x <= 0.14; x += 0.031)
        for (let y = -0.13; y <= 0.13; y += 0.029)
          for (let z = -0.14; z <= 0.14; z += 0.033) {
            const is = far(x, y, z);
            if (Math.abs(is) >= 0.05) continue;
            asked += 1;
            expect(skin.far(x, y, z, 0.05)).toBeCloseTo(is, 6);
          }
      expect(asked).toBeGreaterThan(150);
    }
    /* By hand: a ball of ten centimetres, two outside of it and two in it, and nothing within reach. */
    skin.bends(round.positions);
    expect(skin.far(0, 0.12, 0, 0.05)).toBeCloseTo(0.02, 6);
    expect(skin.far(0, 0.08, 0, 0.05)).toBeCloseTo(-0.02, 2);
    expect(skin.far(0, 0.3, 0, 0.05)).toBe(0.05);
  });
});
