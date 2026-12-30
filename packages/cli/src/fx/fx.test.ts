import { expect, test } from 'vitest';
import { Air } from './air.ts';
import { film } from './film.ts';
import type { Film } from './film.ts';
import { FX_KINDS } from './kinds.ts';

const SMALL = { cell: 24, across: 3, grid: 24 };
/** Each is filmed once for all of these: a second of arithmetic. */
const made = new Map<string, Film>();
const shotOf = (kind: (typeof FX_KINDS)[number]): Film => {
  const known = made.get(kind) ?? film(kind, SMALL);
  made.set(kind, known);
  return known;
};
/** The mean of a channel of a layer over what is seen of one picture, by how much is seen of it. */
function mean(
  { rgba, width, cells: [across] }: Film,
  frame: number,
  layer: number,
  channel: number,
  only: (x: number, y: number) => boolean = () => true,
): number {
  const side = width / across;
  let [sum, much] = [0, 0];
  for (let y = 0; y < side; y += 1)
    for (let x = 0; x < side; x += 1) {
      const at = (l: number): number =>
        ((l * width + Math.floor(frame / across) * side + y) * width +
          (frame % across) * side +
          x) *
        4;
      const alpha = rgba[at(0) + 3]! / 255;
      if (!only(x / side, y / side)) continue;
      sum += (rgba[at(layer) + channel]! / 255) * alpha;
      much += alpha;
    }
  return much === 0 ? 0 : sum / much;
}
const seen = (shot: Film, frame: number): number => {
  const {
    rgba,
    width,
    cells: [across],
  } = shot;
  const side = width / across;
  let sum = 0;
  for (let y = 0; y < side; y += 1)
    for (let x = 0; x < side; x += 1)
      sum +=
        rgba[
          ((Math.floor(frame / across) * side + y) * width + (frame % across) * side + x) * 4 + 3
        ]! / 255;
  return sum / side ** 2;
};

test('AIR THAT IS HOT RISES, takes its smoke along and is nowhere squeezed', () => {
  const air = new Air(20);
  const at = (x: number, y: number, z: number): number => x + 20 * (y + 20 * z);
  for (let z = 8; z < 12; z += 1)
    for (let y = 4; y < 8; y += 1)
      for (let x = 8; x < 12; x += 1) air.smoke[at(x, y, z)] = air.heat[at(x, y, z)] = 1;
  const height = (): number => {
    let [sum, much] = [0, 0];
    air.smoke.forEach((s, i) => {
      sum += s * (Math.floor(i / 20) % 20);
      much += s;
    });
    return sum / much;
  };
  const before = height();
  for (let i = 0; i < 30; i += 1) air.step(0.02, { rises: 4, spins: 4, thins: 0, cools: 0 });
  expect(height()).toBeGreaterThan(before + 2);
  expect([...air.smoke].every((s) => s >= 0 && s < 1.5)).toBe(true);
});

test('EVERY EFFECT IS THERE, comes to nothing at the edge of its picture, and is the same for the same seed', () => {
  for (const kind of FX_KINDS) {
    const shot = shotOf(kind);
    expect([shot.width, shot.height, shot.rgba.length], kind).toEqual([72, 72, 72 * 72 * 3 * 4]);
    expect(seen(shot, 4), kind).toBeGreaterThan(0.02);
    for (let i = 0; i < 24; i += 1)
      for (const at of [i, i * 72, 23 * 72 + i])
        expect(shot.rgba[at * 4 + 3]!, kind).toBeLessThan(60);
  }
  expect(film('puff', SMALL).rgba).toEqual(shotOf('puff').rgba);
  expect(shotOf('puff').rgba).not.toEqual(film('puff', { ...SMALL, seed: 2 }).rgba);
});

test('IT IS BRIGHT ON THE SIDE THE LIGHT IS ON: its right half with one from the right, its top with one from above', () => {
  const shot = shotOf('puff');
  const [right, left] = [(x: number): boolean => x > 0.5, (x: number): boolean => x < 0.5];
  expect(mean(shot, 5, 1, 0, right)).toBeGreaterThan(mean(shot, 5, 1, 0, left) + 0.05);
  expect(mean(shot, 5, 1, 1, left)).toBeGreaterThan(mean(shot, 5, 1, 1, right) + 0.05);
  expect(mean(shot, 5, 1, 2)).toBeGreaterThan(0.3);
  expect(mean(shot, 5, 2, 0)).toBeGreaterThan(mean(shot, 5, 2, 1));
});

test('a blast glows first and is smoke in the end, dust never glows, and a fire’s last picture goes on into its first', () => {
  const [blast, puff, fire] = [shotOf('blast'), shotOf('puff'), shotOf('fire')];
  expect(mean(blast, 0, 2, 2)).toBeGreaterThan(0.3);
  expect(mean(blast, 8, 2, 2)).toBeLessThan(0.08);
  expect(Math.max(...Array.from({ length: 9 }, (_, f) => mean(puff, f, 2, 2)))).toBe(0);
  expect([fire.isLoop, blast.isLoop]).toEqual([true, false]);
  const apart = (a: number, b: number): number => {
    let sum = 0;
    for (let y = 0; y < 24; y += 1)
      for (let x = 0; x < 24; x += 1) {
        const at = (f: number): number =>
          ((Math.floor(f / 3) * 24 + y) * 72 + (f % 3) * 24 + x) * 4 + 3;
        sum += Math.abs(fire.rgba[at(a)]! - fire.rgba[at(b)]!);
      }
    return sum;
  };
  /* No further from the last to the first than twice what one is from the next. */
  const steps = Array.from({ length: 8 }, (_, f) => apart(f, f + 1));
  expect(apart(8, 0)).toBeLessThan(Math.max(...steps) * 1.6);
});
