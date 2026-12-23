/** What a contact bore is found again by its pair and its feature, however many there are of either. */
import { expect, it } from 'vitest';
import { createManifold } from './manifold.ts';
import { ContactConstraints } from './solver.ts';
import { WarmStore } from './warmStore.ts';

/** One manifold a row: its two bodies, and then a feature and what it bore for each of its contacts. */
function bore(rows: readonly (readonly [number, number, ...(readonly [number, number])[]])[]) {
  const c = new ContactConstraints(rows.length + 1);
  for (const [a, b, ...contacts] of rows) {
    c.reserve(contacts.length);
    const k = c.count++;
    c.bodyA[k] = a;
    c.bodyB[k] = b;
    c.pointStart[k] = c.points;
    c.pointCount[k] = contacts.length;
    for (const [feature, impulse] of contacts) {
      const p = c.points++;
      c.featureId[p] = feature;
      c.normalImpulse[p] = impulse;
      c.tangent1Impulse[p] = impulse / 2;
      c.tangent2Impulse[p] = -impulse;
    }
  }
  return c;
}
function asked(store: WarmStore, a: number, b: number, ...features: number[]): number[][] {
  const m = createManifold();
  m.count = features.length;
  m.featureIds.set(features);
  const out = [
    new Float32Array(4).fill(9),
    new Float32Array(4).fill(9),
    new Float32Array(4).fill(9),
  ];
  store.load(a, b, m, ...(out as [Float32Array, Float32Array, Float32Array]));
  return out.map((lane) => Array.from(lane.subarray(0, features.length)));
}

it('ONE PAIR HAS ALL OF ITS MANIFOLDS, as a body in the corner of a room has two walls and a floor', () => {
  const store = new WarmStore();
  store.keep(
    bore([
      [1, 2, [7, 4]],
      [3, 4, [7, 8]],
      [1, 2, [9, 6], [11, 2]],
    ]),
  );
  expect(asked(store, 1, 2, 11, 7, 9, 5)).toEqual([
    [2, 4, 6, 0],
    [1, 2, 3, 0],
    [-2, -4, -6, 0],
  ]);
  expect(asked(store, 3, 4, 7)[0]).toEqual([8]);
  expect(asked(store, 2, 1, 7)[0]).toEqual([0]);
});

it('TELLS APART TWO FEATURES THAT ARE ONE TO A FLOAT, as every point cut from an edge is named past what one holds', () => {
  const [cut, next] = [0x40000000 | 1, 0x40000000 | 2];
  expect(Math.fround(cut)).toBe(Math.fround(next));
  const store = new WarmStore();
  store.keep(bore([[1, 2, [cut, 4], [next, 6], [-(2 ** 31) + 5, 8]]]));
  expect(asked(store, 1, 2, next, cut, -(2 ** 31) + 5, 0x40000000)[0]).toEqual([6, 4, 8, 0]);
});

it('keeps the last tick and nothing of the one before it, and grows for a tick with more in it', () => {
  const store = new WarmStore();
  store.keep(bore([[1, 2, [7, 4]]]));
  const many = Array.from({ length: 700 }, (_, i) => [i, i + 1, [3, i + 1]] as const);
  store.keep(bore(many));
  for (const i of [0, 1, 350, 699]) expect(asked(store, i, i + 1, 3)[0]).toEqual([i + 1]);
  expect(asked(store, 1, 2, 7)[0]).toEqual([0]);
  store.clear();
  expect(asked(store, 0, 1, 3)[0]).toEqual([0]);
});
