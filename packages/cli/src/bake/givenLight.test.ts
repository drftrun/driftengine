import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { drftToGlb } from '@driftengine/assets';
import { unpackRgb9e5 } from '@driftengine/core';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import { readDrft, writeDrft } from '@driftengine/drft';
import { heardBy } from '../voice.ts';
import { compareFiles } from './diff.ts';
import { bakeFile } from './bake.ts';

/** A Radiance picture of two rows by two, each texel written out plain. */
function hdr(texels: readonly (readonly [number, number, number])[]): Uint8Array {
  const head = new TextEncoder().encode('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 2\n');
  const body = texels.flatMap(([r, g, b]) => {
    const most = Math.max(r, g, b);
    const e = most === 0 ? 0 : Math.ceil(Math.log2(most * (256 / 255)));
    return most === 0
      ? [0, 0, 0, 0]
      : [...[r, g, b].map((v) => Math.floor((v * 256) / 2 ** e)), e + 128];
  });
  return new Uint8Array([...head, ...body]);
}
const QUAD = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  colors: new Float32Array(12).fill(1),
  emissive: new Float32Array(4),
  uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
  lightmapUvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
  indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
};
const quiet = <T>(work: () => Promise<T>): Promise<T> =>
  heardBy({ say: () => {}, warn: () => {} }, work);

it('LIGHT BAKED ELSEWHERE GOES IN WITH THE MODEL, by the coordinates that were named, in the units of every other light', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'given-'));
  const put = (name: string, bytes: Uint8Array): void =>
    writeFileSync(path.join(root, name), bytes);
  put('room.glb', drftToGlb(readDrft(writeDrft({ meshes: [QUAD] }))).glb);
  put(
    'page.hdr',
    hdr([
      [2, 1, 0.5],
      [0.25, 0.25, 0.25],
      [0, 0, 0],
      [8, 8, 8],
    ]),
  );
  put('from.png', encodePng(2, 2, new Uint8Array(16).fill(200)));
  const made = await quiet(() =>
    bakeFile(
      path.join(root, 'room.glb'),
      {
        out: 'room.drft',
        'lightmap-uv': '1',
        light: 'page.hdr',
        'light-direction': 'from.png',
        'light-times': 0.5,
        'no-lod': true,
      },
      root,
    ),
  );
  expect(made.meshes).toBe(1);
  const file = path.join(root, 'room.drft');
  const read = readDrft(new Uint8Array(readFileSync(file)).buffer);
  expect(read.lightBinds).toMatchObject([{ mesh: 0, page: 0, region: [1, 1, 0, 0] }]);
  expect(read.lightBinds[0]?.places.length).toBeGreaterThan(0);
  const [page] = read.lightPages;
  expect(page).toMatchObject({ width: 2, height: 2, holds: ['bounce', 'sky', 'lamps', 'glow'] });
  expect([...(page?.direction ?? [])]).toEqual(Array(16).fill(200));
  const values = [...(page?.irradiance ?? [])].map((word) => {
    const out: number[] = [];
    unpackRgb9e5(word, out);
    return out.map((v) => +v.toFixed(1));
  });
  expect(values).toEqual([
    [1, 0.5, 0.3],
    [0.1, 0.1, 0.1],
    [0, 0, 0],
    [4, 4, 4],
  ]);

  /* Without the coordinates, or black, or of another size, it is said and nothing is written. */
  const told = (more: object) =>
    quiet(() =>
      bakeFile(path.join(root, 'room.glb'), { out: 'no.drft', 'no-lod': true, ...more }, root),
    ).then(() => 'taken', String);
  put(
    'black.hdr',
    hdr([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]),
  );
  put('small.png', encodePng(1, 1, new Uint8Array(4)));
  expect(await told({ 'lightmap-uv': '1', light: 'black.hdr' })).toMatch(
    /black from corner to corner/,
  );
  expect(
    await told({ 'lightmap-uv': '1', light: 'page.hdr', 'light-direction': 'small.png' }),
  ).toMatch(/1 by 1, and the light 2 by 2/);
  expect(await told({ 'lightmap-uv': '1', light: 'page.hdr', 'light-holds': ['moon'] })).toMatch(
    /no "moon"/,
  );

  /* And two files that differ in nothing but their light are told apart by it. */
  put(
    'other.hdr',
    hdr([
      [2, 1, 0.5],
      [0.25, 0.25, 0.25],
      [0, 0, 0],
      [16, 16, 16],
    ]),
  );
  await quiet(() =>
    bakeFile(
      path.join(root, 'room.glb'),
      {
        out: 'other.drft',
        'lightmap-uv': '1',
        light: 'other.hdr',
        'light-times': 0.5,
        'no-lod': true,
      },
      root,
    ),
  );
  const compared = await quiet(async () => compareFiles(file, path.join(root, 'other.drft')));
  expect(compared).toMatchObject({ same: true, differing: ['baked light'] });
  /* Eight against sixteen, halved, in one texel of four; a Radiance picture is right to a part in 256. */
  expect(compared.light?.most).toBeCloseTo(4, 1);
  expect(compared.light?.pages[0]?.mean).toBeCloseTo(1, 1);
});
