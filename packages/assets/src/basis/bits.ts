/** Bits and Huffman codes as a Basis file writes them: the low bit of each byte first. */
import { DrftError } from '@driftengine/drft';

export const refuse = (why: string): never => {
  throw new DrftError(`basis: ${why}`);
};

export class BitReader {
  private at = 0;
  constructor(private readonly bytes: Uint8Array) {}

  /** `count` bits, as many as 16 at once. Past the end they are zeroes, and the caller's counts say so. */
  read(count: number): number {
    const value = this.peek(count);
    this.at += count;
    return value;
  }
  peek(count: number): number {
    const byte = this.at >> 3;
    const word =
      (this.bytes[byte] ?? 0) |
      ((this.bytes[byte + 1] ?? 0) << 8) |
      ((this.bytes[byte + 2] ?? 0) << 16);
    return (word >>> (this.at & 7)) & ((1 << count) - 1);
  }
  skip(count: number): void {
    this.at += count;
  }
  /** Whether more has been read than there is. */
  get over(): boolean {
    return this.at > this.bytes.length * 8;
  }
  /** A number in pieces of `width` bits, each with one more that says another follows. */
  pieces(width: number): number {
    let value = 0;
    for (let shift = 0; shift < 32; shift += width) {
      const piece = this.read(width + 1);
      value |= (piece & ((1 << width) - 1)) << shift;
      if (piece >> width === 0) break;
    }
    return value;
  }
}

/** Codes of up to sixteen bits, each symbol's length written and its code following from the lengths. */
export class Huffman {
  /** Each code's symbol and length, by the bits it begins with, in the order they are read. */
  private readonly cells: Uint32Array;
  private readonly longest: number;

  constructor(lengths: ArrayLike<number>) {
    const counts = new Uint32Array(18);
    let longest = 1;
    for (let i = 0; i < lengths.length; i++) {
      const length = lengths[i] as number;
      if (length === 0) continue;
      counts[length] = (counts[length] as number) + 1;
      longest = Math.max(longest, length);
    }
    this.longest = longest;
    this.cells = new Uint32Array(1 << longest);
    const next = new Uint32Array(18);
    for (let length = 1, code = 0; length <= longest; length++) {
      code = (code + (counts[length - 1] as number)) << 1;
      next[length] = code;
    }
    for (let symbol = 0; symbol < lengths.length; symbol++) {
      const length = lengths[symbol] as number;
      if (length === 0) continue;
      const code = (next[length] as number)++;
      let turned = 0;
      for (let b = 0; b < length; b++) turned |= ((code >> b) & 1) << (length - 1 - b);
      for (let cell = turned; cell < this.cells.length; cell += 1 << length) {
        this.cells[cell] = (symbol << 5) | length;
      }
    }
  }

  next(bits: BitReader): number {
    const cell = this.cells[bits.peek(this.longest)] as number;
    if (cell === 0) return refuse('a code that stands for nothing');
    bits.skip(cell & 31);
    return cell >> 5;
  }
}

/** The order the lengths of the codes for lengths are written in, the ones most used first. */
const FIRST = [17, 18, 19, 20, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15, 16];

export function readHuffman(bits: BitReader): Huffman {
  const count = bits.read(14);
  if (count === 0) return new Huffman([]);
  const own = new Uint8Array(21);
  const written = bits.read(5);
  if (written < 1 || written > 21) refuse('a table of codes that is not one');
  for (let i = 0; i < written; i++) own[FIRST[i] as number] = bits.read(3);
  const codes = new Huffman(own);
  const lengths = new Uint8Array(count);
  for (let i = 0; i < count;) {
    const code = codes.next(bits);
    if (code <= 16) {
      lengths[i++] = code;
      continue;
    }
    /* A run: of symbols with no code at all, or of one more like the last. */
    const run =
      code === 17
        ? bits.read(3) + 3
        : code === 18
          ? bits.read(7) + 11
          : code === 19
            ? bits.read(2) + 3
            : bits.read(7) + 7;
    if (i + run > count || (code > 18 && i === 0)) refuse('a table of codes that runs over');
    if (code > 18) lengths.fill(lengths[i - 1] as number, i, i + run);
    i += run;
    if (bits.over) refuse('a table of codes cut short');
  }
  return new Huffman(lengths);
}
