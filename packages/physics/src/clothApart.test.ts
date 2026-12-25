import { describe, expect, it } from 'vitest';

import { clothApart } from './clothApart.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import { validateClothSetup } from './skinnedClothSetup.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/**
 * Two curtains side by side that hang from their top rows and face each other, half a metre wide and high: the first at x = `left`, of so many threads
 * each way, and the second at `right`. Joint 1 has the lower half of the first, which `pull` draws after it; all of the rest is joint 0's.
 */
function curtains(
  { left = -0.05, right = 0.05, own = 13, its = 9, pull = 900 } = {},
  extra: Partial<SkinnedClothSetup> = {},
): SkinnedClothSetup {
  const positions: number[] = [];
  const mass: number[] = [];
  const pairs: number[] = [];
  const triangles: number[] = [];
  const groups: number[] = [];
  const joints: number[] = [];
  const pulls: number[] = [];
  for (const [n, x, side] of [
    [own, left, 1],
    [its, right, -1],
  ] as const) {
    const first = groups.length;
    for (let r = 0; r < n; r += 1)
      for (let c = 0; c < n; c += 1) {
        const i = first + r * n + c;
        positions.push(x, -r / (2 * (n - 1)), c / (2 * (n - 1)));
        mass.push(r === 0 ? 0 : 1);
        groups.push(side === 1 ? 1 : 2);
        const isLower = side === 1 && r * 2 > n;
        joints.push(isLower ? 1 : 0, 0, 0, 0);
        pulls.push(isLower ? 1 : 0);
        if (c + 1 < n) pairs.push(i, i + 1);
        if (r + 1 < n) pairs.push(i, i + n);
        if (c + 1 === n || r + 1 === n) continue;
        /* The first faces +x and the second −x: each the other. */
        const [a, b, d, e] = [i, i + 1, i + n, i + n + 1];
        if (side === 1) triangles.push(a, b, d, b, e, d);
        else triangles.push(a, d, b, b, d, e);
      }
  }
  const at = (i: number): number[] => positions.slice(i * 3, i * 3 + 3);
  const long = Array.from({ length: pairs.length / 2 }, (_, k) => {
    const [a, b] = [at(pairs[k * 2] as number), at(pairs[k * 2 + 1] as number)];
    return Math.hypot(...a.map((x, c) => x - (b[c] as number)));
  });
  return {
    positions: Float32Array.from(positions),
    inverseMass: Float32Array.from(mass),
    distance: {
      pairs: Uint32Array.from(pairs),
      rest: Float32Array.from(long),
      compliance: new Float32Array(long.length),
    },
    joints: Float32Array.from(joints),
    weights: Float32Array.from(joints, (_, i) => (i % 4 === 0 ? 1 : 0)),
    inverseBind: Float32Array.from([...EYE, ...EYE]),
    pullWeights: Float32Array.from(pulls),
    parameters: { substeps: 2, iterations: 8, damping: -2, pull },
    selfCollision: {
      triangles: Uint32Array.from(triangles),
      groups: Uint8Array.from(groups),
      pairs: [[1, 2]],
    },
    ...extra,
  };
}
const EYE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** Joint 1 so far along x, over so many frames, and held there for as many again. */
function pressed(setup: SkinnedClothSetup, by: number, frames = 60): SkinnedCloth {
  const cloth = new SkinnedCloth(setup);
  const globals = Float32Array.from([...EYE, ...EYE]);
  const model = Float32Array.from(EYE);
  for (let f = 1; f <= frames * 2; f += 1) {
    globals[16 + 12] = by * Math.min(1, f / frames);
    cloth.setPose(globals, model);
    cloth.advance(1 / 60);
  }
  return cloth;
}
/**
 * How far the first curtain is through the second at its worst, by where the second is beside each particle of it: both hang nearly straight down.
 * Their free edges aside, which pass each other: a sleeve has none.
 */
function through(cloth: SkinnedCloth, own = 13, its = 9): number {
  const p = cloth.positions;
  const other = (r: number, c: number): number[] => {
    const i = own * own + r * its + c;
    return [p[i * 3] as number, p[i * 3 + 1] as number, p[i * 3 + 2] as number];
  };
  let most = -Infinity;
  for (let i = own; i < own * own; i += 1) {
    if (i % own < 2 || i % own > own - 3) continue;
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as [number, number, number];
    /* The cell of the other it is beside, by height and by width, and the plane between its corners there. */
    for (let r = 0; r + 1 < its; r += 1)
      for (let c = 0; c + 1 < its; c += 1) {
        const [a, b, d] = [other(r, c), other(r, c + 1), other(r + 1, c)] as [
          [number, number, number],
          [number, number, number],
          [number, number, number],
        ];
        const v = (z - a[2]) / (b[2] - a[2]);
        const w = (a[1] - y) / (a[1] - d[1]);
        if (v < 0 || w < 0 || v + w > 1) continue;
        most = Math.max(most, x - (a[0] + (b[0] - a[0]) * v + (d[0] - a[0]) * w));
      }
  }
  return most;
}

