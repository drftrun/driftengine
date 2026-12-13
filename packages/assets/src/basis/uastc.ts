/**
 * The finer of Basis's two kinds, UASTC: blocks of sixteen bytes in nineteen layouts, each chosen because ASTC
 * and BC7 both have it. So a block is taken apart into its ends and weights and put back together as BC7, and
 * never unpacked into texels.
 *
 * What is not exact is the last bit or two of an end, where BC7 keeps fewer than the block had, and a weight
 * moved to BC7's nearest.
 */
import { BC7_ANCHOR2, BC7_ANCHOR3, BC7_PARTITION2, BC7_PARTITION3 } from '../bc7Decode.ts';
import { refuse } from './bits.ts';

/** One layout: its code and that code's length, bits a weight, the range its ends are kept in, and the rest. */
interface Layout {
  readonly code: number;
  readonly codeBits: number;
  readonly weightBits: number;
  /** Bits, and whether a three-way or five-way digit goes with them. */
  readonly ends: readonly [bits: number, digit: 0 | 3 | 5];
  readonly subsets: number;
  readonly planes: number;
  /** Channels with ends: red, green and blue; those and alpha; or lightness and alpha. */
  readonly channels: 2 | 3 | 4;
  /** Bits that help other transcoders and are passed over. */
  readonly hints: number;
  /** The BC7 mode it becomes. */
  readonly bc7: 1 | 2 | 3 | 5 | 6 | 7;
}

const layout = (
  code: readonly [number, number],
  weightBits: number,
  ends: Layout['ends'],
  [subsets, planes, channels]: readonly [number, number, 2 | 3 | 4],
  hints: number,
  bc7: Layout['bc7'],
): Layout => ({
  ...{ code: code[0], codeBits: code[1], weightBits, ends, subsets, planes, channels, hints, bc7 },
});
/** The one that is a single colour and nothing else. */
const SOLID = 8;
const LAYOUTS: readonly Layout[] = [
  layout([0x1, 4], 4, [6, 3], [1, 1, 3], 15, 6),
  layout([0x35, 6], 2, [8, 0], [1, 1, 3], 15, 3),
  layout([0x1d, 5], 3, [4, 0], [2, 1, 3], 15, 1),
  layout([0x3, 5], 2, [2, 3], [3, 1, 3], 15, 2),
  layout([0x13, 5], 2, [3, 5], [2, 1, 3], 15, 3),
  layout([0xb, 5], 3, [8, 0], [1, 1, 3], 15, 6),
  layout([0x1b, 5], 2, [5, 5], [1, 2, 3], 15, 5),
  layout([0x7, 5], 2, [3, 5], [2, 1, 3], 15, 2),
  layout([0x17, 5], 0, [8, 0], [1, 1, 4], 0, 5),
  layout([0xf, 5], 2, [4, 0], [2, 1, 4], 23, 7),
  layout([0x2, 3], 4, [4, 3], [1, 1, 4], 17, 6),
  layout([0x0, 2], 2, [4, 3], [1, 2, 4], 17, 5),
  layout([0x6, 3], 3, [6, 3], [1, 1, 4], 17, 6),
  layout([0x1f, 5], 1, [8, 0], [1, 2, 4], 23, 5),
  layout([0xd, 5], 2, [8, 0], [1, 1, 4], 23, 6),
  layout([0x5, 7], 4, [8, 0], [1, 1, 2], 23, 6),
  layout([0x15, 6], 2, [8, 0], [2, 1, 2], 23, 7),
  layout([0x25, 6], 2, [8, 0], [1, 2, 2], 23, 5),
  layout([0x9, 4], 5, [5, 0], [1, 1, 3], 15, 6),
];
/** Each layout by the seven bits a block begins with. */
const BY_HEAD = Array.from({ length: 128 }, (_, head) =>
  LAYOUTS.findIndex(({ code, codeBits }) => (head & ((1 << codeBits) - 1)) === code),
);

/** The seeds of the splits a block may have, in the order it numbers them. */
const TWO = [
  28, 20, 16, 29, 91, 9, 107, 72, 149, 204, 50, 114, 496, 17, 78, 39, 252, 828, 43, 156, 116, 210,
  476, 273, 684, 359, 246, 195, 694, 524,
];
const THREE = [260, 74, 32, 156, 183, 15, 745, 0, 335, 902, 254];
/** Splits in two that one of BC7's in three can be, with two of its parts alike. */
const TWO_OF_THREE = [
  36, 48, 61, 137, 161, 183, 226, 281, 302, 307, 479, 495, 593, 594, 605, 799, 812, 988, 993,
];

