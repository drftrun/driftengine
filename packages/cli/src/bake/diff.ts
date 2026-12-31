/**
 * Compare two models. One responsibility: prove that nothing was lost between them.
 *
 *   npx driftengine diff a.drft b.drft
 *   npx driftengine diff old.glb new.drft
 *
 * A model of another format is read by the bake's own readers, into a file that is thrown away: what is compared is then the model
 * itself and not how two formats write it down.
 *
 * **The parity claim needs a way to be checked, or it is a wish.** The pipeline promises that
 * a `.glb` and an `.fbx` of the same asset bake to the same thing, so which reader a bundle
 * happened to use is invisible downstream. That is only true if somebody measures it, and
 * eyeballing two console logs is how a 401 MB output sat next to a 94 MB one for a while
 * without anybody noticing they were the same model.
 *
 * What it compares is what parity actually means: the geometry totals, the material set, and
 * the texture set. Not the bytes, because two readers legitimately differ in how they group
 * meshes — a format that stores one material per object and one that stores a material layer
 * per polygon will not produce the same *number* of meshes from the same scene, and should
 * not be forced to.
 */

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readDrft } from '@driftengine/drft';
import type { DrftAsset } from '@driftengine/drft';
import { basenameOf } from '@driftengine/assets';
import { heardBy, say } from '../voice.ts';
import { bakeFile } from './bake.ts';
import { type LightDiffers, lightDiffers, lightOf } from './lightDiff.ts';

function load(file: string): DrftAsset {
  const bytes = readFileSync(file);
  return readDrft(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
  );
}

function summarise(asset: DrftAsset): {
  vertices: number;
  triangles: number;
  meshes: number;
  textures: string[];
  materials: string[];
  textured: number;
  blended: number;
  outline: string;
  joints: number;
  clips: string[];
  shapes: number;
  size: string;
} {
  let vertices = 0;
  let triangles = 0;
  const least = [Infinity, Infinity, Infinity];
  const most = [-Infinity, -Infinity, -Infinity];
  for (const mesh of asset.meshes) {
    vertices += mesh.positions.length / 3;
    triangles += mesh.indices.length / 3;
    for (let i = 0; i < mesh.positions.length; i++) {
      least[i % 3] = Math.min(least[i % 3]!, mesh.positions[i]!);
      most[i % 3] = Math.max(most[i % 3]!, mesh.positions[i]!);
    }
  }
  return {
    vertices,
    triangles,
    meshes: asset.meshes.length,
    joints: asset.skins.reduce((sum, { joints }) => sum + joints.length, 0),
    clips: asset.clips.map(({ name, durationSec }) => `${name} ${durationSec.toFixed(2)} s`).sort(),
    shapes: asset.meshes.reduce((sum, { morphTargetCount = 0 }) => sum + morphTargetCount, 0),
    /* To a centimetre: packing moves a vertex by a fraction of a millimetre. */
    size: vertices === 0 ? 'none' : most.map((x, c) => (x - least[c]!).toFixed(2)).join(' x '),
    /*
     * Reported, and deliberately not part of the parity claim. A coarse level is built by
     * clustering whatever meshes a reader produced, and mesh *grouping* legitimately differs
     * between formats — so two honest bakes of one asset can carry outlines of slightly
     * different sizes while the geometry they stand for matches triangle for triangle.
     */
    outline: asset.lods.map((lod) => `${lod.indices.length / 3} triangles`).join(', ') || 'none',
    /* By basename, since the same image is legitimately declared by different paths. */
    textures: asset.textures.map((t) => basenameOf(t.name)).sort(),
    materials: asset.materials
      .map((m) => m.name)
      .filter((n) => n !== '')
      .sort(),
    textured: asset.materials.filter((m) => m.albedo >= 0).length,
    blended: asset.materials.filter((m) => m.opacity < 1).length,
  };
}

/** What two files have, side by side, and whether it is the same geometry. */
export interface Compared {
  /** The same triangles, joints, movements and face shapes, and as large: what has to be before the older of two may go. */
  readonly same: boolean;
  /** The rows that differ, by name. */
  readonly differing: readonly string[];
  /** How far apart their baked light is, where either has any. */
  readonly light?: LightDiffers;
}

