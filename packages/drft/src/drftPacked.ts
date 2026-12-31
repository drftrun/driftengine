/**
 * A chunk carried packed: `MSHP` for an `MSHQ`, `MRPP` for a `MORP` and `ANMP` for an `ANIM`. Added in 1.27.
 *
 * **What comes out is the chunk it stands for**, so nothing after this knows that it was packed and no bound
 * of any of them changes: a vertex is as far from its source as `drftQuantised.ts` says and no further. The
 * one freedom taken is which corner a triangle begins at.
 *
 * A quantised mesh is arrays of small whole numbers that change little from one vertex to the next, and a
 * face's shapes are mostly nothing, so packed a character is a third of what it was. What that gives up is
 * time, and memory while a chunk is read: the numbers are unpacked into a buffer of their own first. A
 * character of 300,000 vertices is 50 ms of it on a desktop, once, which is why the baker packs only when it
 * is asked to and a file on a fast disk is better left plain.
 *
 * **Codes of their own, and not a flag on the ones they stand for**, because a reader must ignore a flag it
 * does not know and would then take packed bytes for vertices. A mesh a reader cannot unpack is refused by
 * name, as any required chunk is; shapes and clips are left out, as theirs always were.
 *
 * The payload, little-endian:
 *
 *     0  u32  how long the chunk it stands for is
 *     4  u32  how many sections
 *     8  twelve bytes a section: u8 how (0 as it is, 1 vertices, 2 triangles, since 1.31 3 lanes and 4 counted, and since 1.32 5 one
 *        plane of `planes.ts`, 6 triangles in such a plane, after a u32 of how long they are in there, and 7 a table by columns), u8 how
 *        many bytes a number of a lane has, u16 stride, u32 bytes it comes to, u32 bytes it takes here
 *     .. the sections, one after another, each from a multiple of four
 */
import {
  CHUNK_ANIM,
  CHUNK_ANMP,
  CHUNK_DATA,
  CHUNK_DATP,
  CHUNK_MNRM,
  CHUNK_MNRP,
  CHUNK_MORP,
  CHUNK_MRPP,
  CHUNK_MSHP,
  CHUNK_MSHQ,
  CHUNK_SHDP,
  CHUNK_SHDW,
  DrftError,
  align,
  fourCCName,
} from './drftFormat.ts';
import type { DrftChunk } from './drftFormat.ts';
import { dataSections } from './drftData.ts';
import { clipSections } from './drftSkin.ts';
import { quantisedSections } from './drftQuantised.ts';
import type { Precision } from './drftQuantised.ts';
import {
  packColumns,
  packCounted,
  packLanes,
  unpackColumns,
  unpackCounted,
  unpackLanes,
} from './lanes.ts';
import { packPlane, unpackPlane } from './planes.ts';
import { decodeMeshopt } from './meshopt.ts';
import type { MeshoptView } from './meshopt.ts';
import { encodeMeshopt } from './meshoptEncode.ts';

/** A run of a payload's bytes and what they are: vertices of so many bytes, triangles of so many an index, or neither. */
export interface Section {
  readonly length: number;
  readonly as?: 'vertices' | 'triangles';
  readonly stride?: number;
  /** How many bytes one of its numbers has, where that is known: a difference is then of numbers and not of bytes. */
  readonly unit?: 1 | 2 | 4;
  /** How many bytes come again row for row, where that is more than an element may have: a table of a hundred columns is told a column at a time. */
  readonly row?: number;
  /** Words, or numbers in no elements: worth trying as they are by what repeats. */
  readonly isLoose?: boolean;
  /** Floats that may be rounded, and by which of a `Precision`'s measures, or by a power of two of their own. */
  readonly count?: 'position' | number;
}

const PLAIN = 0;
const VERTICES = 1;
const TRIANGLES = 2;
const LANES = 3;
const COUNTED = 4;
const PLANE = 5;
const PLANED_TRIANGLES = 6;
const COLUMNS = 7;
/** The longest row a section can say. */
const LONGEST_ROW = 65_535;
const HEADER = 8;
const ENTRY = 12;

