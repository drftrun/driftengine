import { describe, expect, it } from 'vitest';

import { bakeSolid, farAt } from './solid.ts';
import { boxes } from './fixture.ts';

/** A trunk 0.4 across and 0.2 deep held by joint 0, and a thigh under it, by joint 1, that begins inside of it as they do. */
const TRUNK = [[0, 1, 0], [0.2, 0.3, 0.1], 0] as const;
const THIGH = [[0, 0.5, 0], [0.08, 0.25, 0.08], 1] as const;
const HIT = { far: 0, part: -1, out: new Float64Array(3) };

describe('a body as something solid', () => {
  it('SAYS HOW FAR ANYWHERE NEAR IT IS FROM ITS OUTSIDE, to a millimetre, which way is out and whose part of it that is', () => {
    const solid = bakeSolid([boxes([TRUNK, THIGH])]);
    for (const [at, far, part, out] of [
      [[0.21, 1, 0], 0.01, 0, [1, 0, 0]],
      [[0.19, 1.02, 0.01], -0.01, 0, [1, 0, 0]],
      [[0.22, 1, 0], 0.02, 0, [1, 0, 0]],
      [[0, 1.05, 0.105], 0.005, 0, [0, 0, 1]],
      [[0.03, 1.0, 0.03], -0.07, 0, [0, 0, 1]],
      [[0.06, 0.45, 0.01], -0.02, 1, [1, 0, 0]],
      [[0.01, 0.45, -0.1], 0.02, 1, [0, 0, -1]],
    ] as const) {
      expect(farAt(solid, at[0], at[1], at[2], HIT), String(at)).toBe(true);
      expect(HIT.far, String(at)).toBeCloseTo(far, 3);
      expect(HIT.part, String(at)).toBe(part);
      out.forEach((x, k) => expect(HIT.out[k], String(at)).toBeCloseTo(x, 1));
    }
    expect(farAt(solid, 0.5, 1, 0, HIT)).toBe(false);
    expect(farAt(solid, 9, 9, 9, HIT)).toBe(false);
  });

  it('WHAT IS UNDER ITS CLOTHES IS NOT ITS OUTSIDE: a coat over a trunk is as deep as both', () => {
    const coat = [[0, 1, 0], [0.22, 0.32, 0.12], 0] as const;
    const solid = bakeSolid([boxes([TRUNK]), boxes([coat])]);
    farAt(solid, 0.2, 1, 0, HIT);
    expect(HIT.far).toBeCloseTo(-0.02, 3);
    farAt(solid, 0.15, 1, 0, HIT);
    expect(HIT.far).toBeCloseTo(-0.07, 3);
  });

  it('A BELT IS THERE, thinner than the grid and with air behind it, and nothing goes between it and them', () => {
    /* A strap 2 mm thick, 10 mm in front of the trunk. */
    const strap = [[0, 1, 0.111], [0.1, 0.03, 0.001], 0] as const;
    const solid = bakeSolid([boxes([TRUNK]), boxes([strap], 0.02)]);
    farAt(solid, 0, 1, 0.105, HIT);
    expect(HIT.far).toBeLessThan(-0.004);
    /* And what is in front of it is as far from it as it is. */
    for (const far of [0.002, 0.004, 0.01]) {
      farAt(solid, 0.003, 1.002, 0.112 + far, HIT);
      expect(HIT.far).toBeCloseTo(far, 3);
    }
  });

  it('is solid where it is open: a shirt with no bottom to it and nothing in it', () => {
    const shirt = boxes([TRUNK]);
    /* The bottom of it gone. */
    const { positions, indices } = shirt;
    const kept: number[] = [];
    for (let i = 0; i < indices.length; i += 3) {
      const ys = [0, 1, 2].map((k) => positions[(indices[i + k] ?? 0) * 3 + 1] ?? 0);
      if (Math.max(...ys) > 0.701) kept.push(...indices.subarray(i, i + 3));
    }
    const solid = bakeSolid([{ ...shirt, indices: new Uint32Array(kept) }]);
    farAt(solid, 0.15, 1, 0, HIT);
    expect(HIT.far).toBeCloseTo(-0.05, 3);
  });

  it("a part that is not somebody's own is whose it hangs from: a tail of a coat is the hips'", () => {
    const solid = bakeSolid([boxes([TRUNK, THIGH])], { parts: [0], parents: [-1, 0] });
    farAt(solid, 0.09, 0.45, 0, HIT);
    expect(HIT.part).toBe(0);
  });

  it('keeps no more than what is near it, and says so where there is nothing of it', () => {
    const solid = bakeSolid([boxes([TRUNK, THIGH])]);
    expect(solid.far.byteLength + solid.part.byteLength).toBeLessThan(1_000_000);
    expect(() => bakeSolid([])).toThrow(/nothing/);
    const bare = boxes([TRUNK]);
    delete bare.joints;
    expect(() => bakeSolid([bare])).toThrow(/no joint/);
  });
});
