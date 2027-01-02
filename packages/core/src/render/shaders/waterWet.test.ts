/**
 * What the film on a wetted thing mirrors. The picture itself is looked at, in the court of `demo/dev/waterline.ts`; what
 * is held here is the term that a rewrite could drop and leave a picture that still looks like wet stone by a shore.
 */
import { expect, it } from 'vitest';

import { WATER_WET_FRAG } from './waterWet.ts';

it('WET STONE MIRRORS THE SKY ONLY WHERE NOTHING STANDS BEFORE IT', () => {
  /*
   * At a low angle half of a wet face is what it mirrors, and that was given the colour of the haze wherever the face was. At
   * the foot of a wall in a court the band over the water came out as pale as the sky, and read as a gap in the wall.
   */
  const shine = WATER_WET_FRAG.indexOf('sheen *= openFrom(');
  expect(shine, 'the shine is held back by what stands in its way').toBeGreaterThan(0);
  expect(
    WATER_WET_FRAG.indexOf('float kept ='),
    'before it takes anything from the stone',
  ).toBeGreaterThan(shine);
  expect(
    WATER_WET_FRAG.indexOf('mediumColor() * 0.8 * sheen'),
    'and before the haze is added for it',
  ).toBeGreaterThan(shine);
});

it('asks the depth at a level that is told, since it asks in a branch', () => {
  const from = WATER_WET_FRAG.indexOf('float openFrom(');
  const asked = WATER_WET_FRAG.slice(from, WATER_WET_FRAG.indexOf('\n}', from));
  expect(asked).toContain('placeBehind(');
  expect(asked).not.toMatch(/\btexture\(/);
});
