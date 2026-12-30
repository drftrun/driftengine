import { describe, expect, it } from 'vitest';
import {
  DrftStream,
  dataNamed,
  fineEnough,
  movedSince,
  packChunk,
  packFiner,
  placesOn,
  readDrft,
  writeDrft,
  type DrftData,
  type DrftLightPage,
  type DrftSource,
} from './index.ts';
import type { MeshData } from './meshData.ts';

/** A wall of `n` by `n` squares, `wide` metres to a side, that knows where on a page it is. */
function wall(n: number, wide: number, x = 0): MeshData {
  const points = (n + 1) ** 2;
  const at = (i: number): [number, number] => [(i % (n + 1)) / n, Math.floor(i / (n + 1)) / n];
  const list = (width: number, one: (u: number, v: number) => number[]): Float32Array =>
    Float32Array.from(
      Array.from({ length: points }, (_, i) => one(...at(i)).slice(0, width)).flat(),
    );
  const indices: number[] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const a = r * (n + 1) + c;
      indices.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  return {
    positions: list(3, (u, v) => [x + u * wide, v * wide, 0]),
    normals: list(3, () => [0, 0, 1]),
    colors: list(3, () => [0.8, 0.8, 0.8]),
    emissive: new Float32Array(points),
    lightmapUvs: list(2, (u, v) => [u, v]),
    indices: Uint32Array.from(indices),
  };
}
const page = (value: number): DrftLightPage => ({
  width: 8,
  height: 4,
  irradiance: new Uint32Array(32).fill(value),
  direction: new Uint8Array(128).fill(value & 255),
  holds: ['bounce', 'sky'],
});
const source = (more: Partial<DrftSource> = {}): DrftSource => {
  const meshes = [wall(4, 3), wall(2, 1, 5), wall(2, 1, 9)];
  return {
    meshes,
    lightPages: [page(77), page(1234)],
    lightBinds: [
      { mesh: 0, page: 0, region: [0.5, 0.5, 0.25, 0], places: placesOn(meshes[0] as MeshData) },
      {
        mesh: 2,
        page: 1,
        region: [1, 1, 0, 0],
        places: placesOn(meshes[2] as MeshData),
        copies: new Float32Array([1, 1, 0, 0, 0.5, 1, 0.5, 0]),
      },
    ],
    lightSamples: {
      positions: new Float32Array([1, 2, 3, 4, 5, 6]),
      light: Float32Array.from({ length: 54 }, (_, i) => i / 8),
      holds: ['sky'],
    },
    shadows: [{ mesh: wall(1, 2) }, { mesh: wall(1, 0.05), thin: true }],
    ...more,
  };
};

