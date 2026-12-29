/** What of a mesh hangs together, by where its corners are. */
import { expect, it } from 'vitest';
import { bodiesOf, placesOf } from './sheetPieces.ts';
import { trianglesOf } from './triangles.ts';

it('A BODY IS ALL THAT HANGS TOGETHER BY A CORNER, WHICHEVER OF ITS THREE THAT IS, AND THOUGH THE FILE HAS IT TWICE', () => {
  /* Two that meet at the last corner of each, which are two corners at one place, and one that stands apart. */
  const positions = Float32Array.from([
    1, 0, 0, 1, 1, 0, 0, 0, 0, -1, 0, 0, -1, -1, 0, 0, 0, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0,
  ]);
  const of = trianglesOf(positions, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const [a, b, c] = bodiesOf(of, placesOf(of));
  expect(a).toBe(b);
  expect(c).not.toBe(a);
});
