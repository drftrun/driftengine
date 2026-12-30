/** Pictures put together on one sheet, each with a line of text over it, and written as a file. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { downscaleRgba } from '@driftengine/assets';
import { glyphRows, hasGlyph } from '@driftengine/core';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import encodeJpeg, { init as initJpeg } from '@jsquash/jpeg/encode.js';
import type { Texels } from '../pictures.ts';

export interface Captioned {
  readonly picture: Texels;
  readonly says: string;
}

const LINE = 15;

/** A plain picture to write on. */
export function blank(width: number, height: number, tone = 22): Texels & { rgba: Uint8Array } {
  const rgba = new Uint8Array(width * height * 4).fill(tone);
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  return { rgba, width, height };
}

export function put(on: Texels, { rgba, width, height }: Texels, x: number, y: number): void {
  for (let row = 0; row < height && row + y < on.height; row++) {
    const wide = Math.min(width, on.width - x);
    on.rgba.set(
      rgba.subarray(row * width * 4, (row * width + wide) * 4),
      ((row + y) * on.width + x) * 4,
    );
  }
}

/** A line of small capitals. What it has no letter for is left out. */
export function write(
  on: Texels,
  says: string,
  x: number,
  y: number,
  color: readonly [number, number, number] = [230, 230, 230],
): void {
  let at = x;
  for (const letter of says.toUpperCase()) {
    if (hasGlyph(letter))
      glyphRows(letter).forEach((bits, row) => {
        for (let c = 0; c < 5; c++) {
          if ((bits & (16 >> c)) === 0) continue;
          const px = at + c;
          const py = y + row;
          if (px < on.width && py < on.height) on.rgba.set(color, (py * on.width + px) * 4);
        }
      });
    at += 6;
    if (at > on.width - 6) return;
  }
}

/** A frame round part of a picture. */
export function mark(
  on: Texels,
  [x0, y0, x1, y1]: readonly [number, number, number, number],
  color: readonly [number, number, number] = [255, 60, 60],
): void {
  const dot = (x: number, y: number): void => {
    if (x >= 0 && y >= 0 && x < on.width && y < on.height)
      on.rgba.set(color, (y * on.width + x) * 4);
  };
  for (let t = 0; t < 2; t++) {
    for (let x = x0 - t; x <= x1 + t; x++) {
      dot(x, y0 - t);
      dot(x, y1 + t);
    }
    for (let y = y0 - t; y <= y1 + t; y++) {
      dot(x0 - t, y);
      dot(x1 + t, y);
    }
  }
}

/** All of them on one, in rows, none wider than `wide`. */
export function sheetOf(
  pictures: readonly Captioned[],
  across = Math.ceil(Math.sqrt(pictures.length)),
  wide = 640,
): Texels {
  const small = pictures.map(({ picture, says }) => ({ says, picture: atMost(picture, wide) }));
  const width = Math.max(...small.map(({ picture }) => picture.width));
  const height = Math.max(...small.map(({ picture }) => picture.height)) + LINE;
  const rows = Math.ceil(small.length / across);
  const out = blank(across * (width + 4) + 4, rows * (height + 4) + 4);
  small.forEach(({ picture, says }, i) => {
    const x = 4 + (i % across) * (width + 4);
    const y = 4 + Math.floor(i / across) * (height + 4);
    write(out, says, x + 2, y + 4);
    put(out, picture, x, y + LINE);
  });
  return out;
}

export function atMost(picture: Texels, wide: number): Texels {
  if (picture.width <= wide) return picture;
  const height = Math.max(1, Math.round((picture.height * wide) / picture.width));
  return {
    rgba: downscaleRgba(picture.rgba, picture.width, picture.height, wide, height),
    width: wide,
    height,
  };
}

let ready: Promise<unknown> | null = null;
/** A picture as the bytes of a file, by the name it is to have: `.jpg` or anything else for a PNG. */
export async function encoded(picture: Texels, name: string): Promise<Uint8Array> {
  if (!/\.jpe?g$/i.test(name))
    return encodePng(picture.width, picture.height, picture.rgba) as Uint8Array;
  ready ??= WebAssembly.compile(
    readFileSync(
      createRequire(import.meta.url).resolve('@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm'),
    ),
  ).then((module) => initJpeg(module as never));
  await ready;
  return new Uint8Array(
    await encodeJpeg(
      {
        data: new Uint8ClampedArray(picture.rgba),
        width: picture.width,
        height: picture.height,
      } as never,
      { quality: 88 },
    ),
  );
}
