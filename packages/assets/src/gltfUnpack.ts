/**
 * A glTF's compressed parts put back as plain ones, so that everything after this reads one kind of document.
 *
 * `EXT_meshopt_compression` packs buffer views and `KHR_draco_mesh_compression` whole meshes, and a file may
 * have either in any of its parts: geometry, morph targets, animation. Each is decoded into a buffer of its
 * own, and the document handed back names those where it named the compressed ones. A document with neither
 * comes back as it is, untouched and uncopied.
 *
 * **Kept by the document**, because a model's meshes and its rig are read by two functions that each begin
 * here, and decoding is the dearest thing either would do twice.
 */
import { DrftError } from '@driftengine/drft';

import { decodeDraco, type DracoMesh } from './draco/index.ts';
import type {
  GltfAccessor,
  GltfBufferView,
  GltfDocument,
  GltfMeshoptView,
  GltfPrimitive,
} from './gltf.ts';
import { decodeMeshopt } from '@driftengine/drft';

interface Unpacked {
  readonly doc: GltfDocument;
  readonly buffers: readonly Uint8Array[];
}

const held = new WeakMap<
  GltfDocument,
  { readonly from: readonly Uint8Array[]; readonly is: Unpacked }
>();

export function unpackGltf(doc: GltfDocument, buffers: readonly Uint8Array[]): Unpacked {
  const known = held.get(doc);
  if (known !== undefined && known.from === buffers) return known.is;
  const is = unpack(doc, buffers);
  held.set(doc, { from: buffers, is });
  /* And what comes back is already itself, for a caller that passes it on. */
  if (is.doc !== doc) held.set(is.doc, { from: is.buffers, is });
  return is;
}

const packing = (view: GltfBufferView): GltfMeshoptView | undefined =>
  view.extensions?.EXT_meshopt_compression ?? view.extensions?.KHR_meshopt_compression;

function unpack(doc: GltfDocument, buffers: readonly Uint8Array[]): Unpacked {
  const views = doc.bufferViews ?? [];
  const meshes = doc.meshes ?? [];
  const drawn = meshes.some(({ primitives }) =>
    primitives.some(({ extensions }) => extensions?.KHR_draco_mesh_compression !== undefined),
  );
  if (!drawn && !views.some((view) => packing(view) !== undefined)) return { doc, buffers };

  const parts = [...buffers];
  const plain = views.map((view, i): GltfBufferView => {
    const packed = packing(view);
    if (packed === undefined) return view;
    const { count, byteStride, mode } = packed;
    const bytes = decodeMeshopt(slice(parts, packed, `buffer view ${i}`), {
      count,
      byteStride,
      mode,
      ...(packed.filter === undefined ? {} : { filter: packed.filter }),
    });
    const { extensions: _gone, ...rest } = view;
    return { ...rest, buffer: parts.push(bytes) - 1, byteOffset: 0, byteLength: bytes.length };
  });
  const unpacked = { ...doc, bufferViews: plain };
  return { doc: drawn ? withoutDraco(unpacked, parts) : unpacked, buffers: parts };
}

function slice(
  parts: readonly Uint8Array[],
  {
    buffer,
    byteOffset = 0,
    byteLength,
  }: { buffer: number; byteOffset?: number; byteLength: number },
  what: string,
): Uint8Array {
  const source = parts[buffer];
  if (source === undefined || byteOffset + byteLength > source.length) {
    throw new DrftError(`gltf: ${what} is compressed in bytes its buffer does not have`);
  }
  return source.subarray(byteOffset, byteOffset + byteLength);
}

/** glTF's numbers for the arrays a decoder hands back. */
const COMPONENT = new Map<unknown, number>([
  [Int8Array, 5120],
  [Uint8Array, 5121],
  [Int16Array, 5122],
  [Uint16Array, 5123],
  [Uint32Array, 5125],
  [Float32Array, 5126],
]);

/** Every compressed primitive as one that names accessors of its own, over the mesh it decodes to. */
function withoutDraco(doc: GltfDocument, parts: Uint8Array[]): GltfDocument {
  const views = [...(doc.bufferViews ?? [])];
  const accessors = [...(doc.accessors ?? [])];
  /* Two primitives may be one mesh in two materials. */
  const decoded = new Map<number, DracoMesh>();
  const add = (
    values: ArrayLike<number> & ArrayBufferView,
    rest: Pick<GltfAccessor, 'count' | 'type' | 'normalized'>,
  ): number => {
    const component = COMPONENT.get(values.constructor);
    if (component === undefined) {
      throw new DrftError('gltf: a Draco attribute of numbers glTF has no type for');
    }
    const bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
    const buffer = parts.push(bytes) - 1;
    const bufferView = views.push({ buffer, byteLength: bytes.length }) - 1;
    return accessors.push({ ...rest, bufferView, componentType: component }) - 1;
  };
  const meshes = (doc.meshes ?? []).map((mesh, m) => ({
    ...mesh,
    primitives: mesh.primitives.map((primitive): GltfPrimitive => {
      const packed = primitive.extensions?.KHR_draco_mesh_compression;
      if (packed === undefined) return primitive;
      const view = views[packed.bufferView];
      if (view === undefined)
        throw new DrftError(`gltf: mesh ${m} is compressed in no buffer view`);
      const is = decoded.get(packed.bufferView) ?? decodeDraco(slice(parts, view, `mesh ${m}`));
      decoded.set(packed.bufferView, is);
      const attributes = { ...primitive.attributes };
      for (const [name, id] of Object.entries(packed.attributes)) {
        const attribute = is.attributes.find((each) => each.id === id);
        const stated = accessors[attributes[name] ?? -1];
        if (attribute === undefined || stated === undefined) {
          throw new DrftError(`gltf: mesh ${m} names a ${name} its Draco data does not have`);
        }
        attributes[name] = add(attribute.values, {
          count: is.points,
          type: stated.type,
          ...(stated.normalized === undefined ? {} : { normalized: stated.normalized }),
        });
      }
      const indices = add(is.indices, { count: is.indices.length, type: 'SCALAR' });
      const { extensions: _gone, ...rest } = primitive;
      return { ...rest, attributes, indices };
    }),
  }));
  return { ...doc, meshes, accessors, bufferViews: views };
}
