import { describe, expect, it } from 'vitest';
import { ROPE_POINTS, ropeCurve } from './ropes.ts';

const laid = (bx: number, length: number): Float32Array => {
  const out = new Float32Array(ROPE_POINTS * 3);
  ropeCurve(0, 0, 0, bx, 0, 0, length, out, ROPE_POINTS);
  return out;
};
/** The point half way along: the ninth of seventeen. */
const middle = (out: Float32Array): number[] => [
  out[24] as number,
  out[25] as number,
  out[26] as number,
];

describe('a rope, drawn', () => {
  it('HANGS A SLACK ROPE AS DEEP AS ITS LENGTH ASKS, from one end exactly to the other', () => {
    /* 5 m over a span of 4: a sag s with 4 + 8s²/12 = 5, so s² = 1.5 and s = 1.2247. */
    const out = laid(4, 5);
    expect([out[0], out[1], out[2]]).toEqual([0, 0, 0]);
    expect([out[48], out[49], out[50]]).toEqual([4, 0, 0]);
    const [x, y] = middle(out);
    expect(x).toBeCloseTo(2, 5);
    expect(y).toBeCloseTo(-1.2247, 3);
  });

  it('DRAWS A TAUT ROPE STRAIGHT, and one held further than its length the same', () => {
    expect(middle(laid(4, 4))[1]).toBeCloseTo(0, 6);
    expect(middle(laid(4, 3))[1]).toBeCloseTo(0, 6);
  });

  it('HANGS A ROPE NEARLY FOLDED ON ITSELF HALF AS DEEP AS WHAT IS LEFT OF IT', () => {
    /* 5 m with its ends 1 m apart: 4 m over, so it hangs 2 m; the parabola alone would say 1.22. */
    expect(middle(laid(1, 5))[1]).toBeCloseTo(-2, 5);
  });
});