/** A split of sixteen texels: the part each is in, and what BC7 calls it. */
interface Split {
  readonly parts: Uint8Array;
  /** The first texel of each part, whose weight is written in a bit less. */
  readonly firsts: readonly number[];
  readonly bc7: number;
  /** For each of BC7's parts, the part here that it is. */
  readonly same: readonly number[];
}

/** ASTC's own rule for which part a texel is in. */
function partOf(seed: number, x: number, y: number, parts: number): number {
  let h = seed + (parts - 1) * 1024;
  const all = h;
  h = (h ^ (h >>> 15)) >>> 0;
  h = (h - (h << 17)) >>> 0;
  h = (h + (h << 7)) >>> 0;
  h = (h + (h << 4)) >>> 0;
  h = (h ^ (h >>> 5)) >>> 0;
  h = (h + (h << 16)) >>> 0;
  h = (h ^ (h >>> 7)) >>> 0;
  h = (h ^ (h >>> 3)) >>> 0;
  h = (h ^ (h << 6)) >>> 0;
  h = (h ^ (h >>> 17)) >>> 0;
  const odd = (all & 1) !== 0;
  const a = (all & 2) !== 0 ? 4 : 5;
  const b = parts === 3 ? 6 : 5;
  const [one, two] = odd ? [a, b] : [b, a];
  const term = (at: number, by: number): number => (((h >>> at) & 15) ** 2) >> by;
  const along = (i: number, on: number): number =>
    (term(i * 8, one) * x * 2 + term(i * 8 + 4, two) * y * 2 + (h >>> on)) & 63;
  const values = [along(0, 14), along(1, 10), parts > 2 ? along(2, 6) : 0];
  return values.indexOf(Math.max(...values));
}

function splitOf(seed: number, count: number, bc7Parts: number): Split {
  const parts = Uint8Array.from({ length: 16 }, (_, t) => partOf(seed, t & 3, t >> 2, count));
  const firsts = Array.from({ length: count }, (_, p) => parts.indexOf(p));
  /* BC7 numbers the same splits its own way, and its parts in its own order. */
  for (let i = 0; i < 64; i++) {
    const theirs = (t: number): number =>
      bc7Parts === 2
        ? ((BC7_PARTITION2[i] as number) >> t) & 1
        : ((BC7_PARTITION3[i] as number) >>> (t * 2)) & 3;
    const same = new Array<number>(bc7Parts).fill(-1);
    const fits = parts.every((part, t) => {
      const known = same[theirs(t)] as number;
      if (known === -1) same[theirs(t)] = part;
      return known === -1 || known === part;
    });
    if (fits) return { parts, firsts, bc7: i, same };
  }
  return refuse(`a split BC7 does not have, ${seed}`);
}

const splits = new Map<string, Split>();
function split(seeds: readonly number[], which: number, count: number, bc7Parts: number): Split {
  const seed = seeds[which];
  if (seed === undefined) return refuse('a split it does not have');
  const key = `${seed} ${count} ${bc7Parts}`;
  const known = splits.get(key);
  if (known !== undefined) return known;
  const made = splitOf(seed, count, bc7Parts);
  splits.set(key, made);
  return made;
}
/** A block of one part, and the same for a BC7 mode that only comes in two: both of them it. */
const WHOLE: Split = { parts: new Uint8Array(16), firsts: [0], bc7: 0, same: [0] };
const ALIKE: Split = { ...WHOLE, same: [0, 0] };

/** An end's number as eight bits, by ASTC's rule for each range. */
function openedEnds([bits, digit]: Layout['ends']): Uint8Array {
  const out = new Uint8Array((1 << bits) * Math.max(digit, 1));
  for (let v = 0; v < out.length; v++) {
    const low = v & ((1 << bits) - 1);
    if (digit === 0) {
      out[v] = bits === 8 ? v : bits === 5 ? (v << 3) | (v >> 2) : (v << 4) | v;
      continue;
    }
    const at = (n: number): number => (low >> n) & 1;
    const [b, c, d, e, f] = [at(1), at(2), at(3), at(4), at(5)];
    const ask = `${digit}${bits}`;
    /* The multiplier of the digit, and the bits above the last spread as each range has them. */
    const [by, spread] =
      ask === '32'
        ? [93, b * 0b100010110]
        : ask === '34'
          ? [22, d * 0b100000100 + c * 0b010000010 + b * 0b001000001]
          : ask === '36'
            ? [
                5,
                f * 0b100000001 +
                  e * 0b010000000 +
                  d * 0b001000000 +
                  c * 0b000100000 +
                  b * 0b000010000,
              ]
            : ask === '53'
              ? [26, c * 0b100000101 + b * 0b010000010]
              : [6, e * 0b100000001 + d * 0b010000000 + c * 0b001000000 + b * 0b000100000];
    const invert = at(0) * 511;
    const mixed = ((v >> bits) * by + spread) ^ invert;
    out[v] = (invert & 0x80) | (mixed >> 2);
  }
  return out;
}
const OPENED = LAYOUTS.map(({ ends }) => openedEnds(ends));

