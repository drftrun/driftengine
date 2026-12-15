/** Numbers into bytes and out again, for what is sent thirty times a second. */

/** Writes into one array that grows when it has to and is used again. */
export class Writer {
  private bytes = new Uint8Array(4096);
  private view = new DataView(this.bytes.buffer);
  private at = 0;

  start(): this {
    this.at = 0;
    return this;
  }

  private room(more: number): void {
    if (this.at + more <= this.bytes.length) return;
    const larger = new Uint8Array(Math.max(this.bytes.length * 2, this.at + more));
    larger.set(this.bytes);
    this.bytes = larger;
    this.view = new DataView(larger.buffer);
  }

  u8(value: number): void {
    this.room(1);
    this.view.setUint8(this.at, value);
    this.at += 1;
  }
  i8(value: number): void {
    this.room(1);
    this.view.setInt8(this.at, value);
    this.at += 1;
  }
  i16(value: number): void {
    this.room(2);
    this.view.setInt16(this.at, value, true);
    this.at += 2;
  }
  u32(value: number): void {
    this.room(4);
    this.view.setUint32(this.at, value, true);
    this.at += 4;
  }
  f32(value: number): void {
    this.room(4);
    this.view.setFloat32(this.at, value, true);
    this.at += 4;
  }
  /** A whole number from nought up, in as few bytes as it needs. */
  whole(value: number): void {
    let left = value;
    while (left > 127) {
      this.u8((left & 127) | 128);
      left = Math.floor(left / 128);
    }
    this.u8(left);
  }

  /** Where the next byte goes, for a count that is known only at the end. */
  get length(): number {
    return this.at;
  }
  patch(at: number, value: number): void {
    this.view.setUint16(at, value, true);
  }

  /** A copy of what was written. */
  done(): Uint8Array<ArrayBuffer> {
    return this.bytes.slice(0, this.at);
  }
}

/** Reads what a `Writer` wrote. Past the end it answers nought, and says so with `over`. */
export class Reader {
  private readonly view: DataView;
  private at = 0;
  over = false;

  constructor(bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  private take(many: number): number {
    const at = this.at;
    this.at += many;
    if (this.at > this.view.byteLength) {
      this.over = true;
      return -1;
    }
    return at;
  }

  u8(): number {
    const at = this.take(1);
    return at < 0 ? 0 : this.view.getUint8(at);
  }
  i8(): number {
    const at = this.take(1);
    return at < 0 ? 0 : this.view.getInt8(at);
  }
  i16(): number {
    const at = this.take(2);
    return at < 0 ? 0 : this.view.getInt16(at, true);
  }
  u16(): number {
    const at = this.take(2);
    return at < 0 ? 0 : this.view.getUint16(at, true);
  }
  u32(): number {
    const at = this.take(4);
    return at < 0 ? 0 : this.view.getUint32(at, true);
  }
  /** A number that is one: what is not counts as nought, so nothing sent can put a thing nowhere. */
  f32(): number {
    const at = this.take(4);
    const value = at < 0 ? 0 : this.view.getFloat32(at, true);
    return Number.isFinite(value) ? value : 0;
  }
  whole(): number {
    let value = 0;
    let by = 1;
    for (let i = 0; i < 6; i += 1) {
      const one = this.u8();
      value += (one & 127) * by;
      if (one < 128) return value;
      by *= 128;
    }
    this.over = true;
    return 0;
  }
}

/** The largest of a turn's four numbers is left out, since the other three say what it is. */
export function writeTurn(to: Writer, q: ArrayLike<number>): void {
  let most = 0;
  for (let i = 1; i < 4; i += 1)
    if (Math.abs(q[i] as number) > Math.abs(q[most] as number)) most = i;
  const side = (q[most] as number) < 0 ? -1 : 1;
  to.u8(most);
  for (let i = 0; i < 4; i += 1)
    if (i !== most) to.i16(Math.round((q[i] as number) * side * 46_340));
}

export function readTurn(from: Reader, out: Float32Array, at: number): void {
  const most = from.u8() & 3;
  let sum = 0;
  for (let i = 0; i < 4; i += 1) {
    if (i === most) continue;
    const value = from.i16() / 46_340;
    out[at + i] = value;
    sum += value * value;
  }
  out[at + most] = Math.sqrt(Math.max(0, 1 - sum));
}
