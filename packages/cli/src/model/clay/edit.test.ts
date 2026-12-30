import { expect, test } from 'vitest';
import { done } from '../steps.ts';
import { meshOf } from '../step.ts';
import { ball, solidVolume } from '../../../test/model.ts';
import { Clay } from './clay.ts';
import { bevel, carry, fill, finer, flatRound, inset, loop, merge, pull } from './edit.ts';

const box = async (): Promise<Clay> =>
  new Clay(meshOf(await done({ meshes: [] }, { do: 'box', size: [1, 1, 1], at: [0, 0, 0] }), 0));
/** The flat side that faces a way. */
const side = (clay: Clay, way: readonly [number, number, number]): Set<number> =>
  flatRound(
    clay,
    clay.met(
      [way[0] * 5 + 0.01, 0.5 + way[1] * 5 + 0.02, way[2] * 5 + 0.03],
      way.map((x) => -x),
    )!.triangle,
  );
const pointAt = (clay: Clay, x: number, y: number, z: number): number => {
  const p = clay.nearest(x, y, z);
  expect(
    Math.hypot(clay.at[p * 3]! - x, clay.at[p * 3 + 1]! - y, clay.at[p * 3 + 2]! - z),
  ).toBeLessThan(1e-4);
  return p;
};
/** Closed, and each edge gone along once each way: no hole, and no face inside out. */
function isWhole(clay: Clay): boolean {
  const once = new Set<string>();
  for (let t = 0; t < clay.triangles; t += 1) {
    if (clay.gone.has(t)) continue;
    for (let k = 0; k < 3; k += 1) {
      const key = `${clay.point(t, k)}>${clay.point(t, (k + 1) % 3)}`;
      if (once.has(key)) return false;
      once.add(key);
    }
  }
  return [...once].every((key) => once.has(key.split('>').reverse().join('>')));
}
const volume = (clay: Clay): number => solidVolume(clay.mesh());

test('A FACE PULLED OUT HAS WALLS BEHIND IT, and pushed in it is a hollow', async () => {
  const clay = await box();
  const top = side(clay, [0, 1, 0]);
  expect(top.size).toBe(2);
  pull(clay, top, 0.5);
  expect(isWhole(clay)).toBe(true);
  expect(volume(clay)).toBeCloseTo(1.5, 5);
  pull(clay, inset2(clay, side(clay, [0, 1, 0]), 0.2), -0.3);
  expect(isWhole(clay)).toBe(true);
  /* A shaft of 0.6 by 0.6 and 0.3 deep. */
  expect(volume(clay)).toBeCloseTo(1.5 - 0.6 * 0.6 * 0.3, 5);
});
function inset2(clay: Clay, piece: Set<number>, much: number): Set<number> {
  inset(clay, piece, much);
  return piece;
}

test('AN EDGE TAKEN OFF TAKES A PRISM OFF, its ends cut into the faces there', async () => {
  const clay = await box();
  bevel(clay, [[pointAt(clay, 0.5, 1, 0.5), pointAt(clay, -0.5, 1, 0.5)]], 0.2);
  expect(isWhole(clay)).toBe(true);
  expect(volume(clay)).toBeCloseTo(1 - 0.2 * 0.2 * 0.5, 5);
  /* Round in many steps it is nearly the parabola that touches both faces, which leaves a third of the square beside it where a slope leaves half. */
  const round = await box();
  bevel(round, [[pointAt(round, 0.5, 1, 0.5), pointAt(round, -0.5, 1, 0.5)]], 0.2, 12);
  expect(isWhole(round)).toBe(true);
  expect(volume(round)).toBeCloseTo(1 - (0.2 * 0.2) / 6, 3);
});

test('ALL TWELVE EDGES OF A BOX, and the corners are closed by what is between them', async () => {
  for (const steps of [1, 3]) {
    const clay = await box();
    const edges: [number, number][] = [];
    for (const a of [-0.5, 0.5])
      for (const b of [-0.5, 0.5])
        edges.push(
          [pointAt(clay, -0.5, a + 0.5, b), pointAt(clay, 0.5, a + 0.5, b)],
          [pointAt(clay, a, 0, b), pointAt(clay, a, 1, b)],
          [pointAt(clay, a, b + 0.5, -0.5), pointAt(clay, a, b + 0.5, 0.5)],
        );
    bevel(clay, edges, 0.1, steps);
    expect(isWhole(clay), `${steps} steps`).toBe(true);
    const v = volume(clay);
    /* Twelve prisms of 0.8 with half a square of 0.1 for an end, and at each corner what three planes through a cube of 0.1 leave of it: a sixth. */
    if (steps === 1) expect(v).toBeCloseTo(1 - 12 * 0.8 * 0.005 - 8 * (0.001 * (5 / 6)), 5);
    else {
      expect(v).toBeGreaterThan(1 - 12 * 0.8 * 0.005 - 0.007);
      expect(v).toBeLessThan(1 - 12 * 0.8 * 0.002);
    }
  }
});

test('A LINE CUT ROUND GOES ACROSS EVERY SQUARE AND COMES BACK, and changes no shape', async () => {
  const clay = await box();
  const made = loop(clay, [pointAt(clay, 0.5, 0, 0.5), pointAt(clay, 0.5, 1, 0.5)], 0.25);
  expect(isWhole(clay)).toBe(true);
  expect(volume(clay)).toBeCloseTo(1, 6);
  /* One on each upright edge and one on each slant between, all of them a quarter of the way up. */
  expect(made.size).toBe(8);
  for (const p of made) expect(clay.at[p * 3 + 1]).toBeCloseTo(0.25, 5);
});