const STANDS_FOR = new Map([
  [CHUNK_MSHP, CHUNK_MSHQ],
  [CHUNK_MRPP, CHUNK_MORP],
  [CHUNK_ANMP, CHUNK_ANIM],
  [CHUNK_MNRP, CHUNK_MNRM],
  [CHUNK_SHDP, CHUNK_SHDW],
  [CHUNK_DATP, CHUNK_DATA],
]);

/** What a chunk is once it is unpacked: itself, for one that is not packed. */
export const unpackedCode = (code: number): number => STANDS_FOR.get(code) ?? code;

/** Whether a chunk has to be unpacked before it is read. */
export const isPacked = (code: number): boolean => STANDS_FOR.has(code);

/** The chunk a packed one stands for, in a buffer of its own. */
export function unpackChunk(
  buffer: ArrayBufferLike,
  chunk: DrftChunk,
): { readonly buffer: ArrayBuffer; readonly chunk: DrftChunk } {
  const name = fourCCName(chunk.code);
  const { offset, byteLength } = chunk;
  if (byteLength < HEADER) throw new DrftError(`${name} is too short to hold its header`);
  const view = new DataView(buffer, offset, byteLength);
  const length = view.getUint32(0, true);
  const sections = view.getUint32(4, true);
  let at = HEADER + sections * ENTRY;
  if (at > byteLength) throw new DrftError(`${name} ends inside its sections`);
  const out = new Uint8Array(length);
  let to = 0;
  for (let i = 0; i < sections; i++) {
    const entry = HEADER + i * ENTRY;
    const how = view.getUint8(entry);
    const unit = view.getUint8(entry + 1);
    const stride = view.getUint16(entry + 2, true);
    const comes = view.getUint32(entry + 4, true);
    const takes = view.getUint32(entry + 8, true);
    if (at + takes > byteLength || to + comes > length) {
      throw new DrftError(`${name} has a section that runs past its end`);
    }
    const bytes = new Uint8Array(buffer, offset + at, takes);
    if (how === PLAIN) {
      if (takes !== comes) throw new DrftError(`${name} has plain bytes of two lengths`);
      out.set(bytes, to);
    } else if (how === VERTICES || how === TRIANGLES) {
      if (stride === 0 || comes % stride !== 0) {
        throw new DrftError(`${name} has ${comes} bytes in elements of ${stride}`);
      }
      const mode: MeshoptView['mode'] = how === VERTICES ? 'ATTRIBUTES' : 'TRIANGLES';
      out.set(decodeMeshopt(bytes, { mode, count: comes / stride, byteStride: stride }), to);
    } else if (how === LANES) out.set(unpackLanes(bytes, comes, stride, unit), to);
    else if (how === COUNTED) out.set(unpackCounted(bytes, comes), to);
    else if (how === COLUMNS) out.set(unpackColumns(bytes, comes, stride, unit), to);
    else if (how === PLANE) out.set(unpackPlane(bytes, comes), to);
    else if (how === PLANED_TRIANGLES) {
      if (stride === 0 || comes % stride !== 0 || takes < 5)
        throw new DrftError(`${name} has ${comes} bytes in triangles of ${stride}`);
      const inner = view.getUint32(at, true);
      /* Told by itself and so held to what it can be: no triangle takes more than its indices do. */
      if (inner > comes + 1024) throw new DrftError(`${name} has triangles longer than they are`);
      const told = unpackPlane(bytes.subarray(4), inner);
      out.set(
        decodeMeshopt(told, { mode: 'TRIANGLES', count: comes / stride, byteStride: stride }),
        to,
      );
    } else throw new DrftError(`${name} has a section packed in way ${how}, which is none it has`);
    to += comes;
    at = align(at + takes);
  }
  if (to !== length) throw new DrftError(`${name} unpacks to ${to} bytes of ${length}`);
  const whole = { ...chunk, code: unpackedCode(chunk.code), offset: 0, byteLength: length };
  return { buffer: out.buffer, chunk: whole };
}

