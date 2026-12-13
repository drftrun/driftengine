import { expect, test } from 'vitest';

import { wrapParts } from './textRows.ts';

test('A readout too wide for the window breaks between its parts, never inside one', () => {
  /*
   * At a cell of one pixel a glyph advances six and the last one's gap is not counted, so "AB" is
   * 11 wide and "AB · CD" is 7 glyphs, 41. A window 41 wide takes the first two parts on one line,
   * and the third, "EF", goes to the next.
   */
  expect(wrapParts(['AB', 'CD', 'EF'], 41, 1)).toEqual(['AB · CD', 'EF']);
  /* One part wider than the window is its own line rather than being cut. */
  expect(wrapParts(['ABCDEFGH', 'IJ'], 20, 1)).toEqual(['ABCDEFGH', 'IJ']);
  expect(wrapParts([], 100, 1)).toEqual([]);
});

test('A LINE ALSO BREAKS BEFORE IT HOLDS MORE LIT CELLS THAN ONE TEXT OBJECT DRAWS, or its end is cut', () => {
  /*
   * A full block lights all 35 cells of its 5 by 7, so two of them are 70 and "██ · ██" is 140 plus
   * the dot's few. The engine cuts a text object at its cell cap, so a line that would pass one has
   * to break first, however much width is left: under a cap of 100 these are two lines, under 200 one.
   */
  expect(wrapParts(['██', '██'], 10_000, 1, ' · ', 100)).toEqual(['██', '██']);
  expect(wrapParts(['██', '██'], 10_000, 1, ' · ', 200)).toEqual(['██ · ██']);
});
