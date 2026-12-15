import { describe, expect, it } from 'vitest';
import { FRAMES, placeFrame } from './frames.ts';

const frame = (id: string) => {
  const one = FRAMES.find((each) => each.id === id);
  if (one === undefined) throw new Error(id);
  return one;
};

describe('a frame for the view', () => {
  it('A SHAPE FILLS THE ROOM AS FAR AS IT CAN, in the middle, at a scale of one', () => {
    /* 1000 by 600 less 20 a side is 960 by 560: 16:9 is as wide as 560 allows, 995 and a half, so 960 wide and 540 high. */
    expect(placeFrame(frame('16:9'), { width: 1000, height: 600 })).toEqual({
      width: 960,
      height: 540,
      scale: 1,
      left: 20,
      top: 30,
    });
  });

  it('A DEVICE KEEPS ITS OWN SIZE AND IS SCALED, so that its words stand where they would on it', () => {
    /* A phone of 393 by 852 in 1000 by 600: 560 / 852 is the smaller scale. */
    const placed = placeFrame(frame('phone'), { width: 1000, height: 600 });
    expect([placed.width, placed.height]).toEqual([393, 852]);
    expect(placed.scale).toBeCloseTo(560 / 852, 9);
    expect(placed.top).toBe(20);
    expect(placed.left).toBe(Math.round((1000 - 393 * (560 / 852)) / 2));
  });
});
