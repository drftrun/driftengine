/**
 * `driftengine bake` — turn a model, or a bought bundle, into a `.drft`.
 *
 *   npx driftengine bake model.glb -o model.drft
 *   npx driftengine bake ./tomb-props -o tomb-props.drft
 *   npx driftengine bake ./tomb-props --from obj
 *
 *   npx driftengine bake person.glb --limits body.json
 *
 * **`--limits body.json` is how far its joints go**, and every clip in the model held to that before a byte is written. `person` names which
 * joint is which part of a person, and their limits are worked out from where the joints are; `limits`, `follows` and `rigid` say
 * what a bone's own `drift_limit`, `drift_follows` and `drift_rigid` say in the model. A clip that goes where no joint does stops the bake with
 * the clip, the joint, the frame and by how much, unless its joint is `free` in it. With `solid` a hand that is inside of the body, or is said to rest
 * on it in `rests` and is in the air, stops it too, unless `mend` puts them right. See `limits.ts` for all it may hold.
 *
 * **A bought asset is a bundle, not a file.** A download is typically the source the
 * artist worked in plus conversions — glb, gltf, obj, fbx, usdz — every one of them the
 * same model, exactly one of them the best thing to read. So a directory is a valid input
 * and the tool inventories it, picks the highest tier present, and *prints what it chose
 * and what it passed over*. Choosing in silence would be the worst outcome available: an
 * experimental reader used while a conformance-tested file sat in the next folder, with
 * nobody able to notice.
 *
 * Offline, in Node. No third-party format is ever parsed at runtime, so a reader meeting
 * a file it does not understand costs a failed bake rather than a broken frame.
 *
 * **The bake itself is `bakeModel` in `@driftengine/assets`**: everything between reading a model and
 * writing a container, so a test bakes the way this command does. What stays here is what needs a
 * disk or a flag parser: choosing the file in a bundle, finding a named picture beside it, sibling
 * levels and collision files, and the file written. A `.glb` that `drft export` wrote bakes back to
 * the container it came from, with what glTF has no field for read from the records it left.
 */

import { readRules, withRules } from './limits.ts';
import { writeWhole } from '../cache.ts';
import { Refusal, type Given } from '../task.ts';
import { say, warn } from '../voice.ts';
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MODEL_FORMATS, bakeModel, packing, readModel, readerFor } from '@driftengine/assets';
import type { DrftSource } from '@driftengine/drft';
import { withGivenLight } from './givenLight.ts';
import { exactnessOf, tellExactness } from './exact.ts';
import type { Exactness } from './exact.ts';
import type { BakeModelOptions, ModelImport } from '@driftengine/assets';
import { describeRecognised, recognise } from '@driftengine/assets';
import { gunzipSync, inflateRawSync, inflateSync, zstdDecompressSync } from 'node:zlib';
import { BlendNeedsBlender } from '@driftengine/assets';
import { exportWithBlender, findBlender } from './blenderHost.ts';
import { readDrft, writeDrft } from '@driftengine/drft';
import { dropDefaultAttributes, weldMesh } from '@driftengine/assets';
import { withTangentsIfMapped } from '@driftengine/assets';
import { orientMeshes, orientNodes, parseUpAxis } from '@driftengine/assets';
import type { UpAxis } from '@driftengine/assets';
import { codecName } from '@driftengine/drft';
import { MAX_COLLIDER_HULLS } from '@driftengine/drft';
import { decomposeConvex } from '@driftengine/physics';
import { readFile } from 'node:fs/promises';
import type { DrftMaterial } from '@driftengine/drft';
import type { DrftTextureSource } from '@driftengine/drft';
import { assetCandidates, identifyTexture, placeholderTexture } from '@driftengine/assets';
import type { AssetReference } from '@driftengine/assets';
import { isDds } from '@driftengine/assets';
import { describeDropped, reachableTextures } from '@driftengine/assets';
/* The Node-side PNG encoder, which is why a decoded surface is not embedded uncompressed. */
import { processTextures } from './textureCap.ts';
import { ddsTexture } from './dds.ts';
import { colliderBeside, levelsBeside } from '@driftengine/assets';
import type { MeshData } from '@driftengine/drft';

/**
 * The reader table and the dispatch both live in `packages/assets/src/readModel.ts` now.
 *
 * They were here, and they were written against Node: `readFileSync` for a `.gltf`'s external
 * buffers and for an `.obj`'s `.mtl`, `node:zlib` for the two compressed containers. None of
 * that is about *which reader a file needs*, so a browser wanting the same answer would have
 * had to copy the dispatch and keep the copy in step with every format added after it. The
 * dispatch moved; the IO below stayed here, which is where it belongs.
 */
const READERS = MODEL_FORMATS;

