import { expect, test } from 'vitest';
import { BURSTS, Bursts, writeBurst } from './burst.ts';
import type { BurstPlan } from './burst.ts';

const STONE: BurstPlan = {
  count: 1,
  lives: [10, 10],
  speed: [5, 5],
  spread: 0,
  falls: 9.8,
  size: [0.1, 0.1],
  colour: [1, 1, 1],
};
const copy = (bursts: Bursts, now: number): number[] => {
  const { positions, sizes, spins, alphas, count } = bursts.at(now);
  return [
    count,
    ...positions.subarray(0, count * 3),
    ...sizes.subarray(0, count),
    ...spins.subarray(0, count),
    ...alphas.subarray(0, count),
  ];
};

test('A MOMENT OF A BURST IS THE SAME WHENEVER IT IS ASKED FOR: slowly, backwards, after a pause and in a replay', () => {
  const [once, again] = [new Bursts(200), new Bursts(200)];
  for (const bursts of [once, again]) {
    bursts.begin(BURSTS.dust, { at: [1, 0, 2], when: 3, seed: 77 });
    bursts.begin(BURSTS.sparks, { at: [0, 1, 0], when: 3.1, seed: 12, way: [1, 0.3, 0] });
  }
  const seen = new Map<number, number[]>();
  for (let t = 3; t < 4; t += 1 / 60) seen.set(t, copy(once, t));
  for (const t of [...seen.keys()].reverse()) expect(copy(again, t)).toEqual(seen.get(t));
  expect(copy(once, 3.3)[0]).toBeGreaterThan(20);
  expect(copy(once, 2.9)).toEqual([0]);
  expect(copy(once, 9)).toEqual([0]);
});

test('it goes where a stone goes, and with air in its way it goes as far as its speed and its drag let it', () => {
  const { data } = new Bursts(4);
  const at = (plan: BurstPlan, t: number): number[] => {
    data.count = writeBurst(plan, { at: [0, 0, 0], when: 0, seed: 1 }, t, data);
    return [data.positions[1]!, data.velocities[1]!];
  };
  expect(at(STONE, 1)[0]).toBeCloseTo(5 - 4.9, 5);
  expect(at(STONE, 1)[1]).toBeCloseTo(5 - 9.8, 5);
  /* No more than speed over drag, however long. */
  expect(at({ ...STONE, falls: 0, drag: 2 }, 9)[0]).toBeCloseTo(2.5, 4);
  /* The same for a drag that is as good as none. */
  expect(at({ ...STONE, drag: 0.001 }, 1)[0]).toBeCloseTo(at(STONE, 1)[0]!, 2);
  /* And its speed is what its place changes by. */
  const plan = { ...STONE, drag: 1.7 };
  expect((at(plan, 0.501)[0]! - at(plan, 0.499)[0]!) / 0.002).toBeCloseTo(at(plan, 0.5)[1]!, 1);
});

test('PIECES STAY WITHIN WHAT WAS SAID: their spread, their floor, their life, and another seed is another burst', () => {
  const { data } = new Bursts(300);
  const plan: BurstPlan = { ...STONE, count: 200, spread: 30, lives: [0.5, 2] };
  data.count = writeBurst(plan, { at: [0, 0, 0], when: 0, seed: 5, way: [1, 0, 0] }, 0.01, data);
  expect(data.count).toBe(200);
  for (let i = 0; i < data.count; i += 1) {
    const [x, y, z] = [0, 1, 2].map((c) => data.velocities[i * 3 + c]!) as [number, number, number];
    expect((Math.acos(x / Math.hypot(x, y + 0.098, z)) * 180) / Math.PI).toBeLessThan(30.6);
  }
  data.count = writeBurst(plan, { at: [0, 1, 0], when: 0, seed: 5, floor: 0 }, 1.9, data);
  expect(data.count).toBeLessThan(60);
  for (let i = 0; i < data.count; i += 1) expect(data.positions[i * 3 + 1]).toBeGreaterThan(0);
  const first = [...data.positions];
  data.count = writeBurst(plan, { at: [0, 1, 0], when: 0, seed: 6, floor: 0 }, 1.9, data);
  expect([...data.positions]).not.toEqual(first);
});

test('one that is upright stands as its picture does, and any other is turned by chance', () => {
  const { data } = new Bursts(40);
  const plan: BurstPlan = { ...STONE, count: 20 };
  data.count = writeBurst(
    { ...plan, isUpright: true },
    { at: [0, 0, 0], when: 0, seed: 3 },
    0.5,
    data,
  );
  expect(Math.max(...data.spins.subarray(0, 20))).toBe(0);
  data.count = writeBurst(plan, { at: [0, 0, 0], when: 0, seed: 3 }, 0.5, data);
  expect(new Set(data.spins.subarray(0, 20)).size).toBe(20);
});

test('no more are written than there is room for, and the oldest is forgotten for a new one', () => {
  const bursts = new Bursts(20, 2);
  for (let i = 0; i < 3; i += 1) bursts.begin(STONE, { at: [i, 0, 0], when: 0, seed: i });
  bursts.at(0.1);
  expect([bursts.data.count, bursts.data.positions[0], bursts.data.positions[3]]).toEqual([
    2, 2, 1,
  ]);
  bursts.begin({ ...STONE, count: 500 }, { at: [0, 0, 0], when: 0, seed: 1 });
  expect(bursts.at(0.1).count).toBe(20);
});
