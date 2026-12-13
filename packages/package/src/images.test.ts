import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { imageChosen, imageLines, parseImageOptions, shrinkImages } from './images.ts';
// @ts-expect-error the worker's own module, plain JavaScript: see its header.
import { exifOrientation, formatOf, readImage, turned } from './imageFile.mjs';

describe('what a manifest asks of its pictures', () => {
  it('is nothing unless it says so, and 80 at every size where it says only that much', () => {
    expect(parseImageOptions(undefined)).toBeNull();
    expect(parseImageOptions({})).toEqual({ quality: 80, maxSize: null, only: [] });
    expect(parseImageOptions({ quality: 50, maxSize: 600, only: ['/photos/'] })).toEqual({
      quality: 50,
      maxSize: 600,
      only: ['photos/'],
    });
  });

  it('refuses what it cannot mean, by name', () => {
    expect(() => parseImageOptions({ quality: 0 })).toThrow(/assets\.images\.quality/);
    expect(() => parseImageOptions({ quality: 0.8 })).toThrow(/1 to 100/);
    expect(() => parseImageOptions({ maxSize: '600px' })).toThrow(/assets\.images\.maxSize/);
    expect(() => parseImageOptions({ only: 'photos' })).toThrow(/assets\.images\.only/);
  });

  it('means the folders it names, and not a folder that begins alike', () => {
    const only = ['photos', 'art/cover.webp'];
    const chosen = ['photos/a.webp', 'photos/b/c.JPG', 'art/cover.webp'];
    const not = ['photos2/a.webp', 'art/sheet.png', 'photos/list.json', 'logo.svg'];
    expect(chosen.filter((file) => imageChosen(file, only))).toEqual(chosen);
    expect(not.filter((file) => imageChosen(file, only))).toEqual([]);
    expect(imageChosen('art/sheet.png', [])).toBe(true);
  });
});

/** A WebP or a PNG made of chunks, which is all that is read of one before it is decoded. */
const webp = (...chunks: [string, Buffer][]): Buffer => {
  const body = chunks.flatMap(([name, data]) => {
    const head = Buffer.alloc(8);
    head.write(name, 'latin1');
    head.writeUInt32LE(data.length, 4);
    return [head, data, Buffer.alloc(data.length & 1)];
  });
  return Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBP', 'latin1'), ...body]);
};
/** An EXIF block naming an orientation and nothing else, as a camera writes one. */
const exif = (orientation: number, little = true): Buffer => {
  const tiff = Buffer.alloc(8 + 2 + 12 + 4);
  const u16 = (value: number, at: number) =>
    little ? tiff.writeUInt16LE(value, at) : tiff.writeUInt16BE(value, at);
  const u32 = (value: number, at: number) =>
    little ? tiff.writeUInt32LE(value, at) : tiff.writeUInt32BE(value, at);
  tiff.write(little ? 'II' : 'MM', 'latin1');
  u16(42, 2);
  u32(8, 4);
  u16(1, 8);
  u16(0x0112, 10);
  u16(3, 12);
  u32(1, 14);
  u16(orientation, 18);
  return Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
};
const jpegWith = (marker: number, block: Buffer): Buffer => {
  const head = Buffer.from([0xff, 0xd8, 0xff, marker, 0, 0]);
  head.writeUInt16BE(block.length + 2, 4);
  return Buffer.concat([head, block, Buffer.from([0xff, 0xda, 0, 2, 0, 0, 0, 0])]);
};
const icc = (words: Buffer): Buffer =>
  Buffer.concat([Buffer.from('ICC_PROFILE\0\u0001\u0001', 'latin1'), Buffer.alloc(40), words]);

