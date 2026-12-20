import { DrftError } from '@driftengine/drft';

import type { GltfDocument } from './gltf.ts';

/**
 * Reading one glTF accessor into floats, and the two tables that describe one.
 *
 * **Its own module so `gltfSkin.ts` and `gltf.ts` can both use it without importing each other.**
 * The skin reader needs the graph the mesh reader deliberately discards, and the mesh reader needs
 * the skin reader's remap — which would be a runtime import cycle if the accessor reader stayed in
 * either of them. The `GltfDocument` type still comes from `gltf.ts` and costs nothing: a type
 * import is erased, so no cycle survives to run.
 *
 * Every component type widens to `Float32Array`, which is what `MeshData` carries throughout —
 * including `JOINTS_0`, whose unsigned bytes are exact in float32 well past the 512-joint cap.
 */

const COMPONENT_BYTES: Record<number, number> = {
  5120: 1, // BYTE
  5121: 1, // UNSIGNED_BYTE
  5122: 2, // SHORT
  5123: 2, // UNSIGNED_SHORT
  5125: 4, // UNSIGNED_INT
  5126: 4, // FLOAT
};
const TYPE_COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16,
};

export function accessorFloats(
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  index: number,
  what: string,
): Float32Array {
  const accessor = doc.accessors?.[index];
  if (accessor === undefined)
    throw new DrftError(`gltf: ${what} names accessor ${index}, which is absent`);
  const components = TYPE_COMPONENTS[accessor.type];
  const componentBytes = COMPONENT_BYTES[accessor.componentType];
  if (components === undefined || componentBytes === undefined) {
    throw new DrftError(
      `gltf: ${what} has an unsupported type ${accessor.type}/${accessor.componentType}`,
    );
  }

  const out = new Float32Array(accessor.count * components);
  const laid = { components, componentBytes, componentType: accessor.componentType };
  /* With no view of its own an accessor is all zeroes, and may be sparse over them. */
  if (accessor.bufferView !== undefined) {
    const base = { bufferView: accessor.bufferView, byteOffset: accessor.byteOffset ?? 0 };
    readInto(out, doc, buffers, base, laid, accessor.count, undefined, what);
  }
  const { sparse } = accessor;
  if (sparse !== undefined) {
    const indexBytes = COMPONENT_BYTES[sparse.indices.componentType] ?? 4;
    const places = new Float64Array(sparse.count);
    const single = {
      components: 1,
      componentBytes: indexBytes,
      componentType: sparse.indices.componentType,
    };
    readInto(places, doc, buffers, sparse.indices, single, sparse.count, undefined, what);
    const place = (i: number): number => {
      const at = places[i] as number;
      if (at >= accessor.count) throw new DrftError(`gltf: ${what} puts a value past its end`);
      return at;
    };
    readInto(out, doc, buffers, sparse.values, laid, sparse.count, place, what);
  }
  if (accessor.normalized === true) {
    /* Normalised integers carry their range in the type, which is why this is not a cast; and a signed
       one has a value further down than up, which stands for -1 as the next one does. */
    const scale = normalisedScale(accessor.componentType);
    for (let i = 0; i < out.length; i++) out[i] = Math.max((out[i] as number) * scale, -1);
  }
  return out;
}

const NUMBERS: Readonly<
  Record<
    number,
    | Int8ArrayConstructor
    | Uint8ArrayConstructor
    | Int16ArrayConstructor
    | Uint16ArrayConstructor
    | Uint32ArrayConstructor
    | Float32ArrayConstructor
  >
> = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
/** Whether this machine keeps its low bytes first, as a file does. */
const LITTLE = /* @__PURE__ */ new Uint8Array(/* @__PURE__ */ new Uint16Array([1]).buffer)[0] === 1;

/** `count` values out of a buffer view into `out`, each at the place `at` gives it. */
function readInto(
  out: Float32Array | Float64Array,
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  from: { readonly bufferView: number; readonly byteOffset?: number },
  laid: {
    readonly components: number;
    readonly componentBytes: number;
    readonly componentType: number;
  },
  count: number,
  /** Where each value goes, or undefined for one after another. */
  at: ((i: number) => number) | undefined,
  what: string,
): void {
  const { components, componentBytes, componentType } = laid;
  const bufferView = doc.bufferViews?.[from.bufferView];
  if (bufferView === undefined)
    throw new DrftError(`gltf: ${what} names a bufferView that is absent`);
  const source = buffers[bufferView.buffer];
  if (source === undefined)
    throw new DrftError(`gltf: ${what} names buffer ${bufferView.buffer}, absent`);

  const stride = bufferView.byteStride ?? components * componentBytes;
  const base = (bufferView.byteOffset ?? 0) + (from.byteOffset ?? 0);
  const last = base + (count - 1) * stride + components * componentBytes;
  const Numbers = NUMBERS[componentType];
  const start = source.byteOffset + base;
  /*
   * Read as what they are where they stand on their own boundaries, which the specification asks of every
   * file: a `DataView` made a number at a time costs several times as much, and is kept for the file that
   * does not, and for a big-endian machine.
   */
  if (
    at === undefined &&
    Numbers !== undefined &&
    LITTLE &&
    count > 0 &&
    last <= source.byteLength &&
    start % componentBytes === 0 &&
    stride % componentBytes === 0
  ) {
    const step = stride / componentBytes;
    const values = new Numbers(
      source.buffer as ArrayBuffer,
      start,
      (count - 1) * step + components,
    );
    if (step === components) out.set(values);
    else {
      for (let i = 0, to = 0, near = 0; i < count; i++, near += step) {
        for (let c = 0; c < components; c++) out[to++] = values[near + c] as number;
      }
    }
    return;
  }
  const view = new DataView(source.buffer, source.byteOffset, source.byteLength);
  for (let i = 0; i < count; i++) {
    const into = (at === undefined ? i : at(i)) * components;
    for (let c = 0; c < components; c++) {
      const offset = base + i * stride + c * componentBytes;
      if (offset + componentBytes > source.byteLength) {
        throw new DrftError(`gltf: ${what} reads past the end of its buffer at ${offset}`);
      }
      out[into + c] = readComponent(view, offset, componentType);
    }
  }
}

function readComponent(view: DataView, at: number, componentType: number): number {
  switch (componentType) {
    case 5120:
      return view.getInt8(at);
    case 5121:
      return view.getUint8(at);
    case 5122:
      return view.getInt16(at, true);
    case 5123:
      return view.getUint16(at, true);
    case 5125:
      return view.getUint32(at, true);
    default:
      return view.getFloat32(at, true);
  }
}

function normalisedScale(componentType: number): number {
  switch (componentType) {
    case 5120:
      return 1 / 127;
    case 5121:
      return 1 / 255;
    case 5122:
      return 1 / 32767;
    case 5123:
      return 1 / 65535;
    default:
      return 1;
  }
}
