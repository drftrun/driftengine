import { describe, expect, it } from 'vitest';

import { FIXTURE_ATLAS_TEXTURE_UNIT } from './lightBudget.ts';
import {
  ACTIVE_MORPH_FLOATS,
  MAX_ACTIVE_MORPHS,
  MAX_JOINTS,
  MAX_MORPH_TARGETS,
  SKIN_PALETTE_TEXTURE_UNIT,
  activeMorphs,
  morphTexelIndex,
  morphTextureRows,
  morphTextureWidth,
  paletteTextureWidth,
  validateMorph,
} from './skinPalette.ts';

describe('the palette texture', () => {
  /* Four texels a 4x4 matrix, one row. Hand-derived, not taken from the function. */
  it('is four texels wide per joint', () => {
    expect(paletteTextureWidth(1)).toBe(4);
    expect(paletteTextureWidth(90)).toBe(360);
  });

  /*
   * WebGL2 guarantees a MAX_TEXTURE_SIZE of 2048 and nothing more, so one row holds 512 matrices.
   * The cap is stated rather than discovered as a rig whose last joints read whatever is past the
   * end of a row.
   */
  it('caps at what the guaranteed texture width holds', () => {
    expect(MAX_JOINTS).toBe(512);
    expect(paletteTextureWidth(MAX_JOINTS)).toBe(2048);
  });

  it('refuses a joint count above the cap, naming it', () => {
    expect(() => paletteTextureWidth(MAX_JOINTS + 1)).toThrow(/512/);
  });

  it('refuses a joint count of zero, which would be a texture of no width', () => {
    expect(() => paletteTextureWidth(0)).toThrow(/joint/i);
  });

  /*
   * **It comes out of the lit pass's own sixteen, and this assertion is the correction.** The
   * first version of this test asserted unit 0 on the reading that
   * `MAX_VERTEX_TEXTURE_IMAGE_UNITS` is a separate guarantee from `MAX_TEXTURE_IMAGE_UNITS`. Those
   * two do bound the stages separately — but they bound how many units each stage may *reference*,
   * not how units are numbered: `activeTexture` selects from one shared pool. Unit 0 is the
   * directional shadow map, and the driver said so on the first hardware capture —
   * `GL_INVALID_OPERATION: two textures of different types use the same sampler location`, on a
   * frame that otherwise drew.
   *
   * Derived from `lightBudget.ts` rather than written as a literal here, for the reason every unit
   * in that file is: a second number for one decision is a collision waiting to happen.
   */
  it('takes a unit above every one the lit pass binds', () => {
    expect(SKIN_PALETTE_TEXTURE_UNIT).toBe(FIXTURE_ATLAS_TEXTURE_UNIT + 1);
  });
});

describe('the morph delta texture', () => {
  /*
   * Interleaved by vertex: every target of one vertex is adjacent, because the shader reads all of
   * them for one vertex and nothing reads one target across many vertices. Hand-derived at four
   * targets — vertex 0's four texels are 0..3, so vertex 1's first is 4.
   */
  it('addresses a delta by vertex and target', () => {
    expect(morphTexelIndex(0, 0, 4)).toBe(0);
    expect(morphTexelIndex(0, 1, 4)).toBe(1);
    expect(morphTexelIndex(1, 0, 4)).toBe(4);
    expect(morphTexelIndex(1, 3, 4)).toBe(7);
  });

  it('refuses more targets than the weights array can drive', () => {
    expect(() => validateMorph(new Float32Array(4), 8)).toThrow(/4 weights for 8/);
  });

  it('refuses more targets than a mesh carries', () => {
    expect(() => validateMorph(new Float32Array(65), MAX_MORPH_TARGETS + 1)).toThrow(
      /outside 1 to 64/,
    );
  });

  /*
   * Unlike the palette, the delta texture routinely needs more than one row: a mesh times its
   * targets passes WebGL2's guaranteed 2048 at 256 vertices with eight targets, which is a small
   * mesh. So wrapping is the ordinary case here rather than the escape hatch.
   */
  it('wraps onto rows once it passes the guaranteed width', () => {
    expect(morphTextureWidth(100, 4)).toBe(400);
    expect(morphTextureRows(100, 4)).toBe(1);
    expect(morphTextureWidth(1000, 8)).toBe(2048);
    expect(morphTextureRows(1000, 8)).toBe(4);
  });

  /*
   * Hand-derived: WebGL2 promises 2048 texels a side, so a texture of 2048 rows holds 4,194,304
   * deltas, which sixty-four targets of 65,536 vertices fill exactly and one vertex more does not.
   */
  it('refuses, in words, deltas no texture of this device can hold', () => {
    expect(morphTextureRows(65_536, 64, 2048)).toBe(2048);
    expect(() => morphTextureRows(65_537, 64, 2048)).toThrow(/64 targets of 65537 vertices/);
  });
});

