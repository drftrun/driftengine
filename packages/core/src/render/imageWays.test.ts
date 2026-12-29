import { expect, test, vi } from 'vitest';
import { AS_GIVEN, IMAGE_WAYS, chooseImageWay, imagesGo } from './imageWays.ts';
import type { ImageWay } from './imageWays.ts';
import { SurfaceTexture } from './surfaceTexture.ts';

/**
 * A phone whose surface pictures reach the shader darker than they are, and nothing in the engine said so. A context is
 * asked what it makes of a picture whose colour is known, and where that is wrong the ways round it are tried until one is
 * right. What is known of the fault is one player's screenshots, so nothing is taken for granted about which way that is.
 */
const WANT = [147, 55, 12, 255];
const dark = WANT.map((value) => Math.round(value * 0.7));

test('A CONTEXT THAT READS A PICTURE AS IT IS is asked once and changes nothing', () => {
  const read = vi.fn(() => [WANT, WANT]);
  expect(chooseImageWay(read, [WANT, WANT])).toEqual({ way: AS_GIVEN, fault: '' });
  expect(read).toHaveBeenCalledTimes(1);
});

test('a rounding apart is not a fault', () => {
  const near = WANT.map((value) => Math.max(0, value - 2));
  expect(chooseImageWay(() => [near], [WANT]).fault).toBe('');
});

test('WHERE PICTURES ARE DARK, the first way that reads them right is taken, whichever it is', () => {
  const where = (right: (way: ImageWay) => boolean) =>
    chooseImageWay((way) => [right(way) ? WANT : dark], [WANT]);
  const uploads = where((way) => way.bytes);
  expect(uploads.way).toEqual({ ...AS_GIVEN, bytes: true });
  const filters = where((way) => !way.anisotropy);
  expect(filters.way).toEqual({ ...AS_GIVEN, anisotropy: false });
  const levels = where((way) => !way.chain);
  expect(levels.way.chain).toBe(false);
  expect(levels.way.smooth).toBe(true);
  const smoothing = where((way) => !way.smooth);
  expect(smoothing.way.smooth).toBe(false);
  expect(smoothing.fault).toContain('without smoothing');
  for (const one of [uploads, filters, levels, smoothing]) expect(one.fault).toContain('0.70');
});

test('where no way is right the pictures go as they were given, and it says that too', () => {
  const none = chooseImageWay(() => [dark], [WANT]);
  expect(none.way).toBe(AS_GIVEN);
  expect(none.fault).toContain('no way');
});

test('one picture wrong among several is a fault', () => {
  const read = (way: ImageWay) => [WANT, way.bytes ? WANT : dark];
  expect(chooseImageWay(read, [WANT, WANT]).way.bytes).toBe(true);
  expect(IMAGE_WAYS[0]).toBe(AS_GIVEN);
});

/** What a texture asks of a context, with the calls that differ from way to way kept. */
function asking() {
  const calls = { image: undefined as unknown, chains: 0, filtered: 0, filter: 0 };
  const gl = new Proxy(
    {
      createTexture: () => ({}),
      getExtension: () => ({ MAX_TEXTURE_MAX_ANISOTROPY_EXT: 1, TEXTURE_MAX_ANISOTROPY_EXT: 2 }),
      getParameter: () => 16,
      texSubImage3D: (...sent: unknown[]) => (calls.image = sent.at(-1)),
      generateMipmap: () => (calls.chains += 1),
      texParameterf: () => (calls.filtered += 1),
      texParameteri: (_: number, name: string, value: string) => {
        if (name === 'TEXTURE_MIN_FILTER') calls.filter = value as unknown as number;
      },
    } as Record<string, unknown>,
    {
      get: (own, name: string) => own[name] ?? (/^[A-Z]/.test(name) ? name : () => undefined),
    },
  ) as unknown as WebGL2RenderingContext;
  return { gl, calls };
}

test('A TEXTURE GOES THE WAY ITS CONTEXT TAKES, and as it was given in every other', () => {
  const bytes = new Uint8ClampedArray(4 * 4 * 4).fill(9);
  const picture = { width: 4, height: 4 } as unknown as ImageBitmap;
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return { drawImage: () => undefined, getImageData: () => ({ data: bytes }) };
      }
    },
  );
  const usual = asking();
  new SurfaceTexture(usual.gl, picture);
  expect(usual.calls).toEqual({
    image: picture,
    chains: 1,
    filtered: 1,
    filter: 'LINEAR_MIPMAP_LINEAR',
  });

  const other = asking();
  imagesGo(other.gl, { bytes: true, anisotropy: false, chain: false, smooth: false });
  const texture = new SurfaceTexture(other.gl, picture);
  expect(other.calls.image).toBeInstanceOf(Uint8Array);
  expect(Array.from(other.calls.image as Uint8Array)).toEqual(Array.from(bytes));
  expect([other.calls.chains, other.calls.filtered, other.calls.filter]).toEqual([0, 0, 'NEAREST']);
  texture.update(other.gl, picture);
  expect(other.calls.chains).toBe(0);
  vi.unstubAllGlobals();
});