/** Weights out of 64, by how many bits each is. */
const WEIGHTS = [
  [0],
  [0, 64],
  [0, 21, 43, 64],
  [0, 9, 18, 27, 37, 46, 55, 64],
  [0, 4, 8, 12, 17, 21, 25, 29, 35, 39, 43, 47, 52, 56, 60, 64],
  Array.from({ length: 32 }, (_, i) => i * 2 + (i > 15 ? 2 : 0)),
] as const;
const BC7_WEIGHTS: Readonly<Record<number, readonly number[]>> = {
  2: [0, 21, 43, 64],
  3: [0, 9, 18, 27, 37, 46, 55, 64],
  4: [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64],
};
/** The nearest of BC7's weights to each of these, by the bits of one and of the other. */
const nearest = (from: number, to: number): readonly number[] =>
  (WEIGHTS[from] as readonly number[]).map((weight) => {
    const theirs = BC7_WEIGHTS[to] as readonly number[];
    return theirs.reduce(
      (best, each, i) =>
        Math.abs(each - weight) < Math.abs((theirs[best] as number) - weight) ? i : best,
      0,
    );
  });
const NEAREST = [1, 2, 3, 4, 5].map((from) => [2, 3, 4].map((to) => nearest(from, to)));

/** BC7's modes as these blocks use them: parts, bits of colour and alpha, how a low bit is shared, of a weight. */
const BC7 = {
  1: { parts: 2, colour: 6, alpha: 0, low: 'part', weight: 3 },
  2: { parts: 3, colour: 5, alpha: 0, low: 'none', weight: 2 },
  3: { parts: 2, colour: 7, alpha: 0, low: 'end', weight: 2 },
  5: { parts: 1, colour: 7, alpha: 8, low: 'none', weight: 2 },
  6: { parts: 1, colour: 7, alpha: 7, low: 'end', weight: 4 },
  7: { parts: 2, colour: 5, alpha: 5, low: 'end', weight: 2 },
} as const;

/** A hundred and twenty-eight bits read or written from the lowest. */
class Block {
  bit = 0;
  constructor(
    public bytes: Uint8Array,
    public from: number,
  ) {}
  read(count: number): number {
    let value = 0;
    for (let got = 0; got < count;) {
      const bit = this.bit & 7;
      const some = Math.min(8 - bit, count - got);
      const byte = this.bytes[this.from + (this.bit >> 3)] as number;
      value |= ((byte >> bit) & ((1 << some) - 1)) << got;
      got += some;
      this.bit += some;
    }
    return value;
  }
  write(value: number, count: number): void {
    for (let put = 0; put < count;) {
      const bit = this.bit & 7;
      const some = Math.min(8 - bit, count - put);
      const at = this.from + (this.bit >> 3);
      this.bytes[at] = (this.bytes[at] as number) | (((value >> put) & ((1 << some) - 1)) << bit);
      put += some;
      this.bit += some;
    }
  }
}

/* One block's parts, taken out and put back: scratch, since a picture is a hundred thousand of them. */
const numbers = new Uint8Array(18);
const digits = new Uint8Array(8);
/** Ends by part, end and channel, eight bits each. */
const ends = new Uint8Array(3 * 2 * 4);
const weights = new Uint8Array(32);
const kept = new Uint8Array(3 * 2 * 4);
const lows = new Uint8Array(6);

/** Every UASTC block of `source` as a BC7 block in `out`. */
export function uastcToBc7(source: Uint8Array, out: Uint8Array): void {
  const from = new Block(source, 0);
  const to = new Block(out, 0);
  for (let at = 0; at + 16 <= source.length; at += 16) {
    from.from = to.from = at;
    from.bit = to.bit = 0;
    convert(from, to);
  }
}