/** What is worth packing, and what it is packed as. */
const PACKS = new Map<
  number,
  { readonly as: number; readonly cut: (bytes: Uint8Array) => Section[] }
>([
  [CHUNK_MSHQ, { as: CHUNK_MSHP, cut: quantisedSections }],
  [CHUNK_MORP, { as: CHUNK_MRPP, cut: shapeSections }],
  [CHUNK_ANIM, { as: CHUNK_ANMP, cut: clipSections }],
  [
    CHUNK_SHDW,
    {
      as: CHUNK_SHDP,
      cut: (bytes) => [{ length: 4 }, ...quantisedSections(bytes.subarray(4))],
    },
  ],
  [CHUNK_DATA, { as: CHUNK_DATP, cut: dataSections }],
]);

/** What only `packSmallest` packs, since a reader before 1.32 knows no such chunk. */
const PACKS_SMALLEST: typeof PACKS = new Map([
  [
    CHUNK_MNRM,
    {
      as: CHUNK_MNRP,
      cut: (bytes) => [
        { length: 8 },
        { length: bytes.length - 8, as: 'vertices', stride: 4, unit: 4, isLoose: true },
      ],
    },
  ],
]);

/** What `DrftSource.pack` is: `packChunk`. */
export type ChunkPacker = (
  code: number,
  bytes: Uint8Array,
) => { readonly code: number; readonly bytes: Uint8Array };

/**
 * A packer for a reader of 1.31 and later: it tries this format's own lanes beside meshopt's way and keeps the shorter, and
 * rounds shapes and clips to what `precision` allows. `writeDrft` takes the same `precision` for its meshes.
 */
export const packFiner =
  (precision: Precision): ChunkPacker =>
  (code, bytes) =>
    packedAs(code, bytes, precision);

/**
 * As `packFiner`, and then once more by what repeats in it, for a reader of 1.32 and later: a sixth less for a person, and a half where a face has many shapes. **A reader before that refuses the
 * file**, and it takes some seconds to write.
 */
export const packSmallest =
  (precision: Precision): ChunkPacker =>
  (code, bytes) =>
    packedAs(code, bytes, precision, true);

/**
 * A chunk packed, or itself where it has no packed form or that would be no shorter. Handed to `writeDrft` as
 * `pack`, for a container that is downloaded.
 */
export const packChunk: ChunkPacker = (code, bytes) => packedAs(code, bytes, undefined);

