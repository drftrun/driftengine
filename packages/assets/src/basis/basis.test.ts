/**
 * Basis textures against what they were made from (`scripts/fixtures/gltf/quarters-*.ktx2`, written by the
 * official encoder): one picture in four quarters, each something a block is hard put to keep. It follows from
 * a formula, so what is expected is worked out here and not by another transcoder.
 */
import { readFileSync } from 'node:fs';
import type { BcFormat } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { decodeBc } from '../bcDecode.ts';
import { identifyTexture } from '../bake/textures.ts';
import { readKtx2 } from '../ktx2.ts';
import { isBasis, readBasis } from './index.ts';

const fixture = (name: string): Uint8Array =>
  new Uint8Array(
    readFileSync(
      new URL(`../../../../scripts/fixtures/gltf/quarters-${name}.ktx2`, import.meta.url),
    ),
  );
const [WIDTH, HEIGHT] = [64, 48];

function quarters(x: number, y: number, opaque: boolean): number[] {
  const alpha = opaque || x < 32 ? 255 : y < 24 ? 160 : 255 * Math.abs(Math.cos(x / 6));
  const colour = (): number[] => {
    if (x < 32 && y < 24) return [x * 8, y * 10, 128];
    if (y < 24) return (x * 2 + y * 3) % 11 < 5 ? [220, 60, 30] : [20, 90, 200];
    if (x < 32) {
      const patches = [
        [200, 40, 30],
        [30, 180, 60],
        [40, 60, 220],
      ];
      return patches[Math.trunc((x * 3 + y * 5) / 7) % 3] as number[];
    }
    return new Array<number>(3).fill(128 + 100 * Math.sin(y / 5));
  };
  return [...colour(), alpha];
}

/** The root of the mean square difference of one channel over one quarter. */
function off(rgba: Uint8Array, opaque: boolean, quarter: number, channel: number): number {
  const [x0, y0] = [(quarter & 1) * 32, (quarter >> 1) * 24];
  let sum = 0;
  for (let y = y0; y < y0 + 24; y++) {
    for (let x = x0; x < x0 + 32; x++) {
      const wanted = quarters(x, y, opaque)[channel] as number;
      sum += ((rgba[(y * WIDTH + x) * 4 + channel] as number) - wanted) ** 2;
    }
  }
  return Math.sqrt(sum / (32 * 24));
}

/**
 * How far off each quarter's colours may be: a little more than the official decoder is on these files, in red,
 * green and blue together. The smaller kind has one hue a block, so two colours a block and three are past it;
 * the finer one is past three. What BC1 adds is its own red and blue of five bits.
 */
const SMALL = [9, 101, 83, 6] as const;
const FINE = [2, 1, 27, 2] as const;

describe.each([
  ['etc1s', 'bc1', true, SMALL],
  ['etc1s-alpha', 'bc3', false, SMALL],
  ['uastc', 'bc7', true, FINE],
  ['uastc-alpha', 'bc7', false, FINE],
] as const)('a file of %s', (name, format, opaque, most) => {
  it('IS THE PICTURE IT WAS MADE FROM, IN THE BLOCKS A DESKTOP SAMPLES', () => {
    const { source, srgb } = readBasis(fixture(name));
    expect([source.format, source.width, source.height, srgb]).toEqual([
      format,
      WIDTH,
      HEIGHT,
      true,
    ]);
    /* 64, 32, 16, 8, 4, 2, 1. */
    expect(source.levels.length).toBe(7);
    const rgba = decodeBc(format, WIDTH, HEIGHT, source.levels[0] as Uint8Array);
    for (let q = 0; q < 4; q++) {
      for (let c = 0; c < 3; c++) {
        expect(off(rgba, opaque, q, c), `quarter ${q} channel ${c}`).toBeLessThan(
          most[q] as number,
        );
      }
      expect(off(rgba, opaque, q, 3), `quarter ${q} alpha`).toBeLessThan(opaque ? 0.01 : 5);
    }
  });

  it('keeps its smaller levels as smaller pictures of the same thing', () => {
    const { source } = readBasis(fixture(name));
    const small = decodeBc(format, WIDTH >> 3, HEIGHT >> 3, source.levels[3] as Uint8Array);
    const mean = (rgba: Uint8Array, c: number): number => {
      let sum = 0;
      /* In light, which is how the encoder made them smaller. */
      for (let i = c; i < rgba.length; i += 4) sum += ((rgba[i] as number) / 255) ** 2.2;
      return sum / (rgba.length / 4);
    };
    const whole = decodeBc(format, WIDTH, HEIGHT, source.levels[0] as Uint8Array);
    for (const c of [0, 1, 2])
      expect(Math.abs(mean(small, c) - mean(whole, c))).toBeLessThan(
        format === 'bc7' ? 0.01 : 0.07,
      );
  });
});

