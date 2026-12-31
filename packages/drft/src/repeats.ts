/**
 * Bytes made short without loss by what of them was there before: a stretch that comes again is told as how long it is and how far back. One responsibility: that code, both ways. Added in 1.32
 * as a fourth way a plane (`planes.ts`) may be.
 *
 * What is left of a mesh after it was predicted still repeats: the pattern triangles are met in, a face's shapes that move nothing for a thousand points. A code for each byte cannot say that.
 *
 * **Written here for the reason `planes.ts` gives**: a container is read at once, and a bake has to give the same bytes on every machine. What it gives up is time where a file is made, some
 * seconds for a large one; read it is about as fast as the other.
 *
 *     0  u8   3, for `planes.ts`
 *     1  the length of each of 296 codes and then of 40, four bits each (0 for one that is not used), then the bits, lowest first.
 *        The first 256 are the bytes; code 256 + c is a stretch of `stepOf(c) + 2` bytes, and after it one of the forty says how far back it begins, `stepOf(c)`.
 *        `stepOf` goes 1, 2, 3, 4, 6, 8, 12, 16, …, two codes to a doubling, each with the bits that lie between it and the next.
 */
import { DrftError } from './drftFormat.ts';
import { LONGEST, codesOf, lengthsOf } from './huffman.ts';

export const REPEATS = 3;
const STEPS = 40;
const CODES = 256 + STEPS;
const TABLE = (CODES + STEPS) / 2;
/** The shortest stretch that is told so, how far back is looked, and how many places that begin alike are tried. */
const LEAST = 3;
const WINDOW = 2 ** 20 - 1;
const TRIES = 32;
/** Longer than this it is taken as it is, and nothing is weighed against it. */
const PLENTY = 256;
/** Longer than this in one go nothing is told: the last code's own reach. */
const MOST = 2 ** 19;

/** Which code a number of 1 and more has, how many bits follow it, and what it stands for without them. */
const codeOf = (n: number): number => {
  if (n < 3) return n - 1;
  const bits = 31 - Math.clz32(n);
  return bits * 2 + ((n >> (bits - 1)) & 1) - 1;
};
const bitsOf = (code: number): number => (code < 2 ? 0 : ((code + 1) >> 1) - 1);
const stepOf = (code: number): number =>
  code < 2 ? code + 1 : (2 + ((code + 1) & 1)) << (((code + 1) >> 1) - 1);

/** The way through that costs least, by what each code costs: at each place how long a stretch begins there (1 for a byte) and how far back it is. */
function cheapest(
  bytes: Uint8Array,
  chain: Int32Array,
  byteCost: Float32Array,
  lengthCost: Float32Array,
  farCost: Float32Array,
): { readonly long: Uint32Array; readonly far: Uint32Array } {
  const n = bytes.length;
  /* What each length costs whole, once and not at every place. */
  const lengths = Float32Array.from({ length: PLENTY + 2 }, (_, l) =>
    l < LEAST
      ? Infinity
      : (lengthCost[codeOf(l - LEAST + 1)] as number) + bitsOf(codeOf(l - LEAST + 1)),
  );
  const cost = new Float64Array(n + 1).fill(Infinity);
  const long = new Uint32Array(n + 1);
  const far = new Uint32Array(n + 1);
  cost[0] = 0;
  for (let i = 0; i < n; i++) {
    const here = cost[i] as number;
    const one = here + (byteCost[bytes[i] as number] as number);
    if (one < (cost[i + 1] as number)) {
      cost[i + 1] = one;
      long[i + 1] = 1;
    }
    let best = LEAST - 1;
    for (let from = chain[i] as number, tries = TRIES; from >= 0 && tries > 0; tries--) {
      const back = i - from;
      if (back > WINDOW) break;
      if (i + best < n && bytes[from + best] === bytes[i + best]) {
        const end = Math.min(n - i, MOST);
        let same = 0;
        while (same < end && bytes[from + same] === bytes[i + same]) same += 1;
        if (same > best) {
          const reach = here + (farCost[codeOf(back)] as number) + bitsOf(codeOf(back));
          /* Of a long one only its whole length: what it saves is not in where it ends. */
          for (let l = same > PLENTY ? same : best + 1; l <= same; l++) {
            const total =
              reach +
              (l <= PLENTY
                ? (lengths[l] as number)
                : (lengthCost[codeOf(l - LEAST + 1)] as number) + bitsOf(codeOf(l - LEAST + 1)));
            if (total < (cost[i + l] as number)) {
              cost[i + l] = total;
              long[i + l] = l;
              far[i + l] = back;
            }
          }
          best = same;
          if (same > PLENTY) break;
        }
      }
      from = chain[from] as number;
    }
    /* Inside of a long stretch nothing is weighed: it was taken whole. */
    if (best > PLENTY && cost[i + best] !== Infinity) {
      const end = i + best;
      for (let k = i + 1; k < end; k++) cost[k] = Infinity;
      i = end - 1;
    }
  }
  return { long, far };
}

