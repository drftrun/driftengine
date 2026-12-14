import { afterEach, expect, it, vi } from 'vitest';
import { atTileSize } from './tileImage.ts';

afterEach(() => vi.unstubAllGlobals());

it('A PICTURE OF ANY SIZE FILLS ITS TILE, and one of the right size is not copied', () => {
  const drawn: unknown[][] = [];
  class Canvas {
    constructor(
      readonly width: number,
      readonly height: number,
    ) {}
    getContext(): object {
      return { drawImage: (...args: unknown[]) => drawn.push(args) };
    }
  }
  vi.stubGlobal('OffscreenCanvas', Canvas);
  const right = { width: 128, height: 128 } as TexImageSource;
  expect(atTileSize(right, 128)).toBe(right);
  expect(drawn).toEqual([]);
  const wide = { width: 512, height: 256 } as TexImageSource;
  expect(atTileSize(wide, 128)).toMatchObject({ width: 128, height: 128 });
  expect(drawn).toEqual([[wide, 0, 0, 128, 128]]);
});

it('a host with no canvas is handed the picture back, as it always was', () => {
  vi.stubGlobal('OffscreenCanvas', undefined);
  vi.stubGlobal('document', undefined);
  const wide = { width: 512, height: 256 } as TexImageSource;
  expect(atTileSize(wide, 128)).toBe(wide);
});
