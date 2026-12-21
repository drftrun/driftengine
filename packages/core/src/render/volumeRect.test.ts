import { mat4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { boundsOfBox, createBounds } from '../math/bounds.ts';
import { emptyRect, rectPixels, volumeScreenRect } from './volumeRect.ts';

/** A camera at the origin looking down -Z, ninety degrees across and square, so a point's NDC x is x / -z. */
const viewProjection = mat4.perspective(mat4.create(), Math.PI / 2, 1, 0.1, 100);
const identity = mat4.create();

function box(min: [number, number, number], max: [number, number, number]) {
  return boundsOfBox(min[0], min[1], min[2], max[0], max[1], max[2], createBounds());
}

describe('volumeScreenRect', () => {
  it('A BOX IN FRONT OF THE EYE COVERS WHAT ITS NEAREST CORNERS REACH', () => {
    /* Corners at z = -4 reach 1/4 either way and those at z = -6 only 1/6, so the near face is the bound. */
    const out = new Float32Array(4);
    expect(volumeScreenRect(box([-1, -1, -6], [1, 1, -4]), identity, viewProjection, out)).toBe(
      true,
    );
    expect(Array.from(out).map((v) => Number(v.toFixed(4)))).toEqual([-0.25, -0.25, 0.25, 0.25]);
  });

  it('reads the box through its model', () => {
    /* The same box moved one metre right: its near face spans x from 0 to 2 at z = -4, so 0 to 0.5. */
    const out = new Float32Array(4);
    const model = mat4.fromTranslation(mat4.create(), [1, 0, 0]);
    expect(volumeScreenRect(box([-1, -1, -6], [1, 1, -4]), model, viewProjection, out)).toBe(true);
    expect(Number(out[0]?.toFixed(4))).toBe(0);
    expect(Number(out[2]?.toFixed(4))).toBe(0.5);
  });

  it('A BOX THE EYE STANDS IN HAS NO RECTANGLE', () => {
    /* A corner behind the eye projects to the wrong side of the screen, so no rectangle of the corners bounds it. */
    const out = new Float32Array(4);
    expect(volumeScreenRect(box([-1, -1, -1], [1, 1, 1]), identity, viewProjection, out)).toBe(
      false,
    );
  });

  it('clamps to the screen, and a box wholly beside it leaves nothing', () => {
    const out = new Float32Array(4);
    expect(volumeScreenRect(box([-8, -1, -6], [8, 1, -4]), identity, viewProjection, out)).toBe(
      true,
    );
    expect(out[0]).toBe(-1);
    expect(out[2]).toBe(1);
    expect(volumeScreenRect(box([20, -1, -6], [30, 1, -4]), identity, viewProjection, out)).toBe(
      true,
    );
    expect((out[2] ?? 0) <= (out[0] ?? 0)).toBe(true);
  });

  it('A RUN IS A PIXEL RECTANGLE WITH ITS ORIGIN WHERE THE TARGET HAS IT', () => {
    /* x from 25 to 75 of 100; y from 25 to 62.5 counted up, which is 37.5 to 75 counted down. */
    const run = new Float32Array([-0.5, -0.5, 0.5, 0.25]);
    const out = new Int32Array(4);
    expect(rectPixels(run, 100, 100, false, 0, out)).toBe(true);
    expect(Array.from(out)).toEqual([25, 25, 50, 38]);
    expect(rectPixels(run, 100, 100, true, 0, out)).toBe(true);
    expect(Array.from(out)).toEqual([25, 37, 50, 38]);
    /* Widened, and clamped where the widening leaves the target. */
    expect(rectPixels(new Float32Array([-1, -1, 0, 0]), 100, 100, false, 4, out)).toBe(true);
    expect(Array.from(out)).toEqual([0, 0, 54, 54]);
  });

  it('an empty run covers no pixels', () => {
    const run = new Float32Array(4);
    emptyRect(run);
    expect(rectPixels(run, 100, 100, false, 4, new Int32Array(4))).toBe(false);
  });
});
