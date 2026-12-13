/**
 * The smaller of Basis's two kinds, ETC1S under BasisLZ: every block is one of a few thousand colours and one
 * of a few thousand patterns, and a slice is which pair each block has, most of them said by "as the last one".
 */
import { BitReader, Huffman, readHuffman, refuse } from './bits.ts';

/** How far apart a block's four shades are, by its three bits of contrast. */
export const SHADES: readonly (readonly [number, number, number, number])[] = [
  [-8, -2, 2, 8],
  [-17, -5, 5, 17],
  [-29, -9, 9, 29],
  [-42, -13, 13, 42],
  [-60, -18, 18, 60],
  [-80, -24, 24, 80],
  [-106, -33, 33, 106],
  [-183, -47, 47, 183],
];

export interface Codebooks {
  /** Red, green, blue in five bits each and the contrast, four bytes a colour. */
  readonly colours: Uint8Array;
  /** Two bits a texel, texel 0 lowest, a pattern a number. */
  readonly patterns: Uint32Array;
  readonly predictions: Huffman;
  readonly steps: Huffman;
  readonly which: Huffman;
  readonly runs: Huffman;
  readonly recent: number;
}

export function readCodebooks(
  colourCount: number,
  patternCount: number,
  colourBytes: Uint8Array,
  patternBytes: Uint8Array,
  tables: Uint8Array,
): Codebooks {
  const colours = new Uint8Array(colourCount * 4);
  let bits = new BitReader(colourBytes);
  /* A channel's next step depends on where it stands: dark, middling or light. */
  const steps = [readHuffman(bits), readHuffman(bits), readHuffman(bits)] as const;
  const contrast = readHuffman(bits);
  const grey = bits.read(1) === 1;
  const last = [16, 16, 16, 0] as [number, number, number, number];
  for (let i = 0; i < colourCount; i++) {
    last[3] = (last[3] + contrast.next(bits)) & 7;
    for (let c = 0; c < (grey ? 1 : 3); c++) {
      const now = last[c] as number;
      last[c] = (now + steps[now <= 9 ? 0 : now <= 21 ? 1 : 2].next(bits)) & 31;
    }
    if (grey) last[1] = last[2] = last[0];
    colours.set(last, i * 4);
  }
  if (bits.over) refuse('its colours are cut short');

  const patterns = new Uint32Array(patternCount);
  bits = new BitReader(patternBytes);
  if (bits.read(2) !== 0) refuse('patterns from a codebook that is not in the file');
  const plain = bits.read(1) === 1;
  const change = plain ? null : readHuffman(bits);
  let pattern = 0;
  for (let i = 0; i < patternCount; i++) {
    let next = 0;
    for (let row = 0; row < 4; row++) {
      const byte = change === null || i === 0 ? bits.read(8) : change.next(bits);
      next |= byte << (row * 8);
    }
    pattern = change === null || i === 0 ? next : pattern ^ next;
    patterns[i] = pattern;
  }
  if (bits.over) refuse('its patterns are cut short');

  bits = new BitReader(tables);
  const read = {
    predictions: readHuffman(bits),
    steps: readHuffman(bits),
    which: readHuffman(bits),
    runs: readHuffman(bits),
    recent: bits.read(13),
  };
  if (bits.over) refuse('its tables are cut short');
  return { colours, patterns, ...read };
}

/** Which colour and which pattern each block of a slice has. */
export interface Slice {
  readonly colours: Uint32Array;
  readonly patterns: Uint32Array;
}

/** Four blocks' predictions said again, and how many times at the least. */
const AGAIN = 256;
const AGAIN_LEAST = 3;

export function readSlice(
  bytes: Uint8Array,
  across: number,
  down: number,
  books: Codebooks,
): Slice {
  const count = across * down;
  const colours = new Uint32Array(count);
  const patterns = new Uint32Array(count);
  const colourCount = books.colours.length / 4;
  const patternCount = books.patterns.length;
  const bits = new BitReader(bytes);
  /* The last patterns used, the ones used again towards the front. */
  const recent = new Uint32Array(books.recent);
  let rover = books.recent >> 1;
  /* Two bits a block for the blocks of a two by two square, the lower half kept for the row below. */
  const below = new Uint8Array(across);
  let said = 0;
  let again = 0;
  let run = 0;
  let last = 0;
  let predicted = 0;

  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      const at = y * across + x;
      if ((x & 1) === 0) {
        if ((y & 1) === 0) {
          if (again > 0) again--;
          else {
            const symbol = books.predictions.next(bits);
            if (symbol === AGAIN) again = bits.pieces(4) + AGAIN_LEAST - 1;
            else said = symbol;
          }
          predicted = said;
          below[x] = said >> 4;
        } else predicted = below[x] as number;
      }
      const how = predicted & 3;
      predicted >>= 2;
      if (how === 0) {
        if (x === 0) refuse('a block like the one to the left of the edge');
      } else if (how === 3) {
        last += books.steps.next(bits);
        if (last >= colourCount) last -= colourCount;
      } else {
        if (y === 0 || (how === 2 && x === 0)) refuse('a block like one outside the picture');
        last = colours[at - across - (how === 2 ? 1 : 0)] as number;
      }
      if (last >= colourCount) refuse('a colour it does not have');
      colours[at] = last;

      let symbol: number;
      if (run > 0) {
        run--;
        symbol = patternCount;
      } else {
        symbol = books.which.next(bits);
        if (symbol === patternCount + books.recent) {
          const length = books.runs.next(bits);
          run = (length === 63 ? bits.pieces(7) : length) + 3 - 1;
          symbol = patternCount;
        }
      }
      if (symbol < patternCount) {
        patterns[at] = symbol;
        if (recent.length > 0) {
          recent[rover++] = symbol;
          if (rover === recent.length) rover = recent.length >> 1;
        }
        continue;
      }
      const place = symbol - patternCount;
      if (place >= recent.length) refuse('a pattern it does not have');
      const pattern = recent[place] as number;
      patterns[at] = pattern;
      if (place > 0) {
        recent[place] = recent[place >> 1] as number;
        recent[place >> 1] = pattern;
      }
    }
    if (bits.over) refuse('a picture cut short');
  }
  return { colours, patterns };
}

const wide = (five: number): number => (five << 3) | (five >> 2);
const held = (value: number): number => (value < 0 ? 0 : value > 255 ? 255 : value);

/** The four colours a block may have, three bytes each, darkest first. */
export function shadesOf(colours: Uint8Array, which: number, out: Uint8Array): void {
  const by = SHADES[colours[which * 4 + 3] as number] as readonly number[];
  for (let s = 0; s < 4; s++) {
    for (let c = 0; c < 3; c++) {
      out[s * 3 + c] = held(wide(colours[which * 4 + c] as number) + (by[s] as number));
    }
  }
}