describe('baked light in a file', () => {
  it('COMES BACK WHOLE: its pages, who wears them, the light in the air and what only casts a shadow', () => {
    for (const more of [
      {},
      { quantise: true },
      { pack: packChunk },
      { precision: fineEnough(10), pack: packFiner(fineEnough(10)) },
    ]) {
      const back = readDrft(writeDrft(source(more)));
      expect(back.lightPages.map(({ irradiance, holds }) => [irradiance[31], holds])).toEqual([
        [77, ['bounce', 'sky']],
        [1234, ['bounce', 'sky']],
      ]);
      expect(back.lightBinds.map(({ mesh, page: of, region }) => [mesh, of, ...region])).toEqual([
        [0, 0, 0.5, 0.5, 0.25, 0],
        [2, 1, 1, 1, 0, 0],
      ]);
      expect([...(back.lightBinds[1]?.copies ?? [])]).toEqual([1, 1, 0, 0, 0.5, 1, 0.5, 0]);
      expect(back.lightSamples?.light[53]).toBe(53 / 8);
      expect(back.shadows.map(({ mesh, thin }) => [mesh.indices.length, thin])).toEqual([
        [6, undefined],
        [6, true],
      ]);
      expect(back.skipped).toEqual([]);
      for (const { mesh, places } of back.lightBinds)
        expect(
          movedSince(back.meshes[mesh] as MeshData, places),
          'rounding moved nothing that matters',
        ).toBeLessThan(0.001);
    }
  });

  it('IS ON ITS WAY BEFORE WHAT WEARS IT: who wears what first, and each page ahead of its mesh', () => {
    const order: string[] = [];
    const stream = new DrftStream({
      onLightBinds: (binds) => order.push(`${binds.length} bound`),
      onLightPage: (_page, ordinal) => order.push(`page ${ordinal}`),
      onMesh: (_mesh, ordinal) => order.push(`mesh ${ordinal}`),
      onLightSamples: () => order.push('air'),
      onShadow: ({ thin }, ordinal) =>
        order.push(`shadow ${ordinal}${thin === true ? ' thin' : ''}`),
    });
    stream.push(new Uint8Array(writeDrft(source())));
    expect(order).toEqual([
      '2 bound',
      'air',
      'page 0',
      'mesh 0',
      'mesh 1',
      'page 1',
      'mesh 2',
      'shadow 0',
      'shadow 1 thin',
    ]);
  });

  it('NOTICES A PIECE THAT WAS MOVED SINCE, and is not taken in by a file written another way', () => {
    const mesh = wall(6, 4);
    const places = placesOn(mesh);
    expect(places.length).toBe(40);
    expect(movedSince(mesh, places)).toBeLessThan(1e-5);
    const moved = { ...mesh, positions: mesh.positions.map((x, i) => (i % 3 === 0 ? x + 0.1 : x)) };
    expect(movedSince(moved, places)).toBeCloseTo(0.1, 4);
    /* Its triangles in another order, and another corner first. */
    const turned = {
      ...mesh,
      indices: Uint32Array.from(
        Array.from({ length: mesh.indices.length / 3 }, (_, t) => {
          const at = mesh.indices.length - 3 - t * 3;
          return [mesh.indices[at + 1], mesh.indices[at + 2], mesh.indices[at]] as number[];
        }).flat(),
      ),
    };
    expect(movedSince(turned, places)).toBeLessThan(1e-5);
    expect(
      movedSince(
        { ...mesh, lightmapUvs: mesh.lightmapUvs?.map((x) => x + 2) as Float32Array },
        places,
      ),
    ).toBe(Infinity);
  });

  it('IS REFUSED WHERE IT IS BOUND TO NOTHING: no such page, no such mesh, or a mesh that does not know where on it', () => {
    const { lightmapUvs: _, ...bare } = wall(1, 1);
    const bind = { mesh: 0, page: 0, region: [1, 1, 0, 0] as const, places: new Float32Array(0) };
    const write = (more: Partial<DrftSource>) => () =>
      writeDrft({ meshes: [wall(1, 1)], lightPages: [page(1)], lightBinds: [bind], ...more });
    expect(write({})).not.toThrow();
    expect(write({ meshes: [bare] })).toThrow(/mesh 0 .*lightmapUvs/);
    expect(write({ lightPages: [] })).toThrow(/page 0/);
    expect(write({ lightBinds: [{ ...bind, mesh: 3 }] })).toThrow(/mesh 3/);
    expect(write({ lightBinds: [bind, bind] })).toThrow(/two light pages/);
  });

  it('A FILE WITHOUT ANY IS WHAT 1.30 WROTE, but for its version', () => {
    const { lightmapUvs: _, ...bare } = wall(2, 1);
    const names = [...new TextDecoder('latin1').decode(writeDrft({ meshes: [bare] }))].join('');
    for (const code of ['LMAP', 'LMBD', 'LPRB', 'SHDW', 'DATA', 'SEAL'])
      expect(names).not.toContain(code);
  });
});

describe("a game's own data", () => {
  const blocks: DrftData[] = [
    { name: 'grips', values: new Float32Array([1.5, -2, 3, 4, 5, 6.25]), width: 3 },
    { name: 'times', values: new Float64Array([0.1, 1e300]) },
    { name: 'steps', values: Uint16Array.from({ length: 999 }, (_, i) => i * 3) },
    { name: 'signs', values: new Int8Array([-1, 0, 1]) },
    { name: 'said', values: JSON.stringify({ who: 'Ä', what: ['x', 'y'] }) },
    { name: 'none', values: new Int32Array(0) },
  ];

  it('COMES BACK AS THE ARRAY IT WAS, plain and packed, with nothing else in the file', () => {
    for (const more of [{}, { pack: packChunk }, { pack: packFiner(fineEnough(1)) }]) {
      const back = readDrft(writeDrft({ meshes: [], data: blocks, ...more }));
      expect(back.data).toEqual(blocks);
      expect(back.meshes).toEqual([]);
    }
    const long = {
      name: 'heights',
      values: Float32Array.from(
        { length: 40_000 },
        (_, i) => Math.round(Math.sin(i / 90) * 500) / 100,
      ),
    };
    const plain = writeDrft({ meshes: [], data: [long] }).byteLength;
    expect(
      writeDrft({ meshes: [], data: [long], pack: packFiner(fineEnough(1)) }).byteLength,
    ).toBeLessThan(plain / 2);
  });

  it('IS FOUND BY ITS NAME, and a wrong one says which there are', () => {
    expect(dataNamed(blocks, 'signs')).toEqual(new Int8Array([-1, 0, 1]));
    expect(() => dataNamed(blocks, 'grip')).toThrow(/"grip".*"grips"/);
    expect(() =>
      writeDrft({ meshes: [], data: [blocks[0] as DrftData, blocks[0] as DrftData] }),
    ).toThrow(/two blocks/);
    expect(() =>
      writeDrft({ meshes: [], data: [{ name: 'odd', values: new Uint8Array(4), width: 3 }] }),
    ).toThrow(/groups of 3/);
  });
});
