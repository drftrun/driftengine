/**
 * OpenEXR, decoded to linear floats: red, green, blue and alpha a texel, row 0 at the top.
 *
 * One part of scan lines, stored as they are, run-length encoded, or deflated a line or sixteen at a time: ZIP is what
 * OpenEXR itself writes unless told otherwise, and what painting and rendering tools write by default. What it gives up:
 * tiled files, several parts, and the wavelet and lossy compressions (PIZ, PXR24, B44, DWA), each of which is refused by
 * name, so that whoever has such a file knows to save it again with ZIP rather than wonder why it is black.
 */
import { browserInflate } from './fbxInflate.ts';
import type { AsyncInflate } from './fbxInflate.ts';

/** An image as four linear floats a texel, row-major from the top. */
export interface FloatImage {
  readonly width: number;
  readonly height: number;
  readonly data: Float32Array;
}

const MAGIC = 20000630;
const COMPRESSIONS = ['none', 'RLE', 'ZIPS', 'ZIP', 'PIZ', 'PXR24', 'B44', 'B44A', 'DWAA', 'DWAB'];
/** Scan lines a block, by compression: those that are read here. */
const LINES: Readonly<Record<string, number>> = { none: 1, RLE: 1, ZIPS: 1, ZIP: 16 };

interface Channel {
  readonly name: string;
  /** 0 a 32-bit integer, 1 a half, 2 a float. */
  readonly type: number;
  readonly bytes: number;
}

/** Whether these bytes begin as an OpenEXR file does. */
export const looksLikeExr = (bytes: Uint8Array): boolean =>
  bytes.length >= 8 && new DataView(bytes.buffer, bytes.byteOffset).getInt32(0, true) === MAGIC;

/** Read an EXR file. It throws, saying why, on one it cannot read. */
export async function readExr(
  bytes: Uint8Array,
  inflate: AsyncInflate = browserInflate,
): Promise<FloatImage> {
  if (!looksLikeExr(bytes)) throw new Error('This is not an OpenEXR image.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const flags = view.getUint32(4, true);
  if ((flags & 0x200) !== 0)
    throw new Error('This EXR is tiled; save it as scan lines to use it here.');
  if ((flags & 0x1000) !== 0)
    throw new Error('This EXR has several parts; save one part to use it here.');

  let at = 8;
  const text = (): string => {
    const end = bytes.indexOf(0, at);
    if (end < 0) throw new Error('This EXR ends inside its header.');
    const said = new TextDecoder().decode(bytes.subarray(at, end));
    at = end + 1;
    return said;
  };
  let channels: Channel[] = [];
  let compression = 'none';
  let box = [0, 0, -1, -1];
  for (;;) {
    const name = text();
    if (name === '') break;
    text();
    const size = view.getInt32(at, true);
    at += 4;
    const start = at;
    if (name === 'channels') {
      while (bytes[at] !== 0) {
        const channel = text();
        const type = view.getInt32(at, true);
        channels.push({ name: channel, type, bytes: type === 1 ? 2 : 4 });
        at += 16;
      }
    } else if (name === 'compression') compression = COMPRESSIONS[bytes[at] as number] ?? '?';
    else if (name === 'dataWindow')
      box = [0, 4, 8, 12].map((offset) => view.getInt32(at + offset, true));
    at = start + size;
  }
  const lines = LINES[compression];
  if (lines === undefined)
    throw new Error(`This EXR is compressed with ${compression}; save it with ZIP to use it here.`);
  const [x0 = 0, y0 = 0, x1 = -1, y1 = -1] = box;
  const width = x1 - x0 + 1;
  const height = y1 - y0 + 1;
  if (width <= 0 || height <= 0) throw new Error('This EXR has no picture in it.');
  /* A file lists its channels by name; the colour ones are taken, from a layer where there are several. */
  channels = channels.sort((a, b) => (a.name < b.name ? -1 : 1));
  const want = colourChannels(channels.map((one) => one.name));
  const lineBytes = channels.reduce((sum, one) => sum + one.bytes * width, 0);

  const data = new Float32Array(width * height * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 1;
  const blocks = Math.ceil(height / lines);
  for (let block = 0; block < blocks; block += 1) {
    const offset = Number(view.getBigUint64(at + block * 8, true));
    if (offset + 8 > bytes.length) throw new Error('This EXR ends before its picture does.');
    const first = view.getInt32(offset, true) - y0;
    const packed = view.getInt32(offset + 4, true);
    const count = Math.min(lines, height - first);
    const expected = count * lineBytes;
    const stored = bytes.subarray(offset + 8, offset + 8 + packed);
    const raw =
      packed === expected
        ? stored
        : compression === 'RLE'
          ? unshuffle(unrun(stored, expected))
          : unshuffle(await inflate(stored, expected));
    if (raw.length < expected) throw new Error('A block of this EXR is shorter than it says.');
    const rows = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    for (let line = 0; line < count; line += 1) {
      let from = line * lineBytes;
      const row = (first + line) * width;
      for (const channel of channels) {
        const slot = want.indexOf(channel.name);
        for (let x = 0; x < width; x += 1) {
          if (slot >= 0) {
            const value =
              channel.type === 1
                ? halfToFloat(rows.getUint16(from, true))
                : channel.type === 2
                  ? rows.getFloat32(from, true)
                  : rows.getUint32(from, true);
            if (slot === 4) data.fill(value, (row + x) * 4, (row + x) * 4 + 3);
            else data[(row + x) * 4 + slot] = value;
          }
          from += channel.bytes;
        }
      }
    }
  }
  return { width, height, data };
}

/**
 * The names of red, green, blue and alpha among a file's channels, by place, with a grey `Y` in the fifth: plain ones
 * first, then those of the first layer that has them.
 */
function colourChannels(names: readonly string[]): readonly string[] {
  const layer = ['R', 'G', 'B', 'Y'].some((one) => names.includes(one))
    ? ''
    : (names.find((one) => /\.[RGBY]$/.test(one))?.replace(/[RGBY]$/, '') ?? '');
  return ['R', 'G', 'B', 'A', 'Y'].map((one) => layer + one);
}

/** Runs of a byte and stretches of bytes as written, as one stretch. */
function unrun(stored: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let at = 0;
  let to = 0;
  while (at < stored.length && to < expected) {
    const count = ((stored[at] as number) << 24) >> 24;
    at += 1;
    if (count < 0) {
      out.set(stored.subarray(at, at - count), to);
      at -= count;
      to -= count;
    } else {
      out.fill(stored[at] as number, to, to + count + 1);
      at += 1;
      to += count + 1;
    }
  }
  return out;
}

/** What ZIP and RLE store is each byte as a step from the one before, the even bytes of a block before the odd ones. */
function unshuffle(stored: Uint8Array): Uint8Array {
  const steps = new Uint8Array(stored);
  for (let i = 1; i < steps.length; i += 1)
    steps[i] = ((steps[i - 1] as number) + (steps[i] as number) - 128) & 0xff;
  const out = new Uint8Array(steps.length);
  const half = (steps.length + 1) >> 1;
  for (let i = 0; i < steps.length; i += 1)
    out[i] = steps[(i & 1) === 0 ? i >> 1 : half + (i >> 1)] as number;
  return out;
}

/** An IEEE half as a float. */
export function halfToFloat(half: number): number {
  const exponent = (half >> 10) & 0x1f;
  const fraction = half & 0x3ff;
  const sign = half & 0x8000 ? -1 : 1;
  if (exponent === 0) return sign * 2 ** -14 * (fraction / 1024);
  if (exponent === 31) return fraction === 0 ? sign * Infinity : Number.NaN;
  return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
}
