import { expect, test } from 'vitest';

import { pixelText } from './hudText.ts';

test('A READOUT IS SPELLED IN THE GLYPHS THE PIXEL FONT HAS, and nothing is drawn as its box', () => {
  /*
   * The browser's readout line, as a scene writes it. The dash becomes a hyphen, the degree sign
   * goes, the middle dot is kept because the font has one, and lower case becomes capitals, which
   * is all the font draws.
   */
  expect(pixelText('webgpu · Sponza atrium — 60 fps · sun 50.4°')).toBe(
    'WEBGPU · SPONZA ATRIUM - 60 FPS · SUN 50.4',
  );
  /* An ellipsis is three stops, and a character with no glyph and no spelling is dropped. */
  expect(pixelText('loading…')).toBe('LOADING...');
  expect(pixelText('a_b')).toBe('AB');
});
