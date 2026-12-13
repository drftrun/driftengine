/**
 * Zstandard undone, for the two things people hand this package that are packed by it: a texture
 * compressed once more inside its KTX2 file, and a `.blend` saved by any Blender since 3.0.
 *
 * **Here because no browser has one to give.** Node does, and gzip is in all of them, which is why both are
 * still asked of the host where it offers: it is several times faster. What owning this costs is being right
 * about somebody else's format, so `zstd.test.ts` holds it to what the reference tool writes at every level.
 *
 * Whole files into memory at once, with no dictionary and no checksum looked at: what is read is validated by
 * its own reader, and a frame whose length disagrees with its header is refused.
 */
import { DrftError } from '@driftengine/drft';

const refuse = (why: string): never => {
  throw new DrftError(`zstd: ${why}`);
};

const MAGIC = 0xfd2fb528;
const SKIPPED = 0x184d2a50;

/** A run of bits read from its end to its beginning, which is how an entropy coder wrote it. */
class Backwards {
  private readonly view: DataView;
  /** How many bits are left. Below nothing is past the beginning, and reads as zeroes. */
  left: number;

  constructor(private readonly bytes: Uint8Array) {
    const last = bytes[bytes.length - 1];
    if (last === undefined || last === 0) refuse('a run of bits with no end marked');
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.left = bytes.length * 8 - Math.clz32(last as number) + 23;
  }

  /** The next `count` bits, as many as 24 at once, without passing them. */
  peek(count: number): number {
    const from = this.left - count;
    if (from < 0) return this.left <= 0 ? 0 : this.at(0, this.left) << -from;
    return this.at(from, count);
  }
  read(count: number): number {
    if (count > 24) {
      const high = this.read(count - 16);
      return high * 65536 + this.read(16);
    }
    const value = this.peek(count);
    this.left -= count;
    return value;
  }
  private at(bit: number, count: number): number {
    if (count === 0) return 0;
    const byte = bit >> 3;
    const word =
      byte + 4 <= this.bytes.length
        ? this.view.getUint32(byte, true)
        : (this.bytes[byte] ?? 0) |
          ((this.bytes[byte + 1] ?? 0) << 8) |
          ((this.bytes[byte + 2] ?? 0) << 16);
    return (word >>> (bit & 7)) & ((1 << count) - 1);
  }
}

/** A finite-state decoder's table: each state's symbol, and how to come to the next one. */
interface States {
  readonly log: number;
  readonly symbol: Uint8Array;
  readonly bits: Uint8Array;
  readonly base: Uint16Array;
}

function statesOf(counts: readonly number[], log: number): States {
  const size = 1 << log;
  const symbol = new Uint8Array(size);
  const bits = new Uint8Array(size);
  const base = new Uint16Array(size);
  const next = counts.map((count) => Math.max(count, count === -1 ? 1 : 0));
  /* A symbol too rare for a share of its own has one state, from the top down. */
  let top = size;
  counts.forEach((count, s) => {
    if (count === -1) symbol[--top] = s;
  });
  const step = (size >> 1) + (size >> 3) + 3;
  let at = 0;
  counts.forEach((count, s) => {
    for (let i = 0; i < count; i++) {
      symbol[at] = s;
      do at = (at + step) & (size - 1);
      while (at >= top);
    }
  });
  if (at !== 0) refuse('shares that do not go round');
  for (let state = 0; state < size; state++) {
    const s = symbol[state] as number;
    const n = (next[s] as number)++;
    const some = log - (31 - Math.clz32(n));
    bits[state] = some;
    base[state] = (n << some) - size;
  }
  return { log, symbol, bits, base };
}

/** A table written out: shares of a power of two, each in as few bits as what is left allows. */
function readStates(bytes: Uint8Array, from: number, most: number): { states: States; at: number } {
  let bit = from * 8;
  const read = (count: number): number => {
    let value = 0;
    for (let i = 0; i < count; i++, bit++)
      value |= (((bytes[bit >> 3] ?? 0) >> (bit & 7)) & 1) << i;
    return value;
  };
  const log = read(4) + 5;
  if (log > most) refuse(`a table of 2^${log} states where 2^${most} is the most`);
  const counts: number[] = [];
  let left = (1 << log) + 1;
  while (left > 1 && counts.length < 256) {
    /* One value in some of the ranges takes a bit less, where the largest would never be needed. */
    const width = 32 - Math.clz32(left);
    const spare = (1 << width) - 1 - left;
    let value = read(width - 1);
    if (value >= spare) {
      value |= read(1) << (width - 1);
      if (value >= 1 << (width - 1)) value -= spare;
    }
    const count = value - 1;
    counts.push(count);
    left -= Math.abs(count);
    if (count !== 0) continue;
    for (let more = 3; more === 3;) {
      more = read(2);
      for (let i = 0; i < more; i++) counts.push(0);
    }
  }
  if (left !== 1 || bit > bytes.length * 8) refuse('a table whose shares do not add up');
  return { states: statesOf(counts, log), at: (bit + 7) >> 3 };
}

