import { expect, test } from 'vitest';
import { lampsHanded } from './lampsHanded.ts';

test('A CLUSTERED FRAME IS HANDED EVERY LAMP, in steps, where a fixed one is handed what it shades', () => {
  /* Without clustering the shader shades a fixed number, and a lamp past it is not drawn whatever is handed. */
  expect(lampsHanded(false, 16, 40)).toBe(16);
  /* With it, forty lamps are forty lamps: the next power of two, so a lamp switched on does not remake the buffer. */
  expect(lampsHanded(true, 16, 40)).toBe(64);
  expect(lampsHanded(true, 16, 64)).toBe(64);
  expect(lampsHanded(true, 16, 65)).toBe(128);
  /* Never fewer than the fixed arm shades, and never more than the table holds. */
  expect(lampsHanded(true, 16, 3)).toBe(16);
  expect(lampsHanded(true, 16, 5000)).toBe(4096);
});