/** Two `.drft` files held beside each other: what one has and the other has not, and how far their numbers are apart. */
export function compareFiles(left: string, right: string): Compared {
  return compareAssets(load(left), load(right), [left, right], true);
}

const isDrft = (file: string): boolean => path.extname(file).toLowerCase() === '.drft';

/** Two models of any format the bake reads. What is no `.drft` is read as a bake reads it, and nothing is left of that. */
export async function compareModels(left: string, right: string): Promise<Compared> {
  const beside = mkdtempSync(path.join(tmpdir(), 'driftengine-diff-'));
  const read = async (file: string, name: string): Promise<DrftAsset> => {
    if (isDrft(file)) return load(file);
    const out = path.join(beside, `${name}.drft`);
    await heardBy({ say: () => {}, warn: () => {} }, () => bakeFile(file, { out, 'no-lod': true }));
    return load(out);
  };
  try {
    return compareAssets(
      await read(left, 'one'),
      await read(right, 'other'),
      [left, right],
      isDrft(left) && isDrft(right),
    );
  } finally {
    rmSync(beside, { recursive: true, force: true });
  }
}

/** `hasOutlines`: both were baked already, so that a coarse level one of them has not is worth saying. */
function compareAssets(
  one: DrftAsset,
  other: DrftAsset,
  [left, right]: readonly [string, string],
  hasOutlines: boolean,
): Compared {
  const a = summarise(one);
  const b = summarise(other);
  const light =
    one.lightPages.length + other.lightPages.length > 0 ||
    one.lightSamples !== null ||
    other.lightSamples !== null
      ? lightDiffers(one, other)
      : undefined;
  const rows: [string, string, string][] = [
    ['vertices', String(a.vertices), String(b.vertices)],
    ['triangles', String(a.triangles), String(b.triangles)],
    ['meshes', String(a.meshes), String(b.meshes)],
    ['textured materials', String(a.textured), String(b.textured)],
    ['blended materials', String(a.blended), String(b.blended)],
    ['textures', a.textures.join(', '), b.textures.join(', ')],
    ...(hasOutlines ? [['outline', a.outline, b.outline] as [string, string, string]] : []),
    ['joints', String(a.joints), String(b.joints)],
    ['movements', a.clips.join(', ') || 'none', b.clips.join(', ') || 'none'],
    ['face shapes', String(a.shapes), String(b.shapes)],
    ['size in metres', a.size, b.size],
    ...(light === undefined
      ? []
      : [['baked light', lightOf(one), lightOf(other)] as [string, string, string]]),
  ];

  say(`${''.padEnd(22)}${path.basename(left).padEnd(38)}${path.basename(right)}`);
  const differing: string[] = [];
  for (const [label, x, y] of rows) {
    const same = x === y && (label !== 'baked light' || (light?.says.length ?? 0) === 0);
    if (!same) differing.push(label);
    say(`${same ? '  ' : '! '}${label.padEnd(20)}${x.slice(0, 36).padEnd(38)}${y.slice(0, 36)}`);
  }

  /*
   * Triangles are the one number that must match exactly. Mesh counts may legitimately
   * differ, because grouping is a property of how a format stores materials rather than of
   * the model, so a difference there is reported without being called a failure.
   */
  const isWhole =
    a.joints === b.joints &&
    a.shapes === b.shapes &&
    a.clips.join() === b.clips.join() &&
    a.size === b.size;
  const same = a.triangles === b.triangles && isWhole;
  say(
    same
      ? `\nGeometry matches: ${a.triangles} triangles, ${a.vertices} vertices.` +
          (differing.length === 0
            ? ' Everything else matches too.'
            : ` ${differing.length} row(s) differ, listed above with a !`)
      : a.triangles === b.triangles
        ? '\nThe same triangles, and not the same model: joints, movements, face shapes or size differ, marked with a !'
        : `\n${a.triangles} triangles against ${b.triangles}. These are not the same geometry.`,
  );
  for (const line of light?.says ?? []) say(`  light: ${line}`);
  return { same, differing, ...(light === undefined ? {} : { light }) };
}
