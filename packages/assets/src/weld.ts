/**
 * Collapse a triangle soup into shared vertices.
 *
 * Importers produce one vertex per triangle *corner*, because that is how the source
 * formats index their attributes: FBX and OBJ address positions, normals and UVs through
 * separate index lists, and the only way to flatten that into one array per attribute is
 * to give every corner its own vertex. A real model comes out five to eight times larger
 * than it is — a BMW measured 4.57M corners for perhaps 600k distinct vertices.
 *
 * **Corners are only merged when everything about them matches**, not just the position.
 * Two corners at the same point with different normals are a hard edge, and welding them
 * would round it off — the seam down a car's bonnet would soften into a dent. That is a
 * change to the model, made silently, which is exactly what a reader must not do.
 *
 * Offline work, so it may allocate. Nothing here runs per frame.
 */

import { MORPH_ARRAYS, morphsSaid } from './morphs.ts';
import type { MeshData } from '@driftengine/drft';

/**
 * How finely positions are compared, in units of the model.
 *
 * Exact bit equality is the wrong test: two corners meant to be the same point routinely
 * differ in the last place after a transform, so exact matching welds almost nothing on
 * exactly the files that need it most. Quantising to a millionth is far below anything a
 * model expresses and far above float noise.
 */
const QUANTUM = 1e-6;

function quantise(value: number): number {
  return Math.round(value / QUANTUM);
}

/**
 * Every optional attribute, and how many floats each spends on a vertex.
 *
 * **One table, read by both halves of the weld** — the key that decides whether two corners are
 * the same vertex, and the copy that writes the survivors. They were two lists written out by
 * hand, and what that cost is the reason this exists: `MeshData` gained a tangent frame, relief,
 * a rig and morph deltas over four days in August and neither list was told about any of them,
 * so for five releases a merged mesh came back **without** its rig, its tangents and its morph
 * targets, and with corners merged across the bones they were weighted to. Nothing raised: an
 * unskinned mesh is a valid mesh, and it draws at its bind pose.
 *
 * **The `satisfies` is the load-bearing part and not decoration.** It names every optional
 * per-vertex attribute the format has, so the day a new one is added to `MeshData` this file
 * stops compiling until it is listed here. A table that can be forgotten is exactly the thing
 * that was already forgotten twice.
 */
const ATTRIBUTES = {
  uvs: 2,
  specular: 1,
  roughness: 1,
  grain: 1,
  relief: 1,
  emissiveColor: 3,
  tangents: 4,
  joints: 4,
  weights: 4,
  /* The fifth to eighth influences, which are per vertex like the first four. */
  joints2: 4,
  weights2: 4,
  /*
   * The four-lane per-vertex channel. It joins the key above as well as the copy below, which is
   * the behaviour that matters: two vertices at one position whose sway or sky exposure differ
   * are not the same vertex, and welding them would silently keep whichever came first. A leaf
   * tip merged into the trunk it grows from would stop moving.
   */
  channel: 4,
  /*
   * The texture-array layer. In the key for the same reason as the channel: two vertices at one
   * position on two faces wearing different images are two vertices, and welding them would put one
   * face on the other's picture.
   */
  layers: 1,
  /*
   * The lightmap's coordinates, keyed for the reason the first set is: two vertices at one position
   * in two places on a lightmap page are two vertices, and welding them would light one face with
   * the other's bake.
   */
  lightmapUvs: 2,
} as const satisfies Record<PerVertexAttribute, number>;

/**
 * Every optional `Float32Array` on `MeshData`, except the morph deltas.
 *
 * Morph targets are excluded because they are the one attribute whose stride is not fixed by the
 * format — it is three floats times the mesh's own `morphTargetCount` — so they are keyed and
 * copied a few lines below instead of through the table. `morphTargetCount` itself is a number
 * and drops out of this type on its own.
 */
type PerVertexAttribute = Exclude<
  {
    [K in keyof MeshData]-?: undefined extends MeshData[K]
      ? MeshData[K] extends Float32Array | undefined
        ? K
        : never
      : never;
  }[keyof MeshData],
  'morphTargets'
>;

const NAMES = Object.keys(ATTRIBUTES) as readonly PerVertexAttribute[];

/**
 * Corner `i`'s identity, quantised, into `out`.
 *
 * `+ 0` folds a negative zero into zero, which the string key did by printing both as `0`.
 */