test('a hole is closed, points become one, and a piece is made finer', async () => {
  const clay = await box();
  const top = side(clay, [0, 1, 0]);
  const open = clay;
  open.drop(top);
  expect(isWhole(open)).toBe(false);
  expect(fill(open, new Set([pointAt(open, 0.5, 1, 0.5)]))).toBe(1);
  expect(isWhole(open)).toBe(true);
  expect(volume(open)).toBeCloseTo(1, 5);
  /* The top drawn to one point over its middle is a pyramid on the same foot: a third of the box and nothing else. */
  const roof = await box();
  merge(
    roof,
    new Set(
      [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ].map(([x, z]) => pointAt(roof, x!, 1, z!)),
    ),
  );
  expect(isWhole(roof)).toBe(true);
  expect(volume(roof)).toBeCloseTo(1 / 3, 5);
  const fine = await box();
  const was = fine.triangles;
  finer(fine, side(fine, [0, 1, 0]));
  expect(isWhole(fine)).toBe(true);
  expect(volume(fine)).toBeCloseTo(1, 6);
  expect(fine.triangles).toBe(was + 2 * 3 + 4);
});

test('WHAT IS PULLED KEEPS ITS BONES, its face and its picture', () => {
  const clay = new Clay(ball());
  const first = clay.met([0.3, 0.3, 5], [0, 0, -1])!.triangle;
  const piece = flatRound(clay, first, 14);
  pull(clay, piece, 0.2);
  expect(isWhole(clay)).toBe(true);
  const { positions, weights, morphTargets, uvs, normals } = clay.mesh();
  const n = positions.length / 3;
  expect([
    weights!.length / 4,
    morphTargets!.length / 3,
    uvs!.length / 2,
    normals.length / 3,
  ]).toEqual([n, n, n, n]);
  for (let v = 0; v < n; v += 1) expect(weights![v * 4]! + weights![v * 4 + 1]!).toBeCloseTo(1, 5);
});

test('a point that is moved takes what is near along the surface with it, less the farther it is', () => {
  const clay = new Clay(ball());
  const p = clay.nearest(0, 1, 0);
  const was = clay.at.slice();
  carry(clay, new Set([p]), ([x, y, z]) => [x, y + 0.3, z], 0.5);
  expect(clay.at[p * 3 + 1]! - was[p * 3 + 1]!).toBeCloseTo(0.3, 5);
  const up = (q: number): number => clay.at[q * 3 + 1]! - was[q * 3 + 1]!;
  const [near, far] = [clay.nearest(0, 0.98, 0.17), clay.nearest(0, 0.7, 0.7)];
  expect(up(near)).toBeGreaterThan(0.15);
  expect(up(near)).toBeLessThan(0.3);
  expect(up(far)).toBe(0);
});

test('an edge that was cut in two is taken off as one, with nothing between its halves', async () => {
  const clay = await box();
  loop(clay, [pointAt(clay, 0.5, 0, 0.5), pointAt(clay, 0.5, 1, 0.5)], 0.25);
  const middle = pointAt(clay, 0.5, 0.25, 0.5);
  bevel(
    clay,
    [
      [pointAt(clay, 0.5, 0, 0.5), middle],
      [middle, pointAt(clay, 0.5, 1, 0.5)],
    ],
    0.2,
    3,
  );
  expect(isWhole(clay)).toBe(true);
  const once = await box();
  bevel(once, [[pointAt(once, 0.5, 0, 0.5), pointAt(once, 0.5, 1, 0.5)]], 0.2, 3);
  expect(volume(clay)).toBeCloseTo(volume(once), 5);
});

test('EVERYTHING THAT IS DONE CAN BE TAKEN BACK, one after another, and gone on from', async () => {
  const clay = await box();
  const was = clay.mesh();
  const acts: (() => void)[] = [
    () => void pull(clay, side(clay, [0, 1, 0]), 0.5),
    () => void inset(clay, side(clay, [0, 1, 0]), 0.2),
    () => void bevel(clay, [[pointAt(clay, 0.5, 0, 0.5), pointAt(clay, -0.5, 0, 0.5)]], 0.1, 3),
    () => clay.drop(side(clay, [1, 0, 0])),
    () => void fill(clay, new Set([pointAt(clay, 0.5, 1, -0.5)])),
    () => void loop(clay, [pointAt(clay, -0.5, 0, -0.5), pointAt(clay, 0.5, 0, -0.5)], 0.3),
    () => merge(clay, new Set([pointAt(clay, 0.5, 1.5, 0.5), pointAt(clay, -0.5, 1.5, 0.5)])),
  ];
  const states = [was];
  for (const act of acts) {
    clay.begin();
    act();
    expect(clay.end()).toBe(true);
    states.push(clay.mesh());
  }
  for (let i = acts.length - 1; i >= 0; i -= 1) {
    expect(clay.undo()).toBe(true);
    const [now, before] = [clay.mesh(), states[i]!];
    expect([now.indices, now.positions, now.colors], `act ${i}`).toEqual([
      before.indices,
      before.positions,
      before.colors,
    ]);
    /* Which way it faces is worked out anew, in another order, and may differ in the last digit. Of the corners a face has: the others are left out as it is written. */
    for (const c of new Set(now.indices))
      for (let k = 0; k < 3; k += 1)
        expect(now.normals[c * 3 + k]).toBeCloseTo(before.normals[c * 3 + k]!, 5);
  }
  pull(clay, side(clay, [0, 1, 0]), 0.5);
  expect(isWhole(clay)).toBe(true);
  expect(volume(clay)).toBeCloseTo(1.5, 5);
});
