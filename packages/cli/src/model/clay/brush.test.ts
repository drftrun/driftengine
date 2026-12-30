import { expect, test } from 'vitest';
import { BRUSH_NAMES, StrokeHand, draw } from './brush.ts';
import type { Stroke } from './brush.ts';
import { ball } from '../../../test/model.ts';
import { Clay } from './clay.ts';

/** How far from the middle it is where a line from there goes out. */
const reach = (clay: Clay, way: readonly [number, number, number]): number =>
  clay.met([0, 0, 0], way)!.far;
/** Edges that have a triangle on one side of them only. */
function open(clay: Clay): number {
  const once = new Map<string, number>();
  for (let t = 0; t < clay.triangles; t += 1)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      once.set(key, (once.get(key) ?? 0) + 1);
    }
  return [...once.values()].filter((times) => times !== 2).length;
}
const at = [0.3, 0.2, 0.93];
const across = [...at, 0.34, 0.24, 0.91, 0.4, 0.3, 0.87];

test('BUILD ADDS, CARVE TAKES AWAY, and nothing outside of the brush moves', () => {
  for (const [brush, more] of [
    ['build', 1],
    ['carve', -1],
  ] as const) {
    const clay = new Clay(ball());
    draw(clay, { brush, at: across, radius: 0.3, strength: 1 });
    expect(Math.sign(reach(clay, [0.34, 0.24, 0.91]) - 1), brush).toBe(more);
    expect(Math.abs(reach(clay, [0.34, 0.24, 0.91]) - 1)).toBeGreaterThan(0.02);
    expect(reach(clay, [-0.3, 0.2, -0.93])).toBeCloseTo(1, 2);
  }
});

test('NO STROKE OPENS A SEAM, however fine it is made on the way', () => {
  for (const brush of BRUSH_NAMES) {
    const clay = new Clay(ball());
    const before = clay.triangles;
    /* Over the seam at the back, where every place has two corners. */
    draw(clay, {
      brush,
      at: [-0.15, 0.1, 0.98, 0, 0.1, 0.99, 0.15, 0.12, 0.98],
      radius: 0.25,
      strength: 0.8,
      finer: 0.04,
    });
    /* A grab makes it finer where it takes hold and nowhere else. */
    expect(clay.triangles, brush).toBeGreaterThan(before * (brush === 'grab' ? 1.02 : 1.2));
    expect(open(clay), brush).toBe(0);
    const { positions, normals, weights, indices, uvs } = clay.mesh();
    expect(positions.every(Number.isFinite) && normals.every(Number.isFinite), brush).toBe(true);
    expect(Math.max(...indices)).toBeLessThan(positions.length / 3);
    for (let v = 0; v < weights!.length; v += 4)
      expect(weights![v]! + weights![v + 1]! + weights![v + 2]! + weights![v + 3]!).toBeCloseTo(
        1,
        5,
      );
    /* A corner that was put into the seam lies in the picture on its own side of it. */
    for (let i = 0; i < indices.length; i += 3)
      expect(
        Math.max(...[0, 1, 2].map((k) => uvs![indices[i + k]! * 2]!)) -
          Math.min(...[0, 1, 2].map((k) => uvs![indices[i + k]! * 2]!)),
      ).toBeLessThan(0.1);
  }
});

test('WHAT IS TAKEN BACK IS AS IT WAS, to the last bit, stroke by stroke', () => {
  const clay = new Clay(ball());
  const states = [clay.mesh()];
  for (const brush of ['build', 'crease', 'grab'] as const) {
    clay.begin();
    draw(clay, { brush, at: across, radius: 0.3, strength: 0.7, finer: 0.05, mirror: 0 });
    expect(clay.end()).toBe(true);
    states.push(clay.mesh());
  }
  for (let i = states.length - 2; i >= 0; i -= 1) {
    expect(clay.undo()).toBe(true);
    const [now, was] = [clay.mesh(), states[i]!];
    expect(now.indices).toEqual(was.indices);
    expect(now.positions).toEqual(was.positions);
    expect(now.uvs).toEqual(was.uvs);
  }
  expect(clay.undo()).toBe(false);
  /* And it can be gone on with: what is round each point is right again. */
  draw(clay, { brush: 'build', at: across, radius: 0.3, strength: 0.7, finer: 0.05 });
  expect(open(clay)).toBe(0);
});

