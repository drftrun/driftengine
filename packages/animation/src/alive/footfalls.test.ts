import { expect, test } from 'vitest';
import { DEG, JOINTS, PARTS, about, standing, turned } from './fixture.ts';
import { Footfalls } from './footfalls.ts';

const at = (y: number, z = 0): number[] => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1];

test('A FOOT THAT COMES DOWN IS TOLD ONCE: where, on what, and how hard', () => {
  const told: {
    side: string;
    on: string;
    place: number[];
    hard: number;
    goes: number;
    surface: string | undefined;
  }[] = [];
  const steps = new Footfalls<string>(JOINTS, PARTS, standing(), {
    ground: (_, z) => (z > 0.5 ? 0.2 : 0),
    surfaceAt: (_, y) => (y > 0.1 ? 'stone' : 'sand'),
    onStep: ({ side, on, place, hard, goes, surface }) =>
      void told.push({ side, on, place: [...place], hard, goes, surface }),
  });
  const dt = 1 / 60;
  /* Both feet in the air by thirty centimetres and down at a metre and a half a second, going ahead at one. */
  for (let f = 0; f < 40; f += 1) {
    const y = Math.max(0, 0.3 - 1.5 * f * dt);
    steps.see(standing(), at(y, f * dt * 0.4), dt);
  }
  expect(told.map(({ side }) => side).sort()).toEqual(['left', 'right']);
  for (const one of told) {
    expect(one.hard).toBeCloseTo(1.5, 1);
    expect(one.goes).toBeCloseTo(0.4, 2);
    expect(one.surface).toBe('sand');
    expect(one.place[1]).toBe(0);
  }
  /* One that stands and stirs is no step, and one that is lifted and put down is. */
  told.length = 0;
  for (let f = 0; f < 30; f += 1)
    steps.see(standing(), at(0.012 * Math.abs(Math.sin(f)), 0.27), dt);
  expect(told).toHaveLength(0);
  const lifts = (much: number) =>
    turned(
      turned(standing(), 'leftThigh', about([1, 0, 0], (-40 * much) / DEG)),
      'leftShin',
      about([1, 0, 0], (55 * much) / DEG),
    );
  steps.see(standing(), at(0, -0.5), dt);
  for (let f = 0; f <= 40; f += 1) steps.see(lifts(Math.sin((Math.PI * f) / 40)), at(0, -0.5), dt);
  expect(told.map(({ side }) => side)).toEqual(['left']);
  /* On the stone of the step above. */
  told.length = 0;
  steps.forget();
  for (let f = 0; f < 30; f += 1) steps.see(standing(), at(Math.max(0.2, 0.5 - f * dt), 1), dt);
  expect(told.map(({ surface }) => surface)).toEqual(['stone', 'stone']);
  expect(told[0]?.place[1]).toBe(0.2);
});

test('a foot that is dragged says how fast, and one in the air nothing', () => {
  const steps = new Footfalls(JOINTS, PARTS, standing(), { ground: () => 0, onStep: () => {} });
  for (let f = 0; f < 10; f += 1) steps.see(standing(), at(0, f / 60), 1 / 60);
  expect(steps.scuffs[0]).toBeCloseTo(1, 3);
  for (let f = 10; f < 20; f += 1) steps.see(standing(), at(0.4, f / 60), 1 / 60);
  expect(steps.scuffs).toEqual([0, 0]);
});