/** `bytes` told by what repeats in them, whether or not that is shorter. */
export function packRepeats(bytes: Uint8Array): Uint8Array {
  const n = bytes.length;
  /* The place before with the same three bytes, for each. */
  const chain = new Int32Array(n).fill(-1);
  const heads = new Int32Array(1 << 16).fill(-1);
  for (let i = 0; i + 2 < n; i++) {
    const three =
      (bytes[i] as number) | ((bytes[i + 1] as number) << 8) | ((bytes[i + 2] as number) << 16);
    const at = (Math.imul(three, 0x9e3779b1) >>> 16) & 0xffff;
    chain[i] = heads[at] as number;
    heads[at] = i;
  }
  const counts = new Float64Array(CODES);
  const fars = new Float64Array(STEPS);
  for (const byte of bytes) counts[byte] = (counts[byte] as number) + 1;
  let way: readonly (readonly [number, number])[] = [];
  /* What a code costs depends on how often it is used, and how often on what it costs: twice is as good as it gets. */
  for (let round = 0; round < 2; round++) {
    const costs = (used: Float64Array): Float32Array => {
      const all = used.reduce((sum, x) => sum + x, 0);
      return Float32Array.from(used, (x) =>
        Math.min(LONGEST, Math.max(1, Math.log2((all + 1) / (x + 0.3)))),
      );
    };
    const own = costs(counts);
    const lengthCost = round === 0 ? new Float32Array(STEPS).fill(6) : own.subarray(256);
    const farCost = round === 0 ? new Float32Array(STEPS).fill(5) : costs(fars);
    const { long, far } = cheapest(bytes, chain, own, lengthCost, farCost);
    const back: [number, number][] = [];
    for (let i = n; i > 0; i -= long[i] as number) back.push([long[i] as number, far[i] as number]);
    way = back.reverse();
    counts.fill(0);
    fars.fill(0);
    let at = 0;
    for (const [l, by] of way) {
      const code = l === 1 ? (bytes[at] as number) : 256 + codeOf(l - LEAST + 1);
      counts[code] = (counts[code] as number) + 1;
      if (l > 1) fars[codeOf(by)] = (fars[codeOf(by)] as number) + 1;
      at += l;
    }
  }
  const lengths = lengthsOf(counts);
  const backs = fars.some((x) => x > 0) ? lengthsOf(fars) : new Uint8Array(STEPS);
  let total = 0;
  for (let c = 0; c < CODES; c++)
    total += (counts[c] as number) * ((lengths[c] as number) + (c < 256 ? 0 : bitsOf(c - 256)));
  for (let c = 0; c < STEPS; c++) total += (fars[c] as number) * ((backs[c] as number) + bitsOf(c));
  const out = new Uint8Array(1 + TABLE + Math.ceil(total / 8));
  out[0] = REPEATS;
  [...lengths, ...backs].forEach((length, c) => {
    out[1 + (c >> 1)] = (out[1 + (c >> 1)] as number) | (length << ((c & 1) * 4));
  });
  const codes = codesOf(lengths);
  const backCodes = codesOf(backs);
  let to = 1 + TABLE;
  let held = 0;
  let bits = 0;
  const put = (value: number, count: number): void => {
    held += value * 2 ** bits;
    bits += count;
    while (bits >= 8) {
      out[to++] = held & 255;
      held = Math.floor(held / 256);
      bits -= 8;
    }
  };
  const step = (value: number, code: number): void => put(value - stepOf(code), bitsOf(code));
  let at = 0;
  for (const [l, by] of way) {
    const told = codeOf(l - LEAST + 1);
    const code = l === 1 ? (bytes[at] as number) : 256 + told;
    put(codes[code] as number, lengths[code] as number);
    if (l > 1) {
      step(l - LEAST + 1, told);
      const back = codeOf(by);
      put(backCodes[back] as number, backs[back] as number);
      step(by, back);
    }
    at += l;
  }
  if (bits > 0) out[to] = held & 255;
  return out;
}

/** The `count` bytes that `packRepeats` made `packed` of. */
export function unpackRepeats(packed: Uint8Array, count: number): Uint8Array {
  if (packed.length < 1 + TABLE) throw new DrftError('a plane ends inside its codes');
  const all = new Uint8Array(CODES + STEPS);
  for (let c = 0; c < all.length; c++)
    all[c] = ((packed[1 + (c >> 1)] as number) >> ((c & 1) * 4)) & 15;
  /* For each fifteen bits the code they begin with and how long that is, in one number. */
  const starts = (lengths: Uint8Array): Uint16Array => {
    const table = new Uint16Array(1 << LONGEST);
    codesOf(lengths).forEach((code, c) => {
      const length = lengths[c] as number;
      if (length === 0) return;
      for (let i = code; i < table.length; i += 1 << length) table[i] = (c << 4) | length;
    });
    return table;
  };
  const first = starts(all.subarray(0, CODES));
  const second = starts(all.subarray(CODES));
  const mask = (1 << LONGEST) - 1;
  const out = new Uint8Array(count);
  let at = 1 + TABLE;
  let held = 0;
  let bits = 0;
  const ends = (): never => {
    throw new DrftError('a plane ends before its bytes do');
  };
  const code = (table: Uint16Array): number => {
    while (bits < LONGEST && at < packed.length) {
      held |= (packed[at++] as number) << bits;
      bits += 8;
    }
    const found = table[held & mask] as number;
    const length = found & 15;
    if (length === 0 || length > bits) ends();
    held >>>= length;
    bits -= length;
    return found >> 4;
  };
  const step = (told: number): number => {
    const more = bitsOf(told);
    while (bits < more && at < packed.length) {
      held |= (packed[at++] as number) << bits;
      bits += 8;
    }
    if (bits < more) ends();
    const value = stepOf(told) + (held & ((1 << more) - 1));
    held >>>= more;
    bits -= more;
    return value;
  };
  for (let to = 0; to < count;) {
    const told = code(first);
    if (told < 256) {
      out[to++] = told;
      continue;
    }
    const end = to + step(told - 256) + LEAST - 1;
    const back = step(code(second));
    if (end > count || back > to)
      throw new DrftError('a plane repeats what is not there, or more than it has');
    if (back === 1) out.fill(out[to - 1] as number, to, end);
    else for (let from = to - back, k = to; k < end; k++, from++) out[k] = out[from] as number;
    to = end;
  }
  return out;
}
