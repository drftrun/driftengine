/**
 * `DATA`: a game's own numbers and words, by name. Added in 1.31, one chunk a block.
 *
 * What an engine has no field for, a game still has to keep with its model: where a hand goes on a rope, which stone is loose,
 * the heights of a walkway. Without a place for it every one of those became a file of its own beside the model, with a
 * reader of its own, and was forgotten when the model moved. Here it is packed, streamed and checked like everything else,
 * and comes back as the typed array it went in as.
 *
 * Optional: a reader that does not know a block leaves it, and names it in `skipped` where it does not know the chunk.
 *
 *     0  u8   what it is of: see `TYPES`
 *     1  u8   nought
 *     2  u16  how many numbers go together, 1 for a list
 *     4  u32  how many numbers there are, or bytes of text
 *     8  u32  how long the name is, then the name, padded
 *    ..  the numbers, from a multiple of eight in this payload
 */
import { DrftError, align } from './drftFormat.ts';

/** The kinds of numbers a file keeps as they are. */
export type DataNumbers =
  | Float32Array
  | Float64Array
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array;

/** A game's own numbers or words in a file, by a name the game gave them. */
export interface DrftData {
  readonly name: string;
  /** Text is kept as text: JSON, a list of names. */
  readonly values: DataNumbers | string;
  /** How many of them go together: 3 for places, 16 for matrices. 1 where absent. */
  readonly width?: number;
}

const TEXT = 0;
const TYPES = [
  Float32Array,
  Float64Array,
  Int8Array,
  Uint8Array,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
] as const;
const HEAD = 12;
const from = (name: number): number => (HEAD + name + 7) & ~7;

/** One `DATA` block, for whoever writes a container without `writeDrft`. */
export function buildData({ name, values, width = 1 }: DrftData): Uint8Array {
  if (name === '')
    throw new DrftError('a block of data has no name, and a name is how it is found');
  if (!Number.isInteger(width) || width < 1 || width > 65_535 || values.length % width !== 0)
    throw new DrftError(`"${name}" has ${values.length} numbers in groups of ${width}`);
  const label = new TextEncoder().encode(name);
  const type =
    typeof values === 'string' ? TEXT : TYPES.findIndex((Type) => values instanceof Type) + 1;
  if (typeof values !== 'string' && type === 0)
    throw new DrftError(`"${name}" is no array of numbers this keeps`);
  const bytes =
    typeof values === 'string'
      ? new TextEncoder().encode(values)
      : new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
  const start = from(label.length);
  const out = new Uint8Array(align(start + bytes.length));
  const view = new DataView(out.buffer);
  view.setUint8(0, type);
  view.setUint16(2, width, true);
  view.setUint32(4, typeof values === 'string' ? bytes.length : values.length, true);
  view.setUint32(8, label.length, true);
  out.set(label, HEAD);
  out.set(bytes, start);
  return out;
}

/** What `buildData` wrote. */
export function readData(buffer: ArrayBufferLike, offset: number, byteLength: number): DrftData {
  if (byteLength < HEAD) throw new DrftError('DATA is too short to hold its header');
  const view = new DataView(buffer, offset, byteLength);
  const type = view.getUint8(0);
  const width = view.getUint16(2, true);
  const count = view.getUint32(4, true);
  const long = view.getUint32(8, true);
  const start = from(long);
  if (start > byteLength) throw new DrftError('DATA ends inside its name');
  const name = new TextDecoder().decode(new Uint8Array(buffer, offset + HEAD, long).slice());
  const Type = TYPES[type - 1];
  if (type !== TEXT && Type === undefined)
    throw new DrftError(`the block "${name}" is of type ${type}, which this reader does not know`);
  const length = count * (Type?.BYTES_PER_ELEMENT ?? 1);
  if (start + length > byteLength)
    throw new DrftError(`the block "${name}" ends before its ${count} numbers do`);
  /* Copied, so that it keeps no hold of the whole file and stands where its numbers may. */
  const bytes = new Uint8Array(buffer, offset + start, length).slice();
  const values = Type === undefined ? new TextDecoder().decode(bytes) : new Type(bytes.buffer);
  return { name, values, ...(width === 1 ? {} : { width }) };
}

/** The numbers or the text of the block called `name`, or a refusal that lists the ones there are. */
export function dataNamed(blocks: readonly DrftData[], name: string): DataNumbers | string {
  const found = blocks.find((block) => block.name === name);
  if (found !== undefined) return found.values;
  const others = blocks.map((block) => `"${block.name}"`).join(', ');
  throw new DrftError(
    `this file has no block "${name}"${others === '' ? ' and no other' : `. It has ${others}`}`,
  );
}

/** Where a block's numbers are, for `drftPacked.ts`. */
export function dataSections(bytes: Uint8Array): {
  length: number;
  as?: 'vertices';
  stride?: number;
  unit?: 1 | 2 | 4;
  row?: number;
  isLoose?: boolean;
}[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const each = TYPES[view.getUint8(0) - 1]?.BYTES_PER_ELEMENT ?? 1;
  const start = from(view.getUint32(8, true));
  const width = view.getUint16(2, true);
  let stride = each * width;
  while (stride % 4 !== 0) stride *= 2;
  if (stride > 256) stride = each === 8 ? 8 : 4;
  return [
    { length: start },
    {
      length: bytes.length - start,
      as: 'vertices',
      stride,
      unit: each === 8 ? 4 : (each as 1 | 2 | 4),
      row: each * width,
      isLoose: true,
    },
  ];
}
