import { expect, it, vi } from 'vitest';

import { countsReady } from './readyProgress.ts';

/* What a loading bar is filled with, so neither number may fall, and the last word is that all of them are there. */
it('COUNTS WHAT IS MADE AND OF HOW MANY, AND NEITHER EVER FALLS, whatever turns up while a game waits', () => {
  const said: [number, number][] = [];
  let left = 3;
  const count = countsReady(
    () => left,
    (made, of) => said.push([made, of]),
  );
  for (left of [3, 2, 2, 4, 1, 0]) count();
  expect(said).toEqual([
    [0, 3],
    [1, 3],
    [1, 5],
    [4, 5],
    [5, 5],
  ]);
});

it('says nothing where there is nothing to make, for a bar would divide by it', () => {
  const said = vi.fn();
  countsReady(() => 0, said)();
  expect(said).not.toHaveBeenCalled();
});

it('and does not so much as count where nobody asked', () => {
  const left = vi.fn(() => 3);
  countsReady(left, undefined)();
  expect(left).not.toHaveBeenCalled();
});