/** What a bake may be told, which is also every option of the command. */
export const BAKE_OPTIONS = {
  out: {
    kind: 'text',
    short: 'o',
    about: 'The file to write. Beside you, named after the model, where left out',
  },
  from: {
    kind: 'text',
    about: 'Which format to take out of a folder that has several: glb, gltf, obj, fbx',
  },
  up: {
    kind: 'choice',
    of: ['x', '-x', '+x', 'y', '-y', '+y', 'z', '-z', '+z'],
    about: 'Which way is up in it, where the file does not say or is wrong',
  },
  exactly: {
    kind: 'number',
    least: 1e-9,
    about:
      'With --pack: how far a point may move, in metres. A 131,072nd of its size where left out',
  },
  'no-shape-normals': {
    kind: 'flag',
    about: 'Leave out how far face shapes turn the skin; it is worked out as the file loads',
  },
  pack: {
    kind: 'flag',
    about: 'Pack geometry, shapes and clips, as small as nobody sees. For engines from 4.34',
  },
  smallest: {
    kind: 'flag',
    about: 'As --pack, and a sixth to a half smaller again. For engines from 4.35.0',
  },
  'keep-order': {
    kind: 'flag',
    about: 'Every vertex and triangle at the number it has in the source, for lists kept beside it',
  },
  'max-texture': {
    kind: 'number',
    least: 1,
    about: 'No picture longer than this many texels on its longer side',
  },
  'texture-codec': {
    kind: 'choice',
    of: ['jpeg', 'jpeg-all'],
    about: 'Opaque pictures as JPEG; jpeg-all takes normal maps too',
  },
  simplify: {
    kind: 'number',
    least: 1e-9,
    about: 'Fewer triangles, no surface moved by more than this many metres',
  },
  lod: {
    kind: 'number',
    least: 1,
    bare: true,
    about: 'Cells of the coarse outline that is drawn while the rest loads',
  },
  'no-lod': { kind: 'flag', about: 'No coarse outline' },
  'no-levels': { kind: 'flag', about: 'Leave out the levels of detail that lie beside the model' },
  'no-instances': { kind: 'flag', about: 'Do not look for the same thing many times over' },
  'no-quantise': { kind: 'flag', about: 'Every number in full, about half as large again' },
  collider: { kind: 'text', about: 'What it collides as: none, box, hull or hull:N' },
  limits: {
    kind: 'text',
    about: 'A file that says how far its joints go; a clip that goes further stops the bake',
  },
  sdf: {
    kind: 'number',
    least: 1e-9,
    about: 'A distance field at this many metres a voxel, for light that bounces',
  },
  'lightmap-uv': {
    kind: 'text',
    about: 'Which coordinates lie on a page of light: 1 for the second set, or its name',
  },
  light: { kind: 'text', about: 'A page baked elsewhere, .exr or .hdr, by those coordinates' },
  'light-direction': {
    kind: 'text',
    about:
      'Where that light comes from: a .png as large, x y z and the even share, each halved and moved up by a half',
  },
  'light-times': {
    kind: 'number',
    least: 1e-6,
    about: 'What its values are multiplied by: 0.318 where it says how much light arrives',
  },
  'light-holds': {
    kind: 'many',
    about: 'What is in it: sun, bounce, sky, lamps, glow. All but the sun where left out',
  },
  'blend-as-cutout': { kind: 'flag', about: 'Draw see-through pictures as cut out' },
  'normals-directx': { kind: 'flag', about: 'Its normal maps point green down' },
  'decode-dds': { kind: 'flag', about: 'Write DDS pictures as PNG, for a reader before 1.24' },
  direct: { kind: 'flag', about: 'Read a .blend without Blender, whatever that leaves out' },
  'via-blender': { kind: 'flag', about: 'Have the Blender on this machine export a .blend' },
} as const;
export type BakeGiven = Given<typeof BAKE_OPTIONS>;

/** Every file under a directory, so a bundle's nested `gltf/` and `source/` are both seen. */
function walk(dir: string, depth = 0): string[] {
  if (depth > 4) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, depth + 1));
    else out.push(full);
  }
  return out;
}

/**
 * Node's side of a read: the filesystem and zlib, handed to the shared dispatcher.
 *
 * `beside` resolves against the model's own directory, which is what a `.gltf` and an
 * `.obj` mean by a relative name. The two inflates are different functions on purpose: a
 * zip stores a bare deflate stream and FBX embeds a zlib-wrapped one.
 */
