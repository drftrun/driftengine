/** Models on a disk: any format opened to be worked on, and what a step needs that only a machine has. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { drftToGlb, packing } from '@driftengine/assets';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import { packChunk, readDrft, sourceOf, writeDrft } from '@driftengine/drft';
import type { DrftAsset, MeshData } from '@driftengine/drft';
import { bakeFile } from '../bake/bake.ts';
import { processTextures } from '../bake/textureCap.ts';
import { cacheOf, keyOf, writeWhole } from '../cache.ts';
import { unsealed } from '../seal/sealed.ts';
import { decodePicture } from '../pictures.ts';
import { Refusal } from '../task.ts';
import { version } from '../version.ts';
import { heardBy, warn } from '../voice.ts';
import type { Model, ModelHands } from './step.ts';

const buffer = (bytes: Uint8Array): ArrayBuffer => bytes.slice().buffer as ArrayBuffer;

/** Any model file, read. One that is no `.drft` is baked first, once for as long as it does not change. */
export async function openAsset(
  named: string,
  root: string,
): Promise<{ readonly asset: DrftAsset; readonly bytes: number }> {
  const file = path.resolve(root, named);
  if (!existsSync(file)) throw new Refusal(`${named} is not there`);
  let from = file;
  if (!/\.drft$/i.test(file)) {
    from = path.join(
      cacheOf(root),
      'opened',
      `${keyOf('opened', { version, files: [file] })}.drft`,
    );
    if (!existsSync(from))
      await heardBy({ say: () => {}, warn }, () =>
        bakeFile(file, { out: from, 'no-lod': true }, root),
      );
  }
  try {
    return { asset: readDrft(buffer(await unsealed(root, from))), bytes: statSync(file).size };
  } catch (error) {
    if (error instanceof Refusal) throw error;
    throw new Refusal(error instanceof Error ? error.message : String(error), { where: named });
  }
}

/** Any model file, as something steps work on. */
export async function openModel(
  named: string,
  root: string,
): Promise<{ readonly model: Model; readonly bytes: number }> {
  const { asset, bytes } = await openAsset(named, root);
  return { model: sourceOf(asset), bytes };
}

/** A model as the file it is asked for as: a `.drft`, packed for a download unless it is to stay plain, or a `.glb`. */
export function fileOf(
  model: Model,
  out: string,
  isPlain = false,
): { readonly bytes: Uint8Array; readonly warnings: readonly string[] } {
  if (model.meshes.length === 0)
    throw new Refusal('There is nothing in this model', {
      fix: 'Begin with a shape, or open a file',
    });
  const pack = isPlain
    ? { quantise: false }
    : model.meshes.every((mesh) => 'positions' in mesh)
      ? packing(model.meshes as readonly MeshData[])
      : { pack: packChunk };
  const drft = writeDrft({ ...model, ...pack });
  if (/\.drft$/i.test(out)) return { bytes: new Uint8Array(drft), warnings: [] };
  if (!/\.glb$/i.test(out)) throw new Refusal(`${out} is neither a .drft nor a .glb`);
  const { glb, warnings } = drftToGlb(readDrft(writeDrft(model)), {
    encodePng: (width, height, rgba) => new Uint8Array(encodePng(width, height, rgba)),
  });
  return { bytes: glb, warnings };
}

/** What a step may ask of this machine. Files are looked for beside whoever names them. */
export const handsAt = (
  folder: string,
  root: string,
  note: (line: string) => void,
): ModelHands => ({
  note,
  png: (width, height, rgba) => new Uint8Array(encodePng(width, height, rgba)),
  read: async (file) => {
    const at = path.resolve(folder, file);
    if (!existsSync(at))
      throw new Refusal(`${file} is not there`, {
        fix: `It is looked for in ${path.relative(root, folder) || 'this folder'}`,
      });
    return new Uint8Array(readFileSync(at));
  },
  open: async (file) =>
    (await openModel(path.relative(root, path.resolve(folder, file)), root)).model,
  texels: decodePicture,
  shrink: async (picture, most) => {
    if (Math.max(picture.width, picture.height) <= most) return null;
    const warnings: string[] = [];
    const [small] = await processTextures(
      [picture],
      { maxSide: most, normalMaps: new Set() },
      warnings,
    );
    warnings.forEach((one) => note(one));
    return small ?? null;
  },
  light: async (model, plan) => {
    const { lightFile } = await import('../light/light.ts');
    const { density, rays, bounces, page, pages, grade, samples, ...said } = (plan ?? {}) as Record<
      string,
      unknown
    >;
    const drft = new Uint8Array(writeDrft(model));
    const work = path.join(cacheOf(root), 'lighting');
    const [level, lights, graded, out] = [
      'level.drft',
      'lights.json',
      'grade.json',
      'level.lit.drft',
    ].map((one) => path.join(work, one)) as [string, string, string, string];
    writeWhole(level, drft);
    writeWhole(lights, JSON.stringify(said));
    if (grade !== undefined) writeWhole(graded, JSON.stringify(grade));
    const numbers = Object.fromEntries(
      Object.entries({ density, rays, bounces, page, pages }).filter(
        ([, value]) => typeof value === 'number',
      ),
    );
    await lightFile(
      level,
      {
        ...numbers,
        out,
        samples: samples === undefined ? 'none' : String(samples),
        ...(Object.keys(said).length === 0 ? {} : { lights }),
        ...(grade === undefined ? {} : { grade: graded }),
      },
      root,
    );
    return sourceOf(readDrft(buffer(new Uint8Array(readFileSync(out)))));
  },
});