function quantisedInto(
  sources: readonly { array: Float32Array; stride: number }[],
  i: number,
  out: Float64Array,
): void {
  let at = 0;
  for (const { array, stride } of sources) {
    for (let c = 0; c < stride; c++) out[at++] = quantise(array[i * stride + c] as number) + 0;
  }
}

/** Equal lane for lane, with NaN equal to NaN as the string key had it. */
function sameLanes(a: Float64Array, b: Float64Array): boolean {
  for (let k = 0; k < a.length; k++) {
    const x = a[k] as number;
    const y = b[k] as number;
    if (x !== y && !(x !== x && y !== y)) return false;
  }
  return true;
}

const HASH_VIEW = new Float64Array(1);
const HASH_WORDS = new Int32Array(HASH_VIEW.buffer);

/**
 * FNV-1a over each lane's two 32-bit words, then murmur3's finaliser. NaN hashes to one value,
 * since it compares equal.
 *
 * **The finaliser is not optional.** FNV folds a word in by XOR and a multiply, and a multiply
 * carries a difference only upward, so two lanes differing in their top bit — a sign, an exponent —
 * differed only in the hash's top bit and always shared a slot once masked. That merged correctly,
 * because the compare decides, but it is also a probe chain for every such family of values.
 */
function hashLanes(lanes: Float64Array): number {
  let h = 0x811c9dc5 | 0;
  for (let k = 0; k < lanes.length; k++) {
    const v = lanes[k] as number;
    HASH_VIEW[0] = v === v ? v : Number.NaN;
    h = Math.imul(h ^ (HASH_WORDS[0] as number), 0x01000193);
    h = Math.imul(h ^ (HASH_WORDS[1] as number), 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Weld one mesh. Returns the same mesh when nothing can be merged.
 *
 * **Every attribute decides identity, and that is a cost as well as a correctness rule.** Two
 * corners alike in position, normal and UV but weighted to different bones are two vertices, and
 * merging them moves geometry with the wrong limb; two alike in everything including their UV but
 * opposite in the bitangent's sign are a mirrored UV shell, and merging them lights one side of
 * the model inside out. Neither is visible in any count a bake prints.
 *
 * What it costs is a file whose tangent frame was *derived* per corner instead of authored: a
 * corner soup gets one triangle's frame per corner, so no two corners agree and the weld that
 * would have merged them cannot. **The way out is not a looser key — it is to derive the frame
 * from the welded mesh**, which is what the baker does as of 3.30.0: it passes
 * `deriveTangents: false` to the reader and calls `deriveTangentsFor` here, afterwards.
 *
 * **How much it costs depends on the unwrap, and two figures in this repository disagreed about
 * it.** The frame is normalised, so two triangles produce different frames only where the
 * *direction* u increases in differs between them. On a separable unwrap — u from x, v from y —
 * every triangle on a flat surface agrees and a derived frame costs almost nothing; a 253-mesh CAD
 * export measured 728,168 vertices against 728,161 with no frame, seven vertices, and that file is
 * not on this machine. On a rotational unwrap the direction turns with position and almost nothing
 * merges: 9,600 corners to 9,482 vertices against 1,681, six different frames at one point at
 * worst, measured in `tangentOrder.test.ts` and reproducible. The order is fixed for the second
 * case; the first is why it went unnoticed.
 */
export function weldMesh(mesh: MeshData): MeshData {
  const vertices = mesh.positions.length / 3;
  if (vertices === 0) return mesh;

  const remap = new Uint32Array(vertices);
  let unique = 0;

  /* The attributes this mesh actually carries, resolved once and not per vertex. */
  const present = NAMES.filter((name) => mesh[name] !== undefined);
  /* Three floats per target per vertex, interleaved by vertex: `MeshData.morphTargets`' layout. */
  const morphStride = mesh.morphTargets === undefined ? 0 : (mesh.morphTargetCount ?? 0) * 3;

  /*
   * Every number that decides identity, in one order, for one corner.
   *
   * The key names every attribute, because two corners differing in any of them are genuinely
   * different vertices — a shared position with a different normal is a hard edge, and with a
   * different colour is a material boundary.
   */
  const sources: { array: Float32Array; stride: number }[] = [
    { array: mesh.positions, stride: 3 },
    { array: mesh.normals, stride: 3 },
    { array: mesh.colors, stride: 3 },
    { array: mesh.emissive, stride: 1 },
  ];
  for (const name of present) {
    sources.push({ array: mesh[name] as Float32Array, stride: ATTRIBUTES[name] });
  }
  for (const name of MORPH_ARRAYS) {
    const array = mesh[name];
    if (array != null && morphStride > 0) sources.push({ array, stride: morphStride });
  }
  let lanes = 0;
  for (const source of sources) lanes += source.stride;
  const key = new Float64Array(lanes);
  const other = new Float64Array(lanes);

  /*
   * **An open-addressed table of vertex indices, not a map of strings.** The key used to be every
   * quantised number above joined into a string, which cost about 700 bytes of heap a corner and
   * ran a five-million-triangle mesh out of memory. The table holds the first corner of each
   * vertex, and a probe compares the candidate's quantised values with this corner's, so the rule
   * for merging is exactly the string's. The cost is a hash and a compare per corner instead of a
   * string build; what would make it wrong is a hash so poor that probes run long, which the table
   * being at most half full bounds.
   */
  let capacity = 1;
  while (capacity < vertices * 2) capacity *= 2;
  const mask = capacity - 1;
  const table = new Int32Array(capacity).fill(-1);

  for (let i = 0; i < vertices; i++) {
    quantisedInto(sources, i, key);
    let slot = hashLanes(key) & mask;
    for (;;) {
      const held = table[slot] as number;
      if (held === -1) {
        table[slot] = i;
        remap[i] = unique;
        unique++;
        break;
      }
      quantisedInto(sources, held, other);
      if (sameLanes(key, other)) {
        remap[i] = remap[held] as number;
        break;
      }
      slot = (slot + 1) & mask;
    }
  }

  if (unique === vertices) return mesh;

  const positions = new Float32Array(unique * 3);
  const normals = new Float32Array(unique * 3);
  const colors = new Float32Array(unique * 3);
  const emissive = new Float32Array(unique);
  const copies: Partial<Record<PerVertexAttribute, Float32Array>> = {};
  for (const name of present) copies[name] = new Float32Array(unique * ATTRIBUTES[name]);
  const morphs: { [K in (typeof MORPH_ARRAYS)[number]]?: Float32Array } = {};
  for (const name of MORPH_ARRAYS)
    if (morphStride > 0 && mesh[name] != null)
      morphs[name] = new Float32Array(unique * morphStride);

  const written = new Uint8Array(unique);
  for (let i = 0; i < vertices; i++) {
    const to = remap[i] as number;
    if (written[to] === 1) continue;
    written[to] = 1;
    for (let c = 0; c < 3; c++) {
      positions[to * 3 + c] = mesh.positions[i * 3 + c] as number;
      normals[to * 3 + c] = mesh.normals[i * 3 + c] as number;
      colors[to * 3 + c] = mesh.colors[i * 3 + c] as number;
    }
    emissive[to] = mesh.emissive[i] as number;
    for (const name of present) {
      const from = mesh[name] as Float32Array;
      const into = copies[name] as Float32Array;
      const stride = ATTRIBUTES[name];
      for (let c = 0; c < stride; c++) into[to * stride + c] = from[i * stride + c] as number;
    }
    for (const name of MORPH_ARRAYS)
      morphs[name]?.set(
        (mesh[name] as Float32Array).subarray(i * morphStride, (i + 1) * morphStride),
        to * morphStride,
      );
  }

  const indices = new Uint32Array(mesh.indices.length);
  for (let i = 0; i < mesh.indices.length; i++) {
    indices[i] = remap[mesh.indices[i] as number] as number;
  }

  return {
    positions,
    normals,
    colors,
    emissive,
    indices,
    ...copies,
    /* Both or neither: an array of deltas with no count moves nothing, and a count with no
       array is a promise about a buffer that is not there. */
    ...morphsSaid(mesh),
    ...morphs,
  };
}

/**
 * `mesh` with only the vertices `keep` names, renumbered, and `indices` already in the new numbers.
 *
 * `keep[old]` is the vertex's new index, or -1 where it goes; `count` is how many stay. For a pass that removes vertices without
 * merging them.
 */
export function keepVertices(
  mesh: MeshData,
  keep: Int32Array,
  count: number,
  indices: Uint32Array,
): MeshData {
  const from = new Uint32Array(count);
  for (let i = 0; i < keep.length; i++) if ((keep[i] as number) >= 0) from[keep[i] as number] = i;
  return takeVertices(mesh, from, indices);
}

/**
 * A mesh of `mesh`'s vertices, the ones `from` names in that order, any of them as often as it is named; `indices` already in
 * the new numbers. Every attribute the mesh carries is carried, through the same table the weld keys on, so a vertex leaves
 * with everything it arrived with.
 */
export function takeVertices(mesh: MeshData, from: Uint32Array, indices: Uint32Array): MeshData {
  const count = from.length;
  const present = NAMES.filter((name) => mesh[name] !== undefined);
  const morphStride = mesh.morphTargets === undefined ? 0 : (mesh.morphTargetCount ?? 0) * 3;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const emissive = new Float32Array(count);
  const copies: Partial<Record<PerVertexAttribute, Float32Array>> = {};
  for (const name of present) copies[name] = new Float32Array(count * ATTRIBUTES[name]);
  const morphs: { [K in (typeof MORPH_ARRAYS)[number]]?: Float32Array } = {};
  for (const name of MORPH_ARRAYS)
    if (morphStride > 0 && mesh[name] != null) morphs[name] = new Float32Array(count * morphStride);
  for (let to = 0; to < count; to++) {
    const i = from[to] as number;
    for (let c = 0; c < 3; c++) {
      positions[to * 3 + c] = mesh.positions[i * 3 + c] as number;
      normals[to * 3 + c] = mesh.normals[i * 3 + c] as number;
      colors[to * 3 + c] = mesh.colors[i * 3 + c] as number;
    }
    emissive[to] = mesh.emissive[i] as number;
    for (const name of present) {
      const source = mesh[name] as Float32Array;
      const into = copies[name] as Float32Array;
      const stride = ATTRIBUTES[name];
      for (let c = 0; c < stride; c++) into[to * stride + c] = source[i * stride + c] as number;
    }
    for (const name of MORPH_ARRAYS)
      morphs[name]?.set(
        (mesh[name] as Float32Array).subarray(i * morphStride, (i + 1) * morphStride),
        to * morphStride,
      );
  }
  return {
    positions,
    normals,
    colors,
    emissive,
    indices,
    ...copies,
    ...morphsSaid(mesh),
    ...morphs,
  };
}

/**
 * Drop optional attributes that never vary from the engine's own default.
 *
 * An importer that has no material information should not invent one, and a writer should
 * not spend a megabyte storing the same number four million times. `Mesh` already reads an
 * absent attribute as a constant, so leaving it out is not a loss — it is the same shading
 * through a cheaper path, with no buffer, no upload and no per-vertex fetch.
 *
 * The defaults are `Mesh`'s, and they are duplicated here on purpose rather than imported:
 * this is a *bake-time* judgement about what is worth storing, and tying it to a rendering
 * constant would make a change to one silently rewrite files produced by the other.
 */
const DEFAULT_SPECULAR = 0;
const DEFAULT_ROUGHNESS = 0.4277;
const DEFAULT_EMISSIVE_COLOR = -1;
/** Absent grain means none, so an asset that is nowhere mineral stores nothing about it. */
const DEFAULT_GRAIN = 0;
/**
 * Absent relief means a perfectly smooth surface, which is what every reader produces.
 *
 * Listed late and for the same reason the weld's table exists: relief landed on `MeshData` on
 * 2026-08-21 and this function was not told, so a producer filling an array of zeroes stored four
 * bytes a vertex saying "no relief" — the one thing an absent attribute already says.
 */
const DEFAULT_RELIEF = 0;

export function dropDefaultAttributes(mesh: MeshData): MeshData {
  const constant = (array: Float32Array | undefined, value: number): boolean => {
    if (array === undefined) return false;
    for (let i = 0; i < array.length; i++) {
      if (Math.abs((array[i] as number) - value) > 1e-6) return false;
    }
    return true;
  };

  const out: MeshData = { ...mesh };
  if (constant(mesh.specular, DEFAULT_SPECULAR)) delete (out as { specular?: unknown }).specular;
  if (constant(mesh.roughness, DEFAULT_ROUGHNESS))
    delete (out as { roughness?: unknown }).roughness;
  if (constant(mesh.grain, DEFAULT_GRAIN)) delete (out as { grain?: unknown }).grain;
  if (constant(mesh.relief, DEFAULT_RELIEF)) delete (out as { relief?: unknown }).relief;
  if (constant(mesh.emissiveColor, DEFAULT_EMISSIVE_COLOR)) {
    delete (out as { emissiveColor?: unknown }).emissiveColor;
  }
  return out;
}