/** Each code of a Huffman tree by the bits it begins with. */
interface Tree {
  readonly log: number;
  readonly symbol: Uint8Array;
  readonly bits: Uint8Array;
}

function readTree(bytes: Uint8Array, from: number): { tree: Tree; at: number } {
  const head = bytes[from] ?? refuse('a tree that is not there');
  const weights: number[] = [];
  let at = from + 1;
  if (head >= 128) {
    for (let i = 0; i < head - 127; i++) {
      const pair = bytes[at + (i >> 1)] ?? 0;
      weights.push((i & 1) === 0 ? pair >> 4 : pair & 15);
    }
    at += (head - 126) >> 1;
  } else {
    const { states, at: after } = readStates(bytes.subarray(0, at + head), at, 6);
    const run = new Backwards(bytes.subarray(after, at + head));
    at += head;
    /* Two states in turn, until the bits run out under one of them. */
    const each = [run.read(states.log), run.read(states.log)] as [number, number];
    for (let i = 0; weights.length < 255; i ^= 1) {
      const state = each[i as 0 | 1];
      weights.push(states.symbol[state] as number);
      const some = states.bits[state] as number;
      if (run.left < some) {
        weights.push(states.symbol[each[(i ^ 1) as 0 | 1]] as number);
        break;
      }
      each[i as 0 | 1] = (states.base[state] as number) + run.read(some);
    }
  }
  /* The last symbol's weight is whatever makes the rest whole, so it is not written. */
  const sum = weights.reduce((total, weight) => total + (weight === 0 ? 0 : 1 << (weight - 1)), 0);
  if (sum === 0) refuse('a tree of no codes');
  const log = 32 - Math.clz32(sum);
  const rest = (1 << log) - sum;
  if (log > 11 || (rest & (rest - 1)) !== 0) refuse('a tree whose codes do not add up');
  weights.push(32 - Math.clz32(rest));
  const symbol = new Uint8Array(1 << log);
  const bits = new Uint8Array(1 << log);
  let cell = 0;
  for (let weight = 1; weight <= log; weight++) {
    weights.forEach((mine, s) => {
      if (mine !== weight) return;
      const cells = 1 << (weight - 1);
      symbol.fill(s, cell, cell + cells);
      bits.fill(log + 1 - weight, cell, cell + cells);
      cell += cells;
    });
  }
  return { tree: { log, symbol, bits }, at };
}

function huffman({ log, symbol, bits }: Tree, bytes: Uint8Array, out: Uint8Array): void {
  const run = new Backwards(bytes);
  for (let i = 0; i < out.length; i++) {
    const cell = run.peek(log);
    out[i] = symbol[cell] as number;
    run.left -= bits[cell] as number;
  }
  if (run.left !== 0) refuse('literals that do not end where they should');
}

/** A length's code as the number it starts at and the bits that follow it. */
const lengths = (
  from: number,
  bits: readonly number[],
): { base: number[]; extra: readonly number[] } => {
  let at = from;
  return { base: bits.map((some) => (at += 2 ** some) - 2 ** some), extra: bits };
};
const ones = (count: number): number[] => new Array<number>(count).fill(0);
const LITERAL = lengths(0, [
  ...ones(16),
  1,
  1,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
]);
const MATCH = lengths(3, [
  ...ones(32),
  1,
  1,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
]);

/** The tables a block may use without writing any. */
const USUAL = {
  literal: statesOf(
    [
      4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 1, 1, 1,
      1, -1, -1, -1, -1,
    ],
    6,
  ),
  offset: statesOf(
    [1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1],
    5,
  ),
  match: statesOf(
    [1, 4, 3, 2, 2, 2, 2, 2, 2, ...new Array<number>(37).fill(1), ...new Array<number>(7).fill(-1)],
    6,
  ),
} as const;

/** What one block of a frame leaves for the next. */
interface Carried {
  tree: Tree | null;
  literal: States;
  offset: States;
  match: States;
  readonly recent: [number, number, number];
}

