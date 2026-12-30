/**
 * A glTF made small: a `.glb` or `.gltf` in, a `.glb` out that says the same thing in a tenth of the bytes
 * or less, and that `readModel` reads as it reads any other.
 *
 * **A `.glb` from a `.glb`, rather than only a container of this engine's own**, so that a game that loads a
 * model by its file changes nothing but the file: names, materials, joints, shapes, what an author wrote on
 * a mesh and every extension keep their place in the document, because the document is edited and not made
 * again from what this engine understood of it. It opens in anything that reads `EXT_meshopt_compression`.
 *
 * What is done, in order, to each mesh: its numbers are rounded to steps no picture can show (`lattice.ts`
 * says how far that moves anything), corners that became the same vertex are joined, triangles with no area
 * left go, the rest are put in an order a device draws with less work (`order.ts`), and the streams are
 * packed (`encodeMeshopt`). Clips lose what every key repeats. Pictures are left as they are unless
 * `picture` is given.
 *
 * What it gives up: exactness, by the amounts `PackReport.within` states; time, since a packed file is
 * unpacked by whoever opens it; and whatever `PackReport.left` lists as read by nothing here. What would
 * make it wrong is a file whose numbers are data rather than a shape, which `exact` is for.
 */
import { CODEC_JPEG, CODEC_PNG, DrftError } from '@driftengine/drft';

import { assetCandidates } from '../assetPath.ts';
import { DRIFT_EXTRAS } from '../driftExtras.ts';
import { writeGlb } from '../glbWrite.ts';
import type { GltfDocument } from '../gltf.ts';
import { dataBytes, openGltf } from '../gltfOpen.ts';
import type { GltfFile } from '../gltfOpen.ts';
import { unpackGltf } from '../gltfUnpack.ts';
import { describeImage } from '../imageInfo.ts';
import { packAnimations } from './packClips.ts';
import { packPrimitive } from './packMesh.ts';
import type { PackedPart } from './packMesh.ts';
import { directionError, rotationError } from './lattice.ts';
import { positionPowers } from './scale.ts';
import { PackWriter } from './writer.ts';

/** A picture a model carries, as `PackOptions.picture` is handed it. */
export interface PackPicture {
  readonly name: string;
  readonly mimeType: string;
  readonly bytes: Uint8Array;
}

/** How far packing may go. All of it has a default, and the defaults are for a model looked at closely. */
export interface PackOptions {
  /**
   * The furthest a point may move, in the units of the file's scene. Absent, a 131,072nd of the model's
   * own size, which is 0.015 mm of a person. A shape key's moves are held to it as well.
   */
  readonly positionError?: number;
  /** Bits in each of a normal's two numbers, 8 to 16. 12, a sixteenth of a degree, if absent. */
  readonly normalBits?: number;
  /** The same for a tangent. 12 if absent. */
  readonly tangentBits?: number;
  /** The furthest a texture coordinate may move. 2⁻¹⁶ if absent, a sixteenth of a texel of a 4,096 map. */
  readonly uvError?: number;
  /** Keep what this engine's reader never looks at: shape keys' normals, coordinates no picture is placed by. */
  readonly keepUnread?: boolean;
  /** Leave out sets of coordinates no picture is placed by, which is also what a set for baked light looks like. */
  readonly dropUnplaced?: boolean;
  /** Leave triangles in the order they came. A blended material's are always left, since there the order is the picture. */
  readonly keepOrder?: boolean;
  /** Only pack the streams: no rounding, no joining, no new order. */
  readonly exact?: boolean;
  /**
   * A picture made smaller, or null to leave it as it is. The host's, because decoding and encoding one is:
   * a page has a canvas and Node has neither.
   */
  readonly picture?: (picture: PackPicture) => Promise<PackPicture | null>;
}

/** What was done, for a person deciding whether to keep it. */
export interface PackReport {
  readonly bytes: { readonly before: number; readonly after: number };
  readonly parts: readonly PackedPart[];
  /** The most anything moved: lengths in the scene's units, angles in radians. */
  readonly within: {
    readonly position: number;
    readonly uv: number;
    readonly normal: number;
    readonly tangent: number;
    readonly rotation: number;
    readonly weight: number;
    readonly colour: number;
  };
  /** What was left out because nothing reads it, and what was left as it was and why. One sentence each. */
  readonly left: readonly string[];
  /** What was kept though nothing said what it is for: a set of coordinates for baked light looks like that. */
  readonly kept: readonly string[];
}

/**
 * Extensions whose own fields name no accessor and no buffer view, or whose are handled here. A file using
 * any other is refused: what it names by its place in a list would be somewhere else afterwards.
 */
const NAMES_NOTHING =
  /^(KHR_materials_\w+|KHR_texture_transform|KHR_lights_punctual|KHR_mesh_quantization|KHR_texture_basisu|EXT_texture_(webp|avif)|KHR_draco_mesh_compression|(EXT|KHR)_meshopt_compression|KHR_xmp_json_ld|KHR_node_visibility|VRM\w*)$/;

