import { describe, expect, it } from 'vitest';
import { RELIEF_FLOATS, packSurfaceRelief, reliefSlot } from './surfaceRelief.ts';
import type { SurfaceRelief } from './surfaceRelief.ts';

const heights = { name: 'heights' };
const packed = (
  relief: Partial<SurfaceRelief<object>> | null,
  slot: 'model' | 'normal' = 'model',
  steps = 24,
): { asks: boolean; out: number[] } => {
  const out = new Float32Array(RELIEF_FLOATS).fill(9);
  const whole = relief === null ? null : { heights, depth: 0.02, ...relief };
  return { asks: packSurfaceRelief(whole, slot, steps, out), out: [...out] };
};

describe('packSurfaceRelief', () => {
  it('SAYS NOTHING FOR A FLAT SURFACE, so a material that asks for none writes zeros', () => {
    for (const flat of [null, { depth: 0 }, { depth: Number.NaN }, { depth: -1 }]) {
      const { asks, out } = packed(flat);
      expect(asks).toBe(false);
      expect(out).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    }
    /* A renderer that takes no steps draws every relief flat. */
    expect(packed({}, 'model', 0).asks).toBe(false);
  });

  it('tells metres from repeats by the sign of the depth', () => {
    expect(packed({ depth: 0.5 }).out[0]).toBe(0.5);
    expect(packed({ depth: 0.5, unit: 'repeats' }).out[0]).toBe(-0.5);
  });

  it('puts the layer, the channel and the slot in one number the shader takes apart', () => {
    /* layer + 1 in eights, the channel in twos, the normal map's slot in ones. */
    expect(packed({}).out[1]).toBe(0);
    expect(packed({ layer: 0 }).out[1]).toBe(8);
    expect(packed({ layer: 3, channel: 'g' }).out[1]).toBe(34);
    expect(packed({ layer: 2, channel: 'a' }, 'normal').out[1]).toBe(31);
  });

  it("walks a shadow a third of the eye's steps, and says by its sign that every lamp casts one", () => {
    expect(packed({}).out[3]).toBe(0);
    expect(packed({ shadow: 'sun' }).out[3]).toBe(8);
    expect(packed({ shadow: 'all' }).out[3]).toBe(-8);
    /* Never less than two, or a shadow on a phone is one tap. */
    expect(packed({ shadow: 'sun' }, 'model', 4).out[3]).toBe(2);
  });

  it('measures water from the top, and puts it out of reach where there is none', () => {
    expect(packed({}).out[5]).toBe(2);
    expect(packed({ water: { level: 0 } }).out[5]).toBe(2);
    expect(packed({ water: { level: 0.25 } }).out[5]).toBe(0.75);
    expect(packed({ water: { level: 7 } }).out[5]).toBe(0);
    /* White is every bit of 24, which a float still holds exactly. */
    expect(packed({ water: { level: 1, color: [1, 1, 1] } }).out[7]).toBe(16777215);
    /* Kept as square roots, which leaves the dark end the steps it needs: 0.25 is 128 of 255. */
    expect(packed({ water: { level: 1, color: [0.25, 0, 0] } }).out[7]).toBe(128 * 65536);
  });
});

describe('reliefSlot', () => {
  const relief: SurfaceRelief<object> = { heights, depth: 0.02 };
  const other = { name: 'other' };

  it("reads the heights where a model's map goes, when nothing else is there", () => {
    expect(reliefSlot(relief, null, null, false)).toBe('model');
    expect(reliefSlot(relief, other, null, false)).toBe('model');
    expect(reliefSlot(relief, other, heights, false)).toBe('model');
  });

  it('reads them in the normal map where a model has its own map, and they are that map', () => {
    expect(reliefSlot(relief, heights, other, false)).toBe('normal');
  });

  it('refuses them where the slot holds another texture, and on three planes', () => {
    expect(reliefSlot(relief, other, other, false)).toEqual({ refused: 'slot' });
    expect(reliefSlot(relief, null, null, true)).toEqual({ refused: 'triplanar' });
  });
});
