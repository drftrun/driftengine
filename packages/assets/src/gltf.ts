/**
 * glTF 2.0 → `MeshData`, with no dependencies and no filesystem.
 *
 * glTF is the only third-party format this engine reads at tier 1, and it earns that by
 * being an open Khronos standard with a published specification and a conformance suite.
 * Everything the baker guarantees rests here; nothing guaranteed rests on a vendor's
 * internal layout. See docs/FORMAT.md §2.
 *
 * **Buffers arrive as bytes, never as paths.** The parser takes the JSON and the binary
 * blobs it refers to, so it runs identically in the CLI, in a test, and in a browser, and
 * so a test can build a document by hand instead of shipping fixture files for cases that
 * are three lines of JSON.
 *
 * **Transforms are baked.** `MeshData` has no node and no matrix — a mesh is geometry in
 * world space, which is what makes drawing it one call with no per-object state. So the
 * scene graph is flattened here: each primitive's vertices are transformed by its node's
 * world matrix on the way through, and the graph does not survive into the engine.
 */

import { refuseMixed, saidRigid } from './rigidParts.ts';
import type { DrftLight, DrftNode, MeshData } from '@driftengine/drft';
import { DrftError } from '@driftengine/drft';
import type { DrftFinish, DrftMaterial } from '@driftengine/drft';
import { generateTangents } from '@driftengine/core';
import type { AssetReference } from './assetPath.ts';
import { MAX_MORPH_TARGETS } from '@driftengine/core';
import { accessorFloats } from './gltfAccessor.ts';
import { place, sharedPlacement } from './gltfPlacement.ts';
import { interleave, placeDirections, placePoints } from './gltfSpace.ts';
import { placedMorphs, saidOfTargets } from './morphs.ts';
import { unpackGltf } from './gltfUnpack.ts';
import type { MeshoptFilter, MeshoptMode } from '@driftengine/drft';
import type { GltfSkin } from './gltfSkin.ts';
import { readGltfSkins } from './gltfSkin.ts';
import { writeInfluences } from './influences.ts';
import type { MeshRecord } from './driftExtras.ts';
import {
  isNumbered,
  authoredProps,
  carriedAttributes,
  inContract,
  meshRecord,
  nodeRecord,
  restoreLight,
  restoreMaterial,
} from './gltfCarried.ts';
import { restoreRecorded } from './gltfCarriedOrder.ts';
import { readCarried } from './gltfCarriedScene.ts';
import type { DrftCarried } from './gltfCarriedScene.ts';
import { mirrors, turnHands, turnTrianglesRound } from './mirrored.ts';

/* The subset of the schema this reads. Everything else is ignored or refused by name. */
export interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: string;
  normalized?: boolean;
  /** Values to put over the rest, by where they go: what is left of a target most of which is nothing. */
  sparse?: {
    count: number;
    indices: { bufferView: number; byteOffset?: number; componentType: number };
    values: { bufferView: number; byteOffset?: number };
  };
}
export interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  extensions?: {
    EXT_meshopt_compression?: GltfMeshoptView;
    KHR_meshopt_compression?: GltfMeshoptView;
  };
}
/** A buffer view packed by meshoptimizer: where its bytes are, and what they unpack to. */
export interface GltfMeshoptView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride: number;
  count: number;
  mode: MeshoptMode;
  filter?: MeshoptFilter;
}
export interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
  /** Morph targets: one entry per target, each naming its own delta accessors. */
  targets?: Record<string, number>[];
  extensions?: {
    KHR_draco_mesh_compression?: { bufferView: number; attributes: Record<string, number> };
  };
}
/** An image a material shows, and where on it the mesh is: see `gltfPlacement.ts`. */
export interface GltfTextureInfo {
  index: number;
  texCoord?: number;
  extensions?: {
    KHR_texture_transform?: {
      offset?: number[];
      rotation?: number;
      scale?: number[];
      texCoord?: number;
    };
  };
}
export interface GltfPbrMetallicRoughness {
  baseColorFactor?: number[];
  metallicFactor?: number;
  roughnessFactor?: number;
  baseColorTexture?: GltfTextureInfo;
  metallicRoughnessTexture?: GltfTextureInfo;
}
/**
 * `KHR_materials_pbrSpecularGlossiness`: Khronos' first PBR material model, archived in 2020.
 *
 * A material stating it carries **no `pbrMetallicRoughness` object at all** — the colour map is
 * `diffuseTexture` here, and reflection is a specular colour and a glossiness rather than a
 * metalness and a roughness. It is still what an asset store serves for anything exported from a
 * specular workflow, and a reader that knows only the core model reads such a file's images, binds
 * none of them, and paints the result in one flat fallback colour.
 */
interface GltfSpecularGlossiness {
  /** RGB the diffuse colour, A the opacity. Multiplies `diffuseTexture` where there is one. */
  diffuseFactor?: number[];
  diffuseTexture?: GltfTextureInfo;
  /** The specular *colour*, which is what carries a metal's tint in this model. */
  specularFactor?: number[];
  glossinessFactor?: number;
  /** RGB the specular colour, A the glossiness. Both multiply the factors above. */
  specularGlossinessTexture?: GltfTextureInfo;
}
/**
 * The three extensions that together say a material is glass: how much light passes
 * (`KHR_materials_transmission`), how much of it is scattered on the way and the colour it takes
 * (`KHR_materials_diffuse_transmission`), and the colour a thickness of it absorbs towards
 * (`KHR_materials_volume`). Only the fields this reader maps are named.
 */
