import { SURFACE, SURFACE_FLOATS, readDrft, writeDrft } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { bakeLight } from './bake.ts';
import { levelOf, litLevel } from './levelFile.ts';

const moved = (x: number): number[] => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, 0, 0];

/** Two plates of a metre, ten apart, built out of one piece. */
const PLATES = readDrft(
  writeDrft({
    head: { name: 'kit' },
    meshes: [
      {
        positions: new Float32Array([-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5]),
        normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
        colors: new Float32Array(12).fill(0.5),
        emissive: new Float32Array(4),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
      },
      {
        attributes: 0,
        surfaces: new Float32Array(SURFACE_FLOATS)
          .fill(0.5)
          .fill(0, SURFACE.layer, SURFACE.layer + 1),
        pieces: new Uint32Array([0, 0]),
        surfaceOf: new Uint32Array([0, 0]),
        transforms: new Float32Array([...moved(0), ...moved(10)]),
        uv: new Float32Array([1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0]),
      },
    ],
    kit: [0],
  }),
);
/* It shines over the first plate alone. */
const LAMPS = [{ x: 0, y: 1, z: 0, r: 1, g: 1, b: 1, radius: 4, sourceRadius: 0.05 }];

it('WHAT IS BUILT OUT OF A KIT HAS NO PLACE OF ITS OWN ON A PAGE, and whoever bakes is told so and what gives it one', () => {
  const { notes } = levelOf(PLATES, { lamps: LAMPS }, () => null);
  expect(notes.join()).toContain('"kits": "opened"');
});

it('OPENED, EACH OF ITS COPIES HAS LIGHT OF ITS OWN, and the file has the mesh and no longer how it was built', async () => {
  const { scene, notes } = levelOf(PLATES, { lamps: LAMPS, kits: 'opened' }, () => null);
  expect(notes).toEqual([]);
  const baked = await bakeLight(scene, { threads: 0, density: 6, rays: 16 });
  const lit = readDrft(writeDrft(litLevel(PLATES, baked)));
  expect(lit.assemblies.size).toBe(0);
  expect(lit.lightBinds.map(({ mesh }) => mesh)).toEqual([1]);
  const mesh = lit.meshes[1]!;
  /* Two plates, and no corner of one lies where one of the other does. */
  const at = Array.from({ length: mesh.positions.length / 3 }, (_, v) => ({
    second: mesh.positions[v * 3]! > 5,
    uv: [mesh.lightmapUvs![v * 2]!, mesh.lightmapUvs![v * 2 + 1]!],
  }));
  const box = (second: boolean, k: 0 | 1) => {
    const all = at.filter((one) => one.second === second).map(({ uv }) => uv[k]!);
    return [Math.min(...all), Math.max(...all)] as const;
  };
  const apart = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]) =>
    b <= c || d <= a;
  expect(apart(box(false, 0), box(true, 0)) || apart(box(false, 1), box(true, 1))).toBe(true);
});