describe('what a picture is, besides its pixels', () => {
  it('SAYS WHEN RE-ENCODING WOULD LOSE IT: a second frame, or colours that are not sRGB', () => {
    expect(readImage(webp(['VP8 ', Buffer.alloc(20)])).leave).toBeNull();
    expect(readImage(webp(['ANIM', Buffer.alloc(6)])).leave).toBe('animated');
    expect(readImage(webp(['ICCP', Buffer.from('Display P3')])).leave).toBe('profile');
    /* A profile that says what having none says is nothing to keep; the newer kind names it in two
       bytes a letter. */
    const wide = Buffer.from('sRGB', 'utf16le').swap16();
    expect(readImage(jpegWith(0xe2, icc(Buffer.from('sRGB IEC61966-2.1')))).leave).toBeNull();
    expect(readImage(jpegWith(0xe2, icc(wide))).leave).toBeNull();
    expect(readImage(jpegWith(0xe2, icc(Buffer.from('Adobe RGB (1998)')))).leave).toBe('profile');
    expect(readImage(webp(['EXIF', exif(6)])).leave, 'browsers do not agree').toBe('turned');
    expect(readImage(webp(['EXIF', exif(1)])).leave).toBeNull();
  });

  it('is known by its bytes and not by its name', () => {
    expect(formatOf(Buffer.from('<!doctype html><html>'))).toBeNull();
    expect(formatOf(jpegWith(0xe1, exif(1)))).toBe('jpeg');
  });

  it('says which way up it is, in either byte order', () => {
    expect(readImage(jpegWith(0xe1, exif(6))).orientation).toBe(6);
    expect(exifOrientation(exif(8, false))).toBe(8);
    expect(exifOrientation(Buffer.from('Exif\0\0II'))).toBe(1);
  });

  it('IS TURNED THE WAY ITS TAG SAYS, each of the eight', () => {
    /* Two wide and three high, and each way up of it by hand:
         1 2
         3 4
         5 6 */
    const image = { width: 2, height: 3, data: new Uint8ClampedArray(24) };
    new Uint32Array(image.data.buffer).set([1, 2, 3, 4, 5, 6]);
    const seen = (orientation: number): number[][] => {
      const out = turned(image, orientation);
      const flat = [...new Uint32Array(out.data.buffer)];
      return Array.from({ length: out.height }, (_, y) =>
        flat.slice(y * out.width, (y + 1) * out.width),
      );
    };
    expect(seen(1)).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
    expect(seen(2)).toEqual([
      [2, 1],
      [4, 3],
      [6, 5],
    ]);
    expect(seen(3)).toEqual([
      [6, 5],
      [4, 3],
      [2, 1],
    ]);
    expect(seen(4)).toEqual([
      [5, 6],
      [3, 4],
      [1, 2],
    ]);
    expect(seen(5)).toEqual([
      [1, 3, 5],
      [2, 4, 6],
    ]);
    expect(seen(6)).toEqual([
      [5, 3, 1],
      [6, 4, 2],
    ]);
    expect(seen(7)).toEqual([
      [6, 4, 2],
      [5, 3, 1],
    ]);
    expect(seen(8)).toEqual([
      [2, 4, 6],
      [1, 3, 5],
    ]);
  });
});

/** A PNG of one wide gradient, with noise no encoder can do without. */
function png(width: number, height: number): Buffer {
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = y * (width * 3 + 1) + 1 + x * 3;
      rows[at] = (x * 255) / width;
      rows[at + 1] = (y * 255) / height;
      rows[at + 2] = (x * 7919 + y * 104729) % 97;
    }
  }
  const chunk = (name: string, data: Buffer): Buffer => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(name, 4, 'latin1');
    data.copy(out, 8);
    let crc = 0xffffffff;
    for (let i = 4; i < 8 + data.length; i += 1) {
      crc ^= out[i] as number;
      for (let k = 0; k < 8; k += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
    out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 8 + data.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('the pictures of a build', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'images-'));
    vi.stubEnv('XDG_CACHE_HOME', path.join(root, 'cache'));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  });

  it('ARE MADE SMALLER UNDER THE NAMES THEY HAD, and the ones nobody meant are not touched', async () => {
    const game = path.join(root, 'game');
    mkdirSync(path.join(game, 'photos'), { recursive: true });
    const large = png(400, 200);
    const sheet = png(64, 64);
    writeFileSync(path.join(game, 'photos', 'a.png'), large);
    writeFileSync(path.join(game, 'photos', 'b.webp'), webp(['ANIM', Buffer.alloc(6)]));
    writeFileSync(path.join(game, 'sheet.png'), large);
    writeFileSync(path.join(game, 'photos', 'small.png'), sheet);

    const options = { quality: 60, maxSize: 100, only: ['photos'] };
    const report = await shrinkImages(game, options);
    const a = readFileSync(path.join(game, 'photos', 'a.png'));
    expect([a.readUInt32BE(16), a.readUInt32BE(20)], 'the longer side at its most').toEqual([
      100, 50,
    ]);
    expect(a.length).toBeLessThan(large.length);
    expect(readFileSync(path.join(game, 'sheet.png')).equals(large)).toBe(true);
    expect(readFileSync(path.join(game, 'photos', 'small.png')).equals(sheet)).toBe(true);
    expect(report.files).toBe(3);
    expect(report.left).toEqual({ animated: 1, whole: 1 });
    expect(imageLines(report).join('\n')).toMatch(
      /images: 3 from .* to .*\n.*1 left as they were, animated/,
    );

    /* More than there are threads for, so each answers again and again. */
    const many = path.join(root, 'many');
    mkdirSync(many);
    for (let i = 0; i < 150; i += 1) writeFileSync(path.join(many, `${i}.png`), png(40 + i, 30));
    const all = await shrinkImages(many, { ...options, maxSize: 20, only: [] });
    expect([all.files, all.left]).toEqual([150, {}]);

    /* And the same again out of what the first run kept. */
    writeFileSync(path.join(game, 'photos', 'a.png'), large);
    await shrinkImages(game, options);
    expect(readFileSync(path.join(game, 'photos', 'a.png')).equals(a)).toBe(true);
  });
});
