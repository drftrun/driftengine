import { expect, test, vi } from 'vitest';

import { smallerModel } from './smaller.ts';

const file = (name: string, size: number): File => new File([new Uint8Array(size)], name);
const MB = 1024 * 1024;

test('A LARGE GLB COMES IN SMALLER UNDER ITS OWN NAME, and everything else comes in as it is', async () => {
  const pack = vi.fn(() => Promise.resolve({ ok: true as const, glb: new ArrayBuffer(MB / 2) }));
  const person = await smallerModel(file('person.glb', 2 * MB), pack);
  expect([person.name, person.size]).toEqual(['person.glb', MB / 2]);
  for (const other of [file('coin.glb', 4000), file('person.fbx', 2 * MB)]) {
    expect(await smallerModel(other, pack)).toBe(other);
  }
  expect(pack).toHaveBeenCalledTimes(1);
});

test('A MODEL THAT CANNOT BE MADE SMALLER, OR HARDLY, IS THE ONE THAT WAS BROUGHT', async () => {
  const given = file('person.glb', 2 * MB);
  const hardly = { ok: true as const, glb: new ArrayBuffer(1.9 * MB) };
  expect(await smallerModel(given, () => Promise.resolve(hardly))).toBe(given);
  const refused = { ok: false as const, reason: 'uses something else' };
  expect(await smallerModel(given, () => Promise.resolve(refused))).toBe(given);
  expect(await smallerModel(given, () => Promise.reject(new Error('gone')))).toBe(given);
});
