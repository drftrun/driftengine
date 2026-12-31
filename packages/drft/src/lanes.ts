/**
 * Two ways a packed chunk may hold a run of its bytes, added in 1.31 beside meshopt's: as **lanes**, and as numbers **counted**
 * in steps. Both end in `packPlane`.
 *
 * Lanes: each number of an element is told as its difference from the same number of the element before, and the bytes of
 * those differences go lane by lane, all the lowest first. Nothing is lost. It takes longer to read than meshopt's and is
 * shorter wherever differences are uneven, so a packer tries both and keeps the shorter.
 *
 * Counted: floats rounded to a whole count of a power of two first, and laid out column by column. A face's shape moves a few
 * hundred points of thousands, and in a column of its own the rest is one long nothing.
 */
import { DrftError } from './drftFormat.ts';
import { packPlane, unpackPlane } from './planes.ts';

const zigzag32 = (v: number): number => ((v << 1) ^ (v >> 31)) >>> 0;
const unzig32 = (v: number): number => (v >>> 1) ^ -(v & 1);

/** Planes one after another, each after how long it is. */
function joined(planes: readonly Uint8Array[], head: number, isSmallest: boolean): Uint8Array {
  const packed = planes.map((plane) => packPlane(plane, isSmallest));
  const out = new Uint8Array(packed.reduce((sum, one) => sum + 4 + one.length, head));
  const view = new DataView(out.buffer);
  let at = head;
  for (const one of packed) {
    view.setUint32(at, one.length, true);
    out.set(one, at + 4);
    at += 4 + one.length;
  }
  return out;
}

