/** A level to be checked, out of every file it is in: a `.drft`, anything that is baked to one, or triangles a game wrote itself. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { levelSolids } from '@driftengine/assets';
import { openAsset } from '../model/disk.ts';
import type { Triple } from '../model/step.ts';
import { Refusal } from '../task.ts';
import type { LevelTriangles } from './check.ts';

interface Written {
  readonly parts?: readonly {
    readonly name?: string;
    readonly material?: string;
    readonly bothSides?: boolean;
    readonly positions: readonly number[];
    readonly indices?: readonly number[];
  }[];
}

export async function asLevel(
  files: readonly string[],
  root: string,
): Promise<LevelTriangles & { readonly shadows: readonly { readonly positions: Float32Array }[] }> {
  const all: LevelTriangles[] = [];
  const shadows: { readonly positions: Float32Array }[] = [];
  for (const named of files) {
    if (/\.json$/i.test(named)) {
      all.push(written(json(path.resolve(root, named), named) as Written, named));
      continue;
    }
    const { asset } = await openAsset(named, root);
    /* Everything that is drawn, whatever it is for: a leaf that is gone through is seen. */
    const solids = levelSolids(asset, { roles: { '*': 'solid' } });
    const two = new Set(
      asset.materials.filter((one) => one.doubleSided === true).map(({ name }) => name),
    );
    all.push({
      positions: solids.positions,
      indices: solids.indices,
      partOf: solids.partOf,
      parts: solids.parts.map((part) => ({ ...part, bothSides: two.has(part.material) })),
    });
    shadows.push(...asset.shadows.map(({ mesh }) => ({ positions: mesh.positions })));
  }
  return { ...together(all), shadows };
}

function written({ parts }: Written, named: string): LevelTriangles {
  if (!Array.isArray(parts) || parts.length === 0)
    throw new Refusal('It has no parts', {
      where: named,
      fix: 'As { "parts": [ { "name": "floor", "material": "oak", "positions": [ … ], "indices": [ … ] } ] }',
    });
  return together(
    parts.map(({ name = 'part', material = '', bothSides = false, positions, indices }) => {
      const corners =
        indices ?? positions.map((_: number, i: number) => i).slice(0, positions.length / 3);
      if (positions.length % 3 !== 0 || corners.length % 3 !== 0)
        throw new Refusal(`"${name}" is no list of triangles`, { where: named });
      return {
        positions: Float32Array.from(positions),
        indices: Uint32Array.from(corners),
        parts: [{ name, material, bothSides }],
        partOf: new Uint16Array(corners.length / 3),
      };
    }),
  );
}

export function together(all: readonly LevelTriangles[]): LevelTriangles {
  if (all.length === 1) return all[0]!;
  const positions = new Float32Array(all.reduce((sum, one) => sum + one.positions.length, 0));
  const indices = new Uint32Array(all.reduce((sum, one) => sum + one.indices.length, 0));
  const partOf = new Uint16Array(indices.length / 3);
  let [v, k, first] = [0, 0, 0];
  for (const one of all) {
    positions.set(one.positions, v * 3);
    for (let i = 0; i < one.indices.length; i++) indices[k + i] = one.indices[i]! + v;
    for (let i = 0; i < one.partOf.length; i++) partOf[k / 3 + i] = one.partOf[i]! + first;
    v += one.positions.length / 3;
    k += one.indices.length;
    first += one.parts.length;
  }
  return { positions, indices, partOf, parts: all.flatMap(({ parts }) => parts) };
}

const json = (file: string, named: string): unknown => {
  if (!existsSync(file)) throw new Refusal(`${named} is not there`);
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Refusal((error as Error).message, { where: named });
  }
};

/** Places to stand, as a list or by their names. */
export function placesIn(file: string, named: string): Triple[] {
  const said = json(file, named);
  const list = Array.isArray(said) ? said : Object.values(said as object);
  if (
    list.length === 0 ||
    !list.every(
      (one) =>
        Array.isArray(one) &&
        one.length >= 3 &&
        one.slice(0, 3).every((x) => typeof x === 'number'),
    )
  )
    throw new Refusal('These are no places', {
      where: named,
      fix: 'As [ [0, 0, 4], [3, 1.2, -2] ], or { "gate": [0, 0, 4] }',
    });
  return list.map((one: readonly number[]) => [one[0]!, one[1]!, one[2]!]);
}
