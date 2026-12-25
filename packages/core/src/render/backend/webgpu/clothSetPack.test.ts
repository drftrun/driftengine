import { expect, it } from 'vitest';

import { packCloth } from './clothSolvePack.ts';
import { CLOTH_SET_STATIC_FLOATS, packClothSet } from './clothSetPack.ts';
import type { SkinnedClothSetup } from '@driftengine/physics';

/** A chain of `n` hanging from a pinned particle: links coloured 0, 1, 0, 1 down it. */
function chain(n: number): SkinnedClothSetup {
  const pairs: number[] = [];
  for (let i = 0; i + 1 < n; i++) pairs.push(i, i + 1);
  return {
    positions: new Float32Array(n * 3),
    inverseMass: new Float32Array(n).fill(1).fill(0, 0, 1),
    distance: {
      pairs: new Uint32Array(pairs),
      rest: new Float32Array(n - 1).map((_, k) => k + 1),
      compliance: new Float32Array(n - 1),
    },
    parameters: {},
  };
}

/*
 * **Colour `b` of every garment is one range, and every index is the set's.** A chain of three
 * (links (0,1) colour 0, (1,2) colour 1) and a chain of four ((0,1) 0, (1,2) 1, (2,3) 0) set side by
 * side: the second's particles start at 3, so colour 0 is (0,1) of the first and (3,4), (5,6) of the
 * second, and colour 1 is (1,2) and (4,5) — five records in two ranges. Written by hand from the
 * chains, not read back through `packCloth`.
 */
it("REGROUPS EVERY GARMENT'S CONSTRAINTS BY COLOUR, ITS PARTICLES OFFSET BY WHERE IT STARTS", () => {
  const set = packClothSet([packCloth(chain(3)), packCloth(chain(4))]);
  expect(set.count).toBe(7);
  expect(Array.from(set.distanceBatches)).toEqual([0, 3, 5]);
  const floats = new Float32Array(set.constraints.buffer);
  const record = (r: number) => [
    set.constraints[r * 4],
    set.constraints[r * 4 + 1],
    floats[r * 4 + 2],
  ];
  expect([0, 1, 2, 3, 4].map(record)).toEqual([
    [0, 1, 1],
    [3, 4, 1],
    [5, 6, 3],
    [1, 2, 2],
    [4, 5, 2],
  ]);
  expect(set.garments.map((g) => [g.particleBase, g.count, g.jointBase])).toEqual([
    [0, 3, 0],
    [3, 4, 1],
  ]);
});

/*
 * **A section lies at its start times the set's count, with each garment at its base**: the inverse
 * masses of both chains end to end, the second's unrigged joint the set's joint 1 at weight 1, the
 * pull weights — the first chain's as given, the second's 1 where it names none — and the last
 * section naming each particle's garment.
 */
it("LAYS EACH SECTION END TO END, A GARMENT'S JOINTS OFFSET, AND SAYS WHOSE EACH PARTICLE IS", () => {
  const weighted = { ...chain(3), pullWeights: new Float32Array([0, 0.5, 0.25]) };
  const set = packClothSet([packCloth(weighted), packCloth(chain(4))]);
  const n = set.count;
  expect(set.statics.length).toBe(n * CLOTH_SET_STATIC_FLOATS);
  expect(Array.from(set.statics.subarray(0, n))).toEqual([0, 1, 1, 0, 1, 1, 1]);
  /* Particle 4, the second chain's second: its first influence is joint 1 at weight 1. */
  const influence = 13 * n + 4 * 16;
  expect([set.statics[influence], set.statics[influence + 4]]).toEqual([1, 1]);
  expect(Array.from(set.statics.subarray(29 * n, 30 * n))).toEqual([0, 0.5, 0.25, 1, 1, 1, 1]);
  expect(Array.from(set.statics.subarray(30 * n, 31 * n))).toEqual([0, 0, 0, 1, 1, 1, 1]);
});

