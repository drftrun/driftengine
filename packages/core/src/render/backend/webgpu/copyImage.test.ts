import { afterEach, expect, test, vi } from 'vitest';
import { copyImageToTexture } from './copyImage.ts';

afterEach(() => vi.unstubAllGlobals());

class FakeCanvas {}

/** A queue that refuses every copy with an error of this name, and keeps what is written instead. */
function refusing(name: string): { device: GPUDevice; written: number[] } {
  const written: number[] = [];
  const device = {
    queue: {
      copyExternalImageToTexture: () => {
        throw Object.assign(new Error(name), { name });
      },
      writeTexture: (_to: unknown, data: Uint8Array, layout: { bytesPerRow: number }) =>
        written.push(data.length, layout.bytesPerRow, Math.max(...data)),
    },
  } as unknown as GPUDevice;
  return { device, written };
}

const INTO = { texture: {} as GPUTexture };
const copy = (device: GPUDevice, source: unknown, bytes?: number): void =>
  copyImageToTexture(
    device,
    { source: source as GPUCopyExternalImageSource },
    INTO,
    { width: 8, height: 4 },
    bytes,
  );

test('A CANVAS NOBODY HAS DRAWN ON IS BLANK, as it is on the other backend', () => {
  vi.stubGlobal('HTMLCanvasElement', FakeCanvas);
  const { device, written } = refusing('OperationError');
  copy(device, new FakeCanvas());
  expect(written).toEqual([128, 32, 0]);
  copy(device, new FakeCanvas(), 8);
  expect(written.slice(3)).toEqual([256, 64, 0]);
});

test('any other refusal is the caller’s to see', () => {
  vi.stubGlobal('HTMLCanvasElement', FakeCanvas);
  const { device, written } = refusing('SecurityError');
  expect(() => copy(device, new FakeCanvas())).toThrow('SecurityError');
  expect(() => copy(refusing('OperationError').device, {})).toThrow('OperationError');
  expect(written).toEqual([]);
});