/**
 * A model file as a smaller `.glb`, and what was done to it.
 *
 * `source` is a `.glb`, or a `.gltf` with `beside` to find its buffers and pictures, which the `.glb` then
 * carries. Work for a build or a worker: a character of 300,000 vertices takes a second and a half.
 */
export async function packModel(
  source: GltfFile,
  options: PackOptions = {},
): Promise<{ glb: Uint8Array; report: PackReport }> {
  const opened = await openGltf(source);
  const { doc, buffers } = unpackGltf(opened.doc, opened.buffers);
  for (const name of doc.extensionsUsed ?? []) {
    if (NAMES_NOTHING.test(name)) continue;
    throw new DrftError(
      `pack: ${source.name} uses ${name}, which may name its data by where it stands, and packing moves it`,
    );
  }
  const left: string[] = [];
  /* What `drft export` writes proves itself by digests over the very numbers, and is kept to the bit. */
  const recorded = doc.scenes?.some((scene) => scene.extras?.[DRIFT_EXTRAS] !== undefined) === true;
  if (recorded)
    left.push('a `drft export` file, whose numbers are kept to the bit and only packed');
  const exact = options.exact === true || recorded;
  const normalBits = bitsOf(options.normalBits, 'normalBits');
  const tangentBits = bitsOf(options.tangentBits, 'tangentBits');
  const uvError = options.uvError ?? 2 ** -16;
  const powers = positionPowers(doc, buffers, options.positionError);

  const writer = new PackWriter(doc, buffers);
  const parts: PackedPart[] = [];
  const known = new Map<string, ReturnType<typeof packPrimitive>>();
  const meshes = (doc.meshes ?? []).map((mesh, m) => ({
    ...mesh,
    primitives: mesh.primitives.map((primitive, p) => {
      const material = doc.materials?.[primitive.material ?? -1];
      const blended = material?.alphaMode === 'BLEND';
      /* One shape in two materials is one shape. */
      const key = JSON.stringify([
        primitive.attributes,
        primitive.indices,
        primitive.targets,
        blended,
      ]);
      const packed =
        known.get(key) ??
        packPrimitive(writer, primitive, {
          name: material?.name ?? mesh.name ?? `mesh ${m}.${p}`,
          material,
          exact,
          positionPower: powers.of[m] as number,
          uvError,
          normalBits,
          tangentBits,
          keepUnread: options.keepUnread === true,
          dropUnplaced: options.dropUnplaced === true && options.keepUnread !== true,
          keepOrder: options.keepOrder === true || blended,
        });
      if (!known.has(key)) parts.push(packed.part);
      known.set(key, packed);
      return { ...primitive, ...packed.primitive };
    }),
  }));
  const animations = packAnimations(writer, doc, exact);
  const skins = doc.skins?.map((skin) =>
    skin.inverseBindMatrices === undefined
      ? skin
      : { ...skin, inverseBindMatrices: writer.asItWas(skin.inverseBindMatrices) },
  );
  const pictures = await packPictures(writer, doc, buffers, source, options, left);
  left.push(...writer.left);

  const used = new Set(doc.extensionsUsed ?? []);
  const required = new Set(doc.extensionsRequired ?? []);
  for (const name of ['KHR_draco_mesh_compression', 'KHR_meshopt_compression'] as const) {
    used.delete(name);
    required.delete(name);
  }
  for (const name of writer.needs) {
    used.add(name);
    required.add(name);
  }
  const { extensionsUsed: _used, extensionsRequired: _required, ...rest } = doc;
  const glb = writeGlb(
    {
      ...rest,
      ...(used.size === 0 ? {} : { extensionsUsed: [...used] }),
      ...(required.size === 0 ? {} : { extensionsRequired: [...required] }),
      ...(doc.meshes === undefined ? {} : { meshes }),
      ...(animations === undefined ? {} : { animations }),
      ...(skins === undefined ? {} : { skins }),
      ...pictures,
      accessors: writer.accessors,
      bufferViews: writer.views,
      buffers: writer.buffers(),
    },
    writer.chunks,
  );
  const before = source.bytes.length + (isGlb(source.bytes) ? 0 : sizeOf(opened.buffers));
  return {
    glb,
    report: {
      bytes: { before, after: glb.length },
      parts,
      within: exact
        ? { position: 0, uv: 0, normal: 0, tangent: 0, rotation: 0, weight: 0, colour: 0 }
        : {
            position: powers.error,
            uv: uvError,
            normal: directionError(normalBits),
            tangent: directionError(tangentBits),
            rotation: rotationError(16),
            weight: 2 ** -12,
            colour: 2 ** -13,
          },
      left,
      kept: [...writer.kept],
    },
  };
}

function bitsOf(bits: number | undefined, what: string): number {
  const is = bits ?? 12;
  if (!Number.isInteger(is) || is < 8 || is > 16) {
    throw new DrftError(`pack: ${what} is ${is}, and it is a whole number from 8 to 16`);
  }
  return is;
}

const isGlb = (bytes: Uint8Array): boolean => bytes[0] === 0x67 && bytes[1] === 0x6c;
const sizeOf = (buffers: readonly Uint8Array[]): number =>
  buffers.reduce((sum, { length }) => sum + length, 0);