function packedAs(
  code: number,
  bytes: Uint8Array,
  precision: Precision | undefined,
  isSmallest = false,
): { readonly code: number; readonly bytes: Uint8Array } {
  const pack = PACKS.get(code) ?? (isSmallest ? PACKS_SMALLEST.get(code) : undefined);
  if (pack === undefined) return { code, bytes };
  const made: { how: number; unit: number; stride: number; comes: number; bytes: Uint8Array }[] =
    [];
  const plain = (part: Uint8Array): void => {
    const plane = isSmallest && part.length > 64 ? packPlane(part, true) : part;
    if (plane.length < part.length)
      made.push({ how: PLANE, unit: 0, stride: 0, comes: part.length, bytes: plane });
    else if (part.length > 0)
      made.push({ how: PLAIN, unit: 0, stride: 0, comes: part.length, bytes: part });
  };
  let from = 0;
  for (const { length, as, stride = 4, unit = 1, row = stride, count, isLoose = false } of pack.cut(
    bytes,
  )) {
    const part = bytes.subarray(from, from + length);
    from += length;
    if (precision !== undefined && count !== undefined && length > 0 && length % stride === 0) {
      const power = count === 'position' ? Math.floor(Math.log2(precision.position * 2)) : count;
      const counted = packCounted(
        new Float32Array(part.slice().buffer),
        stride / 4,
        power,
        isSmallest,
      );
      if (counted !== null && counted.length < length) {
        made.push({ how: COUNTED, unit: 0, stride, comes: length, bytes: counted });
        continue;
      }
    }
    /* Whole elements are packed, and what is left of the last one goes after them as it is. */
    const whole = as === undefined ? 0 : length - (length % stride);
    const mode: MeshoptView['mode'] = as === 'triangles' ? 'TRIANGLES' : 'ATTRIBUTES';
    const small =
      whole === 0
        ? null
        : encodeMeshopt(part.subarray(0, whole), {
            mode,
            count: whole / stride,
            byteStride: stride,
          });
    if (precision !== undefined && as === 'vertices' && whole > 0) {
      const ways = [stride, ...(row !== stride && row <= LONGEST_ROW ? [row] : [])]
        .filter((wide) => length >= wide)
        .map((wide) => {
          const comes = length - (length % wide);
          const lanes = packLanes(part.subarray(0, comes), wide, unit, isSmallest);
          return { how: LANES, unit, stride: wide, comes, bytes: lanes };
        });
      if (isSmallest && row !== stride && row <= LONGEST_ROW && length >= row) {
        const comes = length - (length % row);
        const columns = packColumns(part.subarray(0, comes), row, unit);
        ways.push({ how: COLUMNS, unit, stride: row, comes, bytes: columns });
      }
      const [best] = ways.sort(
        (a, b) => a.bytes.length + length - a.comes - (b.bytes.length + length - b.comes),
      );
      const other = isSmallest && isLoose ? packPlane(part, true).length : length;
      if (
        best !== undefined &&
        best.bytes.length < Math.min(best.comes, small?.length ?? whole, other)
      ) {
        made.push(best);
        plain(part.subarray(best.comes));
        continue;
      }
      if (other < Math.min(length, small?.length ?? length)) {
        plain(part);
        continue;
      }
    }
    if (small === null || small.length >= whole) {
      plain(part);
      continue;
    }
    const how = as === 'triangles' ? TRIANGLES : VERTICES;
    if (isSmallest && as === 'triangles') {
      const plane = packPlane(small, true);
      if (plane.length + 4 < small.length) {
        const told = new Uint8Array(plane.length + 4);
        new DataView(told.buffer).setUint32(0, small.length, true);
        told.set(plane, 4);
        made.push({ how: PLANED_TRIANGLES, unit: 0, stride, comes: whole, bytes: told });
        plain(part.subarray(whole));
        continue;
      }
    }
    made.push({ how, unit: 0, stride, comes: whole, bytes: small });
    plain(part.subarray(whole));
  }
  plain(bytes.subarray(from));
  const table = HEADER + made.length * ENTRY;
  const size = made.reduce((sum, one) => sum + align(one.bytes.length), table);
  if (size >= bytes.length) return { code, bytes };
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  view.setUint32(0, bytes.length, true);
  view.setUint32(4, made.length, true);
  let at = table;
  made.forEach((one, i) => {
    const entry = HEADER + i * ENTRY;
    view.setUint8(entry, one.how);
    view.setUint8(entry + 1, one.unit);
    view.setUint16(entry + 2, one.stride, true);
    view.setUint32(entry + 4, one.comes, true);
    view.setUint32(entry + 8, one.bytes.length, true);
    out.set(one.bytes, at);
    at = align(at + one.bytes.length);
  });
  return { code: pack.as, bytes: out };
}

/** `MORP`: its header, and then every shape of a vertex side by side, as an element where they fit one. */
function shapeSections(bytes: Uint8Array): Section[] {
  const shapes = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const stride = shapes * 12 <= 256 ? shapes * 12 : 12;
  return [{ length: 8 }, { length: bytes.length - 8, as: 'vertices', stride, count: 'position' }];
}