interface GltfTransmission {
  transmissionFactor?: number;
}
interface GltfDiffuseTransmission {
  diffuseTransmissionFactor?: number;
  diffuseTransmissionColorFactor?: number[];
}
interface GltfVolume {
  attenuationColor?: number[];
}
/** What lies over a surface: see `finishOf`. */
interface GltfClearcoat {
  clearcoatFactor?: number;
  clearcoatTexture?: GltfTextureInfo;
  clearcoatRoughnessFactor?: number;
  clearcoatRoughnessTexture?: GltfTextureInfo;
  clearcoatNormalTexture?: GltfTextureInfo & { scale?: number };
}
interface GltfSheen {
  sheenColorFactor?: number[];
  sheenColorTexture?: GltfTextureInfo;
  sheenRoughnessFactor?: number;
  sheenRoughnessTexture?: GltfTextureInfo;
}
export interface GltfMaterial {
  pbrMetallicRoughness?: GltfPbrMetallicRoughness;
  /**
   * The material extensions this reader knows, and everything else is ignored.
   *
   * Read as optional fields rather than as `Record<string, unknown>` so that adding one costs a
   * name here and a branch where it is read, and so that a typo in either is a compile error.
   */
  extensions?: {
    KHR_materials_pbrSpecularGlossiness?: GltfSpecularGlossiness;
    KHR_materials_transmission?: GltfTransmission;
    KHR_materials_diffuse_transmission?: GltfDiffuseTransmission;
    KHR_materials_volume?: GltfVolume;
    KHR_materials_clearcoat?: GltfClearcoat;
    KHR_materials_sheen?: GltfSheen;
  };
  normalTexture?: GltfTextureInfo & { scale?: number };
  /** `strength` is a mix from 1, not a multiply: 0 means unoccluded. */
  occlusionTexture?: GltfTextureInfo & { strength?: number };
  emissiveTexture?: GltfTextureInfo;
  emissiveFactor?: number[];
  /** `OPAQUE`, `MASK` or `BLEND`. Absent means opaque, which the specification states. */
  alphaMode?: string;
  doubleSided?: boolean;
  alphaCutoff?: number;
  name?: string;
  /**
   * Whatever the authoring tool put here, and this reader wants exactly one field of it.
   *
   * `extras.substance` is a substance id — `oak`, `gypsum-board` — which the baker writes into the
   * `SUBS` chunk so a consumer can hand it to `installChemistry().match`. **An artist labels the oak
   * in Blender and the log burns like oak**, with no code in between; `§16` of the chemistry design
   * is the argument, and glTF's `extras` is the standard place for exactly this.
   *
   * Read as `unknown` and checked, because `extras` is whatever somebody's exporter wrote.
   */
  extras?: Record<string, unknown>;
}
/** An image, either inside the binary chunk or beside the document. */
interface GltfImage {
  uri?: string;
  bufferView?: number;
  mimeType?: string;
  name?: string;
}
/** A sampler paired with an image. Only the image is used; sampler state is the engine's. */
interface GltfTexture {
  source?: number;
  sampler?: number;
  /**
   * Where an image in a newer codec is named. glTF's own `source` is the fallback, and a file that
   * *requires* the extension usually carries none, so the extension's index is the only route to
   * the picture.
   */
  extensions?: {
    EXT_texture_webp?: { source?: number };
    EXT_texture_avif?: { source?: number };
    KHR_texture_basisu?: { source?: number };
  };
}
interface GltfNode {
  mesh?: number;
  /** The skin this node's mesh is deformed by. Its presence is what stops the bake. */
  skin?: number;
  children?: number[];
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
  name?: string;
  /** Which of the document's punctual lights hangs on this node. */
  extensions?: { KHR_lights_punctual?: { light?: number } };
  /** Read for a node a `.drft` export wrote or invented; see `driftExtras.ts`. */
  extras?: Record<string, unknown>;
}
/** One `KHR_lights_punctual` light, as the extension states it. */
interface GltfPunctualLight {
  type?: string;
  name?: string;
  color?: number[];
  intensity?: number;
  range?: number;
  spot?: { innerConeAngle?: number; outerConeAngle?: number };
}
export interface GltfDocument {
  asset?: { version?: string; generator?: string };
  scene?: number;
  /* `extras` on a scene, a mesh and an animation are read only where a `.drft` export left a record. */
  scenes?: { nodes?: number[]; extras?: Record<string, unknown> }[];
  nodes?: GltfNode[];
  meshes?: { primitives: GltfPrimitive[]; name?: string; extras?: Record<string, unknown> }[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
  buffers?: {
    byteLength: number;
    uri?: string;
    /** `fallback`: the plain form of what is packed elsewhere, for a reader that cannot unpack it. */
    extensions?: {
      EXT_meshopt_compression?: { fallback?: boolean };
      KHR_meshopt_compression?: { fallback?: boolean };
    };
  }[];
  materials?: GltfMaterial[];
  images?: GltfImage[];
  textures?: GltfTexture[];
  /** Extensions the file states it cannot be read correctly without. */
  extensionsRequired?: string[];
  extensionsUsed?: string[];
  /* Read by `gltfSkin.ts`; ignored entirely by the mesh path, which flattens. */
  skins?: GltfSkinDef[];
  animations?: GltfAnimationDef[];
  /** The document's own lights, which nodes name by index. */
  extensions?: { KHR_lights_punctual?: { lights?: GltfPunctualLight[] } };
}

/** A skin, as glTF declares one. `skeleton` is a hint this reader does not need and ignores. */
export interface GltfSkinDef {
  joints: number[];
  inverseBindMatrices?: number;
  skeleton?: number;
  name?: string;
}

export interface GltfAnimationDef {
  name?: string;
  extras?: Record<string, unknown>;
  samplers: { input: number; output: number; interpolation?: string }[];
  channels: { sampler: number; target: { node?: number; path?: string } }[];
}

/** The engine's own roughness, for a material whose stated one cannot be believed. */
const DEFAULT_ROUGHNESS = 0.4277;

/** `TRIANGLES`. The only primitive mode a `MeshData` can express. */
const MODE_TRIANGLES = 4;

/**
 * Split a `.glb` into its JSON and its binary chunk.
 *
 * A `.glb` is the same document as a `.gltf` with the JSON and the buffer packed into one
 * file, which is why an asset store hands you both — and why preferring it costs nothing.
 */
export function readGlb(buffer: ArrayBuffer): { json: GltfDocument; binary: Uint8Array | null } {
  const view = new DataView(buffer);
  if (buffer.byteLength < 12) throw new DrftError('glb: shorter than its own header');
  if (view.getUint32(0, true) !== 0x46546c67) throw new DrftError('glb: bad magic, not a glb file');
  const version = view.getUint32(4, true);
  if (version !== 2) throw new DrftError(`glb: version ${version}, and only 2 is defined`);

  let json: GltfDocument | null = null;
  let binary: Uint8Array | null = null;
  let at = 12;
  while (at + 8 <= buffer.byteLength) {
    const length = view.getUint32(at, true);
    const kind = view.getUint32(at + 4, true);
    const start = at + 8;
    if (start + length > buffer.byteLength) {
      throw new DrftError(`glb: a chunk at ${at} claims ${length} bytes and runs past the file`);
    }
    if (kind === 0x4e4f534a) {
      json = JSON.parse(
        new TextDecoder().decode(new Uint8Array(buffer, start, length)),
      ) as GltfDocument;
    } else if (kind === 0x004e4942) {
      binary = new Uint8Array(buffer, start, length);
    }
    // Any other chunk kind is ignored, which the specification requires.
    at = start + length + ((4 - (length % 4)) % 4);
  }
  if (json === null) throw new DrftError('glb: no JSON chunk');
  return { json, binary };
}

/** Everything a document needs to be read: its buffers, in `buffers` order. */
export type BufferResolver = (index: number, uri: string | undefined) => Uint8Array;

/**
 * The matrix a skinned primitive is built with: none.
 *
 * A palette entry already carries its joint's inverse bind, so it takes a vertex from model space
 * to where the joint moved it — and `uModel` then places the character. Baking the node's world
 * matrix in as well applies that placement twice and throws the rig across the scene.
 */
const IDENTITY: readonly number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Exactly the identity, which every node a `.drft` export hangs a mesh on is until moved. */
function isIdentity(m: readonly number[]): boolean {
  return m.every((value, i) => value === IDENTITY[i]);
}

/* --- Node transforms, composed to world space --- */

function identity(): number[] {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function multiply(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(16);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += (a[k * 4 + row] as number) * (b[col * 4 + k] as number);
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

/** A node's local matrix, from either the explicit matrix or its TRS. */
export function localMatrix(node: GltfNode): number[] {
  if (node.matrix !== undefined) return node.matrix.slice();
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];

  const x2 = (qx as number) + (qx as number);
  const y2 = (qy as number) + (qy as number);
  const z2 = (qz as number) + (qz as number);
  const xx = (qx as number) * x2;
  const xy = (qx as number) * y2;
  const xz = (qx as number) * z2;
  const yy = (qy as number) * y2;
  const yz = (qy as number) * z2;
  const zz = (qz as number) * z2;
  const wx = (qw as number) * x2;
  const wy = (qw as number) * y2;
  const wz = (qw as number) * z2;

  return [
    (1 - (yy + zz)) * (sx as number),
    (xy + wz) * (sx as number),
    (xz - wy) * (sx as number),
    0,
    (xy - wz) * (sy as number),
    (1 - (xx + zz)) * (sy as number),
    (yz + wx) * (sy as number),
    0,
    (xz + wy) * (sz as number),
    (yz - wx) * (sz as number),
    (1 - (xx + yy)) * (sz as number),
    0,
    tx as number,
    ty as number,
    tz as number,
    1,
  ];
}

/**
 * The matrix a normal must be transformed by: the inverse transpose of the upper 3×3.
 *
 * Not the same matrix the positions use, and the difference is visible the moment an
 * asset is scaled unevenly — a surface stretched on one axis has normals that lean the
 * *other* way, and using the position matrix tilts every one of them wrongly. That reads
 * as lighting sliding across a face, which is exactly the kind of fault that gets blamed
 * on a renderer.
 */
function transformPoint(
  m: readonly number[],
  [x, y, z]: readonly [number, number, number],
): readonly [number, number, number] {
  const at = (r: number): number =>
    (m[r] as number) * x +
    (m[r + 4] as number) * y +
    (m[r + 8] as number) * z +
    (m[r + 12] as number);
  return [at(0), at(1), at(2)];
}

function normalMatrix(m: readonly number[]): number[] {
  const a = m[0] as number;
  const b = m[1] as number;
  const c = m[2] as number;
  const d = m[4] as number;
  const e = m[5] as number;
  const f = m[6] as number;
  const g = m[8] as number;
  const h = m[9] as number;
  const i = m[10] as number;

  const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
  if (Math.abs(det) < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const inv = 1 / det;
  /* Inverse, then transposed — written out, because the two steps cancel into this. */
  return [
    (e * i - f * h) * inv,
    (g * f - d * i) * inv,
    (d * h - g * e) * inv,
    (h * c - b * i) * inv,
    (a * i - g * c) * inv,
    (g * b - a * h) * inv,
    (b * f - e * c) * inv,
    (d * c - a * f) * inv,
    (a * e - d * b) * inv,
  ];
}

/**
 * The images a document carries, in `textures` order, as references the baker can act on.
 *
 * glTF states an image three ways and all three appear in the wild: inside the binary chunk
 * as a buffer view, inline as a `data:` URI, and as a file beside the document. The first two
 * arrive with their bytes and need nothing resolved; only the third is a lookup, and it is
 * the same lookup FBX's relative paths go through.
 *
 * Indexed by *texture* rather than by image, because a material names a texture and two
 * textures may share one image with different samplers. Following the indirection here keeps
 * the material's index meaning what the file said it meant.
 */
/**
 * Which image a texture shows: glTF's `source` when there is one, otherwise an image-codec
 * extension's.
 *
 * **The fallback wins when both exist**, because every reader can decode it and the baker
 * identifies whatever bytes it gets. What that gives up is nothing a bake can use today: a WebP
 * extension's image is smaller, but nothing here knows the two are the same picture. What would
 * make it wrong is a baker that decodes AVIF, where the extension's image may be the better source.
 *
 */
function textureSource(texture: GltfTexture | undefined): number | undefined {
  if (texture?.source !== undefined) return texture.source;
  const ext = texture?.extensions;
  return (
    ext?.KHR_texture_basisu?.source ??
    ext?.EXT_texture_webp?.source ??
    ext?.EXT_texture_avif?.source
  );
}

function readImages(
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  warnings: string[],
): AssetReference[] {
  const out: AssetReference[] = [];
  for (let i = 0; i < (doc.textures ?? []).length; i++) {
    const source = textureSource(doc.textures?.[i]);
    const image = source === undefined ? undefined : doc.images?.[source];
    if (image === undefined) {
      warnings.push(`texture ${i} names no image this reader can find; it will draw untextured`);
      out.push({ name: `texture-${i}` });
      continue;
    }
    const name = image.name ?? image.uri ?? `image-${source}`;

    if (image.bufferView !== undefined) {
      const view = doc.bufferViews?.[image.bufferView];
      const buffer = view === undefined ? undefined : buffers[view.buffer];
      if (view === undefined || buffer === undefined) {
        warnings.push(`image ${source} names a bufferView that is absent`);
        out.push({ name });
        continue;
      }
      const at = view.byteOffset ?? 0;
      /* Copied rather than viewed: the caller embeds this and the source buffer is the
         whole binary chunk, which would otherwise be kept alive by one texture. */
      out.push({ name, bytes: buffer.slice(at, at + view.byteLength) });
      continue;
    }

    if (image.uri !== undefined && image.uri.startsWith('data:')) {
      const comma = image.uri.indexOf(',');
      const base64 = image.uri.slice(comma + 1);
      /* `atob` rather than a Node Buffer: this module runs in a browser too. */
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let b = 0; b < binary.length; b++) bytes[b] = binary.charCodeAt(b);
      out.push({ name: image.name ?? `image-${source}`, bytes });
      continue;
    }

    /* A plain URI: a path relative to the document, which the caller resolves. */
    out.push({ name: image.uri === undefined ? name : decodeURIComponent(image.uri) });
  }
  return out;
}

/**
 * The reflectance of a dielectric at normal incidence: 4%. Both material models are built on it.
 */
const DIELECTRIC_SPECULAR = 0.04;

/** Guards the two divisions in the base-colour derivation; Khronos' own conversion uses this value. */
const CONVERSION_EPSILON = 1e-6;

/**
 * Rec. 601 perceived brightness, which is the measure Khronos' conversion is written in.
 *
 * Not Rec. 709 luminance, which is what the renderer measures brightness with elsewhere. The
 * difference is small and the reason to keep this one is that the quadratic below was derived
 * against it: substituting a different weighting changes which surfaces solve to metal.
 */
function perceivedBrightness(c: readonly number[]): number {
  const r = c[0] ?? 0;
  const g = c[1] ?? 0;
  const b = c[2] ?? 0;
  return Math.sqrt(0.299 * r * r + 0.587 * g * g + 0.114 * b * b);
}

/**
 * The metalness a diffuse and a specular brightness imply, as the roots of Khronos' quadratic.
 *
 * Specular-glossiness and metallic-roughness describe the same surface with different unknowns, so
 * one is not a rename of the other: the pair has to be **solved for jointly**. A dielectric's
 * reflectance is fixed at 4% and its colour lives in the diffuse; a metal has no diffuse at all and
 * its colour lives in the specular. The quadratic is the statement that a given diffuse and
 * specular can be produced by exactly one metalness between those two ends.
 *
 * This is Appendix B of the extension, unchanged. It is stated in *brightnesses* rather than in
 * colours because there is one metalness for the surface and three channels arguing about it.
 */
function solveMetallic(
  diffuse: number,
  specular: number,
  oneMinusSpecularStrength: number,
): number {
  if (specular < DIELECTRIC_SPECULAR) return 0;
  const a = DIELECTRIC_SPECULAR;
  const b =
    (diffuse * oneMinusSpecularStrength) / (1 - DIELECTRIC_SPECULAR) +
    specular -
    2 * DIELECTRIC_SPECULAR;
  const c = DIELECTRIC_SPECULAR - specular;
  return Math.min(1, Math.max(0, (-b + Math.sqrt(Math.max(b * b - 4 * a * c, 0))) / (2 * a)));
}

/**
 * A specular-glossiness material, restated as the metallic-roughness one the rest of this file reads.
 *
 * **What this gives up.** The specular colour and the glossiness are a pair, and where they live in
 * a `specularGlossinessTexture` — RGB the colour, A the gloss — no rearrangement of numbers can
 * reach them: glTF's ORM packing wants roughness in G and metallic in B, so producing one would
 * mean decoding every image and re-encoding it with its channels moved. That is a baker's job and
 * not a reader's, and binding the map unconverted would be worse than binding nothing, because the
 * renderer would read a specular colour's green as a roughness. So the pair is left **absent** in
 * that case rather than guessed: metallic 0 and the engine's own `DEFAULT_ROUGHNESS`, which is the
 * same rule `materialOf` already applies where a map supplies values a scalar cannot express. The
 * diffuse map still binds, which is the whole of what was missing before.
 *
 * **What would make this wrong**: a reader that decoded images. It would have the texels and could
 * repack them, and then this function should produce an `ormMap` instead of declining to.
 *
 * With no `specularGlossinessTexture` the conversion is exact and is Appendix B of the extension,
 * including its base-colour derivation — which is what makes a chrome surface, whose diffuse is
 * black and whose colour is entirely in its specular, arrive as chrome rather than as a black
 * mirror.
 */
function specularGlossinessAsPbr(sg: GltfSpecularGlossiness): GltfPbrMetallicRoughness {
  const diffuse = sg.diffuseFactor ?? [1, 1, 1, 1];
  const alpha = diffuse[3] ?? 1;
  const map = sg.diffuseTexture === undefined ? {} : { baseColorTexture: sg.diffuseTexture };

  if (sg.specularGlossinessTexture !== undefined) {
    return {
      ...map,
      baseColorFactor: [diffuse[0] ?? 1, diffuse[1] ?? 1, diffuse[2] ?? 1, alpha],
      metallicFactor: 0,
      roughnessFactor: DEFAULT_ROUGHNESS,
    };
  }

  const specular = sg.specularFactor ?? [1, 1, 1];
  const oneMinusSpecularStrength =
    1 - Math.max(specular[0] ?? 1, specular[1] ?? 1, specular[2] ?? 1);
  const metallic = solveMetallic(
    perceivedBrightness(diffuse),
    perceivedBrightness(specular),
    oneMinusSpecularStrength,
  );
  /* Two readings of the same colour — the one a dielectric implies and the one a metal implies —
     blended by `metallic²`, which is Appendix B's own weighting. The epsilons stop a division by
     zero at either end; at both ends the term they guard is multiplied out by the blend. */
  const fromDielectric =
    oneMinusSpecularStrength /
    (1 - DIELECTRIC_SPECULAR) /
    Math.max(1 - metallic, CONVERSION_EPSILON);
  const fromMetal = 1 / Math.max(metallic, CONVERSION_EPSILON);
  const blend = metallic * metallic;
  const colour: number[] = [];
  for (let i = 0; i < 3; i++) {
    const dielectric = (diffuse[i] ?? 1) * fromDielectric;
    const metal = ((specular[i] ?? 1) - DIELECTRIC_SPECULAR * (1 - metallic)) * fromMetal;
    colour.push(Math.min(1, Math.max(0, dielectric + (metal - dielectric) * blend)));
  }

  return {
    ...map,
    baseColorFactor: [colour[0] as number, colour[1] as number, colour[2] as number, alpha],
    metallicFactor: metallic,
    /* Glossiness is roughness counted from the other end, and that half of the pair is exact. */
    roughnessFactor: Math.min(1, Math.max(0, 1 - (sg.glossinessFactor ?? 1))),
  };
}

/**
 * The metallic-roughness block this reader reads, whichever of the two models the file states.
 *
 * **The core object wins where a file carries both.** The extension's own text says the opposite —
 * a renderer that supports it should prefer it — and that rule is written for a renderer that
 * supports it *completely*. This one cannot repack a `specularGlossinessTexture`, while an exporter
 * that wrote both blocks did the conversion with the texels in hand and put a real
 * `metallicRoughnessTexture` in the core one. Preferring the extension there would throw away a
 * better answer than this function can compute.
 *
 * **What would make this wrong**: an exporter that writes a token `pbrMetallicRoughness` — factors
 * and no maps — purely so a non-supporting reader gets something. Such a file would take the token
 * block and lose its diffuse map, and the fix is to prefer whichever block names more textures.
 * Nothing in the corpus this was built against writes one, so the simpler rule stands until one
 * appears.
 */
function pbrOf(material: GltfMaterial | undefined): GltfPbrMetallicRoughness | undefined {
  if (material === undefined) return undefined;
  if (material.pbrMetallicRoughness !== undefined) return material.pbrMetallicRoughness;
  const sg = material.extensions?.KHR_materials_pbrSpecularGlossiness;
  return sg === undefined ? undefined : specularGlossinessAsPbr(sg);
}

/**
 * A primitive's material, in the terms `.drft` stores.
 *
 * `alphaMode` decides whether the alpha channel means anything at all, and it has **three**
 * settings rather than two. `OPAQUE`, which is the default the specification states, means a base
 * colour's fourth component is to be *ignored* rather than honoured — so reading it
 * unconditionally would make every material that happens to carry a non-one alpha in an opaque
 * file turn see-through. `BLEND` is the one that becomes an opacity.
 *
 * **`MASK` is neither, and was dropped for as long as this reader has existed.** It means the
 * alpha is a *test*: a fragment below `alphaCutoff` is discarded and everything above it is fully
 * opaque. Read as an opacity it would be wrong in both directions, and ignored — which is what
 * happened — a masked surface arrives as the solid rectangle its geometry is, with the shape that
 * was supposed to be cut out of it painted over. `cutout` is where it goes, and the 0.5 default is
 * the specification's own.
 */
function materialOf(material: GltfMaterial | undefined): DrftMaterial {
  const pbr = pbrOf(material);
  const base = pbr?.baseColorFactor ?? [1, 1, 1, 1];
  const emissiveFactor = material?.emissiveFactor ?? [0, 0, 0];
  const emissive = Math.min(
    1,
    Math.max(emissiveFactor[0] ?? 0, emissiveFactor[1] ?? 0, emissiveFactor[2] ?? 0),
  );
  const blends = material?.alphaMode === 'BLEND';
  const masked = material?.alphaMode === 'MASK';

  /*
   * **A factor that multiplies a texture is not a value, and now it does not have to be thrown
   * away.**
   *
   * glTF's `metallicFactor` and `roughnessFactor` default to 1, and where a
   * `metallicRoughnessTexture` is present they *scale* it per texel rather than standing in for
   * it. This reader had no metallic term and did not sample that map, so taking the scalars at
   * face value asserted "maximally metallic, maximally rough" over every surface that meant
   * "whatever the map says".
   *
   * It was not a subtle error. A test character whose base colour averages RGB 26, 27, 27 —
   * nearly black — arrived blown to white, because the albedo contributed almost nothing and a
   * specular of 1 contributed everything. So the map's scalars were treated as unknown and the
   * engine's defaults used instead, which was the only safe reading available.
   *
   * There is somewhere to put them now. The map carries the per-texel values and the factors
   * become `roughnessScale` and `metallicScale`, which is what glTF says they are. The scalar
   * `specular`, `roughness` and `reflectivity` readings stay for the untextured case and keep the
   * engine's defaults where a map supplies them, because a vertex attribute cannot express a
   * value that varies per texel and a wrong constant is worse than a neutral one.
   */
  const ormMap = pbr?.metallicRoughnessTexture?.index ?? -1;
  const modulated = ormMap >= 0;
  const metallic = modulated ? 0 : (pbr?.metallicFactor ?? 1);
  const roughness = modulated ? DEFAULT_ROUGHNESS : (pbr?.roughnessFactor ?? 1);
  /*
   * **The same trap reached by the other door: a metal whose colour is an image.** `specular` is
   * this engine's dielectric highlight and it is white, which is a metal's highlight only where the
   * metal is white. Where the base colour is a texture that colour is per texel, the lane cannot
   * say it, and the factor alone blew a dirt decal to white: its file names no metallic and no
   * roughness, so the specification reads a rough metal of dark grime, and every wall it covered
   * drew white under a low sun with the grime dark between. So the lane keeps the dielectric's
   * zero there. What it gives up is the sun's glint on a textured metal with no map, which then
   * shades as the grime or the paint its image says; what would change it is a metallic lane.
   */
  const highlight = pbr?.baseColorTexture === undefined ? metallic : 0;

  /*
   * **glTF leaves `metallicRoughnessTexture`'s R channel undefined.** The specification assigns G
   * to roughness and B to metallic and says nothing at all about R, so occlusion lives there only
   * when `occlusionTexture` names the *same image* — which is exactly what the ORM convention is.
   * Anywhere else, reading R is reading whatever the exporter happened to leave, and the symptom
   * is a model arriving blotchy with nothing in the file to point at.
   *
   * A separate occlusion image is dropped rather than loaded into a second unit. One map, one
   * unit, and `textureUnitBudget.test.ts` says the next unit belongs to emissive.
   */
  const glass = glassOf(material, modulated ? undefined : roughness);

  const occlusion = material?.occlusionTexture;
  const occlusionStrength =
    modulated && occlusion !== undefined && occlusion.index === ormMap
      ? (occlusion.strength ?? 1)
      : 0;

  return {
    name: material?.name ?? '',
    color: [base[0] ?? 1, base[1] ?? 1, base[2] ?? 1],
    specular: highlight,
    roughness,
    emissive,
    emissiveColor:
      emissive > 0
        ? [emissiveFactor[0] ?? 0, emissiveFactor[1] ?? 0, emissiveFactor[2] ?? 0]
        : [-1, -1, -1],
    opacity: blends ? Math.min(1, Math.max(0, base[3] ?? 1)) : 1,
    /*
     * glTF's `BLEND` says alpha is the factor *times the texture*. With a factor of 1 `opacity` alone
     * cannot say the material blends, and a leaf whose shape is all in its texture's alpha drew as a
     * solid card. So it is said.
     */
    blend: blends || glass.transmission > 0,
    /* Seen from both faces: a curtain, a leaf card. The specification's default is one face. */
    doubleSided: material?.doubleSided === true,
    /* Only in MASK mode: the specification says `alphaCutoff` has no meaning in the other two. */
    cutout: masked ? Math.min(1, Math.max(0, material?.alphaCutoff ?? 0.5)) : 0,
    /* Metalness is glTF's statement about reflection: a metal mirrors its surroundings and
       a dielectric mostly does not. It also feeds `specular`, which is not double counting,
       because the two describe different halves of the same fact.

       **An absent factor is 1 here as it is everywhere else in glTF**, with the decal guard
       `highlight` applies above: an image-coloured surface naming no metallic stays a dielectric.
       It read 0 for every surface until a Blender export showed it, because Blender writes no
       `metallicFactor` for a metal — 1 is the default — so every untextured metal it exported
       arrived taking a highlight and mirroring nothing. */
    reflectivity: Math.min(
      1,
      Math.max(
        0,
        modulated ? 0 : pbr?.baseColorTexture === undefined ? metallic : (pbr?.metallicFactor ?? 0),
      ),
    ),
    normalMap: material?.normalTexture?.index ?? -1,
    ormMap,
    emissiveMap: material?.emissiveTexture?.index ?? -1,
    roughnessScale: modulated ? (pbr?.roughnessFactor ?? 1) : 1,
    metallicScale: modulated ? (pbr?.metallicFactor ?? 1) : 1,
    occlusionStrength,
    albedo: pbr?.baseColorTexture?.index ?? -1,
    transmission: glass.transmission,
    frost: glass.frost,
    tint: glass.tint,
    ...finishOf(material),
  };
}

const unit = (value: number | undefined, fallback: number): number =>
  Math.min(1, Math.max(0, value ?? fallback));

/**
 * What a material's extensions say about letting light through, as this engine's glass.
 *
 * **Rough glass is frosted glass.** `KHR_materials_transmission` says its roughness blurs what is
 * seen through the surface, and that blur is exactly what `frost` is, so a transmissive material's
 * roughness raises its frost and a diffusely transmitting share raises it too — whichever says
 * more. Only transmission makes a material glass: a surface stating diffuse transmission alone is a
 * leaf or a sheet of paper, which this engine's glass would draw see-through and let every shadow
 * pass, so it stays the opaque surface it was. What that gives up is a paper shade stated by that
 * extension alone, which arrives opaque; a per-material override is the door for it.
 *
 * `roughness` is `undefined` where a map carries the roughness per texel: the factor then only
 * scales the map, so it says nothing about how rough the glass is, and frost comes from the
 * diffuse share alone rather than from a number the file did not state.
 */
function glassOf(
  material: GltfMaterial | undefined,
  roughness: number | undefined,
): { transmission: number; frost: number; tint: [number, number, number] } {
  const ext = material?.extensions;
  const transmission = unit(ext?.KHR_materials_transmission?.transmissionFactor, 0);
  if (transmission <= 0) return { transmission: 0, frost: 0, tint: [1, 1, 1] };
  const diffuse = ext?.KHR_materials_diffuse_transmission;
  const frost = Math.max(unit(diffuse?.diffuseTransmissionFactor, 0), unit(roughness, 0));
  const colour =
    diffuse?.diffuseTransmissionColorFactor ?? ext?.KHR_materials_volume?.attenuationColor;
  const tint: [number, number, number] = [
    unit(colour?.[0], 1),
    unit(colour?.[1], 1),
    unit(colour?.[2], 1),
  ];
  return { transmission, frost, tint };
}

/**
 * A material's clear coat and sheen, `KHR_materials_clearcoat` and `KHR_materials_sheen`, or nothing.
 *
 * **An image is taken whole or by the channels the file gave a meaning.** A coat's amount is red of one
 * image and its roughness green of another that is nearly always the same one; where they are two, the
 * amount's is read and the roughness stands as its factor. A sheen's colour and its roughness are the same
 * story, red to blue and alpha: an image named for its colour alone is read whole, since one with no alpha
 * reads as 1, and one named for its roughness alone is left.
 *
 * A coat with the surface's own normal map follows it, and any other lies smooth: a third normal map has
 * no slot of its own here. What that gives up is a coat rippled over a smooth base.
 */
function finishOf(material: GltfMaterial | undefined): { finish: DrftFinish } | object {
  const coated = material?.extensions?.KHR_materials_clearcoat;
  const sheened = material?.extensions?.KHR_materials_sheen;
  const coat = unit(coated?.clearcoatFactor, 0);
  const colour = sheened?.sheenColorFactor;
  const sheen: [number, number, number] = [
    unit(colour?.[0], 0),
    unit(colour?.[1], 0),
    unit(colour?.[2], 0),
  ];
  if (coat === 0 && Math.max(...sheen) === 0) return {};
  const amount = coated?.clearcoatTexture?.index ?? -1;
  const roughness = coated?.clearcoatRoughnessTexture?.index ?? -1;
  const normal = coated?.clearcoatNormalTexture?.index ?? -1;
  return {
    finish: {
      coat,
      coatRoughness: unit(coated?.clearcoatRoughnessFactor, 0),
      coatFollows: normal >= 0 && normal === material?.normalTexture?.index,
      coatMap: amount >= 0 ? amount : roughness,
      coatMapReads: amount === roughness ? 'both' : amount < 0 ? 'roughness' : 'coat',
      sheen,
      sheenRoughness: unit(sheened?.sheenRoughnessFactor, 0),
      sheenMap: sheened?.sheenColorTexture?.index ?? -1,
    },
  };
}

/** What a caller can tell the reader about what it is going to do with the result. */
export interface GltfReadOptions {
  /**
   * Derive a tangent frame where a material declares a normal map and the file supplies none.
   *
   * **On by default, and the baker turns it off.** The derivation accumulates per index, so run
   * on a mesh stored as one vertex per triangle corner it gives every corner its own frame and
   * leaves a following weld nothing to merge — measured at 9,600 corners welding to 9,482 rather
   * than 1,681. A caller that welds should decline here and call `deriveTangentsFor` afterwards,
   * which is both a smaller mesh and a better frame, since that is the sharing the derivation
   * exists to average over.
   *
   * A caller that does *not* weld — anything reading a model straight into a renderer — wants the
   * default, or a normal-mapped model draws with no frame to sample the map along.
   *
   * A frame the file supplies is kept either way. This gates inventing one, never believing one.
   */
  readonly deriveTangents?: boolean;
  /** Which set of coordinates is where on a page of baked light a vertex is: see `ModelSource.lightmapUv`. */
  readonly lightmapUv?: number | string;
}

/** The set a lightmap extension on a material names: `MOZ_lightmap` has a picture of its own and says which set it lies by. */
function lightSetOf(material: GltfMaterial | undefined): number | undefined {
  const said = (
    material?.extensions as Record<string, { texCoord?: unknown } | undefined> | undefined
  )?.['MOZ_lightmap'];
  if (said === undefined) return undefined;
  return typeof said.texCoord === 'number' ? said.texCoord : 1;
}

/** The required extensions this reader implements, or follows far enough to fail loudly. */
const KNOWN_REQUIRED = new Set([
  'KHR_materials_pbrSpecularGlossiness',
  'EXT_texture_webp',
  'EXT_texture_avif',
  'KHR_lights_punctual',
  'KHR_materials_clearcoat',
  'KHR_materials_sheen',
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
  'KHR_meshopt_compression',
  'KHR_mesh_quantization',
  'KHR_texture_transform',
  'KHR_texture_basisu',
]);

/**
 * Turn a document into meshes in world space, one per primitive.
 *
 * One `MeshData` per primitive rather than per glTF mesh, because a primitive is the unit
 * that carries a single material — and a `MeshData` has one material's worth of vertex
 * attributes. Merging them would mean losing the distinction the file was drawing.
 */
export function gltfToMeshes(
  source: GltfDocument,
  packed: readonly Uint8Array[],
  options?: GltfReadOptions,
): {
  meshes: MeshData[];
  warnings: string[];
  materials: DrftMaterial[];
  textures: AssetReference[];
  nodes: DrftNode[];
  lights: DrftLight[];
  /** What a `.drft` export carried for the asset as a whole; absent for any other document. */
  carried?: DrftCarried;
} {
  const { doc, buffers } = unpackGltf(source, packed);
  const version = doc.asset?.version ?? '';
  if (!version.startsWith('2')) {
    throw new DrftError(`gltf: asset version "${version}", and this reader implements 2.0`);
  }

  const meshes: MeshData[] = [];
  const materials: DrftMaterial[] = [];
  /* One per labelled material, by the ordinal `materials` is about to give it. */
  const substances: { material: number; substance: string }[] = [];
  const warnings: string[] = [];
  /*
   * A required extension is the file saying it cannot be read correctly without it. One this
   * reader does not know is said by name, rather than drawing whatever falls out.
   */
  for (const name of doc.extensionsRequired ?? []) {
    if (!KNOWN_REQUIRED.has(name)) {
      warnings.push(`the file requires ${name}, which this reader does not implement`);
    }
  }
  const textures = readImages(doc, buffers, warnings);
  /*
   * Said once per material rather than once per primitive that uses it.
   *
   * A specular-glossiness file imports now, and half of what it states still cannot be carried:
   * `specularGlossinessAsPbr` says why, and this is where a person doing a bake finds out. On a car
   * whose 144 primitives share four materials the per-primitive spelling would be 144 lines of the
   * same sentence, which is how a real warning stops being read.
   */
  for (let i = 0; i < (doc.materials ?? []).length; i++) {
    const material = doc.materials?.[i];
    if (material === undefined || material.pbrMetallicRoughness !== undefined) continue;
    const sg = material.extensions?.KHR_materials_pbrSpecularGlossiness;
    if (sg?.specularGlossinessTexture === undefined) continue;
    warnings.push(
      `material ${i}${material.name === undefined ? '' : ` "${material.name}"`}: its specular and ` +
        'glossiness are in a map whose channels no rearrangement fits into an ORM one, so it draws ' +
        'as a dielectric at the default roughness. Its diffuse map is bound.',
    );
  }
  /*
   * Read once for the whole document, because a skin's sort is what every joint index in it has to
   * agree with — a primitive resolving its own would be a second sort and the two would drift.
   */
  const { skins } = readGltfSkins(doc, buffers);

  const sceneIndex = doc.scene ?? 0;
  const roots = doc.scenes?.[sceneIndex]?.nodes ?? doc.nodes?.map((_, at) => at) ?? [];
  const seen = new Set<number>();
  /*
   * The graph, reported beside the flattened geometry and never instead of it.
   *
   * **Flattening is unchanged and that is the point.** `MESH` stays world-space under §4.4 rule 4,
   * so every file this reader has ever produced still means exactly what it meant; this is an
   * additional, optional statement about how the parts relate. A consumer that wants parts it can
   * move calls `localiseNodes`, and one that does not is untouched.
   *
   * The walk already computes a world matrix per node, so this is bookkeeping and not a second
   * traversal.
   */
  const nodes: DrftNode[] = [];
  /* The lights, placed by the same world matrix the walk computes for the geometry. */
  const lights: DrftLight[] = [];
  const punctual = doc.extensions?.KHR_lights_punctual?.lights ?? [];
  /*
   * What a `.drft` export recorded, beside what was read and in the same order: each mesh's ordinal,
   * each node's position in `NODE` and the mesh it names, and each light's position in `LITE`.
   * `restoreRecorded` acts on them.
   */
  const ordinals: (number | undefined)[] = [];
  const positions: (number | undefined)[] = [];
  const links: number[] = [];
  const lightOrdinals: (number | undefined)[] = [];

  const walk = (nodeIndex: number, parent: readonly number[], parentNode: number): void => {
    if (seen.has(nodeIndex)) {
      // A cycle would otherwise recurse until the stack gave out, with no useful message.
      throw new DrftError(`gltf: node ${nodeIndex} is reachable twice — the graph has a cycle`);
    }
    seen.add(nodeIndex);

    const node = doc.nodes?.[nodeIndex];
    if (node === undefined)
      throw new DrftError(`gltf: a scene names node ${nodeIndex}, which is absent`);
    const world = multiply(parent, localMatrix(node));
    /*
     * A node a `.drft` export made up to hang a mesh, a joint or a lamp on is no node of the asset,
     * so it is walked for what it carries and left out of the hierarchy, its children hanging from
     * the entry above it. Every other document has no record and walks exactly as before.
     */
    const record = nodeRecord(node.extras, nodeIndex);
    const invented = record?.invented !== undefined;
    const hung = node.extensions?.KHR_lights_punctual?.light;
    if (hung !== undefined) {
      const light = punctual[hung];
      if (light === undefined) {
        warnings.push(`node ${nodeIndex} names light ${hung}, and the file has ${punctual.length}`);
      } else {
        const placed = placeLight(light, world, node.name ?? light.name ?? '');
        if (placed === null)
          warnings.push(`light ${hung}: a type "${light.type}" is not a punctual light`);
        else {
          lights.push(restoreLight(placed, record?.light));
          lightOrdinals.push(record?.light?.ordinal);
        }
      }
    }

    const entry = invented ? parentNode : nodes.length;
    if (!invented) {
      /* A copy somebody made of it has its record as well, and is not the one a game goes by. */
      const isFirst = record?.entry === undefined || !positions.includes(record.entry);
      const was = isFirst ? record?.name : undefined;
      positions.push(record?.entry);
      links.push(record?.mesh ?? -1);
      const props = authoredProps(node.extras);
      nodes.push({
        parent: parentNode,
        translation: [
          node.translation?.[0] ?? 0,
          node.translation?.[1] ?? 0,
          node.translation?.[2] ?? 0,
        ],
        rotation: [
          node.rotation?.[0] ?? 0,
          node.rotation?.[1] ?? 0,
          node.rotation?.[2] ?? 0,
          node.rotation?.[3] ?? 1,
        ],
        scale: [node.scale?.[0] ?? 1, node.scale?.[1] ?? 1, node.scale?.[2] ?? 1],
        mesh: -1,
        name:
          was !== undefined && isNumbered(node.name, was)
            ? was
            : (node.name ?? `node ${nodeIndex}`),
        ...(props === undefined ? {} : { props }),
      });
    }

    if (node.mesh !== undefined) {
      const mesh = doc.meshes?.[node.mesh];
      if (mesh === undefined) throw new DrftError(`gltf: node ${nodeIndex} names an absent mesh`);
      /*
       * **Flattening stays the default and a skin is the one exception.** `gltf.ts`'s header says
       * the graph does not survive into the engine, which is right for static geometry and
       * destroys exactly what a skin points at. A document with no `skins` takes the identical
       * path it took before this existed, so no existing import changes by a byte.
       */
      const skin = node.skin !== undefined ? skins[node.skin] : undefined;
      const placement = skin === undefined ? world : IDENTITY;
      const record = meshRecord(mesh.extras, node.mesh);
      const firstOfMesh = meshes.length;
      for (const primitive of mesh.primitives) {
        const built = buildPrimitive(
          doc,
          buffers,
          primitive,
          placement,
          mesh.name ?? `mesh ${node.mesh}`,
          warnings,
          skin,
          options?.deriveTangents ?? true,
          record,
          options?.lightmapUv,
        );
        if (built !== null) {
          if (skin !== undefined && (saidRigid(node.extras) || saidRigid(mesh.extras)))
            refuseMixed(
              built.mesh,
              skin.joints.map((joint) => joint.name),
              `gltf: "${node.name ?? mesh.name ?? `node ${nodeIndex}`}"`,
            );
          if (built.substance !== undefined) {
            substances.push({ material: materials.length, substance: built.substance });
          }
          const at = meshes.length;
          meshes.push(built.mesh);
          materials.push(built.material);
          ordinals.push(record?.ordinal);
          /*
           * Name the mesh on the graph, but **only where the geometry is actually this node's**.
           * A skinned primitive was placed at `IDENTITY` above and its vertices live in the skin's
           * space, so claiming it here would invite `localiseNodes` to transform it a second time.
           *
           * A glTF node may hold several primitives while `DrftNode.mesh` names one, so extras
           * become identity children: inventing a node is better than leaving a mesh that nothing
           * in the graph points at, which is a part a game cannot find by name.
           */
          if (skin === undefined && !invented) {
            if ((nodes[entry] as DrftNode).mesh < 0) {
              nodes[entry] = { ...(nodes[entry] as DrftNode), mesh: at };
            } else {
              positions.push(undefined);
              links.push(-1);
              nodes.push({
                parent: entry,
                translation: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
                mesh: at,
                name: `${(nodes[entry] as DrftNode).name}#${at}`,
              });
            }
          }
        }
      }
      saidOfTargets(meshes.slice(firstOfMesh), mesh.extras, {
        place: (point) => transformPoint(placement, point),
        label: mesh.name ?? `mesh ${node.mesh}`,
        warnings,
        /* One this engine wrote says all it had, and gets nothing put to it. */
        works: record === undefined,
      }).forEach((made, i) => (meshes[firstOfMesh + i] = made));
    }
    for (const child of node.children ?? []) walk(child, world, entry);
    seen.delete(nodeIndex);
  };

  for (const root of roots) walk(root, identity(), -1);
  if (meshes.length === 0) throw new DrftError('gltf: the scene contains no triangle geometry');
  /* What a `.drft` export recorded, put back: a document with no records is left as it was walked. */
  const recorded = { ordinals, positions, links, lights, lightOrdinals };
  restoreRecorded({ meshes, materials, substances, nodes, ...recorded }, warnings);
  const carried = readCarried(doc, buffers, warnings, (index) => unplacedMesh(doc, buffers, index));
  return {
    meshes,
    warnings,
    materials,
    textures,
    nodes,
    lights,
    ...(substances.length === 0 ? {} : { substances }),
    ...(carried === undefined ? {} : { carried }),
  };
}

/**
 * A glTF mesh no node names, read at the identity as any mesh is, or null where it is not one
 * primitive. What a `.drft` export writes its coarse outline as; anything said reading it is about a
 * preview and stays out of the warnings, since the scene record's digest decides whether it stands.
 */
function unplacedMesh(
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  index: number,
): MeshData | null {
  const mesh = doc.meshes?.[index];
  const primitive = mesh?.primitives[0];
  if (mesh === undefined || primitive === undefined || mesh.primitives.length !== 1) return null;
  const record = meshRecord(mesh.extras, index);
  const label = mesh.name ?? `mesh ${index}`;
  return (
    buildPrimitive(doc, buffers, primitive, IDENTITY, label, [], undefined, false, record)?.mesh ??
    null
  );
}

/**
 * One punctual light where its node puts it: the node's origin, and its local −z for the way it
 * points, both through the world matrix. The extension's defaults stand where the file is silent.
 */
function placeLight(
  light: GltfPunctualLight,
  world: readonly number[],
  name: string,
): DrftLight | null {
  const kind = light.type;
  if (kind !== 'point' && kind !== 'spot' && kind !== 'directional') return null;
  const dx = -(world[8] ?? 0);
  const dy = -(world[9] ?? 0);
  const dz = -(world[10] ?? 1);
  const length = Math.hypot(dx, dy, dz) || 1;
  return {
    kind,
    name,
    position: [world[12] ?? 0, world[13] ?? 0, world[14] ?? 0],
    direction: [dx / length, dy / length, dz / length],
    color: [light.color?.[0] ?? 1, light.color?.[1] ?? 1, light.color?.[2] ?? 1],
    intensity: light.intensity ?? 1,
    range: light.range ?? 0,
    innerConeRad: light.spot?.innerConeAngle ?? 0,
    outerConeRad: light.spot?.outerConeAngle ?? Math.PI / 4,
  };
}

function buildPrimitive(
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  primitive: GltfPrimitive,
  world: readonly number[],
  label: string,
  warnings: string[],
  /** The skin this primitive is deformed by, or undefined for static geometry. */
  skin?: GltfSkin,
  /** See `GltfReadOptions.deriveTangents`. A caller that welds afterwards passes false. */
  deriveTangents = true,
  /** The record a `.drft` export left on this primitive's mesh, or undefined for any other file. */
  carried?: MeshRecord,
  /** The set that is asked for as the place on a page of baked light. */
  lightmapUv?: number | string,
): { mesh: MeshData; material: DrftMaterial; substance?: string } | null {
  const mode = primitive.mode ?? MODE_TRIANGLES;
  if (mode !== MODE_TRIANGLES) {
    /*
     * Skipped with a warning rather than refused. Points and lines are legitimate glTF
     * and legitimately not geometry this engine draws, so a model carrying a debug line
     * set should still import — but silently dropping part of a file is how somebody ends
     * up wondering where their model went.
     */
    warnings.push(`${label}: skipped a primitive with mode ${mode}; only triangles are drawn`);
    return null;
  }

  const positionIndex = primitive.attributes['POSITION'];
  if (positionIndex === undefined)
    throw new DrftError(`gltf: ${label} has a primitive with no POSITION`);
  const positions = accessorFloats(doc, buffers, positionIndex, `${label} POSITION`);
  const vertices = positions.length / 3;

  const normalIndex = primitive.attributes['NORMAL'];
  const normals =
    normalIndex === undefined
      ? new Float32Array(vertices * 3)
      : accessorFloats(doc, buffers, normalIndex, `${label} NORMAL`);
  if (normalIndex === undefined) warnings.push(`${label}: no NORMAL, so it will shade flat`);

  /*
   * Transform into world space, positions by the matrix and normals by its inverse transpose.
   *
   * **Not for a mesh this engine exported that still stands at the identity**, which is already in
   * the asset's space: the identity moves no position, but renormalising a float32 normal moves one
   * in its last place about as often as not, and the round trip promises the bits back.
   */
  const nm = normalMatrix(world);
  const verbatim = carried !== undefined && isIdentity(world);
  /* As they were, for a target that says how far it turns them. */
  const asRead = primitive.targets === undefined ? undefined : normals.slice();
  if (!verbatim) {
    placePoints(positions, world);
    placeDirections(normals, 3, nm);
  }

  /* Material, folded into vertex attributes, because that is where this engine keeps it. */
  const material =
    primitive.material === undefined ? undefined : doc.materials?.[primitive.material];
  const emissiveFactor = material?.emissiveFactor ?? [0, 0, 0];
  const emissiveStrength = Math.max(
    emissiveFactor[0] ?? 0,
    emissiveFactor[1] ?? 0,
    emissiveFactor[2] ?? 0,
  );
  /*
   * Derived once, from the same place the MATL record comes from.
   *
   * These were computed here a second time and drifted the moment the material rules got
   * more careful: MATL said specular 0 while every vertex said 1, and the shader reads the
   * vertices, so the fix looked applied and changed nothing on screen.
   *
   * **The base colour is read off `surface` for the same reason**, rather than off the document a
   * second time. Which of the two material models a file states is now a decision `pbrOf` makes,
   * and a specular-glossiness document reading its own `pbrMetallicRoughness.baseColorFactor` here
   * would find nothing and paint every vertex white while MATL said otherwise.
   */
  const surface = materialOf(material);
  const base = surface.color;
  /*
   * Metalness becomes highlight strength. They are not the same quantity — this renderer
   * has no metallic term — but a metal is the thing in a glTF scene that takes a sharp
   * highlight, and mapping it to `specular` is what makes an imported gold prop read as
   * gold rather than as beige plastic. It is an approximation, and stated as one.
   */

  const colorIndex = primitive.attributes['COLOR_0'];
  const colors = new Float32Array(vertices * 3);
  if (colorIndex === undefined) {
    for (let i = 0; i < vertices; i++) {
      colors[i * 3] = base[0] ?? 1;
      colors[i * 3 + 1] = base[1] ?? 1;
      colors[i * 3 + 2] = base[2] ?? 1;
    }
  } else {
    const vertexColors = accessorFloats(doc, buffers, colorIndex, `${label} COLOR_0`);
    const stride = vertexColors.length / vertices >= 4 ? 4 : 3;
    for (let i = 0; i < vertices; i++) {
      colors[i * 3] = (vertexColors[i * stride] ?? 1) * (base[0] ?? 1);
      colors[i * 3 + 1] = (vertexColors[i * stride + 1] ?? 1) * (base[1] ?? 1);
      colors[i * 3 + 2] = (vertexColors[i * stride + 2] ?? 1) * (base[2] ?? 1);
    }
  }

  const emissive = new Float32Array(vertices).fill(emissiveStrength);
  const roughness = new Float32Array(vertices).fill(surface.roughness);
  const specular = new Float32Array(vertices).fill(surface.specular);
  const emissiveColor = new Float32Array(vertices * 3);
  for (let i = 0; i < vertices; i++) {
    /* A negative component means "inherit the albedo", which is the engine's own default. */
    const named = emissiveStrength > 0;
    emissiveColor[i * 3] = named ? (emissiveFactor[0] ?? 0) : -1;
    emissiveColor[i * 3 + 1] = named ? (emissiveFactor[1] ?? 0) : -1;
    emissiveColor[i * 3 + 2] = named ? (emissiveFactor[2] ?? 0) : -1;
  }

  const { placement, shared } = sharedPlacement(doc.materials?.[primitive.material ?? -1]);
  if (!shared) {
    warnings.push(
      `${label}: its material's images are placed apart, by coordinates or a transform of their own, ` +
        "and all of them are read by the colour's",
    );
  }
  /* A set the mesh does not have is the first one's, which is what a file meant by a slip of the pen. */
  const uvName =
    primitive.attributes[`TEXCOORD_${placement.set}`] === undefined
      ? 'TEXCOORD_0'
      : `TEXCOORD_${placement.set}`;
  /*
   * Where on a page of baked light a vertex is: the set that was asked for, or that the file's own record or a lightmap
   * extension on its material names. **Never guessed**: a second set is as often for occlusion or a decal.
   */
  const told = lightSetOf(doc.materials?.[primitive.material ?? -1]);
  const lightSet = carried?.light ?? lightmapUv ?? told;
  const lightName =
    lightSet === undefined
      ? undefined
      : typeof lightSet === 'number'
        ? `TEXCOORD_${lightSet}`
        : lightSet;
  const lightIndex = lightName === undefined ? undefined : primitive.attributes[lightName];
  const lightmapUvs =
    lightIndex === undefined
      ? undefined
      : accessorFloats(doc, buffers, lightIndex, `${label} ${lightName}`);
  for (const name of Object.keys(primitive.attributes)) {
    if (!name.startsWith('TEXCOORD_') || name === uvName || name === lightName) continue;
    const said = `${label}: ${name} is not carried. Where it is for baked light, take it with lightmapUv: ${name.slice(9)}`;
    if (!warnings.includes(said)) warnings.push(said);
  }
  const uvIndex =
    uvName === lightName && carried?.light !== undefined ? undefined : primitive.attributes[uvName];
  const uvs =
    uvIndex === undefined ? undefined : accessorFloats(doc, buffers, uvIndex, `${label} ${uvName}`);
  if (uvs !== undefined) place(uvs, placement);

  /*
   * A tangent frame, read where the source has one and derived where it does not.
   *
   * **Read rather than always derived, and the difference is not academic.** A tangent baked by
   * the tool that authored a normal map agrees with that map exactly; one derived here agrees
   * only where the derivation matches the tool's, and the two differ at UV seams and mirrored
   * shells. glTF says to use the supplied frame where it exists, and this does.
   *
   * Only where there are texture coordinates at all: with no UVs there is no direction along a
   * texture to point at, and a derived frame would be an arbitrary one dressed as a measurement.
   * And only where a material declares a normal map, which is the other half of the same
   * sentence and is argued where the derivation happens, below.
   */
  const tangentIndex = primitive.attributes['TANGENT'];
  let tangents: Float32Array | undefined;
  if (tangentIndex !== undefined) {
    tangents = accessorFloats(doc, buffers, tangentIndex, `${label} TANGENT`);
  }
  if (tangents !== undefined && !verbatim) {
    /*
     * Rotated into world space by the same normal matrix the normals took. `w` is a handedness
     * rather than a direction, so it stays as it is unless the matrix mirrors, and then it turns:
     * see `mirrored.ts`.
     */
    placeDirections(tangents, 4, nm);
    if (mirrors(world)) turnHands(tangents);
  }

  /* Indices, widened to u32, or generated for a non-indexed primitive. */
  let indices: Uint32Array;
  if (primitive.indices === undefined) {
    indices = new Uint32Array(vertices);
    for (let i = 0; i < vertices; i++) indices[i] = i;
  } else {
    const raw = accessorFloats(doc, buffers, primitive.indices, `${label} indices`);
    indices = new Uint32Array(raw.length);
    for (let i = 0; i < raw.length; i++) indices[i] = raw[i] as number;
  }
  if (mirrors(world)) turnTrianglesRound(indices);

  /*
   * Derived only now, because it needs the indices and they are widened above — and only for a
   * material that declares a normal map.
   *
   * **A tangent frame exists to sample a normal map, and there is exactly one place in this
   * engine that reads one**: `tangentFrame` in the flat shader's `main`, inside
   * `if (uNormalStrength > 0.0)`. So a frame derived for a material with no map is four floats a
   * vertex that no draw can ever fetch. Measured on a 253-mesh CAD export whose eight materials
   * declare no `normalTexture` at all: **8.3 MB of a 51.5 MB model**, and a shard on the wire
   * with it. It is not a frame cost — the buffer uploads once and the vertex stride is the same
   * either way — which is why it survived this long.
   *
   * **A supplied `TANGENT` is still read**, above, whatever the material says. That is authored
   * data and the file is entitled to be believed; this is only about not *inventing* one.
   *
   * The other half is that deriving before a weld is the wrong order: a corner soup gets one
   * triangle's frame per corner, no two corners agree, and `weldMesh` — which now keys on the
   * frame, because a mirrored shell differs in nothing else — cannot merge them. **That half is
   * closed as of 3.30.0 by `deriveTangents`**, which the baker sets false so it can derive on the
   * welded mesh instead. It stays on by default here, because a consumer reading a model straight
   * into a renderer never welds and would otherwise lose its normal mapping silently.
   *
   * **What would make this wrong** is a second consumer of the frame that does not need a map:
   * anisotropic specular, hair or cloth. There is none today; the day one lands, it wants
   * `deriveTangentsFor` after the weld and not a wider gate here.
   */
  if (deriveTangents && tangents === undefined && uvs !== undefined && surface.normalMap >= 0) {
    tangents = generateTangents(positions, normals, uvs, indices);
  }

  /*
   * The rig's two attributes, read only when a skin says there is one.
   *
   * **The indices are remapped onto the sorted joint order.** `gltfSkin.ts` sorts parents-first
   * because a palette is resolved in index order, so a mesh left naming the document's own indices
   * weights its vertices to the wrong joints — which reads as a bad rig rather than a bad
   * importer, and moves the wrong limb.
   */
  /*
   * Morph targets, interleaved by vertex so every target of one vertex is adjacent — which is the
   * layout `MeshData.morphTargets` specifies and the shader reads, because it fetches all of a
   * vertex's targets together. glTF stores them the other way round, one accessor per target, so
   * this transposes on the way in rather than making the shader stride across the whole mesh.
   *
   * **And how far each turns the normals, where every one of them says it.** Where one does not, all of
   * them are worked out from the triangles once the whole mesh is read: see `saidOfTargets`.
   *
   * Turned and scaled with the mesh, which they were not until 4.27.1: a face under a turned node with no
   * skin on it raised its brows to one side.
   */
  let morphTargets: Float32Array | undefined;
  let morphNormals: Float32Array | undefined;
  let morphTargetCount: number | undefined;
  const targets = primitive.targets ?? [];
  if (targets.length > 0) {
    const used = Math.min(targets.length, MAX_MORPH_TARGETS);
    if (targets.length > used) {
      /*
       * Taken rather than refused, and said out loud. A facial rig routinely carries dozens of
       * targets and refusing the file outright would serve nobody; taking the first few silently
       * would ship a face that cannot make most of its expressions with nothing to point at.
       */
      warnings.push(
        `${label}: ${targets.length} morph targets, and this engine carries ${MAX_MORPH_TARGETS}. ` +
          `The first ${used} are kept and the rest are dropped.`,
      );
    }
    morphTargets = new Float32Array(vertices * used * 3);
    morphTargetCount = used;
    for (let t = 0; t < used; t++) {
      const positionAt = targets[t]?.['POSITION'];
      if (positionAt === undefined) continue;
      const deltas = accessorFloats(
        doc,
        buffers,
        positionAt,
        `${label} morph target ${t} POSITION`,
      );
      interleave(deltas, morphTargets, t, used);
    }
    const kept = targets.slice(0, used);
    if (kept.every((one) => one['NORMAL'] !== undefined || one['POSITION'] === undefined)) {
      morphNormals = new Float32Array(vertices * used * 3);
      for (const [t, one] of kept.entries()) {
        if (one['NORMAL'] === undefined) continue;
        const turns = accessorFloats(
          doc,
          buffers,
          one['NORMAL'],
          `${label} morph target ${t} NORMAL`,
        );
        interleave(turns, morphNormals, t, used);
      }
    }
    if (!isIdentity(world))
      ({ morphTargets = morphTargets, morphNormals } = placedMorphs(
        {
          normals: asRead ?? normals,
          morphTargets,
          morphTargetCount,
          ...(morphNormals && { morphNormals }),
        },
        [0, 1, 2].flatMap((r) => [
          world[r] as number,
          world[r + 4] as number,
          world[r + 8] as number,
        ]),
        [0, 1, 2].flatMap((r) => [nm[r] as number, nm[r + 3] as number, nm[r + 6] as number]),
      ) as { morphTargets?: Float32Array; morphNormals?: Float32Array });
  }

  let joints: Float32Array | undefined;
  let weights: Float32Array | undefined;
  let joints2: Float32Array | undefined;
  let weights2: Float32Array | undefined;
  if (skin !== undefined) {
    /*
     * Every `JOINTS_n`/`WEIGHTS_n` pair the primitive carries, remapped onto the sorted joints. One
     * pair is what nearly every export writes and keeps the path it always had; more go through
     * `writeInfluences`, which keeps the eight heaviest, heaviest first, across the two sets a mesh
     * carries. See influences.ts.
     */
    const sets: { joints: Float32Array; weights: Float32Array }[] = [];
    for (let n = 0; ; n++) {
      const jointIndex = primitive.attributes[`JOINTS_${n}`];
      const weightIndex = primitive.attributes[`WEIGHTS_${n}`];
      if (jointIndex === undefined || weightIndex === undefined) break;
      const set = {
        joints: accessorFloats(doc, buffers, jointIndex, `${label} JOINTS_${n}`),
        weights: accessorFloats(doc, buffers, weightIndex, `${label} WEIGHTS_${n}`),
      };
      for (let i = 0; i < set.joints.length; i++) {
        const old = set.joints[i] as number;
        const moved = skin.remap[old];
        if (moved === undefined) {
          throw new DrftError(
            `gltf: ${label} weights a vertex to joint ${old}, and its skin has ${skin.remap.length}`,
          );
        }
        set.joints[i] = moved;
      }
      sets.push(set);
    }
    const only = sets.length === 1 ? sets[0] : undefined;
    if (only !== undefined) {
      joints = only.joints;
      weights = only.weights;
      normaliseWeights(weights, label, warnings);
    } else if (carried !== undefined && sets.length === 2 && inContract(sets)) {
      /* Already heaviest first and summing to one, as this engine wrote them: taken as they are,
         since normalising again rounds a sum that was one into a different float32. */
      [joints, weights, joints2, weights2] = [
        (sets[0] as { joints: Float32Array }).joints,
        (sets[0] as { weights: Float32Array }).weights,
        (sets[1] as { joints: Float32Array }).joints,
        (sets[1] as { weights: Float32Array }).weights,
      ];
    } else if (sets.length > 1) {
      const vertices = (sets[0] as { joints: Float32Array }).joints.length / 4;
      const out = {
        joints: new Float32Array(vertices * 4),
        weights: new Float32Array(vertices * 4),
        joints2: new Float32Array(vertices * 4),
        weights2: new Float32Array(vertices * 4),
      };
      let dropped = false;
      let rescaled = false;
      let second = false;
      for (let v = 0; v < vertices; v++) {
        const influences: { joint: number; weight: number }[] = [];
        for (const set of sets) {
          for (let k = 0; k < 4; k++) {
            influences.push({
              joint: set.joints[v * 4 + k] as number,
              weight: set.weights[v * 4 + k] as number,
            });
          }
        }
        const report = writeInfluences(influences, out, v);
        dropped ||= report.dropped;
        rescaled ||= report.rescaled;
        second ||= report.second;
      }
      joints = out.joints;
      weights = out.weights;
      if (second) {
        joints2 = out.joints2;
        weights2 = out.weights2;
      }
      if (dropped) {
        warnings.push(
          `${label}: a vertex is held by more than eight joints; the eight largest are kept`,
        );
      }
      if (rescaled) {
        warnings.push(`${label}: vertex weight sets did not sum to one and were rescaled`);
      }
    }
  }

  /*
   * The engine's own attributes from the accessors a `.drft` export wrote them to, where it did, in
   * place of the fills from the material above. An editor that dropped them leaves the fills, said.
   */
  const engine =
    carried === undefined
      ? null
      : carriedAttributes(doc, buffers, primitive.attributes, carried, vertices, label);
  if (carried !== undefined && engine === null) {
    warnings.push(
      `${label}: its engine attributes did not survive, so they are read from its material`,
    );
  }
  return {
    mesh: {
      positions,
      normals,
      colors,
      ...(engine ?? { emissive, specular, roughness, emissiveColor }),
      emissive: engine?.emissive ?? emissive,
      indices,
      ...(uvs === undefined ? {} : { uvs }),
      ...(lightmapUvs === undefined ? {} : { lightmapUvs }),
      ...(tangents === undefined ? {} : { tangents }),
      ...(joints === undefined || weights === undefined ? {} : { joints, weights }),
      ...(joints2 === undefined || weights2 === undefined ? {} : { joints2, weights2 }),
      ...(morphTargets === undefined || morphTargetCount === undefined
        ? {}
        : {
            morphTargets,
            morphTargetCount,
            ...(morphNormals === undefined ? {} : { morphNormals }),
            ...(carried?.arcs === undefined || carried.arcs.length >= morphTargetCount
              ? {}
              : { morphArcs: carried.arcs }),
          }),
    },
    /*
     * The colour map's *texture* index, not its image index. A material names a texture and
     * two textures may share one image, so following the indirection anywhere but here would
     * make the material point at whichever of them was read first.
     */
    material: restoreMaterial(material, surface, `material "${material?.name ?? label}"`, warnings),
    /* The label an artist put on it, where they put one. A non-string is not a label. */
    ...(typeof material?.extras?.substance === 'string' && material.extras.substance.length > 0
      ? { substance: material.extras.substance }
      : {}),
  };
}

/**
 * Make every weight set sum to one, warning once per mesh when any did not.
 *
 * **Here rather than in the shader**, because normalising per vertex per frame costs a divide on
 * every vertex to correct data that should have been fixed once. A set summing to less shrinks the
 * surface toward the origin and a set summing to more inflates it; both read as a deforming mesh
 * rather than as bad data, which is why this warns rather than passing it on silently.
 *
 * A set summing to zero is left alone and reported: it is a vertex nobody weighted, and inventing
 * an influence for it would move geometry the author never rigged. The absent-attribute default is
 * what such a mesh gets if it has no attribute at all; a present-but-zero set is a different fact.
 */
function normaliseWeights(weights: Float32Array, label: string, warnings: string[]): void {
  let corrected = 0;
  let unweighted = 0;
  for (let i = 0; i < weights.length; i += 4) {
    const sum =
      (weights[i] as number) +
      (weights[i + 1] as number) +
      (weights[i + 2] as number) +
      (weights[i + 3] as number);
    if (sum <= 0) {
      unweighted += 1;
      continue;
    }
    if (Math.abs(sum - 1) < 1e-3) continue;
    corrected += 1;
    weights[i] = (weights[i] as number) / sum;
    weights[i + 1] = (weights[i + 1] as number) / sum;
    weights[i + 2] = (weights[i + 2] as number) / sum;
    weights[i + 3] = (weights[i + 3] as number) / sum;
  }
  if (corrected > 0) {
    warnings.push(`${label}: ${corrected} vertex weight sets did not sum to one and were rescaled`);
  }
  if (unweighted > 0) {
    warnings.push(`${label}: ${unweighted} vertices carry no weight at all and will not deform`);
  }
}