/*
 * **A mesh has many shapes and wears a few.** What reaches the shader is the ones that lean, each
 * with its number, so a target's place in the list says nothing about where its deltas are.
 */
describe('THE TARGETS THAT LEAN', () => {
  const leaning = (weights: Float32Array | null, count: number): number[][] => {
    const out = new Float32Array(ACTIVE_MORPH_FLOATS).fill(9);
    activeMorphs(weights, count, out);
    return Array.from({ length: MAX_ACTIVE_MORPHS }, (_, k) =>
      Array.from(out.subarray(k * 2, k * 2 + 2)),
    );
  };
  const ended = [0, 0];

  it('are named by their own numbers, in their own order, and end with a weight of nothing', () => {
    const weights = new Float32Array(52);
    weights[3] = 0.5;
    weights[51] = 1;
    weights[17] = -0.25;
    expect(leaning(weights, 52).slice(0, 4)).toEqual([[0.5, 3], [-0.25, 17], [1, 51], ended]);
  });

  it('are none where no weights are set, or none of them lean, whatever the last draw left', () => {
    expect(leaning(null, 8)[0]).toEqual(ended);
    expect(leaning(new Float32Array(8), 8)).toEqual(Array(MAX_ACTIVE_MORPHS).fill(ended));
  });

  it('stop at the targets the mesh has, and at the weights the caller gave', () => {
    const weights = new Float32Array(64).fill(1);
    expect(leaning(weights, 2).slice(0, 3)).toEqual([[1, 0], [1, 1], ended]);
    expect(leaning(new Float32Array([1]), 8).slice(0, 2)).toEqual([[1, 0], ended]);
  });

  it('are the furthest leaning, either way, where more lean than a draw can wear', () => {
    /* Twenty targets at 0.01, 0.02 … 0.20, every other one negative: the first four are left out. */
    const weights = Float32Array.from({ length: 20 }, (_, t) => ((t + 1) / 100) * (t % 2 ? -1 : 1));
    const worn = leaning(weights, 20);
    const kept = new Set(worn.map(([, target]) => target));
    expect(kept).toEqual(new Set(Array.from({ length: 16 }, (_, k) => k + 4)));
    for (const [weight, target] of worn) expect(weight).toBe(weights[target ?? -1]);
  });

  it('WEAR THE WAY ROUND of one that has it, by how much of the way is left and is done', () => {
    const out = new Float32Array(ACTIVE_MORPH_FLOATS);
    const worn = (...weights: number[]): number[] => {
      activeMorphs(new Float32Array(weights), 3, out, [1]);
      return Array.from(out.subarray(0, 6));
    };
    expect(worn(0.5, 0.25)).toEqual([0.5, 0, 0.25, 1, 0.75, 2]);
    /* Nothing of it at either end, or past one, and a weight given for it is not read. */
    expect(worn(0, 1, 9)).toEqual([1, 1, 0, 0, 0, 0]);
    expect(worn(0, 1.5)).toEqual([1.5, 1, 0, 0, 0, 0]);
    expect(worn(0, -0.5)).toEqual([-0.5, 1, 0, 0, 0, 0]);
  });

  it('leave out a weight that is not a number, which would take every vertex with it', () => {
    expect(leaning(new Float32Array([NaN, 0.5]), 2).slice(0, 2)).toEqual([[0.5, 1], ended]);
  });

  /*
   * 1e-40 is a number to a processor and nothing to a device, which has no use for one under the smallest
   * it keeps whole, 1.2e-38. A weight eased out by a share of itself a frame comes to it in seconds.
   */
  it('LEAVE OUT ONE THAT HAS FADED TO NEXT TO NOTHING, which a device reads as the end of the list', () => {
    const faded = new Float32Array([1e-40, 0.5, -1e-40, 1e-7, 0.25]);
    expect(faded[0]).not.toBe(0);
    expect(leaning(faded, 5).slice(0, 3)).toEqual([[0.5, 1], [0.25, 4], ended]);
    /* And one that is only slight still leans. */
    const slight = new Float32Array([1e-4, -1e-4]);
    expect(leaning(slight, 2).slice(0, 3)).toEqual([[slight[0], 0], [slight[1], 1], ended]);
  });
});
