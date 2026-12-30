import { describe, expect, it } from 'vitest';

import type { MeshData } from '@driftengine/drft';

import { litresOf } from './hollow.ts';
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

/** A trunk as a tube with round ends to it or none, 28 centimetres across and 60 long, held by one joint, whose faces look out or in. */
function trunk(wide: number, { isOpen = false, looksIn = false, joint = 0 } = {}): MeshData {
  const positions: number[] = [];
  const indices: number[] = [];
  const [round, rows] = [32, 24];
  const rings = isOpen ? rows : rows + 12;
  for (let r = 0; r <= rings; r += 1) {
    /* Up the side of it, with half a ball at both ends where it is closed. */
    const [y, out] = isOpen
      ? [0.7 + (0.6 * r) / rings, wide]
      : r < 6
        ? [0.7 - wide * Math.cos((r / 6) * (Math.PI / 2)), wide * Math.sin((r / 6) * (Math.PI / 2))]
        : r > rows + 6
          ? [
              1.3 + wide * Math.sin(((r - rows - 6) / 6) * (Math.PI / 2)),
              wide * Math.cos(((r - rows - 6) / 6) * (Math.PI / 2)),
            ]
          : [0.7 + (0.6 * (r - 6)) / rows, wide];
    for (let a = 0; a < round; a += 1) {
      const angle = (a / round) * 2 * Math.PI;
      positions.push(Math.cos(angle) * out, y, Math.sin(angle) * out);
    }
  }
  for (let r = 0; r < rings; r += 1)
    for (let a = 0; a < round; a += 1) {
      const [p, q] = [r * round + a, r * round + ((a + 1) % round)];
      const [up, over] = [p + round, q + round];
      indices.push(...(looksIn ? [p, q, up, q, over, up] : [p, up, q, q, up, over]));
    }
  const n = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(n * 3),
    colors: new Float32Array(n * 3).fill(1),
    emissive: new Float32Array(n),
    joints: new Float32Array(n * 4).map((_, i) => (i % 4 === 0 ? joint : 0)),
    weights: new Float32Array(n * 4).map((_, i) => (i % 4 === 0 ? 1 : 0)),
    indices: new Uint32Array(indices),
  };
}
/** A shirt that wide: open at both ends, two millimetres thick, with the side that looks at who wears it. */
const shirt = (wide: number): MeshData[] => [
  trunk(wide, { isOpen: true }),
  trunk(wide - 0.002, { isOpen: true, looksIn: true }),
];

describe('somebody in two-sided clothes', () => {
  /* 0.14 across its half: a tube of 0.6 metres is 36.9 litres, and a ball for its two ends 11.5. Of 32 sides it is 0.6 % less. */
  const [TUBE, ENDS] = [36.7, 11.4];
  const said: string[] = [];
  const hears = (hollow: { readonly says: string }): void => void said.push(hollow.says);

  it('IS SOLID, however many they wear and whether or not there is skin under them', () => {
    const plain = bakeSolid([trunk(0.14)], { hears });
    expect(Math.abs(litresOf(plain) - TUBE - ENDS)).toBeLessThan(1);
    for (const [name, worn] of [
      ['a shirt', shirt(0.14)],
      ['a vest over a shirt', [...shirt(0.13), ...shirt(0.14)]],
      ['three of them', [...shirt(0.125), ...shirt(0.132), ...shirt(0.14)]],
    ] as const) {
      const solid = bakeSolid(worn, { hears });
      /* Up the middle all of it is inside, and at each end, where a shirt is open, the rim of it is what is nearest. */
      for (let y = 0.9; y <= 1.1; y += 0.05) {
        expect(farAt(solid, 0.001, y, 0.002, HIT), `${name} at ${y}`).toBe(true);
        expect(Math.abs(HIT.far + 0.14), `${name} at ${y}`).toBeLessThan(0.004);
      }
      expect(litresOf(solid), name).toBeGreaterThan(TUBE * 0.95);
      /* And with skin under them they are what they are outside. */
      const dressed = bakeSolid([trunk(0.12), ...worn], { hears });
      expect(litresOf(dressed), name).toBeGreaterThan(TUBE * 0.95);
      farAt(dressed, 0.139, 1, 0, HIT);
      expect(Math.abs(HIT.far + 0.001), name).toBeLessThan(5e-4);
    }
    expect(said).toEqual([]);
  });

  it('A FINGER IS AS THIN AS A COAT AND STAYS AS IT IS: both of its sides look away from its bone', () => {
    const finger = bakeSolid([trunk(0.005)], { cell: 0.002, hears });
    farAt(finger, 0, 1, 0, HIT);
    expect(HIT.far).toBeCloseTo(-0.005, 3);
    expect(said).toEqual([]);
  });

  it('AND WHERE THEY ARE HOLLOW ALL THE SAME IT IS SAID, how many litres of how many and of which part', () => {
    /* A coat thicker than any cloth: its two sides are two surfaces. */
    const thick = [trunk(0.14, { isOpen: true }), trunk(0.12, { isOpen: true, looksIn: true })];
    const solid = bakeSolid(thick, { hears, names: ['chest'] });
    expect(litresOf(solid)).toBeLessThan(TUBE / 2);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/hollow.*"chest"/);
    const [, own, all] = /([\d.]+) litres.*?([\d.]+)/.exec(said[0]!)!;
    expect(Number(own)).toBeCloseTo(litresOf(solid), 0);
    /* Seen from its middle a tube without its ends is two thirds of one that has them. */
    expect(Math.abs(Number(all) - (TUBE * 2) / 3)).toBeLessThan(1);
  });
});
