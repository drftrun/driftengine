import { describe, expect, it } from 'vitest';
import {
  COLORED_LETTERS,
  NO_PICTURE,
  UI_FLOATS,
  createUiBatch,
  drawUiBox,
  drawUiGlyph,
  drawUiPicture,
  resetUiBatch,
  setUiClip,
  setUiPlane,
} from './uiBatch.ts';
import type { AtlasGlyph } from './glyphAtlas.ts';

const WHITE = [1, 1, 1, 1];
const INK = { size: 10, color: WHITE, opacity: 1, soft: 0 };
const runsOf = (batch: ReturnType<typeof createUiBatch>): number[][] =>
  Array.from({ length: batch.runCount }, (_, i) => [...batch.runs.slice(i * 2, i * 2 + 2)]);
const letter = (colored: boolean): AtlasGlyph => ({
  advance: 1,
  left: 0,
  top: -1,
  right: 1,
  bottom: 0,
  x0: 0,
  y0: 0,
  x1: 64,
  y1: 64,
  colored,
  empty: false,
});

describe('an interface batch', () => {
  it('ENDS A RUN ONLY WHERE ANOTHER PICTURE IS READ: boxes and letters go in whichever is open', () => {
    const batch = createUiBatch();
    drawUiBox(batch, 0, 0, 10, 10, WHITE);
    drawUiGlyph(batch, letter(false), 0, 10, INK);
    drawUiPicture(batch, 3, 0, 0, 10, 10, WHITE);
    drawUiBox(batch, 0, 0, 10, 10, WHITE);
    drawUiPicture(batch, 3, 0, 0, 10, 10, WHITE);
    drawUiGlyph(batch, letter(true), 0, 10, INK);
    drawUiBox(batch, 0, 0, 10, 10, WHITE);
    expect(runsOf(batch)).toEqual([
      [3, 5],
      [COLORED_LETTERS, 2],
    ]);
    resetUiBatch(batch);
    drawUiBox(batch, 0, 0, 10, 10, WHITE);
    expect(runsOf(batch)).toEqual([[NO_PICTURE, 1]]);
  });

  it('leaves out what is cut away whole, and says the cut from the corner of what is not', () => {
    const batch = createUiBatch();
    setUiClip(batch, 100, 100, 200, 200);
    drawUiBox(batch, 0, 0, 100, 100, WHITE);
    expect(batch.count).toBe(0);
    drawUiBox(batch, 90, 110, 50, 50, WHITE);
    expect([...batch.instances.slice(24, 28)]).toEqual([10, -10, 110, 90]);
  });

  it('GROWS AND LOSES NOTHING, its instances and its runs', () => {
    const batch = createUiBatch(2);
    for (let i = 0; i < 100; i += 1) drawUiPicture(batch, i, i, 0, 1, 1, WHITE);
    expect(batch.count).toBe(100);
    expect(batch.runCount).toBe(100);
    expect(batch.instances[99 * UI_FLOATS]).toBe(99);
    expect(batch.instances[0]).toBe(0);
    expect(batch.runs[99 * 2]).toBe(99);
    expect(batch.runs[2 * 2 + 1]).toBe(1);
  });

  it('stands on the plane it was given: a pixel down is a step down the wall', () => {
    const batch = createUiBatch();
    setUiPlane(batch, 5, 2, 0, 0, 0, 0.5, 0, -0.25, 0);
    drawUiBox(batch, 2, 4, 10, 20, WHITE);
    expect([...batch.instances.slice(0, 3)]).toEqual([5, 1, 1]);
    expect([...batch.instances.slice(4, 8)]).toEqual([0, 0, 5, 10]);
    expect([...batch.instances.slice(8, 12)]).toEqual([0, -5, 0, 20]);
  });
});
