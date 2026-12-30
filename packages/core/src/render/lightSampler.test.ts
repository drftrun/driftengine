import { expect, test } from 'vitest';
import { createLightSampler } from './lightSampler.ts';

const samples = (places: number[][], value: (i: number) => number) => ({
  positions: Float32Array.from(places.flat()),
  light: Float32Array.from(
    { length: places.length * 27 },
    (_, i) => value(Math.floor(i / 27)) + (i % 27) / 100,
  ),
  holds: [],
});

test('THE LIGHT AT A PLACE IS THE ONE BAKED THERE, and between two it goes over from one to the other without a step', () => {
  const along = Array.from({ length: 40 }, (_, i) => [i * 0.5, 0, 0]);
  const sampler = createLightSampler(samples(along, (i) => i));
  const out = new Float32Array(27);
  for (const i of [0, 7, 39]) {
    sampler.at(i * 0.5, 0, 0, out);
    expect(out[0]).toBeCloseTo(i, 3);
    expect(out[26]).toBeCloseTo(i + 0.26, 3);
  }
  let last = -1;
  for (let x = 0; x <= 19.5; x += 0.01) {
    sampler.at(x, 0.3, 0, out);
    const now = out[0] as number;
    if (last >= 0) expect(Math.abs(now - last), `a step at ${x}`).toBeLessThan(0.2);
    last = now;
  }
});

test('IT FINDS THE NEAREST OF MANY, WHEREVER IT IS ASKED: the same as looking at all of them, far outside too', () => {
  const at = (i: number, k: number): number =>
    ((Math.imul(i * 3 + k + 1, 2654435761) >>> 8) & 0xffff) / 0xffff;
  const places = Array.from({ length: 500 }, (_, i) => [
    at(i, 0) * 30,
    at(i, 1) * 4,
    at(i, 2) * 60,
  ]);
  const sampler = createLightSampler(samples(places, (i) => i));
  const out = new Float32Array(27);
  for (let q = 0; q < 200; q++) {
    const spot = [at(q + 900, 0) * 60 - 15, at(q + 900, 1) * 12 - 4, at(q + 900, 2) * 90 - 15];
    const order = places
      .map((place, i) => ({ i, away: Math.hypot(...place.map((x, c) => x - (spot[c] as number))) }))
      .sort((a, b) => a.away - b.away);
    sampler.at(spot[0] as number, spot[1] as number, spot[2] as number, out);
    const four = order.slice(0, 4).map(({ i }) => i);
    expect(out[0]).toBeGreaterThanOrEqual(Math.min(...four) - 1e-3);
    expect(out[0]).toBeLessThanOrEqual(Math.max(...four) + 1e-3);
  }
  createLightSampler(samples([], () => 0)).at(1, 2, 3, out);
  expect(Math.max(...out)).toBe(0);
  createLightSampler(samples([[4, 4, 4]], () => 9)).at(-100, 0, 0, out);
  expect(out[0]).toBeCloseTo(9, 4);
});
