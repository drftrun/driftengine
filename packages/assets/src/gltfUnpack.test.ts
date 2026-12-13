/**
 * A glTF compressed by the tools people use (`scripts/fixtures/gltf`), against the same model as it was
 * before: the same triangles where they were, the same materials, the same rig moving the same way.
 */
import { readFileSync } from 'node:fs';
import { CODEC_BC, type DrftTextureSource, type MeshData } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { embedCarried } from './bake/textures.ts';
import { readModel, type ModelImport } from './readModel.ts';

const read = async (file: string): Promise<ModelImport> => {
  const bytes = new Uint8Array(
    readFileSync(new URL(`../../../scripts/fixtures/${file}`, import.meta.url)),
  );
  return await readModel({ name: file, bytes });
};

type Corner = readonly number[];
/** Each triangle's corners, position and normal and texture, beginning from any of the three. */
function triangles({ positions, normals, uvs, indices }: MeshData): Corner[][] {
  const out: Corner[][] = [];
  for (let t = 0; t < indices.length; t += 3) {
    out.push(
      [0, 1, 2].map((k) => {
        const v = indices[t + k] as number;
        const uv = uvs === undefined ? [] : [uvs[v * 2] as number, uvs[v * 2 + 1] as number];
        return [
          ...positions.subarray(v * 3, v * 3 + 3),
          ...[...normals.subarray(v * 3, v * 3 + 3)].map((n) => n / 16),
          ...uv.map((n) => n / 4),
        ];
      }),
    );
  }
  return out;
}
const near = (a: Corner[], b: Corner[], within: number): boolean =>
  [0, 1, 2].some((turn) =>
    a.every((corner, k) =>
      corner.every((v, i) => Math.abs(v - (b[(k + turn) % 3]?.[i] as number)) <= within),
    ),
  );
const area = ([a, b, c]: Corner[]): number => {
  const [u, v] = [b, c].map((p) => [0, 1, 2].map((i) => (p?.[i] as number) - (a?.[i] as number)));
  const [x, y] = [u as number[], v as number[]];
  return Math.hypot(
    x[1]! * y[2]! - x[2]! * y[1]!,
    x[2]! * y[0]! - x[0]! * y[2]!,
    x[0]! * y[1]! - x[1]! * y[0]!,
  );
};

describe.each([
  ['materials', 'draco'],
  ['materials', 'meshopt'],
  ['mesh', 'draco'],
  ['mesh', 'meshopt'],
  ['shapes', 'draco'],
  ['shapes', 'meshopt'],
  ['rig', 'draco'],
])('%s.glb compressed by %s', (name, how) => {
  it('IS THE MODEL IT WAS, TRIANGLE FOR TRIANGLE', async () => {
    const [was, is] = [await read(`blend/${name}.glb`), await read(`gltf/${name}-${how}.glb`)];
    expect(is.warnings.filter((line) => line.includes('requires'))).toEqual([]);
    expect(is.meshes.length).toBe(was.meshes.length);
    expect(is.materials?.map((m) => m.name)).toEqual(was.materials?.map((m) => m.name));
    was.meshes.forEach((mesh, m) => {
      const found = triangles(is.meshes[m] as MeshData);
      /* A triangle of no area is one an encoder may leave out. */
      const real = triangles(mesh).filter((each) => area(each) > 1e-6);
      const lost = real.filter((each) => !found.some((other) => near(each, other, 4e-3)));
      expect(lost, `${name} mesh ${m}`).toEqual([]);
      expect(found.filter((each) => area(each) > 1e-6).length).toBe(real.length);
      expect(is.meshes[m]?.morphTargetCount).toBe(mesh.morphTargetCount);
    });
  });
});

describe('a rig', () => {
  it.each(['draco', 'meshopt'])('COMPRESSED BY %s MOVES AS IT DID', async (how) => {
    const [was, is] = [await read('blend/rig.glb'), await read(`gltf/rig-${how}.glb`)];
    expect(is.skins?.[0]?.joints).toEqual(was.skins?.[0]?.joints);
    expect(is.clips?.map(({ name }) => name)).toEqual(was.clips?.map(({ name }) => name));
    const turn = (model: ModelImport, at: number): number[] => {
      const track = model.clips?.[0]?.tracks.find(
        (each) => each.path === 'rotation' && each.joint === 1,
      );
      if (track === undefined) throw new Error('the clip turns no joint');
      const after = track.times.findIndex((time) => time >= at);
      const b = Math.max(after, 1);
      const [t0, t1] = [track.times[b - 1] as number, track.times[b] as number];
      const f = Math.min(Math.max((at - t0) / (t1 - t0), 0), 1);
      return [0, 1, 2, 3].map(
        (c) =>
          (track.values[(b - 1) * 4 + c] as number) * (1 - f) +
          (track.values[b * 4 + c] as number) * f,
      );
    };
    const long = was.clips?.[0]?.durationSec as number;
    for (let i = 0; i <= 10; i++) {
      const [a, b] = [turn(was, (long * i) / 10), turn(is, (long * i) / 10)];
      expect(Math.abs(a.reduce((sum, v, c) => sum + v * (b[c] as number), 0))).toBeGreaterThan(
        0.999,
      );
    }
  });
});

describe('a model whose pictures are Basis', () => {
  it('IS EMBEDDED WITH THEM AS BLOCKS, and not one of them missing', async () => {
    const is = await read('gltf/materials-basis.glb');
    const was = await read('blend/materials.glb');
    expect(is.warnings).toEqual([]);
    const warnings: string[] = [];
    const embedded = embedCarried(is.textures ?? [], warnings);
    expect(warnings).toEqual([]);
    expect(embedded.map(({ codec }) => codec)).toEqual(embedded.map(() => CODEC_BC));
    /* The tool that packed it joins pictures that are alike, so each is found by the material it is on. */
    const sizes = (model: ModelImport, pictures: readonly DrftTextureSource[]): unknown =>
      model.materials?.map(({ name, albedo, normalMap, ormMap }) => [
        name,
        ...[albedo, normalMap, ormMap].map((i) => [pictures[i]?.width, pictures[i]?.height]),
      ]);
    expect(sizes(is, embedded)).toEqual(sizes(was, embedCarried(was.textures ?? [], [])));
  });
});