describe('the smaller kind for a phone', () => {
  /* ETC2's own layout, opened here: two colours by difference, a table each, and bits down the columns. */
  const SHADES = [
    [2, 8, -2, -8],
    [5, 17, -5, -17],
    [9, 29, -9, -29],
    [13, 42, -13, -42],
    [18, 60, -18, -60],
    [24, 80, -24, -80],
    [33, 106, -33, -106],
    [47, 183, -47, -183],
  ];

  it('IS THE SAME PICTURE THE DESKTOP GETS, AS BLOCKS EVERY ETC2 DEVICE SAMPLES', () => {
    const { source } = readBasis(fixture('etc1s'), 'etc2');
    expect(source.format).toBe('etc2-rgb8');
    const blocks = source.levels[0] as Uint8Array;
    const rgba = new Uint8Array(WIDTH * HEIGHT * 4).fill(255);
    for (let b = 0; b < blocks.length / 8; b++) {
      const at = b * 8;
      const [bx, by] = [(b % 16) * 4, Math.trunc(b / 16) * 4];
      expect((blocks[at + 3] as number) & 3, 'differential, not flipped').toBe(2);
      const table = SHADES[(blocks[at + 3] as number) >> 5] as number[];
      const high = ((blocks[at + 4] as number) << 8) | (blocks[at + 5] as number);
      const low = ((blocks[at + 6] as number) << 8) | (blocks[at + 7] as number);
      for (let t = 0; t < 16; t++) {
        const shade = table[(((high >> t) & 1) << 1) | ((low >> t) & 1)] as number;
        for (let c = 0; c < 3; c++) {
          const five = (blocks[at + c] as number) >> 3;
          expect((blocks[at + c] as number) & 7, 'both halves alike').toBe(0);
          const value = ((five << 3) | (five >> 2)) + shade;
          rgba[((by + (t & 3)) * WIDTH + bx + (t >> 2)) * 4 + c] = Math.min(
            Math.max(value, 0),
            255,
          );
        }
      }
    }
    for (let q = 0; q < 4; q++) {
      for (let c = 0; c < 3; c++) expect(off(rgba, true, q, c)).toBeLessThan(SMALL[q] as number);
    }
  });

  it('comes with its alpha, and the finer kind says how to get there instead', () => {
    const { source } = readBasis(fixture('etc1s-alpha'), 'etc2');
    expect(source.format).toBe('etc2-rgba8');
    /* The alpha of the picture's first block is whole, and of one in the soft quarter it is 160. */
    const alphaOf = (block: number): number =>
      (source.levels[0] as Uint8Array)[block * 16] as number;
    expect(alphaOf(0)).toBeGreaterThan(245);
    expect(Math.abs(alphaOf(10) - 160)).toBeLessThan(8);
    expect(() => readBasis(fixture('uastc'), 'etc2')).toThrow(/encodeEtc2/);
  });
});

describe('a Basis file', () => {
  it('IS READ BY readKtx2 AND EMBEDDED BY A BAKE, AS BLOCKS WITH THEIR CHAIN', () => {
    const bytes = fixture('uastc');
    expect(isBasis(bytes)).toBe(true);
    expect(readKtx2(bytes).source).toEqual(readBasis(bytes).source);
    const warnings: string[] = [];
    const embedded = identifyTexture('a', bytes, warnings);
    expect(warnings).toEqual([]);
    expect([embedded.width, embedded.height]).toEqual([WIDTH, HEIGHT]);
    const sizes: Partial<Record<BcFormat, number>> = { bc7: 16 };
    expect(embedded.bytes.length).toBeGreaterThan(
      (WIDTH / 4) * (HEIGHT / 4) * (sizes.bc7 as number),
    );
  });

  it('CUT ANYWHERE IS REFUSED, NEVER READ PAST ITS END', () => {
    for (const name of ['etc1s-alpha', 'uastc-alpha']) {
      const whole = fixture(name);
      for (let size = 80; size < whole.length; size += 29) {
        const cut = whole.subarray(0, size);
        if (!isBasis(cut)) continue;
        expect(() => readBasis(cut), `${name} at ${size}`).toThrow(/basis: |zstd: /);
      }
    }
  });
});
