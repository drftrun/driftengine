import { describe, expect, it } from 'vitest';
import { buildLightPage, readLightPage, type DrftLightPage } from './drftLightPage.ts';

const noise = (i: number): number => (Math.imul(i + 1, 2654435761) >>> 11) & 1023;

/** A page of words: a lamp's fall-off with a wall's edge across it, or whatever `word` says. */
function page(
  width: number,
  height: number,
  word: (x: number, y: number, i: number) => number,
): DrftLightPage {
  const irradiance = new Uint32Array(width * height);
  const direction = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      irradiance[i] = word(x, y, i);
      direction.set([x & 255, (y * 3) & 255, noise(i) & 7, 200], i * 4);
    }
  return { width, height, irradiance, direction, holds: ['sky', 'lamps'] };
}
const again = (one: DrftLightPage): DrftLightPage => {
  const bytes = buildLightPage(one);
  return readLightPage(bytes.buffer, 0, bytes.length);
};

describe('a page of light', () => {
  it('COMES BACK TO THE BIT, whatever its words are: smooth, black, at the ends of the scale or no light at all', () => {
    const pages = {
      smooth: page(
        61,
        40,
        (x, y) => ((200 + x) | ((180 + y) << 9) | ((90 + x) << 18) | (14 << 27)) >>> 0,
      ),
      black: page(16, 3, () => 0),
      'any word there is': page(97, 31, (_x, _y, i) => Math.imul(i + 3, 2246822519) >>> 0),
      'an edge': page(33, 20, (x) =>
        x < 17 ? 3 : (511 | (511 << 9) | (511 << 18) | (31 << 27)) >>> 0,
      ),
      'one texel': page(1, 1, () => 0xffffffff),
      'one column': page(1, 50, (_x, y) => (y * 9) >>> 0),
    };
    for (const [name, one] of Object.entries(pages)) {
      const back = again(one);
      expect(back.irradiance, name).toEqual(one.irradiance);
      expect(back.direction, name).toEqual(one.direction);
      expect(back.holds, name).toEqual(['sky', 'lamps']);
      expect([back.width, back.height], name).toEqual([one.width, one.height]);
    }
    const { direction: _, ...even } = pages.smooth;
    expect(again(even).direction).toBeUndefined();
  });

  it('IS REFUSED CUT SHORT OR OF ANOTHER SIZE THAN ITS WORDS', () => {
    const bytes = buildLightPage(page(20, 20, (x) => x));
    expect(() => readLightPage(bytes.buffer, 0, 12)).toThrow(/LMAP/);
    expect(() => readLightPage(bytes.buffer, 0, bytes.length - 40)).toThrow();
    expect(() => buildLightPage({ ...page(4, 4, () => 1), width: 5 })).toThrow(/5 by 4/);
  });
});