/** Output that grows where a frame does not say how long it is. */
class Output {
  bytes: Uint8Array;
  at = 0;
  constructor(size: number) {
    this.bytes = new Uint8Array(size);
  }
  room(more: number): void {
    if (this.at + more <= this.bytes.length) return;
    const wider = new Uint8Array(Math.max(this.bytes.length * 2, this.at + more));
    wider.set(this.bytes.subarray(0, this.at));
    this.bytes = wider;
  }
}

/** The literals of a block, and where its sequences begin. */
function readLiterals(block: Uint8Array, carried: Carried): { literals: Uint8Array; at: number } {
  const head = block[0] ?? refuse('a block with nothing in it');
  const kind = head & 3;
  const form = (head >> 2) & 3;
  const byte = (i: number): number => block[i] ?? 0;
  if (kind < 2) {
    const [size, at] =
      (form & 1) === 0
        ? [head >> 3, 1]
        : form === 1
          ? [(head >> 4) | (byte(1) << 4), 2]
          : [(head >> 4) | (byte(1) << 4) | (byte(2) << 12), 3];
    if (kind === 1) return { literals: new Uint8Array(size).fill(byte(at)), at: at + 1 };
    if (at + size > block.length) refuse('literals past the end of their block');
    return { literals: block.subarray(at, at + size), at: at + size };
  }
  const width = form < 2 ? 10 : form === 2 ? 14 : 18;
  const start = form < 2 ? 3 : form === 2 ? 4 : 5;
  let packed = 0;
  for (let i = start - 1; i >= 0; i--) packed = packed * 256 + byte(i);
  packed = Math.floor(packed / 16);
  const size = packed % 2 ** width;
  const held = Math.floor(packed / 2 ** width);
  const end = start + held;
  if (end > block.length) refuse('literals past the end of their block');
  let at = start;
  if (kind === 2) {
    const read = readTree(block.subarray(0, end), at);
    carried.tree = read.tree;
    at = read.at;
  }
  const { tree } = carried;
  if (tree === null) return refuse('literals by a tree no block has had');
  const literals = new Uint8Array(size);
  if (form === 0) huffman(tree, block.subarray(at, end), literals);
  else {
    const quarter = (size + 3) >> 2;
    let from = at + 6;
    for (let i = 0; i < 4; i++) {
      const to = i === 3 ? end : from + (byte(at + i * 2) | (byte(at + i * 2 + 1) << 8));
      if (to > end || from >= to) refuse('literals past the end of their block');
      huffman(
        tree,
        block.subarray(from, to),
        literals.subarray(i * quarter, i === 3 ? size : (i + 1) * quarter),
      );
      from = to;
    }
  }
  return { literals, at: end };
}

function readBlock(block: Uint8Array, carried: Carried, out: Output): void {
  const { literals, at: start } = readLiterals(block, carried);
  let at = start;
  const byte = (i: number): number => block[i] ?? refuse('a block that ends too soon');
  let count = byte(at++);
  if (count === 255) {
    count = byte(at) + (byte(at + 1) << 8) + 0x7f00;
    at += 2;
  } else if (count > 127) count = ((count - 128) << 8) + byte(at++);
  if (count === 0) {
    out.room(literals.length);
    out.bytes.set(literals, out.at);
    out.at += literals.length;
    return;
  }
  const modes = byte(at++);
  const table = (mode: number, usual: States, most: number, was: States): States => {
    if (mode === 0) return usual;
    if (mode === 3) return was;
    if (mode === 1) {
      const only = { log: 0, symbol: Uint8Array.of(byte(at++)) };
      return { ...only, bits: new Uint8Array(1), base: new Uint16Array(1) };
    }
    const read = readStates(block, at, most);
    at = read.at;
    return read.states;
  };
  carried.literal = table(modes >> 6, USUAL.literal, 9, carried.literal);
  carried.offset = table((modes >> 4) & 3, USUAL.offset, 8, carried.offset);
  carried.match = table((modes >> 2) & 3, USUAL.match, 9, carried.match);
  sequences(new Backwards(block.subarray(at)), count, literals, carried, out);
}

