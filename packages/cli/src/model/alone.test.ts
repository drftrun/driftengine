import { describe, expect, it } from 'vitest';
import { film } from '../fx/film.ts';
import { effectLit, momentsOf, soundDrawn } from './alone.ts';

const lightOf = (
  { rgba, width, height }: { rgba: Uint8Array; width: number; height: number },
  only: (x: number, y: number) => boolean,
): number => {
  let [sum, many] = [0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (only(x / width, y / height)) {
        sum += rgba[(y * width + x) * 4]!;
        many += 1;
      }
  return sum / many;
};

describe('AN EFFECT AND A SOUND ARE LOOKED AT ALONE', () => {
  const shot = film('puff', { cell: 32, across: 3, grid: 24 });
  const sheets = { rgba: shot.rgba, width: shot.width, height: shot.height * 3, cells: shot.cells };

  it('lights an effect from the side it is told: the right half is the brighter one with a lamp on the right', () => {
    const [right, left] = [effectLit(sheets, 4, 'right'), effectLit(sheets, 4, 'left')];
    const half = (x: number): boolean => x > 0.5;
    expect(lightOf(right, half)).toBeGreaterThan(lightOf(left, half) + 3);
    expect(lightOf(left, (x) => !half(x))).toBeGreaterThan(lightOf(right, (x) => !half(x)) + 3);
  });

  it('shows what glows by itself with every light out, and nothing of what does not', () => {
    const fire = film('fire', { cell: 32, across: 3, grid: 24 });
    const own = effectLit(
      { rgba: fire.rgba, width: fire.width, height: fire.height * 3, cells: fire.cells },
      4,
      'dark',
    );
    const smoke = effectLit(sheets, 4, 'dark');
    const all = (): boolean => true;
    expect(lightOf(own, all)).toBeGreaterThan(lightOf(smoke, all) + 5);
  });

  it('takes moments from its beginning to its end', () => {
    expect(momentsOf(36, 4)).toEqual([0, 12, 23, 35]);
    expect(momentsOf(3, 8)).toEqual([0, 1, 2]);
  });

  it('draws a sound as high as it is loud, and marks what nobody hears before and after it', () => {
    /* A quarter of a second of nothing, half a second at half its height, a quarter of nothing. */
    const sound = new Float32Array(48000);
    for (let i = 12000; i < 36000; i++) sound[i] = 0.5 * Math.sin(i / 8);
    const { rgba, width, height } = soundDrawn(
      [sound],
      48000,
      { from: 12000, to: 36000 },
      400,
      100,
    );
    const greenAt = (x: number, y: number): boolean => {
      const o = (Math.round(y * (height - 1)) * width + Math.round(x * (width - 1))) * 4;
      return rgba[o + 1]! > 150 && rgba[o]! < 120;
    };
    expect(greenAt(0.5, 0.5 - 0.2)).toBe(true);
    expect(greenAt(0.5, 0.5 - 0.35)).toBe(false);
    expect(greenAt(0.1, 0.5 - 0.1)).toBe(false);
    /* What is cut off when it is packed is darker than what stays. */
    expect(rgba[(3 * width + 20) * 4]!).toBeLessThan(rgba[(3 * width + 200) * 4]!);
  });
});
