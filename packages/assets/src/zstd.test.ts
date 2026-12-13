/**
 * The Zstandard reader against the reference compressor, which Node carries: every level, sizes about the
 * places the format changes its mind, and data of each kind it has a way of its own for.
 */
import { readFileSync } from 'node:fs';
import * as zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { decompressZstd } from './zstd.ts';

const { zstdCompressSync, constants } = zlib;
const random = (seed: number): (() => number) => {
  let state = seed;
  return () => (state = (state * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
};
const pack = (data: Uint8Array, level: number, more: Record<number, number> = {}): Uint8Array =>
  new Uint8Array(
    zstdCompressSync(data, {
      params: { [constants.ZSTD_c_compressionLevel]: level, ...more },
    }),
  );
const KINDS: Record<string, (at: number, next: () => number) => number> = {
  nothing: () => 0,
  noise: (_, next) => next() * 256,
  'four values': (_, next) => next() * 4,
  'mostly small values': (_, next) => 255 * next() ** 6,
  steps: (at) => (at / 7) % 41,
  'steps with noise': (at, next) => (next() < 0.1 ? next() * 256 : (at / 5) % 60),
};

describe('what the reference compressor writes', () => {
  it.each(Object.keys(KINDS))('OF %s COMES BACK, AT EVERY SIZE AND LEVEL', (kind) => {
    const next = random(7);
    for (const size of [0, 1, 6, 100, 255, 256, 1000, 1023, 1024, 17000, 131072, 140000]) {
      const data = Uint8Array.from({ length: size }, (_, at) => KINDS[kind]?.(at, next) ?? 0);
      for (const level of [-5, 1, 6, 12, 19]) {
        const back = decompressZstd(pack(data, level));
        expect(Buffer.compare(back, data), `${size} bytes at level ${level}`).toBe(0);
      }
    }
  });

  it('OF THIS REPOSITORY’S OWN PROSE COMES BACK, WITH A SIZE OR WITHOUT, CHECKED OR NOT', () => {
    const text = new Uint8Array(readFileSync(new URL('../../../README.md', import.meta.url)));
    for (const size of [0, 1]) {
      for (const check of [0, 1]) {
        const params = {
          [constants.ZSTD_c_contentSizeFlag]: size,
          [constants.ZSTD_c_checksumFlag]: check,
        };
        expect(Buffer.compare(decompressZstd(pack(text, 9, params)), text)).toBe(0);
      }
    }
  });

  it('in several frames, some of them to be passed over, is all of them one after another', () => {
    const [a, b] = [new Uint8Array(500).fill(3), Uint8Array.from({ length: 900 }, (_, i) => i)];
    const skipped = Uint8Array.of(0x5e, 0x2a, 0x4d, 0x18, 3, 0, 0, 0, 9, 9, 9);
    const whole = new Uint8Array(Buffer.concat([pack(a, 3), skipped, pack(b, 3)]));
    expect(Buffer.compare(decompressZstd(whole), Buffer.concat([a, b]))).toBe(0);
  });
});

describe('what it did not write', () => {
  it('IS REFUSED, CUT ANYWHERE OR WITH ITS BYTES CHANGED, AND NEVER RUNS ON', () => {
    const text = new Uint8Array(readFileSync(new URL('../../../README.md', import.meta.url)));
    const packed = pack(text.subarray(0, 4000), 12);
    for (let size = 1; size < packed.length; size += 7) {
      expect(() => decompressZstd(packed.subarray(0, size)), `${size} bytes`).toThrow(/zstd: /);
    }
    /* A changed byte may still make sense, as something else: it answers or refuses, and does not hang. */
    for (let at = 5; at < packed.length; at += 11) {
      const changed = packed.slice();
      changed[at] = (changed[at] as number) ^ 0x55;
      try {
        expect(decompressZstd(changed).length).toBeLessThan(1e7);
      } catch (error) {
        expect(String(error)).toMatch(/zstd: /);
      }
    }
  });
});
