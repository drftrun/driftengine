/**
 * The accessors, views and bytes of a packed document as they are made.
 *
 * Every view is packed unless packing would make it longer, which a handful of numbers can: then it is
 * written plain, which glTF lets any view be.
 */
import { DrftError, encodeMeshopt } from '@driftengine/drft';
import type { MeshoptFilter, MeshoptMode } from '@driftengine/drft';

import { accessorFloats } from '../gltfAccessor.ts';
import type { GltfAccessor, GltfBufferView, GltfDocument } from '../gltf.ts';

const VERTICES = 34962;
const INDICES = 34963;
export const FLOAT = 5126;
export const SHORT = 5122;

const BYTES: Readonly<Record<number, number>> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
};
/** Numbers an element. `MAT2` and `MAT3` pad their columns in ways no mesh or clip here uses. */
const WIDTH: Readonly<Record<string, number>> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** What is written and no reader here looks at: a range, and which kind of buffer a view is for. */
type Accessor = GltfAccessor & { readonly min?: number[]; readonly max?: number[] };
type View = GltfBufferView & { readonly target?: number };

/** What an accessor's numbers are, apart from where they stand. */
export type Said = Pick<
  Accessor,
  'componentType' | 'count' | 'type' | 'normalized' | 'min' | 'max'
>;

export class PackWriter {
  readonly accessors: Accessor[] = [];
  readonly views: View[] = [];
  readonly chunks: Uint8Array[] = [];
  /** Extensions what was written cannot be read without. */
  readonly needs = new Set<string>();
  /** What was left out or left alone, one sentence each, for the person packing. */
  readonly left = new Set<string>();
  /** What was kept though this could not say what it is for, one sentence each. */
  readonly kept = new Set<string>();
  private length = 0;
  private plain = 0;
  private readonly carried = new Map<number, number>();
  private readonly streams = new Map<string, number>();

  constructor(
    readonly doc: GltfDocument,
    readonly from: readonly Uint8Array[],
  ) {}

  buffers(): NonNullable<GltfDocument['buffers']> {
    if (this.length === 0) return [];
    if (this.plain === 0) return [{ byteLength: this.length }];
    const fallback = { EXT_meshopt_compression: { fallback: true } };
    return [{ byteLength: this.length }, { byteLength: this.plain, extensions: fallback }];
  }

  /** Bytes as they are, in a view of their own. */
  raw(bytes: Uint8Array, more: Partial<View> = {}): number {
    const byteOffset = this.append(bytes);
    return this.views.push({ buffer: 0, byteOffset, byteLength: bytes.length, ...more }) - 1;
  }