it('CARRIES WHAT IS KEPT OUT OF ITSELF AND WHAT TELLS HOW IT IS SQUEEZED, by the particles of the set, for the garments that say so', () => {
  /* Two squares of two triangles each, side by side, the first piece 1 and the second 2, and a garment before it that says nothing. */
  const square = (x: number): number[] => [x, 0, 0, x, 1, 0, x, 1, 1, x, 0, 1];
  const plain = {
    positions: new Float32Array(9),
    inverseMass: new Float32Array(3).fill(1),
    distance: {
      pairs: new Uint32Array([0, 1]),
      rest: new Float32Array([1]),
      compliance: new Float32Array(1),
    },
    parameters: {},
  };
  const told = {
    positions: Float32Array.from([...square(0), ...square(1)]),
    inverseMass: new Float32Array(8).fill(1),
    distance: {
      pairs: new Uint32Array([0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4]),
      rest: new Float32Array(8).fill(1),
      compliance: new Float32Array(8),
    },
    parameters: {},
    selfCollision: {
      triangles: new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]),
      groups: new Uint8Array([1, 1, 1, 1, 2, 2, 2, 2]),
      pairs: [[1, 2]] as const,
      gap: 0.5,
      depth: 0.25,
      near: 0.125,
    },
    strain: { uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]) },
  };
  const set = packClothSet([packCloth(plain), packCloth(told)]);
  const floats = new Float32Array(set.constraints.buffer);
  expect(set.asks).toBe(8);
  const ask = (k: number): number[] => [
    ...set.constraints.subarray(set.asksAt + k * 7, set.asksAt + k * 7 + 4),
  ];
  /* Particle 0 of the second garment is 3 of the set. The first piece is asked of the second's two triangles, which come first. */
  expect([ask(0)[0], ask(0)[2], ask(0)[3]]).toEqual([3, 0, 2]);
  expect([ask(4)[0], ask(4)[2], ask(4)[3]]).toEqual([7, 2, 4]);
  expect([...floats.subarray(set.asksAt + 4, set.asksAt + 7)]).toEqual([0.5, 0.25, 0.125]);
  expect([...set.constraints.subarray(set.cornersAt, set.cornersAt + 3)]).toEqual([7, 8, 9]);
  /* The garment that says nothing is its own neighbour in all eight, and the other's first particle has its two. */
  expect(set.strainAt).toBeGreaterThan(0);
  const near = (i: number, k: number): number =>
    set.constraints[set.strainAt + i * 24 + k * 3] as number;
  expect([0, 1, 7].map((k) => near(1, k))).toEqual([1, 1, 1]);
  expect([near(3, 0), near(3, 1)].sort()).toEqual([4, 6]);
  const none = packClothSet([packCloth(plain)]);
  expect([none.asks, none.strainAt]).toEqual([0, 0]);
  expect(none.garments[0]?.limits).toBe(0);
  expect(set.garments[1]?.limits).toBe(8);
});

it('CARRIES EVERY TRIANGLE THAT DOES NOT TURN INSIDE OUT BY EACH OF ITS CORNERS, by the particles of the set, for the garments that say so', () => {
  const plain = chain(3);
  /* A square of two triangles, a metre to a side, whose corners 0 and 2 are in both. */
  const told = {
    ...chain(4),
    positions: Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]),
    upright: { triangles: new Uint32Array([0, 1, 2, 0, 2, 3]) },
  };
  const set = packClothSet([packCloth(plain), packCloth(told)]);
  const floats = new Float32Array(set.constraints.buffer);
  const n = set.count;
  /* The first garment's three have none; the second's have two, one, two and one. */
  expect([...set.constraints.subarray(set.uprightAt, set.uprightAt + n + 1)]).toEqual([
    0, 0, 0, 0, 2, 3, 5, 6,
  ]);
  const record = (r: number): number[] => {
    const at = set.uprightAt + n + 1 + r * 3;
    return [...set.constraints.subarray(at, at + 2), floats[at + 2] as number];
  };
  /* Particle 2 of the garment is 5 of the set: after it come 0 and 1 in the first, 3 and 0 in the second. A tenth of twice half a square metre each. */
  const tenth = Math.fround(0.1);
  expect([record(3), record(4)]).toEqual([
    [3, 4, tenth],
    [6, 3, tenth],
  ]);
  expect([set.garments[0]?.limits, set.garments[1]?.limits]).toEqual([0, 16]);
  expect(packClothSet([packCloth(plain)]).uprightAt).toBe(0);
});
