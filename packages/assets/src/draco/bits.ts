import { DrftError } from '@driftengine/drft';

/**
 * The numbers a Draco stream is made of: plain ones, ones of any length, single bits, and the two kinds
 * coded by how often each value comes up.
 *
 * The coder is an asymmetric numeral system, which is a stack: what was put in last comes out first, so
 * each run of symbols is read from its end towards its beginning while the stream itself goes forwards.
 */
export const refuse = (why: string): never => {
  throw new DrftError(`draco: ${why}`);
};

export class DracoReader {
  private readonly view: DataView;
  at = 0;

  constructor(readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  private take(size: number): number {
    const from = this.at;
    if (from + size > this.bytes.length) refuse('the stream ends before it should');
    this.at += size;
    return from;
  }
  u8(): number {
    return this.view.getUint8(this.take(1));
  }
  i8(): number {
    return this.view.getInt8(this.take(1));
  }
  u16(): number {
    return this.view.getUint16(this.take(2), true);
  }
  u32(): number {
    return this.view.getUint32(this.take(4), true);
  }
  i32(): number {
    return this.view.getInt32(this.take(4), true);
  }
  f32(): number {
    return this.view.getFloat32(this.take(4), true);
  }
  /** A whole number, seven bits a byte and the low ones first. */
  varint(): number {
    let value = 0;
    for (let scale = 1; scale < 2 ** 53; scale *= 128) {
      const byte = this.u8();
      value += (byte & 127) * scale;
      if (byte < 128) return value;
    }
    return refuse('a number with no end');
  }
  run(size: number): Uint8Array {
    const from = this.take(size);
    return this.bytes.subarray(from, from + size);
  }
}

/** Bits out of a run of bytes, the low ones of each first. */
export class Bits {
  private bit = 0;
  constructor(private readonly bytes: Uint8Array) {}
  read(count: number): number {
    let value = 0;
    for (let got = 0; got < count;) {
      const byte = this.bytes[this.bit >> 3] ?? 0;
      const from = this.bit & 7;
      const some = Math.min(8 - from, count - got);
      value += ((byte >> from) & ((1 << some) - 1)) * 2 ** got;
      got += some;
      this.bit += some;
    }
    return value;
  }
  /** How many whole bytes have been read into. */
  get used(): number {
    return (this.bit + 7) >> 3;
  }
}

/** Where a coder's state begins: the last bytes of its run, as many as the top two bits of the last say. */
function opening(run: Uint8Array): { state: number; at: number } {
  const last = run[run.length - 1];
  if (last === undefined) return refuse('a run of symbols with nothing in it');
  const extra = last >> 6;
  if (run.length < extra + 1) refuse('a run of symbols too short for its own state');
  let state = 0;
  for (let i = 0; i <= extra; i++)
    state += (run[run.length - 1 - extra + i] as number) * 2 ** (8 * i);
  return { state: state % 2 ** (6 + 8 * extra), at: run.length - 1 - extra };
}

/** Single bits, each as likely to be nothing as `zero` in 256. */
export class BitCoder {
  private state: number;
  private at: number;
  private readonly run: Uint8Array;
  private readonly one: number;

  constructor(reader: DracoReader) {
    this.one = 256 - reader.u8();
    this.run = reader.run(reader.varint());
    const { state, at } = opening(this.run);
    this.state = state + 4096;
    this.at = at;
  }

  next(): boolean {
    if (this.state < 4096 && this.at > 0) {
      this.state = this.state * 256 + (this.run[--this.at] as number);
    }
    const whole = Math.trunc(this.state / 256) * this.one;
    const rest = this.state % 256;
    const is = rest < this.one;
    this.state = is ? whole + rest : this.state - whole - this.one;
    return is;
  }
}

/** Symbols of up to eighteen bits, by a table of how often each comes up. */
class SymbolCoder {
  private readonly share: Uint32Array;
  private readonly from: Uint32Array;
  private readonly which: Uint32Array;
  private readonly precision: number;
  private state = 0;
  private at = 0;
  private run: Uint8Array = new Uint8Array(0);

  constructor(reader: DracoReader, bits: number) {
    this.precision = 2 ** Math.min(Math.max(Math.trunc((3 * bits) / 2), 12), 20);
    const count = reader.varint();
    if (count > 2 ** 22) refuse('more symbols than there can be');
    this.share = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const head = reader.u8();
      const more = head & 3;
      /* Three says that this one and as many after it as the rest of the byte never come up at all. */
      if (more === 3) {
        i += head >> 2;
        continue;
      }
      let share = head >> 2;
      for (let b = 0; b < more; b++) share += reader.u8() * 2 ** (6 + 8 * b);
      this.share[i] = share;
    }
    this.from = new Uint32Array(count);
    this.which = new Uint32Array(this.precision);
    let sum = 0;
    for (let i = 0; i < count; i++) {
      this.from[i] = sum;
      const share = this.share[i] as number;
      if (sum + share > this.precision) refuse('symbols that come up more often than always');
      this.which.fill(i, sum, sum + share);
      sum += share;
    }
    if (count > 0 && sum !== this.precision) refuse('symbols that do not add up');
  }

  start(reader: DracoReader): void {
    this.run = reader.run(reader.varint());
    const { state, at } = opening(this.run);
    this.state = state + this.precision * 4;
    this.at = at;
  }

  next(): number {
    const least = this.precision * 4;
    while (this.state < least && this.at > 0) {
      this.state = this.state * 256 + (this.run[--this.at] as number);
    }
    const rest = this.state & (this.precision - 1);
    const symbol = this.which[rest] as number;
    const whole = Math.trunc(this.state / this.precision);
    this.state = whole * (this.share[symbol] as number) + rest - (this.from[symbol] as number);
    return symbol;
  }
}

/** `count` whole numbers, `together` of them at a time sharing a length where lengths are written. */
export function readSymbols(reader: DracoReader, count: number, together: number): Uint32Array {
  const out = new Uint32Array(count);
  if (count === 0) return out;
  const scheme = reader.u8();
  if (scheme === 1) {
    const bits = reader.u8();
    if (bits < 1 || bits > 18) refuse(`symbols of ${bits} bits`);
    const coder = new SymbolCoder(reader, bits);
    coder.start(reader);
    for (let i = 0; i < count; i++) out[i] = coder.next();
    return out;
  }
  if (scheme !== 0) refuse(`a way of writing symbols it does not name, ${scheme}`);
  const lengths = new SymbolCoder(reader, 5);
  lengths.start(reader);
  const bits = new Bits(reader.bytes.subarray(reader.at));
  for (let i = 0; i < count; i += together) {
    const length = lengths.next();
    if (length > 32) refuse(`a number of ${length} bits`);
    for (let k = 0; k < together; k++) out[i + k] = bits.read(length);
  }
  reader.at += bits.used;
  return out;
}

/** A signed number from one folded so that small ones are small: 0, −1, 1, −2 for 0, 1, 2, 3. */
export const unfold = (value: number): number => (value >>> 1) ^ -(value & 1);
