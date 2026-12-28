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

/*
 * Firefox's `copyExternalImageToTexture` takes an `ImageBitmap`, an image and the two canvases, and throws a `TypeError` for
 * an `ImageData`, which Chrome takes: a game that made a texture of pixels at load never finished loading there. Pixels
 * for an eight-bit RGBA texture are written as they are, which is what the copy stores for them unasked.
 */
test('PIXELS FOR AN EIGHT-BIT RGBA TEXTURE ARE WRITTEN AS THEY ARE, from their origin, flipped or premultiplied where asked', () => {
  const writes: { data: Uint8Array; offset: number; bytesPerRow: number; origin: unknown }[] = [];
  const device = {
    queue: {
      copyExternalImageToTexture: () => {
        throw new TypeError('not a source this browser copies');
      },
      writeTexture: (
        to: { origin?: unknown },
        data: Uint8Array,
        layout: { offset?: number; bytesPerRow: number },
      ) =>
        writes.push({
          data,
          offset: layout.offset ?? 0,
          bytesPerRow: layout.bytesPerRow,
          origin: to.origin,
        }),
    },
  } as unknown as GPUDevice;
  /* Two by two: red, green over blue, white at half alpha. */
  const pixels = {
    width: 2,
    height: 2,
    data: new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 128,
    ]),
  };
  const into = { texture: { format: 'rgba8unorm' } as GPUTexture, origin: [3, 1, 0] };
  copyImageToTexture(device, { source: pixels as unknown as GPUCopyExternalImageSource }, into, {
    width: 2,
    height: 2,
  });
  expect(writes[0]?.origin).toEqual([3, 1, 0]);
  expect([...(writes[0]?.data ?? [])].slice(0, 16)).toEqual([...pixels.data]);
  expect(writes[0]?.bytesPerRow).toBe(8);

  /* One texel from the second column of the second row. */
  copyImageToTexture(
    device,
    { source: pixels as unknown as GPUCopyExternalImageSource, origin: [1, 1] },
    into,
    {
      width: 1,
      height: 1,
    },
  );
  expect([writes[1]?.offset, writes[1]?.bytesPerRow]).toEqual([12, 8]);

  copyImageToTexture(
    device,
    { source: pixels as unknown as GPUCopyExternalImageSource, flipY: true },
    into,
    {
      width: 2,
      height: 2,
    },
  );
  expect([...(writes[2]?.data ?? [])].slice(0, 4), 'the bottom row first').toEqual([
    0, 0, 255, 255,
  ]);

  copyImageToTexture(
    device,
    { source: pixels as unknown as GPUCopyExternalImageSource },
    { ...into, premultipliedAlpha: true },
    { width: 2, height: 2 },
  );
  expect([...(writes[3]?.data ?? [])].slice(12, 16), 'white at half alpha, premultiplied').toEqual([
    128, 128, 128, 128,
  ]);
});

test('PIXELS FOR ANY OTHER FORMAT ARE COPIED AS BEFORE', () => {
  let copied = 0;
  const device = {
    queue: {
      copyExternalImageToTexture: () => (copied += 1),
      writeTexture: () => {
        throw new Error('not for a float texture');
      },
    },
  } as unknown as GPUDevice;
  const pixels = { width: 1, height: 1, data: new Uint8ClampedArray(4) };
  copyImageToTexture(
    device,
    { source: pixels as unknown as GPUCopyExternalImageSource },
    { texture: { format: 'rgba16float' } as GPUTexture },
    { width: 1, height: 1 },
  );
  expect(copied).toBe(1);
});

/*
 * A host with no browser decodes a picture to bytes of its own and does with them what a browser does: held premultiplied, and
 * divided back on the way into a texture. Taken for pixels by their shape, a half clear picture skipped both, and was drawn as no
 * browser draws it.
 */
test('LEAVES A DECODED PICTURE TO THE COPY, though a host keeps its bytes where they can be read', () => {
  const queue = { copyExternalImageToTexture: vi.fn(), writeTexture: vi.fn() };
  const device = { queue } as unknown as GPUDevice;
  const texture = { format: 'rgba8unorm-srgb' } as GPUTexture;
  const pixels = { width: 1, height: 1, data: new Uint8ClampedArray([200, 100, 50, 3]) };
  const picture = { ...pixels, close: () => undefined };
  const copy = (source: unknown): void =>
    copyImageToTexture(device, { source: source as ImageBitmap }, { texture }, pixels);
  copy(picture);
  expect([
    queue.copyExternalImageToTexture.mock.calls.length,
    queue.writeTexture.mock.calls.length,
  ]).toEqual([1, 0]);
  copy(pixels);
  expect([
    queue.copyExternalImageToTexture.mock.calls.length,
    queue.writeTexture.mock.calls.length,
  ]).toEqual([1, 1]);
});