function loadModel(
  file: string,
  lightmapUv: string | undefined,
  bytes: Uint8Array = readFileSync(file),
  name = path.basename(file),
): Promise<ModelImport> {
  return readModel({
    name,
    bytes,
    ...(lightmapUv === undefined
      ? {}
      : { lightmapUv: /^\d+$/.test(lightmapUv) ? Number(lightmapUv) : lightmapUv }),
    beside: (relative) => {
      try {
        return Promise.resolve(
          new Uint8Array(readFileSync(path.join(path.dirname(file), relative))),
        );
      } catch {
        return Promise.resolve(null);
      }
    },
    /*
     * The frame is derived after the weld, below, and not here. The derivation accumulates per
     * index, so on a file storing one vertex per triangle corner it gives every corner its own
     * frame and the weld can merge none of them: 9,600 corners to 9,482 vertices instead of 1,681,
     * measured in `tangentOrder.test.ts`. Deriving on the merged mesh is a smaller file and a
     * better frame, since sharing is what the derivation averages over.
     */
    deriveTangents: false,
    inflate: (data, expected) =>
      new Uint8Array(inflateSync(data, { maxOutputLength: Math.max(expected, 1) * 2 })),
    inflateRaw: (data, expected) =>
      new Uint8Array(inflateRawSync(data, { maxOutputLength: Math.max(expected, 1) * 2 })),
    decompress: (data, codec) =>
      new Uint8Array(codec === 'zstd' ? zstdDecompressSync(data) : gunzipSync(data)),
  });
}

/**
 * A `.blend`, read directly where the reader can and through the person's Blender where it cannot.
 *
 * **The order is the one docs/FORMAT.md §3.2 promises**: the direct reader first, because it needs
 * nothing installed and gives the same bytes on every machine, and Blender when the file holds
 * something only Blender can evaluate — a modifier, a constraint, a rig — or a node graph the direct
 * reader can only approximate and Blender's exporter knows more of. `--via-blender` asks for
 * Blender outright and `--direct` refuses it. Every route says which it took.
 */
async function loadBlend(
  file: string,
  { direct = false, 'via-blender': viaBlender = false, 'lightmap-uv': lightmapUv }: BakeGiven,
  workIn: string,
): Promise<ModelImport> {
  let reason: readonly string[] = [];
  if (!viaBlender) {
    try {
      const read = await loadModel(file, lightmapUv);
      const approximations = read.approximations ?? [];
      if (approximations.length === 0 || direct) {
        say(`${path.basename(file)} — read directly (tier 2)`);
        return read;
      }
      reason = approximations;
      if (findBlender() === null) {
        say(
          `${path.basename(file)} — read directly; Blender is not installed, so ${approximations.length} approximations stand`,
        );
        return read;
      }
    } catch (error) {
      if (!(error instanceof BlendNeedsBlender) || direct) throw error;
      reason = error.reasons;
    }
  }
  const blender = findBlender();
  if (blender === null) {
    for (const line of reason) warn(`  ${line}`);
    throw new Refusal(`${path.basename(file)} needs Blender, and none was found`, {
      fix: 'Install it, put `blender` on the path, or set BLENDER to its executable. What the direct reader could not do is listed above',
    });
  }
  say(
    `${path.basename(file)} — exported by ${blender.version}${viaBlender ? ' (--via-blender)' : ', because:'}`,
  );
  for (const line of reason.slice(0, 12)) say(`  ${line}`);
  if (reason.length > 12) say(`  …and ${reason.length - 12} more`);
  const { glb, log } = exportWithBlender(blender, file, workIn);
  for (const line of log) say(`  ${line}`);
  /* What Blender exports has its sets in their order, and no names. */
  return loadModel(
    file,
    lightmapUv === undefined ? undefined : /^\d+$/.test(lightmapUv) ? lightmapUv : '1',
    glb,
    `${path.basename(file, path.extname(file))}.glb`,
  );
}

/**
 * An image, identified and wrapped for embedding: a DDS through `dds.ts`, anything else by its
 * own header.
 *
 * **Every texture comes through here, whoever found its bytes.** The reader resolves the images a
 * model names beside the model, and a glTF carries its own as often as it points at files; the
 * baker's own search of the folder it was given finds the rest. That search had a copy of this
 * that knew PNG, JPEG and WEBP only, so a DDS it found baked as a white pixel while the same bytes
 * beside the model were decoded. The bytes are identified rather than trusted: glTF's `mimeType` is
 * optional and wrong often enough that the image's own header is the only reliable answer.
 */
function describeTexture(
  name: string,
  bytes: Uint8Array,
  decodeDds: boolean,
  warnings: string[],
): DrftTextureSource {
  if (isDds(bytes)) return ddsTexture(name, bytes, decodeDds, warnings);
  const texture = identifyTexture(name, bytes, warnings);
  if (texture.bytes === bytes) {
    say(
      `  texture ${name} — ${codecName(texture.codec)} ${texture.width}x${texture.height}, ` +
        `${(bytes.length / 1024).toFixed(0)} KB embedded`,
    );
  }
  return texture;
}

