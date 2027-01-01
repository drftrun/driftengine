import { readDrft, writeDrft } from '@driftengine/drft';
import { unpackRgb9e5 } from '@driftengine/core';
import { expect, it } from 'vitest';
import { bakeLight } from './bake.ts';
import { grade } from './grade.ts';
import { levelOf } from './levelFile.ts';
import { packParts, unpackParts } from './partsFile.ts';

/** A floor two metres wide whose middle is that far along, and a white wall behind each that the sun shines on. */
const plate = (corners: readonly (readonly [number, number, number])[], up: readonly number[]) => ({
  positions: new Float32Array(corners.flat()),
  normals: new Float32Array([up, up, up, up].flat()),
  colors: new Float32Array(12).fill(0.8),
  emissive: new Float32Array(4),
  indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
});
const floor = (x: number) =>
  plate(
    [
      [x - 1, 0, 1],
      [x + 1, 0, 1],
      [x + 1, 0, -1],
      [x - 1, 0, -1],
    ],
    [0, 1, 0],
  );
const wall = (x: number) =>
  plate(
    [
      [x - 1, 0, -1],
      [x + 1, 0, -1],
      [x + 1, 2, -1],
      [x - 1, 2, -1],
    ],
    [0, 0, 1],
  );
const NAMES = ['yard', 'arena', 'wall'];
const LEVEL = readDrft(
  writeDrft({
    meshes: [floor(0), floor(4), wall(4)],
    nodes: NAMES.map((name, mesh) => ({
      name,
      mesh,
      parent: -1,
      translation: [0, 0, 0],
      rotation: [0, 0, 0, 1],
      scale: [1, 1, 1],
    })),
  }),
);
const SUN = { toward: [0, 1, 1], color: [3, 3, 3], bake: 'whole' } as const;

const OUT = [0, 0, 0];
const bright = (page: { irradiance: Uint32Array }): number =>
  Math.max(...Array.from(page.irradiance, (v) => (unpackRgb9e5(v, OUT), OUT[0]!)));

it('A MESH MAY HAVE THE SUN BY ITS BOUNCE ALONE while the rest has all of it, in one bake', async () => {
  const { scene } = levelOf(LEVEL, { sun: SUN, meshes: { arena: { sun: 'bounce' } } }, () => null);
  const baked = await bakeLight(scene, { threads: 0, density: 6, rays: 64 });
  const pageOf = (mesh: number) => baked.binds.find((bind) => bind.mesh === mesh)!.page;
  /* What a page holds is left out by whoever draws, for all that is on it: so the two are on two. */
  expect(pageOf(0)).toBe(pageOf(2));
  expect(pageOf(1)).not.toBe(pageOf(0));
  const [whole, bounced] = [baked.pages[pageOf(0)]!, baked.pages[pageOf(1)]!];
  expect(whole.holds).toContain('sun');
  expect(bounced.holds).not.toContain('sun');
  expect(bounced.holds).toContain('bounce');
  /* It faces the sun by the root of a half, and has a good part of a white wall over it. */
  expect(bright(whole)).toBeGreaterThan(2);
  expect(bright(bounced)).toBeGreaterThan(0.1);
  expect(bright(bounced)).toBeLessThan(1.2);
  /* And a new look of what was kept is of the same kind. */
  const again = grade(unpackParts(packParts(baked.parts).buffer as ArrayBuffer), {});
  expect(again.map(({ holds }) => holds.includes('sun'))).toEqual(
    baked.pages.map(({ holds }) => holds.includes('sun')),
  );
});

it('A WORD IT DOES NOT KNOW IS REFUSED', () => {
  expect(() =>
    levelOf(LEVEL, { sun: SUN, meshes: { arena: { sun: 'none' as never } } }, () => null),
  ).toThrow(/"sun" in meshes is "whole" or "bounce"/);
});