/** Copy some literals and then some of what is already out, again and again. */
function sequences(
  run: Backwards,
  count: number,
  literals: Uint8Array,
  { literal, offset, match, recent }: Carried,
  out: Output,
): void {
  let l = run.read(literal.log);
  let o = run.read(offset.log);
  let m = run.read(match.log);
  let taken = 0;
  for (let i = 0; i < count; i++) {
    const far = offset.symbol[o] as number;
    if (far > 31) refuse('a copy from further back than there is');
    const lc = literal.symbol[l] as number;
    const mc = match.symbol[m] as number;
    const back = 2 ** far + run.read(far);
    const long = (MATCH.base[mc] as number) + run.read(MATCH.extra[mc] as number);
    const some = (LITERAL.base[lc] as number) + run.read(LITERAL.extra[lc] as number);
    if (i + 1 < count) {
      l = (literal.base[l] as number) + run.read(literal.bits[l] as number);
      m = (match.base[m] as number) + run.read(match.bits[m] as number);
      o = (offset.base[o] as number) + run.read(offset.bits[o] as number);
    }
    if (run.left < 0) refuse('sequences that run past their beginning');
    const from = distance(back, some, recent);
    out.room(some + long);
    const { bytes } = out;
    if (taken + some > literals.length || from > out.at + some || from < 1) {
      refuse('a copy from before the beginning');
    }
    for (let k = 0; k < some; k++) bytes[out.at++] = literals[taken++] as number;
    if (from >= long) {
      bytes.copyWithin(out.at, out.at - from, out.at - from + long);
      out.at += long;
    } else for (let k = 0; k < long; k++, out.at++) bytes[out.at] = bytes[out.at - from] as number;
  }
  const rest = literals.subarray(taken);
  out.room(rest.length);
  out.bytes.set(rest, out.at);
  out.at += rest.length;
}

/** How far back a copy is from, which the three last ones may say in a word. */
function distance(value: number, literals: number, recent: [number, number, number]): number {
  if (value > 3) {
    recent[2] = recent[1];
    recent[1] = recent[0];
    return (recent[0] = value - 3);
  }
  const which = value - 1 + (literals === 0 ? 1 : 0);
  if (which === 0) return recent[0];
  const from = which === 3 ? recent[0] - 1 : (recent[which] as number);
  if (which !== 1) recent[2] = recent[1];
  recent[1] = recent[0];
  return (recent[0] = from);
}

/** `bytes` decompressed, every frame of them one after another. */
export function decompressZstd(bytes: Uint8Array): Uint8Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Uint8Array[] = [];
  let at = 0;
  while (at < bytes.length) {
    if (at + 8 > bytes.length) refuse('a file that ends inside a frame');
    const magic = view.getUint32(at, true);
    if ((magic & 0xfffffff0) >>> 0 === SKIPPED) {
      at += 8 + view.getUint32(at + 4, true);
      continue;
    }
    if (magic !== MAGIC) refuse('this is not one of its files');
    const frame = readFrame(bytes, at + 4);
    parts.push(frame.plain);
    at = frame.at;
  }
  const [only] = parts;
  if (parts.length === 1 && only !== undefined) return only;
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  parts.reduce((into, part) => (out.set(part, into), into + part.length), 0);
  return out;
}

function readFrame(bytes: Uint8Array, from: number): { plain: Uint8Array; at: number } {
  let at = from;
  const take = (count: number): number => {
    let value = 0;
    if (at + count > bytes.length) refuse('a file that ends inside a frame');
    for (let i = count - 1; i >= 0; i--) value = value * 256 + (bytes[at + i] as number);
    at += count;
    return value;
  };
  const head = take(1);
  const single = (head & 32) !== 0;
  if (!single) take(1);
  if (take([0, 1, 2, 4][head & 3] as number) !== 0) refuse('a frame that needs a dictionary');
  const sized = [single ? 1 : 0, 2, 4, 8][head >> 6] as number;
  const size = sized === 0 ? null : take(sized) + (sized === 2 ? 256 : 0);
  if (size !== null && size > 2 ** 32) refuse(`a frame of ${size} bytes`);

  const out = new Output(size ?? Math.max((bytes.length - at) * 4, 1024));
  const carried: Carried = {
    tree: null,
    literal: USUAL.literal,
    offset: USUAL.offset,
    match: USUAL.match,
    recent: [1, 4, 8],
  };
  for (let last = false; !last;) {
    const block = take(3);
    last = (block & 1) === 1;
    const kind = (block >> 1) & 3;
    const length = block >> 3;
    if (kind === 1) {
      out.room(length);
      out.bytes.fill(take(1), out.at, out.at + length);
      out.at += length;
      continue;
    }
    if (kind === 3 || at + length > bytes.length) refuse('a block that is not all there');
    const held = bytes.subarray(at, at + length);
    at += length;
    if (kind === 2) readBlock(held, carried, out);
    else {
      out.room(length);
      out.bytes.set(held, out.at);
      out.at += length;
    }
  }
  if ((head & 4) !== 0) take(4);
  if (size !== null && out.at !== size) refuse(`a frame of ${out.at} bytes where it says ${size}`);
  return { plain: out.bytes.length === out.at ? out.bytes : out.bytes.slice(0, out.at), at };
}