/**
 * Find the images a model named, and embed them.
 *
 * The engine says what to look for and this says where to look, which is the split the
 * whole of `assetPath.ts` exists for: only the host knows it is reading a folder on a disk.
 *
 * A texture that cannot be found is a **warning and not a refusal**, and that is a departure
 * from the tier 2 rule that a reader refuses rather than half-imports. The reason is that
 * this failure is not ambiguous the way a half-read mesh is: the geometry, the UVs and the
 * material colours are all completely read, the model draws correctly, and the only thing
 * missing is named on screen. Refusing the whole bake because one map was left out of a
 * download would make a 50 MB asset unusable over a file the artist may never have shipped.
 */
function embedTextures(
  refs: readonly AssetReference[],
  modelFile: string,
  searchRoot: string,
  decodeDds: boolean,
  warnings: string[],
): DrftTextureSource[] {
  const out: DrftTextureSource[] = [];
  const roots = [path.dirname(modelFile), searchRoot];
  for (const reference of refs) {
    const declared = reference.name;
    /* Already in hand: a glTF image inside the binary chunk or a data URI needs no lookup. */
    if (reference.bytes !== undefined) {
      out.push(describeTexture(declared, reference.bytes, decodeDds, warnings));
      continue;
    }
    let found: { file: string; bytes: Uint8Array } | null = null;
    for (const root of roots) {
      for (const candidate of assetCandidates(declared)) {
        const full = path.join(root, candidate);
        try {
          if (!statSync(full).isFile()) continue;
          found = { file: full, bytes: new Uint8Array(readFileSync(full)) };
          break;
        } catch {
          /* Not there. The next candidate is the point of having candidates. */
        }
      }
      if (found !== null) break;
    }

    if (found === null) {
      warnings.push(
        `texture "${declared}" was not found beside the model; it will draw untextured`,
      );
      /* A placeholder keeps every material's index meaning what it meant. */
      out.push(placeholderTexture(declared));
      continue;
    }

    say(`  texture "${declared}" found at ${path.relative(searchRoot, found.file)}`);
    out.push(describeTexture(declared, found.bytes, decodeDds, warnings));
  }
  return out;
}

/** What `--collider` asked for. `none` is the default and writes no chunk at all. */
type ColliderMode = { kind: 'none' } | { kind: 'box' } | { kind: 'hull'; maxHulls: number };

/**
 * `--collider none | box | hull | hull:N`.
 *
 * **`none` by default**, because collision is not something a bake should invent: an asset that
 * carries hulls it was never asked for is bytes every consumer pays for and a shape somebody has to
 * discover is wrong. Asking for it is one flag.
 */
function colliderFlag(value: string | undefined): ColliderMode {
  if (value === undefined || value === 'none') return { kind: 'none' };
  if (value === 'box') return { kind: 'box' };
  if (value === 'hull') return { kind: 'hull', maxHulls: 16 };
  const match = /^hull:(\d+)$/.exec(value);
  if (match === null) throw new Refusal(`--collider ${value} is not none, box, hull or hull:N`);
  const maxHulls = Number(match[1]);
  if (!(maxHulls >= 1 && maxHulls <= MAX_COLLIDER_HULLS)) {
    throw new Refusal(`--collider hull:${maxHulls} is outside 1 to ${MAX_COLLIDER_HULLS}`);
  }
  return { kind: 'hull', maxHulls };
}

/** Every mesh's positions, end to end, as one array for the decomposition to rasterise. */
function collisionPositions(meshes: readonly { positions: Float32Array }[]): Float32Array {
  let total = 0;
  for (const mesh of meshes) total += mesh.positions.length;
  const out = new Float32Array(total);
  let at = 0;
  for (const mesh of meshes) {
    out.set(mesh.positions, at);
    at += mesh.positions.length;
  }
  return out;
}

/** The same for indices, with each mesh's shifted past the vertices before it. */
function collisionIndices(
  meshes: readonly { positions: Float32Array; indices: Uint32Array }[],
): Uint32Array {
  let total = 0;
  for (const mesh of meshes) total += mesh.indices.length;
  const out = new Uint32Array(total);
  let at = 0;
  let base = 0;
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.indices.length; i++) out[at + i] = (mesh.indices[i] as number) + base;
    at += mesh.indices.length;
    base += mesh.positions.length / 3;
  }
  return out;
}

/** The eight corners of a point cloud's bounds, which is the cheapest honest collider there is. */
function boundsHull(positions: Float32Array): Float32Array {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i + 2 < positions.length; i += 3) {
    minX = Math.min(minX, positions[i] as number);
    maxX = Math.max(maxX, positions[i] as number);
    minY = Math.min(minY, positions[i + 1] as number);
    maxY = Math.max(maxY, positions[i + 1] as number);
    minZ = Math.min(minZ, positions[i + 2] as number);
    maxZ = Math.max(maxZ, positions[i + 2] as number);
  }
  const out = new Float32Array(24);
  for (let i = 0; i < 8; i++) {
    out[i * 3] = i & 1 ? maxX : minX;
    out[i * 3 + 1] = i & 2 ? maxY : minY;
    out[i * 3 + 2] = i & 4 ? maxZ : minZ;
  }
  return out;
}

