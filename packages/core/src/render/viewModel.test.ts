import { describe, expect, it, test } from 'vitest';
import { Camera } from './camera.ts';
import { VIEW_MODEL_DEPTH_SHARE, fartherCamera, viewModelDepthRange } from './viewModel.ts';

/*
 * The near end of the range, whichever end that is. Reversed, the near plane stores 1, so the view
 * model takes the top of the range; conventional, it stores 0 and takes the bottom.
 */
test('the slice is the near end of the range under either convention', () => {
  const out: [number, number] = [0, 0];
  viewModelDepthRange(true, 0.01, out);
  expect(out[0]).toBeCloseTo(0.99, 12);
  expect(out[1]).toBe(1);
  viewModelDepthRange(false, 0.01, out);
  expect(out).toEqual([0, 0.01]);
});

test('a share outside what is meaningful is clamped, and a nonsense one is the default', () => {
  const out: [number, number] = [0, 0];
  viewModelDepthRange(true, 2, out);
  expect(out).toEqual([0, 1]);
  viewModelDepthRange(false, 0, out);
  expect(out).toEqual([0, 1e-4]);
  viewModelDepthRange(false, Number.NaN, out);
  expect(out).toEqual([0, VIEW_MODEL_DEPTH_SHARE]);
});

describe('a view model that is far away', () => {
  /** How many depths a buffer of 32 bit numbers can tell apart between two surfaces half a metre apart, squeezed as a view model is. */
  const steps = (nearest: number, z: number): number => {
    const camera = new Camera();
    camera.near = 0.5;
    camera.far = 5000;
    camera.lookAt(0, 0, -1);
    camera.updateMatrices(1);
    const seen = fartherCamera().of(camera, nearest).viewProjection;
    const range = new Float32Array(2);
    viewModelDepthRange(true, VIEW_MODEL_DEPTH_SHARE, range);
    const depth = (far: number): number => {
      const [clip, w] = [2, 3].map((row) => seen[8 + row]! * -far + seen[12 + row]!) as [
        number,
        number,
      ];
      /* Reversed: how far short of the far plane it is. */
      const d = Math.min(1, (w - clip) / w / 2);
      return Math.fround(range[0]! + (range[1]! - range[0]!) * d);
    };
    const [a, b] = [depth(z), depth(z + 0.5)];
    return Math.round((a - b) / 2 ** -24);
  };

  it('KEEPS ITS OWN ORDER THERE ONCE IT HAS SAID HOW NEAR IT BEGINS', () => {
    expect(steps(0, 1000)).toBe(0);
    expect(steps(0, 100)).toBeLessThan(6);
    expect(steps(80, 100)).toBeGreaterThan(400);
    expect(steps(800, 1000)).toBeGreaterThan(40);
  });

  it('IS THE CAMERA ITSELF WHERE NOTHING IS SAID, and one object for as long as it is asked', () => {
    const camera = new Camera();
    camera.updateMatrices(1);
    const farther = fartherCamera();
    expect(farther.of(camera, 0)).toBe(camera);
    const one = farther.of(camera, 50);
    expect(one).not.toBe(camera);
    expect(farther.of(camera, 60)).toBe(one);
    expect(one.position).toBe(camera.position);
  });
});
