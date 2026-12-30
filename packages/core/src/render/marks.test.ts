import { expect, test } from 'vitest';
import { Marks, markMesh } from './marks.ts';
import type { Mark } from './marks.ts';

const wall = (x: number, more: Partial<Mark> = {}): Mark => ({
  at: [x, 1, 0],
  facing: [0, 0, 1],
  size: 0.2,
  ...more,
});
const places = ({ data }: Marks): number[] =>
  Array.from({ length: data.count }, (_, i) => Math.round(data.models[i * 16 + 12]! * 1000) / 1000);
const run = (marks: Marks, sec: number): void => {
  for (let t = 0; t < sec; t += 1 / 60) marks.update(1 / 60);
};

test('A STORE HOLDS WHAT IT HOLDS WHATEVER ANOTHER DOES, and when it is full its oldest fade before their room is needed', () => {
  const [holes, steps] = [new Marks({ most: 16 }), new Marks({ most: 16, fadeSec: 1 })];
  for (let i = 0; i < 10; i += 1) holes.lay(wall(i));
  for (let i = 0; i < 18; i += 1) steps.lay(wall(i));
  expect(holes.count).toBe(10);
  /* Two too many: they are there still, and going. */
  steps.update(0.5);
  expect([steps.count, steps.data.alphas[0], steps.data.alphas[1], steps.data.alphas[2]]).toEqual([
    18, 0.5, 0.5, 1,
  ]);
  run(steps, 0.6);
  expect(places(steps)).toEqual(Array.from({ length: 16 }, (_, i) => i + 2));
  run(holes, 100);
  expect(holes.count).toBe(10);
  /* However many are laid at once, there is never more than there is room for. */
  for (let i = 0; i < 500; i += 1) steps.lay(wall(i));
  expect([steps.count, places(steps).at(-1)]).toEqual([steps.data.capacity, 499]);
});

test('IT LIES ON WHAT IT MARKS: flat to it, a hair off it, turned as asked and never inside out', () => {
  const marks = new Marks({ lift: 0.01 });
  marks.lay({ at: [1, 0, 2], facing: [0, 1, 0], size: 0.4, turn: 90 });
  const m = [...marks.data.models.subarray(0, 16)].map((x) => Math.round(x * 1e4) / 1e4 + 0);
  expect(m.slice(8, 11)).toEqual([0, 0.4, 0]);
  expect(m.slice(12, 15)).toEqual([1, 0.01, 2]);
  /* On a floor the picture's up is north, and a quarter turn takes it to the west. */
  expect(m.slice(4, 7)).toEqual([-0.4, 0, 0]);
  for (const facing of [
    [1, 0, 0],
    [0, -1, 0],
    [0.6, 0.8, 0],
    [0, 0, -1],
  ] as const) {
    marks.clear();
    marks.lay({ at: [0, 0, 0], facing, size: 1, turn: 33 });
    const [a, b, c, , d, e, f, , g, h, i] = marks.data.models;
    expect(
      a! * (e! * i! - f! * h!) - b! * (d! * i! - f! * g!) + c! * (d! * h! - e! * g!),
    ).toBeCloseTo(1, 5);
  }
});

test('one that has its time goes when it is over, one is taken away and one goes along with what moves', () => {
  const marks = new Marks({ fadeSec: 0.5 });
  const [wet, kept, taken] = [
    marks.lay(wall(0, { lastsSec: 1 })),
    marks.lay(wall(1)),
    marks.lay(wall(2, { opacity: 0.6 })),
  ];
  marks.take(taken, true);
  expect(places(marks)).toEqual([0, 1]);
  expect(marks.relay(kept, wall(7))).toBe(true);
  run(marks, 1.6);
  expect(places(marks)).toEqual([7]);
  expect([marks.relay(wet, wall(3)), marks.count]).toEqual([false, 1]);
});

test('NOTHING IS SENT TO THE CARD THAT IS THERE ALREADY', () => {
  const marks = new Marks();
  expect([marks.update(1 / 60), marks.update(1 / 60)]).toEqual([true, false]);
  marks.lay(wall(0));
  expect([marks.update(1 / 60), marks.update(1 / 60)]).toEqual([true, false]);
});

test('ITS RELIEF STANDS THE RIGHT WAY UP: the card’s second way runs as the rows of its picture do, downward', () => {
  const { positions: p, normals: n, tangents: t, uvs, indices } = markMesh();
  const [a, b, c] = indices as unknown as [number, number, number];
  const [du, dv] = [b, c].map((v) => [
    uvs![v * 2]! - uvs![a * 2]!,
    uvs![v * 2 + 1]! - uvs![a * 2 + 1]!,
  ]) as [number[], number[]];
  const whole = du[0]! * dv[1]! - dv[0]! * du[1]!;
  /* Where a place goes on the card as v grows, against what the shader makes of the normal and the tangent. */
  const down = [0, 1, 2].map(
    (k) =>
      ((p[c * 3 + k]! - p[a * 3 + k]!) * du[0]! - (p[b * 3 + k]! - p[a * 3 + k]!) * dv[0]!) / whole,
  );
  const [nx, ny, nz] = n as unknown as [number, number, number];
  const [tx, ty, tz, w] = t as unknown as [number, number, number, number];
  const second = [(ny * tz - nz * ty) * w, (nz * tx - nx * tz) * w, (nx * ty - ny * tx) * w];
  expect(second.map((x) => x + 0)).toEqual(down.map((x) => x + 0));
});