describe('a garment that is kept out of itself', () => {
  it('ONE PIECE STOPS AT ANOTHER AND TAKES IT ALONG, where without being told it goes through', () => {
    const { selfCollision: _, ...untold } = curtains();
    expect(through(pressed(untold, 0.25))).toBeGreaterThan(0.12);
    expect(through(pressed(curtains(), 0.25))).toBeLessThan(0.004);
  });

  it('WHAT IS THROUGH ALREADY COMES OUT ON THE SIDE IT BELONGS TO, and not on the nearer one', () => {
    const setup = curtains({ left: 0.02, right: -0.01 });
    const { selfCollision: _, ...untold } = setup;
    expect(through(pressed(untold, 0))).toBeGreaterThan(0.025);
    const cloth = pressed(setup, 0);
    /* The two are held three centimetres through each other where they hang from, so it is told of the lower half of them. */
    let most = -Infinity;
    for (let r = 7; r < 13; r += 1)
      for (let c = 0; c < 13; c += 1)
        for (let q = 5; q < 9; q += 1)
          most = Math.max(
            most,
            (cloth.positions[(r * 13 + c) * 3] as number) -
              Math.max(
                ...Array.from(
                  { length: 9 },
                  (_x, k) => cloth.positions[(169 + q * 9 + k) * 3] as number,
                ),
              ),
          );
    expect(most).toBeLessThan(0.004);
  });

  it('LEAVES ALONE WHAT IS NEAR ALONG THE CLOTH, however near it is in the air', () => {
    /* One strip of eleven folded in two, its first half one piece and its second the other: the fold is a seam between them. */
    const positions = Array.from({ length: 11 }, (_, i) => [
      [i < 6 ? 0 : 0.002, -Math.abs(5 - i) * 0.04, 0],
      [i < 6 ? 0 : 0.002, -Math.abs(5 - i) * 0.04, 0.04],
    ]).flat(2);
    const pairs: number[] = [];
    const triangles: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      pairs.push(i * 2, i * 2 + 1);
      if (i === 10) continue;
      pairs.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      triangles.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const apart = clothApart({
      positions: Float32Array.from(positions),
      inverseMass: new Float32Array(22).fill(1),
      distance: {
        pairs: Uint32Array.from(pairs),
        rest: new Float32Array(pairs.length / 2).fill(0.04),
        compliance: new Float32Array(pairs.length / 2),
      },
      parameters: {},
      selfCollision: {
        triangles: Uint32Array.from(triangles),
        groups: Uint8Array.from({ length: 22 }, (_, i) => (i < 10 ? 1 : i < 12 ? 0 : 2)),
        pairs: [[1, 2]],
      },
    });
    expect(apart).not.toBeNull();
    const { particles, far, near } = apart as NonNullable<typeof apart>;
    expect(near).toBeCloseTo(0.08, 6);
    /* The first is five threads from the fold and six from the other piece, and the one at the fold two. */
    expect(far[[...particles].indexOf(0)]).toBeCloseTo(0.24, 5);
    expect(far[[...particles].indexOf(8)]).toBeCloseTo(0.08, 5);
  });

  it('a piece that is held where it is does not give way, and the other goes all of it', () => {
    const setup = curtains({ pull: 0 });
    const n = 13 * 13;
    const held = Float32Array.from(setup.inverseMass, (w, i) => (i >= n ? 0 : w));
    const cloth = new SkinnedCloth({
      ...setup,
      inverseMass: held,
      parameters: { gravity: [0, 0, 0] },
    });
    cloth.setPose(Float32Array.from([...EYE, ...EYE]), Float32Array.from(EYE));
    cloth.step();
    for (let i = 13; i < n; i += 1) cloth.positions[i * 3] = 0.06;
    cloth.step();
    for (let i = n; i < held.length; i += 1) expect(cloth.positions[i * 3]).toBeCloseTo(0.05, 6);
    expect(through(cloth)).toBeLessThan(0);
  });

  it('IS REFUSED BY NAME WHERE WHAT WAS SAID OF IT MAKES NO SENSE', () => {
    const good = curtains();
    const said = good.selfCollision as NonNullable<typeof good.selfCollision>;
    const refused = (change: Partial<typeof said>, why: RegExp): void =>
      expect(() => validateClothSetup({ ...good, selfCollision: { ...said, ...change } })).toThrow(
        why,
      );
    refused({ groups: new Uint8Array(3) }, /groups has 3 entries/);
    refused({ triangles: Uint32Array.from([0, 1, 9999]) }, /names particle 9999/);
    refused({ pairs: [[1, 1]] }, /out of itself/);
    refused({ pairs: [[1, 7]] }, /group 7, and no particle/);
    refused({ depth: 0 }, /a depth of 0/);
    expect(() => validateClothSetup(good)).not.toThrow();
  });
});