  /** Bytes packed in a view of their own, or as they are where that is no shorter. */
  packed(
    bytes: Uint8Array,
    stream: {
      readonly mode: MeshoptMode;
      readonly byteStride: number;
      readonly filter?: MeshoptFilter;
      /** The view is for vertices, whose stride glTF states, or indices. */
      readonly use?: 'vertices' | 'indices';
    },
  ): number {
    const { mode, byteStride, filter, use } = stream;
    const count = bytes.length / byteStride;
    const target =
      use === 'vertices'
        ? { byteStride, target: VERTICES }
        : use === 'indices'
          ? { target: INDICES }
          : {};
    const small = encodeMeshopt(bytes, { mode, count, byteStride });
    if (small.length >= bytes.length && filter === undefined) return this.raw(bytes, target);
    this.needs.add('EXT_meshopt_compression');
    const byteOffset = this.plain;
    this.plain += (bytes.length + 3) & ~3;
    const view: View = {
      buffer: 1,
      byteOffset,
      byteLength: bytes.length,
      ...target,
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: this.append(small),
          byteLength: small.length,
          byteStride,
          count,
          mode,
          ...(filter === undefined ? {} : { filter }),
        },
      },
    };
    return this.views.push(view) - 1;
  }

  accessor(bufferView: number | undefined, said: Said, more: Partial<GltfAccessor> = {}): number {
    return (
      this.accessors.push({
        ...(bufferView === undefined ? {} : { bufferView }),
        ...said,
        ...more,
      }) - 1
    );
  }

  /** One of the document's accessors, its numbers to the bit. The same one twice is one. */
  asItWas(index: number, use?: 'vertices' | 'indices'): number {
    const known = this.carried.get(index);
    if (known !== undefined) return known;
    const { bytes, stride, said } = this.element(index);
    const at = this.accessor(this.shared(bytes, stride, use), said);
    this.carried.set(index, at);
    return at;
  }

  /** A view for these bytes, the same one for the same bytes: a clip's times are nearly all alike. */
  shared(bytes: Uint8Array, byteStride: number, use?: 'vertices' | 'indices'): number {
    const key = use === undefined && bytes.length <= 65536 ? `${byteStride}:${bytes.join()}` : null;
    const known = key === null ? undefined : this.streams.get(key);
    if (known !== undefined) return known;
    let view: number;
    if (use === 'indices') {
      view =
        byteStride === 1
          ? this.raw(bytes, { target: INDICES })
          : this.packed(bytes, { mode: 'INDICES', byteStride, use });
    } else if (byteStride % 4 === 0 && byteStride <= 256) {
      view = this.packed(bytes, {
        mode: 'ATTRIBUTES',
        byteStride,
        ...(use === undefined ? {} : { use }),
      });
    } else view = this.raw(bytes);
    if (key !== null) this.streams.set(key, view);
    return view;
  }

  /** An accessor's elements one after another, each filled out to four bytes but for indices. */
  element(index: number): { bytes: Uint8Array; stride: number; said: Said } {
    const accessor: Accessor | undefined = this.doc.accessors?.[index];
    if (accessor === undefined) {
      throw new DrftError(`pack: the document names accessor ${index}, which is absent`);
    }
    /* Values laid over others are laid into them, which is what a reader does with them. */
    const { bufferView: _view, byteOffset: _at, sparse: _laid, ...said } = accessor;
    const each = BYTES[accessor.componentType];
    const width = WIDTH[accessor.type];
    if (each === undefined || width === undefined) {
      throw new DrftError(
        `pack: accessor ${index} is ${accessor.type} of ${accessor.componentType}, which this does not move`,
      );
    }
    const size = each * width;
    const stride = accessor.type === 'SCALAR' ? size : (size + 3) & ~3;
    const bytes = new Uint8Array(accessor.count * stride);
    if (accessor.componentType === FLOAT) {
      const values = accessorFloats(this.doc, this.from, index, `accessor ${index}`);
      bytes.set(new Uint8Array(values.buffer, values.byteOffset, values.byteLength));
      return { bytes, stride, said };
    }
    if (accessor.sparse !== undefined) {
      throw new DrftError(`pack: accessor ${index} is whole numbers laid over others`);
    }
    const view = this.doc.bufferViews?.[accessor.bufferView ?? -1];
    if (view === undefined) return { bytes, stride, said };
    const from = this.from[view.buffer];
    const base = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const apart = view.byteStride ?? size;
    if (from === undefined || base + (accessor.count - 1) * apart + size > from.length) {
      throw new DrftError(`pack: accessor ${index} reads past the end of its buffer`);
    }
    for (let i = 0; i < accessor.count; i++) {
      for (let b = 0; b < size; b++) {
        bytes[i * stride + b] = from[base + i * apart + b] as number;
      }
    }
    return { bytes, stride, said };
  }

  private append(bytes: Uint8Array): number {
    const at = this.length;
    const padded = bytes.length % 4 === 0 ? bytes : new Uint8Array((bytes.length + 3) & ~3);
    if (padded !== bytes) padded.set(bytes);
    this.chunks.push(padded);
    this.length += padded.length;
    return at;
  }
}