/** The planes `joined` put one after another, `count` bytes each, asked for in their order. */
class Planes {
  private readonly view: DataView;
  private readonly bytes: Uint8Array;
  private at: number;
  private readonly count: number;
  constructor(bytes: Uint8Array, at: number, count: number) {
    this.bytes = bytes;
    this.at = at;
    this.count = count;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  next(): Uint8Array {
    if (this.at + 4 > this.bytes.length)
      throw new DrftError('a packed run ends before its lanes do');
    const length = this.view.getUint32(this.at, true);
    const from = this.at + 4;
    if (from + length > this.bytes.length)
      throw new DrftError('a packed run has a lane past its end');
    this.at = from + length;
    return unpackPlane(this.bytes.subarray(from, from + length), this.count);
  }
}

/** Elements of `stride` bytes, in numbers of `unit` bytes each: 1, 2 or 4. `isSmallest` as `packPlane` has it. */
export function packLanes(
  bytes: Uint8Array,
  stride: number,
  unit: 1 | 2 | 4,
  isSmallest = false,
): Uint8Array {
  const count = bytes.length / stride;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const read = (at: number): number =>
    unit === 1
      ? (bytes[at] as number)
      : unit === 2
        ? view.getUint16(at, true)
        : view.getUint32(at, true);
  const shift = 32 - unit * 8;
  const planes: Uint8Array[] = [];
  for (let n = 0; n < stride; n += unit) {
    const own = Array.from({ length: unit }, () => new Uint8Array(count));
    let last = 0;
    for (let i = 0; i < count; i++) {
      const value = read(i * stride + n);
      /* Sign carried down from the number's own width, so that a step over its end is a short one. */
      const told = zigzag32(((value - last) << shift) >> shift);
      for (let b = 0; b < unit; b++) (own[b] as Uint8Array)[i] = (told >>> (b * 8)) & 255;
      last = value;
    }
    planes.push(...own);
  }
  return joined(planes, 0, isSmallest);
}

export function unpackLanes(
  packed: Uint8Array,
  length: number,
  stride: number,
  unit: number,
): Uint8Array {
  if ((unit !== 1 && unit !== 2 && unit !== 4) || stride % unit !== 0 || length % stride !== 0)
    throw new DrftError(`a packed run has elements of ${stride} bytes in numbers of ${unit}`);
  const count = length / stride;
  const out = new Uint8Array(length);
  const planes = new Planes(packed, 0, count);
  /* A loop for each size of number and not one with a loop over its bytes in it: this is most of what loading a place costs. */
  for (let n = 0; n < stride; n += unit) {
    const a = planes.next();
    let last = 0;
    if (unit === 1) {
      for (let i = 0, at = n; i < count; i++, at += stride) {
        const told = a[i] as number;
        out[at] = last = (last + ((told >>> 1) ^ -(told & 1))) & 255;
      }
      continue;
    }
    const b = planes.next();
    if (unit === 2) {
      for (let i = 0, at = n; i < count; i++, at += stride) {
        const told = (a[i] as number) | ((b[i] as number) << 8);
        last = (last + ((told >>> 1) ^ -(told & 1))) & 65535;
        out[at] = last;
        out[at + 1] = last >>> 8;
      }
      continue;
    }
    const c = planes.next();
    const d = planes.next();
    for (let i = 0, at = n; i < count; i++, at += stride) {
      const told =
        (a[i] as number) |
        ((b[i] as number) << 8) |
        ((c[i] as number) << 16) |
        ((d[i] as number) << 24);
      last = (last + ((told >>> 1) ^ -(told & 1))) | 0;
      out[at] = last;
      out[at + 1] = last >>> 8;
      out[at + 2] = last >>> 16;
      out[at + 3] = last >>> 24;
    }
  }
  return out;
}

/**
 * A table by its columns: rows of `row` bytes in numbers of `unit`, each told as its difference from the one over it, one column after another in as many planes as a number has bytes. Lanes
 * have codes of their own for each column, which a table of a hundred columns and as many rows never earns back. Added in 1.32.
 */
export function packColumns(bytes: Uint8Array, row: number, unit: 1 | 2 | 4): Uint8Array {
  const [rows, columns] = [bytes.length / row, row / unit];
  const planes = Array.from({ length: unit }, () => new Uint8Array(rows * columns));
  const shift = 32 - unit * 8;
  for (let c = 0, to = 0; c < columns; c++) {
    let last = 0;
    for (let r = 0; r < rows; r++, to++) {
      const at = r * row + c * unit;
      let value = 0;
      for (let b = 0; b < unit; b++) value |= (bytes[at + b] as number) << (b * 8);
      const told = zigzag32(((value - last) << shift) >> shift);
      for (let b = 0; b < unit; b++) (planes[b] as Uint8Array)[to] = (told >>> (b * 8)) & 255;
      last = value;
    }
  }
  return joined(planes, 0, true);
}

export function unpackColumns(
  packed: Uint8Array,
  length: number,
  row: number,
  unit: number,
): Uint8Array {
  if (
    (unit !== 1 && unit !== 2 && unit !== 4) ||
    row < unit ||
    row % unit !== 0 ||
    length % row !== 0
  )
    throw new DrftError(`a packed table has rows of ${row} bytes in numbers of ${unit}`);
  const [rows, columns] = [length / row, row / unit];
  const from = new Planes(packed, 0, rows * columns);
  const planes = Array.from({ length: unit }, () => from.next());
  const out = new Uint8Array(length);
  for (let c = 0, at = 0; c < columns; c++) {
    let last = 0;
    for (let r = 0; r < rows; r++, at++) {
      let told = 0;
      for (let b = 0; b < unit; b++) told |= ((planes[b] as Uint8Array)[at] as number) << (b * 8);
      last = (last + unzig32(told >>> 0)) | 0;
      for (let b = 0; b < unit; b++) out[r * row + c * unit + b] = (last >>> (b * 8)) & 255;
    }
  }
  return out;
}

const COUNTED_HEAD = 8;

/**
 * Floats in elements of `width`, each rounded to a whole count of `2 ** power`; null where one is no number or too large to be
 * counted so. `head`: the power, how many bytes a count has, the width.
 */
export function packCounted(
  values: Float32Array,
  width: number,
  power: number,
  isSmallest = false,
): Uint8Array | null {
  const count = values.length / width;
  const steps = 2 ** -power;
  const counts = new Int32Array(values.length);
  let most = 0;
  for (let i = 0; i < values.length; i++) {
    const told = Math.round((values[i] as number) * steps);
    if (!(Math.abs(told) < 2 ** 30)) return null;
    counts[i] = told;
  }
  const columns: Uint32Array[] = [];
  for (let c = 0; c < width; c++) {
    const column = new Uint32Array(count);
    let last = 0;
    for (let i = 0; i < count; i++) {
      const value = counts[i * width + c] as number;
      const told = zigzag32((value - last) | 0);
      column[i] = told;
      if (told > most) most = told;
      last = value;
    }
    columns.push(column);
  }
  const each = most < 256 ? 1 : most < 65_536 ? 2 : 4;
  const planes = columns.flatMap((column) =>
    Array.from({ length: each }, (_, b) =>
      Uint8Array.from(column, (told) => (told >>> (b * 8)) & 255),
    ),
  );
  const out = joined(planes, COUNTED_HEAD, isSmallest);
  const view = new DataView(out.buffer);
  view.setInt16(0, power, true);
  view.setUint16(2, each, true);
  view.setUint32(4, width, true);
  return out;
}

export function unpackCounted(packed: Uint8Array, length: number): Uint8Array {
  if (packed.length < COUNTED_HEAD || length % 4 !== 0)
    throw new DrftError('a counted run is too short');
  const view = new DataView(packed.buffer, packed.byteOffset, packed.byteLength);
  const step = 2 ** view.getInt16(0, true);
  const each = view.getUint16(2, true);
  const width = view.getUint32(4, true);
  if ((each !== 1 && each !== 2 && each !== 4) || width < 1 || (length / 4) % width !== 0)
    throw new DrftError(`a counted run has ${width} columns of ${each} bytes`);
  const count = length / 4 / width;
  const out = new Float32Array(length / 4);
  const planes = new Planes(packed, COUNTED_HEAD, count);
  for (let c = 0; c < width; c++) {
    const own = Array.from({ length: each }, () => planes.next());
    let last = 0;
    for (let i = 0; i < count; i++) {
      let told = 0;
      for (let b = 0; b < each; b++) told |= ((own[b] as Uint8Array)[i] as number) << (b * 8);
      last = (last + unzig32(told >>> 0)) | 0;
      out[i * width + c] = last * step;
    }
  }
  return new Uint8Array(out.buffer);
}