function convert(from: Block, to: Block): void {
  const which = BY_HEAD[(from.bytes[from.from] as number) & 127] as number;
  const is = LAYOUTS[which];
  if (is === undefined) return refuse('a block in no layout there is');
  from.bit = is.codeBits;
  if (which === SOLID) return solid(from, to);
  from.bit += is.hints;

  const target = BC7[is.bc7];
  let by = target.parts === 1 ? WHOLE : ALIKE;
  if (is.subsets === 3) by = split(THREE, from.read(4), 3, 3);
  else if (which === 7) by = split(TWO_OF_THREE, from.read(5), 2, 3);
  else if (is.subsets === 2) by = split(TWO, from.read(5), 2, 2);
  /* The channel with weights of its own: alpha where there is only one it could be. */
  const apart = is.planes === 1 ? -1 : is.channels === 2 ? 3 : from.read(2);
  readEnds(from, is, OPENED[which] as Uint8Array);
  for (let t = 0; t < 16; t++) {
    const bits = is.weightBits - (by.firsts.includes(t) ? 1 : 0);
    for (let p = 0; p < is.planes; p++) weights[t * 2 + p] = from.read(bits);
  }
  const map = (NEAREST[is.weightBits - 1] as (readonly number[])[])[
    target.weight - 2
  ] as readonly number[];
  write(to, is.bc7, by, apart, map);
}

function readEnds(
  from: Block,
  { ends: [bits, digit], subsets, channels }: Layout,
  opened: Uint8Array,
): void {
  const count = subsets * channels * 2;
  /* Digits of three or five are packed five or three together, the last lot in no more than it needs. */
  const lot = digit === 3 ? 5 : 3;
  if (digit !== 0) {
    const lots = Math.ceil(count / lot);
    for (let i = 0; i < lots; i++) {
      const held = Math.min(count - i * lot, lot);
      digits[i] = from.read(
        digit === 3 ? ([0, 2, 4, 5, 7, 8][held] as number) : ([0, 3, 5, 7][held] as number),
      );
    }
  }
  for (let i = 0; i < count; i++) {
    let value = from.read(bits);
    if (digit !== 0) {
      const of = Math.trunc(i / lot);
      value |= ((digits[of] as number) % digit) << bits;
      digits[of] = Math.trunc((digits[of] as number) / digit);
    }
    numbers[i] = opened[value] as number;
  }
  for (let p = 0, i = 0; p < subsets; p++) {
    for (let c = 0; c < channels; c++) {
      for (let e = 0; e < 2; e++) {
        const value = numbers[i++] as number;
        const at = (p * 2 + e) * 4;
        if (channels === 2 && c === 0) ends.fill(value, at, at + 3);
        else ends[at + (channels === 2 ? 3 : c)] = value;
        if (channels === 3) ends[at + 3] = 255;
      }
    }
  }
}

/** The ends in `ends` and the weights in `weights` as one of BC7's modes. */
function write(
  to: Block,
  mode: keyof typeof BC7,
  by: Split,
  apart: number,
  map: readonly number[],
): void {
  const { parts, colour, alpha, low, weight } = BC7[mode];
  /* BC7 writes the weight of each part's first texel in a bit less, so a part whose first weight would not
     fit is written the other way round. */
  const most = (1 << weight) - 1;
  const anchor = (p: number): number =>
    p === 0
      ? 0
      : parts === 2
        ? (BC7_ANCHOR2[by.bc7] as number)
        : ((BC7_ANCHOR3[p - 1] as readonly number[])[by.bc7] as number);
  const turned = [false, false, false];
  let apartTurned = false;
  for (let p = 0; p < parts; p++) {
    turned[p] = (map[weights[anchor(p) * 2] as number] as number) > most >> 1;
  }
  if (apart !== -1) apartTurned = (map[weights[1] as number] as number) > most >> 1;

  for (let p = 0; p < parts; p++) {
    const of = by.same[p] as number;
    for (let e = 0; e < 2; e++) {
      for (let c = 0; c < 4; c++) {
        const turn = c === apart ? apartTurned : (turned[p] as boolean);
        kept[(p * 2 + e) * 4 + c] = ends[(of * 2 + (turn ? 1 - e : e)) * 4 + c] as number;
      }
    }
  }
  /* A channel apart is alpha in BC7, and any other changes places with it. */
  if (apart !== -1 && apart !== 3) {
    for (let e = 0; e < 2; e++) {
      const at = e * 4;
      [kept[at + 3], kept[at + apart]] = [kept[at + apart] as number, kept[at + 3] as number];
    }
  }
  for (let p = 0; p < parts; p++) lowBits(p, colour, alpha, low);

  to.write(1 << mode, mode + 1);
  if (parts > 1) to.write(by.bc7, 6);
  if (mode === 5) to.write(apart === -1 ? 0 : (apart + 1) & 3, 2);
  for (let c = 0; c < (alpha > 0 ? 4 : 3); c++) {
    const bits = c === 3 ? alpha : colour;
    for (let e = 0; e < parts * 2; e++) to.write(kept[e * 4 + c] as number, bits);
  }
  if (low === 'end') for (let e = 0; e < parts * 2; e++) to.write(lows[e] as number, 1);
  if (low === 'part') for (let p = 0; p < parts; p++) to.write(lows[p * 2] as number, 1);
  const part = (t: number): number =>
    parts === 1
      ? 0
      : parts === 2
        ? ((BC7_PARTITION2[by.bc7] as number) >> t) & 1
        : ((BC7_PARTITION3[by.bc7] as number) >>> (t * 2)) & 3;
  const plane = (which: number, turns: (t: number) => boolean): void => {
    for (let t = 0; t < 16; t++) {
      const value = map[weights[t * 2 + which] as number] as number;
      to.write(turns(t) ? most - value : value, weight - (anchor(part(t)) === t ? 1 : 0));
    }
  };
  plane(0, (t) => turned[part(t)] as boolean);
  if (mode === 5) {
    if (apart === -1) plane(0, () => turned[0] as boolean);
    else plane(1, () => apartTurned);
  }
}

