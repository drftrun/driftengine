/**
 * Bytes made short without loss: a Huffman code of their own for each run of them, with stretches of nothing told as a
 * length. For what is mostly small numbers after it was predicted, which is what a light page's planes are.
 *
 * **Not deflate, though a browser has it**: that one answers later and a container is read at once, and what zlib writes
 * differs between its versions, where a bake has to give the same bytes on every machine. What it gives up is deflate's
 * memory of what came before, which is worth nothing to noise and something to a pattern.
 *
 *     0  u8   how: 0 as they are, 1 every one the same, 2 coded
 *     1  coded: the length of each of 281 codes, four bits each (0 for one that is not used), then the bits, lowest first.
 *        The first 256 are the bytes; code 256 + b is a stretch of 2^b to 2^(b+1) - 1 noughts, its last b bits after it.
 */
import { DrftError } from './drftFormat.ts';

const PLAIN = 0;
const SAME = 1;
const CODED = 2;
const RUNS = 25;
const CODES = 256 + RUNS;
const LONGEST = 15;
const TABLE = Math.ceil(CODES / 2);
/** A stretch shorter than this is told one by one. */
const SHORTEST_RUN = 3;

/** How long each code is, none longer than fifteen bits. */
function lengthsOf(counts: Float64Array): Uint8Array {
  const used = [...counts.keys()].filter((code) => (counts[code] as number) > 0);
  const lengths = new Uint8Array(counts.length);
  if (used.length === 1) {
    lengths[used[0] as number] = 1;
    return lengths;
  }
  /* Package-merge: the shortest codes there are under the limit. */
  const leaves = used
    .map((code) => ({ weight: counts[code] as number, codes: [code] }))
    .sort((a, b) => a.weight - b.weight || (a.codes[0] as number) - (b.codes[0] as number));
  let row = leaves;
  for (let bit = 1; bit < LONGEST; bit++) {
    const pairs: typeof leaves = [];
    for (let i = 0; i + 1 < row.length; i += 2) {
      const [a, b] = [row[i] as (typeof row)[0], row[i + 1] as (typeof row)[0]];
      pairs.push({ weight: a.weight + b.weight, codes: [...a.codes, ...b.codes] });
    }
    const next: typeof leaves = [];
    for (let i = 0, j = 0; i < leaves.length || j < pairs.length;) {
      const [leaf, pair] = [leaves[i], pairs[j]];
      if (pair === undefined || (leaf !== undefined && leaf.weight <= pair.weight)) {
        next.push(leaf as (typeof leaves)[0]);
        i += 1;
      } else {
        next.push(pair);
        j += 1;
      }
    }
    row = next;
  }
  for (const { codes } of row.slice(0, 2 * leaves.length - 2))
    for (const code of codes) lengths[code] = (lengths[code] as number) + 1;
  return lengths;
}

/** Each code's bits, lowest first, from how long they are. */
function codesOf(lengths: Uint8Array): Uint16Array {
  const codes = new Uint16Array(lengths.length);
  let next = 0;
  for (let length = 1; length <= LONGEST; length++) {
    for (let code = 0; code < lengths.length; code++) {
      if (lengths[code] !== length) continue;
      let turned = 0;
      for (let bit = 0; bit < length; bit++)
        if ((next >> bit) & 1) turned |= 1 << (length - 1 - bit);
      codes[code] = turned;
      next += 1;
    }
    next <<= 1;
  }
  return codes;
}

/** `bytes` as short as this can, never longer than one more than they are. */
export function packPlane(bytes: Uint8Array): Uint8Array {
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
export function unpackPlane(packed: Uint8Array, count: number): Uint8Array {
  const out = new Uint8Array(count);
  const how = packed[0];
  if (how === SAME) return out.fill(packed[1] ?? 0);
  if (how === PLAIN) {
    if (packed.length < 1 + count)
      throw new DrftError(`a plane of ${count} bytes has ${packed.length - 1}`);
    out.set(packed.subarray(1, 1 + count));
    return out;
  }
  if (how !== CODED || packed.length < 1 + TABLE)
    throw new DrftError('a plane is packed in no way there is');
  const lengths = new Uint8Array(CODES);
  for (let code = 0; code < CODES; code++)
    lengths[code] = ((packed[1 + (code >> 1)] as number) >> ((code & 1) * 4)) & 15;
  const codes = codesOf(lengths);
  /* What the next fifteen bits begin with, and how long that is: one look a code. */
  const starts = new Uint16Array(1 << LONGEST);
  for (let code = 0; code < CODES; code++) {
    const length = lengths[code] as number;
    if (length === 0) continue;
    for (let i = codes[code] as number; i < starts.length; i += 1 << length) starts[i] = code + 1;
  }
  let at = 1 + TABLE;
  let held = 0;
  let bits = 0;
  for (let to = 0; to < count;) {
    while (bits < LONGEST && at < packed.length) {
      held |= (packed[at++] as number) << bits;
      bits += 8;
    }
    const code = (starts[held & ((1 << LONGEST) - 1)] as number) - 1;
    const length = code < 0 ? 0 : (lengths[code] as number);
    if (code < 0 || length > bits) throw new DrftError('a plane ends before its bytes do');
    held >>>= length;
    bits -= length;
    if (code < 256) {
      out[to++] = code;
      continue;
    }
    const more = code - 256;
    while (bits < more && at < packed.length) {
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
