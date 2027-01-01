import { readDrft, writeDrft } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { bakeLight } from './bake.ts';
import { levelOf, litLevel } from './levelFile.ts';
import type { LightPlan } from './levelFile.ts';

/** A floor four metres wide, and a lamp two metres over the middle of it. */
const FLOOR = readDrft(
  writeDrft({
    meshes: [
      {
        positions: new Float32Array([-2, 0, 2, 2, 0, 2, 2, 0, -2, -2, 0, -2]),
        normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
        colors: new Float32Array(12).fill(0.5),
        emissive: new Float32Array(4),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
      },
    ],
  }),
);
const LAMP = { x: 0, y: 2, z: 0, r: 4, g: 4, b: 4, radius: 9, sourceRadius: 0.02 };

/** How bright it is a hand over the floor at each of these, and the file that comes of it. */
async function lightAt(plan: LightPlan, places: readonly (readonly [number, number])[]) {
  const { scene } = levelOf(FLOOR, { lamps: [LAMP], ...plan }, () => null);
  const samples = Float32Array.from(places.flatMap(([x, z]) => [x, 0.1, z]));
  const baked = await bakeLight(scene, { threads: 0, density: 4, rays: 64, samples });
  const all = baked.samples!.light;
  const each = all.length / places.length;
  const at = places.map((_, i) => Math.abs(all[i * each]!));
  return { at, file: readDrft(writeDrft(litLevel(FLOOR, baked))) };
}

it('A BLOCKER STOPS LIGHT WHILE IT IS BAKED AND IS NOT IN WHAT COMES OF IT', async () => {
  const places = [
    [0, 0],
    [1.6, 0],
  ] as const;
  const open = await lightAt({}, places);
  /* A board a metre wide half way up: its shadow is two metres wide. */
  const shut = await lightAt({ blockers: [{ at: [0, 1, 0], size: [1, 0.05, 1] }] }, places);
  expect(open.at[0]).toBeGreaterThan(0.1);
  expect(shut.at[0]! / open.at[0]!).toBeLessThan(0.02);
  expect(shut.at[1]! / open.at[1]!).toBeGreaterThan(0.9);
  expect(shut.file.meshes).toHaveLength(1);
  expect(shut.file.lightBinds.map(({ mesh }) => mesh)).toEqual([0]);
});

it('IT STANDS TURNED AS IT IS TOLD, about the way up, to the left as everything here', async () => {
  /* Three metres long and a hand wide, along x. An eighth to the left its right end goes ahead, to where z is less. */
  const board = { at: [0, 1, 0], size: [3, 0.05, 0.1] } as const;
  const places = [
    [1.2, 0],
    [0.85, -0.85],
    [0.85, 0.85],
  ] as const;
  const open = await lightAt({}, places);
  const under = async (plan: LightPlan): Promise<boolean[]> =>
    (await lightAt(plan, places)).at.map((x, i) => {
      const share = x / open.at[i]!;
      /* A fifth is left in its shadow: what the floor beside it gives back. */
      expect(share < 0.3 || share > 0.85, `${share}`).toBe(true);
      return share < 0.3;
    });
  expect(await under({ blockers: [board] })).toEqual([true, false, false]);
  expect(await under({ blockers: [{ ...board, turn: 45 }] })).toEqual([false, true, false]);
});

it('ONE THAT IS NO BOX IS REFUSED BY ITS NUMBER', () => {
  const made = (one: object) => () =>
    levelOf(
      FLOOR,
      { lamps: [LAMP], blockers: [{ at: [0, 1, 0], size: [1, 1, 1] }, one as never] },
      () => null,
    );
  expect(made({ at: [0, 1, 0] })).toThrow(/second of the blockers.*size/);
  expect(made({ at: [0, 1, 0], size: [1, -1, 1] })).toThrow(/size/);
  expect(made({ at: [0, 1, 0], size: [1, 1, 1], colour: 'red' })).toThrow(
    /no "colour" in blockers/,
  );
});
