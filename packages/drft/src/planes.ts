/**
 * Bytes made short without loss: a Huffman code of their own for each run of them, with stretches of nothing told as a
 * length. For what is mostly small numbers after it was predicted, which is what a light page's planes are.
 *
 * **Not deflate, though a browser has it**: that one answers later and a container is read at once, and what zlib writes
 * differs between its versions, where a bake has to give the same bytes on every machine. What it gives up is deflate's
 * memory of what came before, which is worth nothing to noise and something to a pattern.
 *
 *     0  u8   how: 0 as they are, 1 every one the same, 2 coded, and since 1.32 3 told by what repeats, which is `repeats.ts`
 *     1  coded: the length of each of 281 codes, four bits each (0 for one that is not used), then the bits, lowest first.
 *        The first 256 are the bytes; code 256 + b is a stretch of 2^b to 2^(b+1) - 1 noughts, its last b bits after it.
 */
import { DrftError } from './drftFormat.ts';
import { LONGEST, codesOf, lengthsOf } from './huffman.ts';
import { REPEATS, packRepeats, unpackRepeats } from './repeats.ts';

const PLAIN = 0;
const SAME = 1;
const CODED = 2;
const RUNS = 25;
const CODES = 256 + RUNS;
const TABLE = Math.ceil(CODES / 2);
/** A stretch shorter than this is told one by one. */
const SHORTEST_RUN = 3;
/** So few bytes are shorter than the codes of another way. */
const SHORT = 180;

/**
 * `bytes` as short as this can, never longer than one more than they are. `isSmallest` tries what repeats as well, which a reader before 1.32 refuses.
 */
export function packPlane(bytes: Uint8Array, isSmallest = false): Uint8Array {
  const coded = packCoded(bytes);
  if (!isSmallest || coded.length < SHORT) return coded;
  const repeats = packRepeats(bytes);
  return repeats.length < coded.length ? repeats : coded;
}

function packCoded(bytes: Uint8Array): Uint8Array {
  const first = bytes[0] ?? 0;
  if (bytes.every((byte) => byte === first)) return Uint8Array.of(SAME, first);
  const counts = new Float64Array(CODES);
  const each = (tell: (code: number, extra: number, bits: number) => void): void => {
    for (let i = 0; i < bytes.length;) {
      const byte = bytes[i] as number;
      let end = i + 1;
      if (byte === 0) while (end < bytes.length && bytes[end] === 0) end += 1;
      const run = end - i;
      if (byte !== 0 || run < SHORTEST_RUN) {
        tell(byte, 0, 0);
        i += 1;
        continue;
      }
      const bits = Math.min(31 - Math.clz32(run), RUNS - 1);
      const told = Math.min(run, 2 ** (bits + 1) - 1);
      tell(256 + bits, told - 2 ** bits, bits);
      i += told;
    }
  };
  let extras = 0;
  each((code, _extra, bits) => {
    counts[code] = (counts[code] as number) + 1;
    extras += bits;
  });
  const lengths = lengthsOf(counts);
  let total = extras;
  for (let code = 0; code < CODES; code++)
    total += (counts[code] as number) * (lengths[code] as number);
  const size = 1 + TABLE + Math.ceil(total / 8);
  if (size > bytes.length) {
    const plain = new Uint8Array(1 + bytes.length);
    plain[0] = PLAIN;
    plain.set(bytes, 1);
    return plain;
  }
  const codes = codesOf(lengths);
  const out = new Uint8Array(size);
  out[0] = CODED;
  for (let code = 0; code < CODES; code++)
    out[1 + (code >> 1)] =
      (out[1 + (code >> 1)] as number) | ((lengths[code] as number) << ((code & 1) * 4));
  let at = 1 + TABLE;
  let held = 0;
  let bits = 0;
  const put = (value: number, count: number): void => {
    held += value * 2 ** bits;
    bits += count;
    while (bits >= 8) {
      out[at++] = held & 255;
      held = Math.floor(held / 256);
      bits -= 8;
    }
  };
  each((code, extra, count) => {
    put(codes[code] as number, lengths[code] as number);
    if (count > 0) put(extra, count);
  });
  if (bits > 0) out[at] = held & 255;
  return out;
}

/** The `count` bytes that `packPlane` made `packed` of. */
/** What `unpackPlane` looks its codes up in, written over for every plane. */
const STARTS = new Uint16Array(1 << LONGEST);

export function unpackPlane(packed: Uint8Array, count: number): Uint8Array {
  const out = new Uint8Array(count);
  const how = packed[0];
  if (how === SAME) return out.fill(packed[1] ?? 0);
  if (how === REPEATS) return unpackRepeats(packed, count);
  if (how === PLAIN) {
    if (packed.length < 1 + count)
      throw new DrftError(`a plane of ${count} bytes has ${packed.length - 1}`);
    out.set(packed.subarray(1, 1 + count));
    return out;
  }
  if (how !== CODED || packed.length < 1 + TABLE)
    throw new DrftError('a plane is packed in no way there is');
  const lengths = new Uint8Array(CODES);
  let longest = 1;
  for (let code = 0; code < CODES; code++) {
    const length = ((packed[1 + (code >> 1)] as number) >> ((code & 1) * 4)) & 15;
    lengths[code] = length;
    if (length > longest) longest = length;
  }
  const codes = codesOf(lengths);
  /*
   * What the next bits begin with, and how long that is: one look a code. As many bits as the longest code of this plane has and no more: a table for fifteen of them is filled for longer than a small plane takes to read, and a place
   * in the world is thousands of small planes.
   */
  const size = 1 << longest;
  const first = size - 1;
  const starts = STARTS.subarray(0, size).fill(0);
  for (let code = 0; code < CODES; code++) {
    const length = lengths[code] as number;
    if (length === 0) continue;
    const said = (code << 4) | length;
    for (let i = codes[code] as number; i < size; i += 1 << length) starts[i] = said;
  }
  const end = packed.length;
  let at = 1 + TABLE;
  let held = 0;
  let bits = 0;
  for (let to = 0; to < count;) {
    while (bits < longest && at < end) {
      held |= (packed[at++] as number) << bits;
      bits += 8;
    }
    const said = starts[held & first] as number;
    const length = said & 15;
    if (length === 0 || length > bits) throw new DrftError('a plane ends before its bytes do');
    held >>>= length;
    bits -= length;
    const code = said >> 4;
    if (code < 256) {
      out[to++] = code;
      continue;
    }
    const more = code - 256;
    while (bits < more && at < end) {
      held |= (packed[at++] as number) << bits;
      bits += 8;
    }
    if (bits < more) throw new DrftError('a plane ends before its bytes do');
    const run = 2 ** more + (held & (2 ** more - 1));
    held >>>= more;
    bits -= more;
    if (to + run > count) throw new DrftError('a plane has more bytes than it says');
    to += run;
  }
  return out;
}
