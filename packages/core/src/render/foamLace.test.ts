import { expect, test } from 'vitest';

import { makeFoamLace } from './foamLace.ts';

test('CUT AT ONE MINUS A SHARE, THE LACE COVERS THAT SHARE', () => {
  const lace = makeFoamLace(64);
  for (const share of [0.1, 0.35, 0.7]) {
    const covered = lace.filter((one) => one / 255 > 1 - share).length / lace.length;
    expect(Math.abs(covered - share)).toBeLessThan(0.02);
  }
});

test('IT IS ONE WEB THAT TILES: no two texels side by side, round every edge too, are as far apart as a torn one leaves them', () => {
  const size = 256;
  const lace = makeFoamLace(size);
  let most = 0;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const here = lace[y * size + x] as number;
      const right = lace[y * size + ((x + 1) % size)] as number;
      const below = lace[((y + 1) % size) * size + x] as number;
      most = Math.max(most, Math.abs(here - right), Math.abs(here - below));
    }
  /* 137 as it is, and 237 with its cells not carried round from one side of the square to the other. */
  expect(most).toBeLessThan(170);
});