/** What a picture says it is in its first bytes, or undefined where that is nothing this knows. */
function mimeOf(bytes: Uint8Array): string | undefined {
  try {
    const { codec } = describeImage(bytes);
    return codec === CODEC_PNG ? 'image/png' : codec === CODEC_JPEG ? 'image/jpeg' : 'image/webp';
  } catch {
    return undefined;
  }
}

/** Every texture a material names, by finding the fields that name one: each ends in `Texture` and has an `index`. */
function texturesNamed(doc: GltfDocument): Set<number> {
  const named = new Set<number>();
  const look = (value: unknown, key: string): void => {
    if (typeof value !== 'object' || value === null) return;
    const { index } = value as { index?: unknown };
    if (key.endsWith('Texture') && typeof index === 'number') named.add(index);
    for (const [name, inner] of Object.entries(value)) look(inner, name);
  };
  /* A variant of a model may put on any of its materials, and otherwise one nothing wears is not looked at. */
  const worn = new Set(
    doc.extensionsUsed?.includes('KHR_materials_variants') === true
      ? (doc.materials ?? []).keys()
      : (doc.meshes ?? []).flatMap((mesh) => mesh.primitives.map((p) => p.material ?? -1)),
  );
  (doc.materials ?? []).forEach((material, at) => {
    if (worn.has(at)) look(material, '');
  });
  return named;
}

/**
 * The document's pictures, every one a material shows carried in the file: one beside a `.gltf` as well, so
 * that what comes out is a single file. Textures keep their places, and one nothing shows is left with no
 * picture rather than renumbered.
 */
async function packPictures(
  writer: PackWriter,
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  source: GltfFile,
  options: PackOptions,
  left: string[],
): Promise<Pick<GltfDocument, 'images' | 'textures'>> {
  const images = doc.images ?? [];
  if (images.length === 0) return {};
  /* A character's own extension names pictures and textures by their places, so those all stay. */
  const character = doc.extensionsUsed?.some((name) => name.startsWith('VRM')) === true;
  const shown = character ? new Set((doc.textures ?? []).keys()) : texturesNamed(doc);
  const placeOf = new Map<number, number>();
  const out: NonNullable<GltfDocument['images']> = [];
  const carry = async (at: number): Promise<number> => {
    const known = placeOf.get(at);
    if (known !== undefined) return known;
    const image = images[at];
    if (image === undefined)
      throw new DrftError(`pack: a texture names image ${at}, which is absent`);
    let bytes: Uint8Array | null = null;
    if (image.bufferView !== undefined) bytes = viewBytes(doc, buffers, image.bufferView);
    else if (image.uri !== undefined) {
      bytes = dataBytes(image.uri);
      for (const candidate of bytes === null ? assetCandidates(image.uri) : []) {
        bytes ??= (await source.beside?.(decodeURIComponent(candidate))) ?? null;
      }
    }
    if (bytes === null) {
      left.push(`the picture "${image.uri ?? at}" was not found and is still named where it was`);
      placeOf.set(at, out.push(image) - 1);
      return out.length - 1;
    }
    const picture: PackPicture = {
      name: image.name ?? (image.uri?.startsWith('data:') === false ? image.uri : `picture ${at}`),
      mimeType: mimeOf(bytes) ?? image.mimeType ?? 'image/png',
      bytes,
    };
    const made = (await options.picture?.(picture)) ?? picture;
    const { uri: _uri, bufferView: _view, ...rest } = image;
    const bufferView = writer.raw(made.bytes);
    placeOf.set(at, out.push({ ...rest, mimeType: made.mimeType, bufferView }) - 1);
    return out.length - 1;
  };
  if (character) for (const at of images.keys()) await carry(at);
  const textures: NonNullable<GltfDocument['textures']> = [];
  for (const [at, texture] of (doc.textures ?? []).entries()) {
    const { source: plain, extensions, ...rest } = texture;
    if (!shown.has(at)) {
      textures.push(rest);
      continue;
    }
    const others: Record<string, unknown> = {};
    for (const [name, info] of Object.entries(extensions ?? {})) {
      others[name] =
        info?.source === undefined ? info : { ...info, source: await carry(info.source) };
    }
    textures.push({
      ...rest,
      ...(plain === undefined ? {} : { source: await carry(plain) }),
      ...(extensions === undefined ? {} : { extensions: others }),
    });
  }
  const gone = images.length - placeOf.size;
  if (gone > 0) left.push(`${gone} picture${gone === 1 ? '' : 's'} no material shows`);
  return {
    ...(out.length === 0 ? { images: undefined as never } : { images: out }),
    ...(textures.length === 0 ? {} : { textures }),
  };
}

function viewBytes(doc: GltfDocument, buffers: readonly Uint8Array[], at: number): Uint8Array {
  const view = doc.bufferViews?.[at];
  const buffer = buffers[view?.buffer ?? -1];
  if (view === undefined || buffer === undefined) {
    throw new DrftError(`pack: a picture names buffer view ${at}, which is absent`);
  }
  const from = view.byteOffset ?? 0;
  return buffer.subarray(from, from + view.byteLength);
}
