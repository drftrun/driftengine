/**
 * Basis Universal textures, as `KHR_texture_basisu` carries them in a glTF: one KTX2 file for every device,
 * turned into the blocks this one samples.
 *
 * Both of its kinds and their mip chains, for a desktop as BC1, BC3 or BC7 and for a phone as ETC2. Written
 * here like the geometry decoders beside it and for the same reasons. Refused by name: cubes, arrays, volumes
 * and the HDR kinds, which a material's map is none of.
 */
import type { CompressedTextureSource } from '@driftengine/core';
import { BC_BLOCK_BYTES, type BcFormat } from '@driftengine/drft';

import { decompressZstd } from '../zstd.ts';
import { refuse } from './bits.ts';
import { toBc1, toBc4, toEac, toEtc } from './blocks.ts';
import { readCodebooks, readSlice, type Codebooks } from './etc1s.ts';
import { uastcToBc7 } from './uastc.ts';

/** Which blocks to make: what a desktop samples, or what a phone does. */
export type BasisTarget = 'bc' | 'etc2';

export interface BasisTexture {
  /** The blocks, level 0 first. */
  readonly source: CompressedTextureSource;
  /** Whether its colours are kept as painted, sRGB, rather than as amounts. */
  readonly srgb: boolean;
}

const IDENTIFIER = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
export const isKtx2 = (bytes: Uint8Array): boolean =>
  IDENTIFIER.every((byte, i) => bytes[i] === byte);

/** What a file's descriptor says its blocks are. */
const ETC1S = 163;
const UASTC = 166;

/** Whether `bytes` are a KTX2 file of Basis blocks, which no device samples as they are. */
export function isBasis(bytes: Uint8Array): boolean {
  if (!isKtx2(bytes) || bytes.length < 80) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const model = bytes[view.getUint32(48, true) + 12];
  return view.getUint32(12, true) === 0 && (model === ETC1S || model === UASTC);
}

interface Level {
  readonly bytes: Uint8Array;
  readonly plain: number;
  readonly across: number;
  readonly down: number;
}

export function readBasis(bytes: Uint8Array, target: BasisTarget = 'bc'): BasisTexture {
  if (!isBasis(bytes)) return refuse('this is not a KTX2 file of its blocks');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u32 = (at: number): number =>
    at + 4 <= bytes.length ? view.getUint32(at, true) : refuse('the file ends before it should');
  const [width, height, depth] = [u32(20), u32(24), u32(28)];
  if (depth > 0 || u32(32) > 1 || u32(36) !== 1 || width === 0 || height === 0) {
    refuse('a cube, an array or a volume, and this reads a picture');
  }
  const scheme = u32(44);
  const descriptor = u32(48);
  const srgb = bytes[descriptor + 14] === 2;
  const levels = Array.from({ length: Math.max(u32(40), 1) }, (_, i): Level => {
    const [at, size, plain] = [0, 8, 16].map((field) => u32(80 + i * 24 + field)) as [
      number,
      number,
      number,
    ];
    if (at + size > bytes.length) refuse(`level ${i} runs past the end of the file`);
    const blocks = (edge: number): number => Math.ceil(Math.max(edge >> i, 1) / 4);
    return {
      bytes: bytes.subarray(at, at + size),
      plain,
      across: blocks(width),
      down: blocks(height),
    };
  });
  const made = (format: CompressedTextureSource['format'], all: Uint8Array[]): BasisTexture => ({
    source: { format, width, height, levels: all },
    srgb,
  });
  if (bytes[descriptor + 12] === UASTC) {
    if (target !== 'bc') {
      refuse('its finer kind as ETC2, which is made from BC7: decodeBc and then encodeEtc2');
    }
    if (scheme !== 0 && scheme !== 2) refuse(`a file packed in a way it does not name, ${scheme}`);
    const blocks = levels.map((level, i) => {
      const plain = scheme === 2 ? decompressZstd(level.bytes) : level.bytes;
      if (plain.length !== level.across * level.down * 16) refuse(`level ${i} is not its size`);
      const out = new Uint8Array(plain.length);
      uastcToBc7(plain, out);
      return out;
    });
    return made('bc7', blocks);
  }
  if (scheme !== 1) refuse('its smaller kind without the codebooks that go with it');
  const { books, slices } = readGlobal(bytes, u32(64), u32(72), levels.length);
  /* Two pictures a level where the second is the alpha, or where each is one channel of two. */
  const second = slices.every(([, , , size]) => size > 0);
  const kinds = [0, 1].map((i) => (bytes[descriptor + 28 + i * 16 + 3] ?? 0) & 15);
  const twoChannels = second && kinds[0] === 3 && kinds[1] === 4;
  const size = second ? 16 : 8;
  const blocks = levels.map((level, i) => {
    const [at, length, alphaAt, alphaLength] = slices[i] as Slices;
    const { across, down } = level;
    const part = (from: number, count: number): Uint8Array =>
      from + count <= level.bytes.length
        ? level.bytes.subarray(from, from + count)
        : refuse(`level ${i} is cut short`);
    const colour = readSlice(part(at, length), across, down, books);
    const out = new Uint8Array(across * down * size);
    const alpha = second ? readSlice(part(alphaAt, alphaLength), across, down, books) : null;
    if (twoChannels && alpha !== null && target === 'bc') {
      toBc4(colour, books, out, 0, 16);
      toBc4(alpha, books, out, 8, 16);
      return out;
    }
    if (twoChannels) return refuse('two channels apart as ETC2, which this has no block for');
    /* The alpha half of a block comes before the colours, in both families. */
    if (target === 'bc') toBc1(colour, books, out, second ? 8 : 0, size);
    else toEtc(colour, books, out, second ? 8 : 0, size);
    if (alpha !== null) (target === 'bc' ? toBc4 : toEac)(alpha, books, out, 0, size);
    return out;
  });
  if (twoChannels) return made('bc5', blocks);
  if (target === 'bc') return made(second ? 'bc3' : 'bc1', blocks);
  return made(second ? 'etc2-rgba8' : 'etc2-rgb8', blocks);
}

/** Where a level's colours are and how long, and its alpha, zero where there is none. */
type Slices = readonly [number, number, number, number];

function readGlobal(
  bytes: Uint8Array,
  from: number,
  size: number,
  levels: number,
): { books: Codebooks; slices: Slices[] } {
  if (size < 20 + levels * 20 || from + size > bytes.length) refuse('its codebooks are cut short');
  const view = new DataView(bytes.buffer, bytes.byteOffset + from, size);
  const lengths = [4, 8, 12].map((at) => view.getUint32(at, true)) as [number, number, number];
  const slices = Array.from({ length: levels }, (_, i): Slices => {
    const at = 20 + i * 20;
    return [4, 8, 12, 16].map((field) => view.getUint32(at + field, true)) as unknown as Slices;
  });
  let at = from + 20 + levels * 20;
  const [colours, patterns, tables] = lengths.map((length) => {
    if (at + length > from + size) refuse('its codebooks are cut short');
    at += length;
    return bytes.subarray(at - length, at);
  }) as [Uint8Array, Uint8Array, Uint8Array];
  const books = readCodebooks(
    view.getUint16(0, true),
    view.getUint16(2, true),
    colours,
    patterns,
    tables,
  );
  return { books, slices };
}

/** Bytes a block of a format `readBasis` makes for a desktop. */
export const bcBytes = (format: BcFormat): number => BC_BLOCK_BYTES[format];
