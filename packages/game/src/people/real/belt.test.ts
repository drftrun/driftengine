import { expect, it } from 'vitest';
import { laidOver } from './belt.ts';

const ROUND = 40;
const WAIST = 0.15;
/** Somebody as round as a barrel in a coat held by joint 1, `cloth` metres farther out than their waist; and a strap round it from four centimetres up to six, as far out as `strap` says, held by joint 2. */
function made(cloth: (x: number, y: number) => number, strap: (x: number) => number) {
  const points: number[] = [];
  const corners: number[] = [];
  const grid = (rows: readonly number[], out: (x: number, y: number) => number): void => {
    const from = points.length / 3;
    for (let x = 0; x < ROUND; x += 1)
      for (const y of rows) {
        const [turn, far] = [(x / ROUND) * Math.PI * 2, WAIST + out(x, y)];
        points.push(Math.sin(turn) * far, y, Math.cos(turn) * far);
      }
    for (let x = 0; x < ROUND; x += 1)
      for (let r = 0; r + 1 < rows.length; r += 1) {
        const i = from + x * rows.length + r;
        const j = from + ((x + 1) % ROUND) * rows.length + r;
        corners.push(i, j, i + 1, j, j + 1, i + 1);
      }
  };
  grid(
    Array.from({ length: 11 }, (_, y) => y / 100),
    cloth,
  );
  const first = points.length / 3;
  grid([0.04, 0.06], strap);
  const count = points.length / 3;
  const weights = new Float32Array(count * 4);
  const joints = new Uint16Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    weights[i * 4] = 255;
    joints[i * 4] = i < first ? 1 : 2;
  }
  const whole = { points: Float32Array.from(points), corners, joints, weights };
  const isStrap = (i: number): boolean => i >= first;
  /** How far out the strap is at its lower edge, so far round. */
  const edge = (x: number): number => {
    const o = (first + x * 2) * 3;
    return Math.hypot(whole.points[o] as number, whole.points[o + 2] as number) - WAIST;
  };
  return { whole, isStrap, edge, first };
}

it('A BELT LIES OVER THE COAT IT IS ON where its fit had it in the cloth, stays where it was clear of it, and holds what is under it', () => {
  const { whole, isStrap, edge, first } = made(
    () => 0,
    (x) => (x < 10 ? -0.004 : 0.005),
  );
  const cloth = whole.points.slice(0, first * 3);
  laidOver(whole, isStrap, 0.003);
  for (let x = 0; x < ROUND; x += 1) expect(edge(x), `${x}`).toBeGreaterThan(0.0027);
  expect(edge(25)).toBeCloseTo(0.005, 5);
  expect(whole.points.slice(0, first * 3)).toEqual(cloth);
  /* And what is under it goes with it, and no more of it than is near. */
  const holds = (i: number): number[] => [
    whole.joints[i * 4] as number,
    whole.weights[i * 4] as number,
  ];
  expect(holds(first)).toEqual([2, 255]);
  expect(holds(5)).toEqual([2, 255]);
  expect(holds(10)[0]).toBe(1);
  expect(holds(10)[1]).toBeGreaterThan(130);
});

it('IT GOES OVER A FOLD BETWEEN ITS EDGES, where it has no points of its own', () => {
  const { whole, isStrap, edge } = made(
    (x, y) => (x === 6 && y === 0.05 ? 0.006 : 0),
    () => 0.004,
  );
  laidOver(whole, isStrap, 0.003);
  /* Flat from edge to edge, so it clears the fold where both edges do, and is lifted no farther than that. */
  expect(edge(6)).toBeGreaterThan(0.0083);
  expect(edge(6)).toBeLessThan(0.011);
  expect(edge(25)).toBeCloseTo(0.004, 5);
});

it('WHAT HANGS FAR FROM IT is left where it is, and to whoever holds it', () => {
  const { whole, isStrap, first } = made(
    () => 0,
    () => -0.06,
  );
  const before = whole.points.slice();
  laidOver(whole, isStrap, 0.003);
  expect(whole.points).toEqual(before);
  expect(whole.joints[first * 4]).toBe(2);
});