/** What `textured` in `main` does: the flags' processing over embedded pictures. */
type Textured = (
  textures: DrftTextureSource[],
  materials: readonly DrftMaterial[] | undefined,
  warnings: string[],
) => Promise<DrftTextureSource[]>;

/**
 * Discrete levels of detail, where a bundle ships them as sibling files.
 *
 * **Each is baked whole and nested, not merged into `LODM`.** A hand-authored level is a complete
 * model with its own materials and hierarchy; `LODM` holds one merged, material-less outline for a
 * progressive load. Folding one into the other would discard every material the level carries,
 * which is the opposite of why a source ships four of them.
 */
async function bakeLevels(
  chosen: string,
  siblings: readonly string[],
  none: boolean,
  up: UpAxis | null,
  carried: { readonly quantise: boolean; readonly pack: boolean },
  decodeDds: boolean,
  textured: Textured,
): Promise<Uint8Array[]> {
  const levelFiles = none ? [] : levelsBeside(path.basename(chosen), siblings);
  const levels: Uint8Array[] = [];
  /* Collected and not printed, as they always were: a level's missing picture is the model's. */
  const warnings: string[] = [];
  for (const name of levelFiles) {
    const full = path.join(path.dirname(chosen), name);
    const level = await loadModel(full, undefined);
    /* The same order as level 0: weld, then derive for the materials that sample one. */
    const levelMeshes = level.meshes.map((mesh, at) =>
      dropDefaultAttributes(withTangentsIfMapped(weldMesh(mesh), level.materials?.[at])),
    );
    const oriented = up === null || up === '+y' ? levelMeshes : orientMeshes(levelMeshes, up);
    /*
     * A level carries its own textures, and it has to: `DrftMaterial.albedo` is an ordinal into
     * the asset's own texture list, so a nested file whose materials point at level 0's images is
     * not a valid asset and `readDrft` refuses it — correctly. That is what makes a level
     * independently openable, and it is the cost `--no-levels` exists to decline.
     */
    const levelReached = reachableTextures(level.textures ?? [], level.materials);
    const dropped = describeDropped(levelReached.dropped);
    if (dropped !== null) say(dropped);
    const levelTextures = await textured(
      levelReached.refs.length === 0
        ? []
        : embedTextures(levelReached.refs, full, path.dirname(full), decodeDds, warnings),
      levelReached.materials,
      warnings,
    );
    levels.push(
      new Uint8Array(
        writeDrft({
          meshes: oriented,
          quantise: carried.quantise,
          ...(carried.pack ? packing(oriented) : {}),
          head: { name: path.basename(name, path.extname(name)), generator: 'drft bake' },
          ...(levelTextures.length === 0 ? {} : { textures: levelTextures }),
          ...(levelReached.materials === undefined
            ? {}
            : { materials: [...levelReached.materials] }),
          ...(level.nodes === undefined || level.nodes.length === 0
            ? {}
            : { nodes: up === null ? level.nodes : orientNodes(level.nodes, up) }),
        }),
      ),
    );
    say(
      `  level ${levels.length}: ${name}, ${oriented.length} meshes, ` +
        `${level.materials?.length ?? 0} materials, ${((levels[levels.length - 1]?.length ?? 0) / 1024 / 1024).toFixed(1)} MB`,
    );
  }
  return levels;
}

/**
 * **`--collider` decides what the file collides as, and `none` is the default**, which leaves any
 * colliders a `.drft` export carried to stand.
 *
 * `box` is the asset's own bounds as one hull, which costs nothing and is what a great many props
 * actually want. `hull[:N]` decomposes the geometry with `decomposeConvex`, at most N parts.
 *
 * **A vehicle folder's `collider.kn5` is preferred over the model's own geometry**, and that is
 * the whole point of finding it: an artist who shipped a collision mesh meant that mesh to be the
 * collision, and it is a fraction of the triangles.
 */
async function bakeColliders(
  mode: ColliderMode,
  chosen: string,
  siblings: readonly string[],
  meshes: readonly MeshData[],
  up: UpAxis | null,
): Promise<Float32Array[] | undefined> {
  if (mode.kind === 'none') {
    const beside = colliderBeside(siblings);
    if (beside !== null) {
      say(`  collider: ${beside} found and not baked — pass --collider hull to carry it`);
    }
    return undefined;
  }
  const hull = colliderBeside(siblings);
  let source = { positions: collisionPositions(meshes), indices: collisionIndices(meshes) };
  if (hull !== null) {
    const beside = await readModel({
      name: hull,
      bytes: new Uint8Array(await readFile(path.join(path.dirname(chosen), hull))),
    });
    const besideMeshes = up === null ? beside.meshes : orientMeshes(beside.meshes, up);
    source = {
      positions: collisionPositions(besideMeshes),
      indices: collisionIndices(besideMeshes),
    };
    say(`  collider: ${hull}, ${besideMeshes.length} meshes — baked into this file`);
  }
  if (mode.kind === 'box') {
    say('  collider: the asset bounds, as one hull');
    return [boundsHull(source.positions)];
  }
  const decomposed = decomposeConvex(source.positions, source.indices, {
    maxHulls: mode.maxHulls,
  });
  const colliders = decomposed.parts.map((part) => part.points);
  say(
    `  collider: ${colliders.length} hulls, ` +
      `${(decomposed.bloat * 100).toFixed(1)}% over the source by volume, ` +
      `${(decomposed.coverage * 100).toFixed(1)}% of it covered`,
  );
  return colliders;
}