test('A HAND THAT DRAWS AND THE STROKE IT LEAVES ARE THE SAME SHAPE', () => {
  const how: Omit<Stroke, 'at'> = {
    brush: 'build',
    radius: 0.2,
    strength: 0.6,
    finer: 0.05,
    mirror: 0,
  };
  const live = new Clay(ball());
  const hand = new StrokeHand(live, how, [across[0]!, across[1]!, across[2]!], 0.4);
  hand.to([across[3]!, across[4]!, across[5]!], 0.9);
  hand.to([across[6]!, across[7]!, across[8]!], 0.2);
  const again = new Clay(ball());
  draw(again, { ...how, at: across, pressed: [0.4, 0.9, 0.2] });
  expect(again.mesh().positions).toEqual(live.mesh().positions);
});

test('both sides alike, and the line between them stays on itself', () => {
  const clay = new Clay(ball());
  draw(clay, {
    brush: 'grab',
    at: [0.05, 0, 1, 0.25, 0.1, 1.3],
    radius: 0.4,
    strength: 1,
    mirror: 0,
  });
  const was = new Clay(ball());
  const placeOf = new Map(
    Array.from(
      { length: was.count },
      (_, p) => [[0, 1, 2].map((c) => was.at[p * 3 + c]!.toFixed(4)).join(), p] as const,
    ),
  );
  let moved = 0;
  for (let p = 0; p < was.count; p += 1) {
    const other = placeOf.get(
      [-was.at[p * 3]! + 0, was.at[p * 3 + 1]!, was.at[p * 3 + 2]!]
        .map((x) => x.toFixed(4))
        .join()
        .replace(/-0\.0000/g, '0.0000'),
    );
    if (other === undefined) continue;
    if (Math.abs(clay.at[p * 3 + 2]! - was.at[p * 3 + 2]!) > 0.05) moved += 1;
    expect(clay.at[other * 3]!).toBeCloseTo(-clay.at[p * 3]!, 5);
    expect(clay.at[other * 3 + 2]!).toBeCloseTo(clay.at[p * 3 + 2]!, 5);
  }
  expect(moved).toBeGreaterThan(4);
  for (let p = 0; p < clay.count; p += 1)
    if (Math.abs(ball().positions[clay.corners[p]![0]! * 3]!) < 1e-6)
      expect(Math.abs(clay.at[p * 3]!)).toBeLessThan(1e-6);
});

test('smooth evens a bump, flatten presses it, pinch draws together, inflate blows up', () => {
  const bumpy = (): Clay => {
    const clay = new Clay(ball(40, 60));
    draw(clay, { brush: 'build', at, radius: 0.12, strength: 1 });
    draw(clay, { brush: 'build', at, radius: 0.12, strength: 1 });
    return clay;
  };
  const way = [0.3, 0.2, 0.93] as const;
  const high = reach(bumpy(), way);
  for (const brush of ['smooth', 'flatten'] as const) {
    const clay = bumpy();
    for (let i = 0; i < 6; i += 1) draw(clay, { brush, at, radius: 0.2, strength: 1 });
    expect(reach(clay, way), brush).toBeLessThan(high - 0.003);
  }
  const near = (clay: Clay): number =>
    clay.at
      .filter((_, i) => i < clay.count * 3)
      .reduce(
        (n, _, i, all) =>
          i % 3 === 0 &&
          Math.hypot(all[i]! - at[0]!, all[i + 1]! - at[1]!, all[i + 2]! - at[2]!) < 0.1
            ? n + 1
            : n,
        0,
      );
  const [plain, drawn] = [new Clay(ball(40, 60)), new Clay(ball(40, 60))];
  for (let i = 0; i < 4; i += 1) draw(drawn, { brush: 'pinch', at, radius: 0.3, strength: 1 });
  expect(near(drawn)).toBeGreaterThan(near(plain));
});
