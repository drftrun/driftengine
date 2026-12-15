import { describe, expect, it } from 'vitest';
import { brushOn, fourOf, setShare, shareOf } from './weights.ts';

const sum = (weights: Float32Array, point: number): number =>
  [0, 1, 2, 3].reduce((total, k) => total + (weights[point * 4 + k] as number), 0);

describe('painting a skin', () => {
  it('GIVES A BONE MORE OF A POINT AND THE OTHERS LESS, their shares still adding to one', () => {
    /* Half bone 1 and half bone 2; bone 3 is given 0.6 and has no place yet, so it takes an empty one. */
    const skin = fourOf(new Float32Array([1, 2, 0, 0]), new Float32Array([0.5, 0.5, 0, 0]));
    setShare(skin, 0, 3, 0.6);
    expect(shareOf(skin, 0, 3)).toBeCloseTo(0.6, 6);
    expect(shareOf(skin, 0, 1)).toBeCloseTo(0.2, 6);
    expect(shareOf(skin, 0, 2)).toBeCloseTo(0.2, 6);
    expect(sum(skin.weights, 0)).toBeCloseTo(1, 6);
  });

  it('keeps a point’s last bone, which nothing else could be given', () => {
    const skin = fourOf(new Float32Array([4, 0, 0, 0]), new Float32Array([1, 0, 0, 0]));
    setShare(skin, 0, 4, 0);
    expect(shareOf(skin, 0, 4)).toBe(1);
  });

  it('FOLDS EIGHT BONES TO THE HEAVIEST FOUR, shared out again', () => {
    const skin = fourOf(
      new Float32Array([0, 1, 2, 3]),
      new Float32Array([0.3, 0.05, 0.05, 0.1]),
      new Float32Array([4, 5, 6, 7]),
      new Float32Array([0.2, 0.15, 0.1, 0.05]),
    );
    /* 0.3, 0.2, 0.15 and one of the two 0.1s are kept: 0.75 of the whole, each shared out by it. */
    expect(shareOf(skin, 0, 0)).toBeCloseTo(0.3 / 0.75, 5);
    expect(shareOf(skin, 0, 4)).toBeCloseTo(0.2 / 0.75, 5);
    expect(shareOf(skin, 0, 1), 'a light one is let go').toBe(0);
    expect(sum(skin.weights, 0)).toBeCloseTo(1, 5);
  });

  it('brings the points under a smoothing brush toward their mean, the middle most', () => {
    const skin = fourOf(
      new Float32Array([1, 2, 0, 0, 1, 2, 0, 0]),
      new Float32Array([1, 0, 0, 0, 0, 1, 0, 0]),
    );
    brushOn(skin, [0, 1], [1, 0.5], 1, 'smooth', 1);
    /* The mean of bone 1 is a half: the first is brought all the way, the second half the way. */
    expect(shareOf(skin, 0, 1)).toBeCloseTo(0.5, 6);
    expect(shareOf(skin, 1, 1)).toBeCloseTo(0.25, 6);
  });
});