/** What came of it, for a program. */
/** A file larger than this is not read back to see what was rounded, which takes as much memory again. */
const READ_BACK = 2 ** 29;

export interface Baked extends Partial<Exactness> {
  readonly file: string;
  readonly bytes: number;
  readonly meshes: number;
  readonly vertices: number;
  readonly triangles: number;
  readonly lights: number;
}

/** A model file, or a folder with one in it, written as a `.drft`. Paths are read from `root`. */
export async function bakeFile(
  named: string,
  told: BakeGiven = {},
  root: string = process.cwd(),
): Promise<Baked> {
  const input = path.resolve(root, named);
  if (!existsSync(input))
    throw new Refusal(`${named} is not there`, { fix: 'Name a model or a folder with one in it' });
  const forced = told.from ?? null;
  /*
   * Which way is up in the asset, when the asset itself is not to be believed.
   *
   * Deliberately not guessed. A model can be measured for which of its axes looks most like
   * "up" — the tallest extent, the widest base — and every such rule is wrong on something
   * ordinary: a wheel is symmetrical, a plank is not upright, a car is wider at the bottom
   * until it is a van. Guessing also fails silently, which is the expensive part, so this is
   * told rather than inferred and the line below records what it was told.
   */
  const assetUp = told.up === undefined ? null : parseUpAxis(told.up);

  /*
   * The coarse outline, **written unless `--no-lod` refuses it**, at `--lod cells` for a
   * resolution other than the default.
   *
   * It was off unless asked for, on the argument that whether a coarse level of *this* asset is
   * worth looking at cannot be measured here: detail living well below the grid decimated into
   * lumps and ridges, and a viewer waiting for a car saw white cliffs, which is worse than an
   * empty scene because an empty scene reads as a load and a bad preview reads as a broken
   * import. That argument was about the clustering hull. The occupancy hull emits the boundary
   * of a solid, so the worst case is a coarse version of the shape rather than a shape that was
   * never there, and the cost is 150 KB of a 76 MB car and about 640 ms of a bake.
   *
   * `--no-lod` still refuses, and it is the flag to reach for on anything where the printed
   * triangle count comes out absurd for the model.
   */
  /* `null` refuses, a number asks, and absent leaves it to `bakeModel`: a carried outline, or the
     default resolution. */
  const lodCells = told['no-lod'] === true ? null : told.lod === true ? undefined : told.lod;

  /*
   * `--max-texture px`: no image's longer side over `px`, halved until it fits. Absent means no
   * cap, which is every bake before the flag existed, and those keep their bytes exactly.
   */
  const maxTexture = told['max-texture'];

  /* Choosing the file, which for a bundle is the whole job. */
  let chosen: string;
  const stat = statSync(input);
  if (stat.isDirectory()) {
    const candidates = walk(input)
      .map((file) => ({ file, reader: readerFor(path.extname(file)) }))
      .filter(
        (entry): entry is { file: string; reader: (typeof READERS)[number] } =>
          entry.reader !== undefined,
      );
    if (candidates.length === 0) {
      /*
       * Before the generic advice, say something specific about what *is* in the folder.
       * A bundle whose only model is a Maya binary should be told which export works,
       * rather than being handed a list of extensions it does not contain.
       */
      let recognised = false;
      for (const file of walk(input)) {
        let head: Uint8Array;
        try {
          head = readFileSync(file);
        } catch {
          continue;
        }
        const foreign = recognise(head);
        if (foreign === null) continue;
        warn(describeRecognised(foreign, path.basename(file)));
        recognised = true;
      }
      throw new Refusal(
        `${named} has nothing in it that can be read. Looked for ${READERS.map((r) => r.ext).join(', ')}`,
        recognised ? {} : { fix: 'If it has an .ma only, export glTF from it' },
      );
    }
    const found = [...new Set(candidates.map((c) => c.reader.ext.slice(1)))];
    say(`${named} — found ${found.join(', ')}`);

    const wanted =
      forced === null ? candidates : candidates.filter((c) => c.reader.ext === `.${forced}`);
    if (wanted.length === 0) {
      throw new Refusal(`${named} has no .${forced} in it`, { fix: `It has ${found.join(', ')}` });
    }
    wanted.sort(
      (a, b) =>
        a.reader.tier - b.reader.tier || READERS.indexOf(a.reader) - READERS.indexOf(b.reader),
    );
    const pick = wanted[0] as { file: string; reader: (typeof READERS)[number] };
    chosen = pick.file;
    const passed = found.filter((ext) => ext !== pick.reader.ext.slice(1));
    say(
      `Using ${path.relative(input, chosen)} — ${pick.reader.note} (tier ${pick.reader.tier})` +
        (passed.length === 0 ? '' : `. Passed over: ${passed.join(', ')}.`),
    );
  } else {
    chosen = input;
  }

  const imported =
    path.extname(chosen).toLowerCase() === '.blend'
      ? await loadBlend(
          chosen,
          told,
          told.out === undefined ? root : path.dirname(path.resolve(root, told.out)),
        )
      : await loadModel(chosen, told['lightmap-uv']);
  /*
   * `--texture-codec jpeg`: opaque PNGs become JPEG, normal maps excepted; `jpeg-all` takes the normal
   * maps too. See `textureCap.ts` for what each gives up.
   */
  const codec = told['texture-codec'];
  const jpeg = codec === 'jpeg' ? 'opaque' : codec === 'jpeg-all' ? 'all' : undefined;
  /*
   * `--normals-directx`: the file's normal maps point green down, DirectX's way, where glTF points
   * it up, so each is turned over on the way in. Nothing in a file says which it wrote; the tell is
   * a horizontal joint whose rows above read green over the middle, which glTF would put under it.
   */
  const directxNormals = told['normals-directx'] === true;
  /*
   * `--decode-dds`: a block-compressed DDS is decoded and re-encoded as PNG rather than kept as its
   * blocks. For a consumer on a reader older than 1.24, which cannot read a BC texture; see
   * `dds.ts` for what each gives up.
   */
  const decodeDds = told['decode-dds'] === true;
  const textured = (
    textures: DrftTextureSource[],
    materialList: readonly DrftMaterial[] | undefined,
    warnings: string[],
  ): Promise<DrftTextureSource[]> => {
    if (maxTexture === undefined && jpeg === undefined && !directxNormals) {
      return Promise.resolve(textures);
    }
    const normalMaps = new Set<number>();
    for (const material of materialList ?? [])
      if (material.normalMap >= 0) normalMaps.add(material.normalMap);
    return processTextures(
      textures,
      {
        ...(maxTexture === undefined ? {} : { maxSide: maxTexture }),
        ...(jpeg === undefined ? {} : { jpeg }),
        normalMaps,
        flipNormalGreen: directxNormals,
      },
      warnings,
    );
  };
  /* `MSHQ` rather than `MESH` unless declined: about a third of the geometry, within stated bounds. */
  const quantise = told['no-quantise'] !== true;
  /*
   * `--pack`: the geometry, shapes and clips packed, and triangles put in an order that draws with less
   * work. Asked for and not the default, because a reader before 1.27 refuses the file, and because
   * unpacking takes longer than reading plain where the file was never far away. See `drftPacked.ts`.
   */
  const isSmallest = told.smallest === true;
  const pack = told.pack === true || isSmallest;
  if (pack && !quantise) {
    throw new Refusal('--pack packs quantised geometry, and --no-quantise leaves none', {
      fix: 'Leave one of them out',
    });
  }
  const up = assetUp ?? imported.declaredUp ?? null;
  const siblings = readdirSync(path.dirname(chosen));

  /*
   * `--simplify m`: every mesh written brought down to the triangles its shape needs, the surface
   * moving no further than `m` and its textures no further than a texel of a 1,024 map. A bought
   * scene modelled for an offline renderer is mostly triangles smaller than a pixel. Absent writes
   * the bytes it always did.
   */
  const simplifyError = told.simplify;
  /*
   * `--sdf m`: one distance field over the static geometry at `m` metres a voxel, for tracing
   * indirect light. Absent writes the bytes it always did.
   */
  const sdfVoxel = told.sdf;
  const colliderMode = colliderFlag(told.collider);

  const options: BakeModelOptions = {
    name: path.basename(chosen, path.extname(chosen)),
    up: assetUp,
    ...(lodCells === undefined ? {} : { lodCells }),
    findInstances: told['no-instances'] !== true,
    quantise,
    pack,
    ...(told.exactly === undefined ? {} : { precision: { position: told.exactly } }),
    ...(told['no-shape-normals'] === true ? { morphNormals: false } : {}),
    ...(told['keep-order'] === true ? { keepOrder: true } : {}),
    ...(isSmallest ? { isSmallest } : {}),
    blendAsCutout: told['blend-as-cutout'] === true,
    ...(simplifyError === undefined ? {} : { simplify: simplifyError }),
    ...(sdfVoxel === undefined ? {} : { sdf: sdfVoxel }),
  };
  /* `--limits body.json`: how far its joints go, whom they follow and what of it is rigid, and every clip held to that. See `limits.ts`. */
  const rules = told.limits === undefined ? undefined : readRules(path.resolve(root, told.limits));
  const { skins, clips, meshes } = withRules(
    imported.skins ?? [],
    imported.clips ?? [],
    imported.meshes,
    rules,
    (line) => warn(line),
  );
  const source = await bakeModel({ ...imported, skins, clips, meshes: [...meshes] }, options, {
    log: (line) => say(line),
    warn: (line) => warn(line),
    textures: (refs, materials, warnings) =>
      textured(
        embedTextures(
          refs,
          chosen,
          stat.isDirectory() ? input : path.dirname(chosen),
          decodeDds,
          warnings,
        ),
        materials,
        warnings,
      ),
    levels: () =>
      bakeLevels(
        chosen,
        siblings,
        told['no-levels'] === true,
        up,
        { quantise, pack },
        decodeDds,
        textured,
      ),
    colliders: (meshes) => bakeColliders(colliderMode, chosen, siblings, meshes, up),
  });

  const output = told.out ?? `${path.basename(chosen, path.extname(chosen))}.drft`;
  const {
    light: givenLight,
    'light-direction': direction,
    'light-times': times,
    'light-holds': holds,
  } = told;
  let made: DrftSource = source;
  if (givenLight !== undefined) {
    const lit = await withGivenLight(
      source,
      {
        page: givenLight,
        ...(direction === undefined ? {} : { direction }),
        ...(times === undefined ? {} : { exposure: times }),
        ...(holds === undefined ? {} : { holds }),
      },
      root,
    );
    made = lit.source;
    say(
      `  ${path.basename(givenLight)}: light for ${lit.worn} ${lit.worn === 1 ? 'mesh' : 'meshes'}`,
    );
  }
  const buffer = writeDrft(made);
  writeWhole(path.resolve(root, output), new Uint8Array(buffer));

  const written = source.meshes as readonly MeshData[];
  const lights = source.lights;
  const vertices = written.reduce((sum, mesh) => sum + mesh.positions.length / 3, 0);
  const triangles = written.reduce((sum, mesh) => sum + mesh.indices.length / 3, 0);
  say(
    `${written.length} mesh${written.length === 1 ? '' : 'es'}, ${vertices} vertices, ` +
      `${triangles} triangles → ${output} (${(buffer.byteLength / 1024).toFixed(1)} KB)`,
  );
  if (lights !== undefined && lights.length > 0) {
    say(`  ${lights.length} light${lights.length === 1 ? '' : 's'} carried as LITE`);
  }
  const exactness = buffer.byteLength < READ_BACK ? exactnessOf(made, readDrft(buffer)) : undefined;
  if (exactness !== undefined) say(`  ${tellExactness(exactness)}`);
  if (!stat.isDirectory()) tellLarger(chosen, buffer.byteLength, made, pack, isSmallest);
  return {
    file: output,
    bytes: buffer.byteLength,
    meshes: written.length,
    vertices,
    triangles,
    lights: lights?.length ?? 0,
    ...(exactness === undefined ? {} : exactness),
  };
}