/**
 * Two ends of a part brought from eight bits to what their mode keeps, in place, with the low bit they share
 * where it has one: tried each way, and the nearer kept.
 */
function lowBits(p: number, colour: number, alpha: number, low: 'none' | 'end' | 'part'): void {
  const nearestTo = (value: number, bits: number, with1: number): readonly [number, number] => {
    /* `bits` written and the shared one below them, opened by repeating the top into the rest. */
    const all = with1 === -1 ? bits : bits + 1;
    const open = (v: number): number => {
      const whole = with1 === -1 ? v : (v << 1) | with1;
      return (whole << (8 - all)) | (whole >> (2 * all - 8));
    };
    const top = (1 << bits) - 1;
    const about = Math.round((value / 255) * top);
    let best = about;
    let off = Infinity;
    for (let v = Math.max(about - 1, 0); v <= Math.min(about + 1, top); v++) {
      const miss = (open(v) - value) ** 2;
      if (miss < off) [best, off] = [v, miss];
    }
    return [best, off];
  };
  const tries = low === 'none' ? [-1] : [0, 1];
  const channels = alpha > 0 ? 4 : 3;
  const groups = low === 'part' ? [[0, 1]] : [[0], [1]];
  for (const group of groups) {
    let least = Infinity;
    let chosen: number[] = [];
    let bit = 0;
    for (const with1 of tries) {
      let sum = 0;
      const values: number[] = [];
      for (const e of group) {
        for (let c = 0; c < channels; c++) {
          const value = kept[(p * 2 + e) * 4 + c] as number;
          const [v, off] = nearestTo(value, c === 3 ? alpha : colour, with1);
          values.push(v);
          /* Opaque is opaque: the last of alpha is worth more than a shade of colour. */
          sum += c === 3 && value === 255 ? off * 1e4 : off;
        }
      }
      if (sum >= least) continue;
      least = sum;
      chosen = values;
      bit = Math.max(with1, 0);
    }
    group.forEach((e, g) => {
      for (let c = 0; c < channels; c++) {
        kept[(p * 2 + e) * 4 + c] = chosen[g * channels + c] as number;
      }
      lows[p * 2 + e] = bit;
    });
  }
}

/**
 * One colour. Mode 5 keeps its alpha whole and seven bits of each of the others, and a mixture of two ends a
 * third apart gives back the eighth.
 */
function solid(from: Block, to: Block): void {
  const colour = [from.read(8), from.read(8), from.read(8), from.read(8)] as const;
  to.write(1 << 5, 6);
  to.write(0, 2);
  const open = (v: number): number => (v << 1) | (v >> 6);
  for (let c = 0; c < 3; c++) {
    const value = colour[c] as number;
    let best = [0, 0] as readonly [number, number];
    let least = Infinity;
    for (let a = value >> 1; a <= Math.min((value >> 1) + 1, 127); a++) {
      for (let b = Math.max((value >> 1) - 1, 0); b <= Math.min((value >> 1) + 1, 127); b++) {
        const off = Math.abs(((43 * open(a) + 21 * open(b) + 32) >> 6) - value);
        if (off < least) [best, least] = [[a, b], off];
      }
    }
    to.write(best[0], 7);
    to.write(best[1], 7);
  }
  to.write(colour[3], 8);
  to.write(colour[3], 8);
  /* Every texel a third of the way, the first in a bit less. */
  for (let t = 0; t < 16; t++) to.write(1, t === 0 ? 1 : 2);
  for (let t = 0; t < 16; t++) to.write(0, t === 0 ? 1 : 2);
}
