/** How long a game's frames took and where the graphics card spent them, for whoever makes it faster. */
import { describe, expect, it } from 'vitest';
import { FrameMeasure } from './measure.ts';

describe('the measure of a game being played', () => {
  it('AVERAGES THE FRAMES AND EACH PASS OVER WHAT WAS MEASURED, keeps the worst frame, and starts again when asked', () => {
    const measure = new FrameMeasure();
    measure.observe(1 / 50, {
      shadows: 1,
      reflection: 0,
      rest: 3,
      passes: { frame: 2.5, 'shadow.static': 1 },
    });
    measure.observe(1 / 25, null);
    measure.observe(1 / 50, {
      shadows: 3,
      reflection: 1,
      rest: 5,
      passes: { frame: 3.5, bloom: 0.5 },
    });
    const said = measure.report();
    expect(said.frames).toBe(3);
    expect(said.frameMs).toBeCloseTo(80 / 3, 6);
    expect(said.worstMs).toBeCloseTo(40, 6);
    expect(said.samples).toBe(2);
    expect(said.gpu).toEqual({ shadows: 2, reflection: 0.5, rest: 4 });
    /* A pass is averaged over the samples that had a time for it at all, which is every one here but bloom's. */
    expect(said.passes).toEqual({ frame: 3, 'shadow.static': 1, bloom: 0.5 });
    measure.reset();
    expect(measure.report()).toEqual({
      frames: 0,
      frameMs: 0,
      worstMs: 0,
      samples: 0,
      gpu: null,
      passes: {},
    });
  });
});