/** A model that comes out larger than it went in, and what of it that is: for one that is downloaded a surprise, and nobody reads it off a file's size. */
function tellLarger(
  chosen: string,
  bytes: number,
  made: DrftSource,
  pack: boolean,
  isSmallest: boolean,
): void {
  const was = statSync(chosen).size;
  if (path.extname(chosen).toLowerCase() !== '.glb' || bytes <= was) return;
  const mb = (size: number): string => `${(size / 1e6).toFixed(2)} MB`;
  const ways: string[] = [];
  if (!isSmallest)
    ways.push(`${pack ? '--smallest packs it once more' : '--pack packs its geometry'}`);
  const meshes = made.meshes as readonly MeshData[];
  const hasShapes = meshes.some(({ morphTargetCount = 0 }) => morphTargetCount > 0);
  if (hasShapes && made.morphNormals !== false) {
    const without = writeDrft({ ...made, morphNormals: false }).byteLength;
    if (without < bytes * 0.97)
      ways.push(
        `--no-shape-normals makes it ${mb(without)}: they are worked out as the file loads`,
      );
  }
  if (pack && made.precision !== undefined) {
    const position = Number((made.precision.position * 4).toPrecision(1));
    const coarser = writeDrft({
      ...made,
      ...packing(meshes, { position }, isSmallest),
    }).byteLength;
    if (coarser < bytes * 0.97) ways.push(`--exactly ${position} makes it ${mb(coarser)}`);
  }
  say(
    `  larger than ${path.basename(chosen)}, which is ${mb(was)}${ways.length === 0 ? '' : `. ${ways.join('; ')}`}`,
  );
}
