/**
 * Every field of a mesh comes back out of a file, or is refused as it is written. None is left out without a word.
 *
 * Twice one was: the channel until 1.23, and the light coordinates until 1.31. Each was read from a mesh by everything that draws and by nothing that writes, so whoever baked a
 * level found it dark and nothing had said why. The list below is typed by the mesh itself, so a field that is added to `MeshData` and not here does not compile.
 */
import { describe, expect, it } from 'vitest';
import { packChunk, readDrft, writeDrft } from './index.ts';
import type { MeshData } from './meshData.ts';

const POINTS = 6;
/** Numbers that differ from one another, from 0 to 1, so that two fields that changed places are told. */
const some = (width: number, from = 0): Float32Array =>
  Float32Array.from({ length: POINTS * width }, (_, i) => ((i * 7 + from) % 32) / 32);
const each = (one: readonly number[]): Float32Array =>
  Float32Array.from({ length: POINTS * one.length }, (_, i) => one[i % one.length] as number);

const BARE: MeshData = {
  positions: some(3),
  normals: each([0, 0, 1]),
  colors: some(3, 5),
  emissive: some(1, 9),
  indices: new Uint32Array([0, 1, 2, 3, 4, 5]),
};
const RIG = { joints: each([0, 1, 2, 3]), weights: each([0.4, 0.3, 0.2, 0.1]) };
const SHAPES = { morphTargets: some(6, 3), morphTargetCount: 2 };

/** A mesh with each field in it, and what else that field cannot be without. */
const WITH: { readonly [Field in keyof Required<MeshData>]: MeshData } = {
  positions: BARE,
  normals: BARE,
  colors: BARE,
  emissive: BARE,
  indices: BARE,
  specular: { ...BARE, specular: some(1, 1) },
  uvs: { ...BARE, uvs: some(2, 2) },
  emissiveColor: { ...BARE, emissiveColor: some(3, 4) },
  roughness: { ...BARE, roughness: some(1, 6) },
  grain: { ...BARE, grain: some(1, 7) },
  relief: { ...BARE, relief: some(1, 8) },
  lightmapUvs: { ...BARE, lightmapUvs: some(2, 10) },
  tangents: { ...BARE, uvs: some(2, 2), tangents: each([1, 0, 0, -1]) },
  layers: { ...BARE, layers: each([3]) },
  channel: { ...BARE, channel: some(4, 11) },
  joints: { ...BARE, ...RIG },
  weights: { ...BARE, ...RIG },
  joints2: {
    ...BARE,
    joints: RIG.joints,
    weights: each([0.3, 0.2, 0.1, 0.1]),
    joints2: each([4, 5, 6, 7]),
    weights2: each([0.1, 0.1, 0.05, 0.05]),
  },
  weights2: {
    ...BARE,
    joints: RIG.joints,
    weights: each([0.3, 0.2, 0.1, 0.1]),
    joints2: each([4, 5, 6, 7]),
    weights2: each([0.1, 0.1, 0.05, 0.05]),
  },
  morphTargets: { ...BARE, ...SHAPES },
  morphTargetCount: { ...BARE, ...SHAPES },
  morphNames: { ...BARE, ...SHAPES, morphNames: ['open', 'shut'] },
  morphNormals: { ...BARE, ...SHAPES, morphNormals: some(6, 12) },
  morphArcs: { ...BARE, ...SHAPES, morphArcs: [0] },
};

/** Beside anything an importer brings: each on its own, and then what may stand together. */
describe('a mesh that was written', () => {
  for (const [how, options] of [
    ['as it is', {}],
    ['in fewer bits', { quantise: true }],
    ['packed', { pack: packChunk }],
  ] as const)
    it(`COMES BACK WITH EVERY FIELD IT HAD, OR WAS REFUSED: ${how}`, () => {
      const lost: string[] = [];
      for (const [field, mesh] of Object.entries(WITH) as [keyof MeshData, MeshData][]) {
        let back: MeshData | undefined;
        try {
          back = readDrft(writeDrft({ meshes: [mesh], ...options })).meshes[0];
        } catch (error) {
          expect(String(error), `${field} is refused by its name`).toContain(field);
          continue;
        }
        const [was, is] = [mesh[field], back?.[field]];
        if (is === undefined || is === null) {
          lost.push(field);
          continue;
        }
        if (typeof was === 'number') expect(is, field).toBe(was);
        else {
          const [a, b] = [was, is].map((one) => Array.from(one as ArrayLike<number | string>));
          expect(b?.length, field).toBe(a?.length);
          a?.forEach((one, i) => {
            if (typeof one === 'string') expect(b?.[i], field).toBe(one);
            else expect(Math.abs((b?.[i] as number) - one), `${field} ${i}`).toBeLessThan(0.002);
          });
        }
      }
      expect(lost, 'left out without a word').toEqual([]);
    });
});
