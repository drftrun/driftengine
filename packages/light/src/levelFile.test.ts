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

/** A plate whose material and whose points each say a colour. */
const painted = (name: string, material: readonly number[], points: number) => ({
  mesh: {
    name,
    positions: new Float32Array([-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5]),
    normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
    colors: new Float32Array(12).fill(points),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  },
  material: {
    name,
    color: material as [number, number, number],
    specular: 0,
    roughness: 0.9,
    emissive: 0,
    emissiveColor: [-1, -1, -1] as [number, number, number],
    opacity: 1,
    albedo: -1,
    occlusionStrength: 0,
    cutout: 0,
    normalMap: -1,
    ormMap: -1,
    emissiveMap: -1,
    roughnessScale: 1,
    metallicScale: 1,
    reflectivity: 0,
  },
});

it('A COLOUR THAT ONLY THE MATERIAL SAYS IS NAMED: the points hold what is drawn, and white ones give light back as white', () => {
  const all = [
    painted('floor', [0.06, 0.05, 0.035], 1),
    painted('ceiling', [0.42, 0.38, 0.3], 1),
    painted('wall', [0.5, 0.5, 0.5], 0.5),
    painted('snow', [1, 1, 1], 1),
    painted('poster', [0.2, 0.2, 0.2], 1),
  ];
  const file = readDrft(
    writeDrft({
      /* Beside each other: in one place they are told for that as well. */
      meshes: all.map(({ mesh }, i) => ({
        ...mesh,
        positions: mesh.positions.map((v, k) => (k % 3 === 0 ? v + i * 2 : v)),
      })),
      materials: all.map((one) => one.material),
    }),
  );
  /* All the colour of this one is in its picture. */
  const materials = file.materials.map((one) =>
    one.name === 'poster' ? { ...one, albedo: 0 } : one,
  );
  const { notes } = levelOf({ ...file, materials }, { lamps: LAMPS }, () => null);
  expect(notes).toHaveLength(1);
  expect(notes[0]).toContain('floor, ceiling');
  expect(notes[0]).not.toMatch(/wall|snow|poster/);
});

it('A LAMP WHOSE RADIUS ENDS BEFORE EVERYTHING IS NAMED, with how far the nearest thing is', () => {
  const file = readDrft(writeDrft({ meshes: [painted('floor', [1, 1, 1], 0.5).mesh] }));
  const lamp = { r: 9, g: 9, b: 9, sourceRadius: 0.05, x: 0, z: 0 };
  const said = (...lamps: { y: number; radius: number }[]) =>
    levelOf(file, { lamps: lamps.map((one) => ({ ...lamp, ...one })) }, () => null).notes;
  /* The floor is a metre wide round the middle. */
  expect(said({ y: 3, radius: 3.1 })).toEqual([]);
  const notes = said({ y: 72, radius: 60 }, { y: 3, radius: 8 }, { y: 80, radius: 60 });
  expect(notes).toHaveLength(1);
  expect(notes[0]).toContain('2 lamps');
  expect(notes[0]).toContain('0, 72, 0');
  expect(notes[0]).toContain('72.0 m');
  /* Where a thing is by its copies, it is there and not where it was made. */
  const away = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 70, 0, 1]);
  const up = { ...file, instances: [{ mesh: 0, transforms: away }] } as typeof file;
  const near = { ...lamp, y: 72, radius: 5 };
  expect(levelOf(up, { lamps: [near] }, () => null).notes).toEqual([]);
  expect(levelOf(up, { lamps: [{ ...near, y: 2 }] }, () => null).notes).toHaveLength(1);
});

it('TWO SURFACES IN ONE PLANE ARE SAID BY THE NAMES OF THEIR MESHES, and what gets no light is not asked', () => {
  const [floor, rug] = [painted('floor', [1, 1, 1], 0.5), painted('rug', [1, 1, 1], 0.5)];
  const file = readDrft(
    writeDrft({ meshes: [floor.mesh, rug.mesh], materials: [floor.material, rug.material] }),
  );
  const said = (meshes: object) =>
    levelOf(file, { lamps: LAMPS, meshes } as never, () => null).notes;
  expect(said({})).toHaveLength(1);
  expect(said({})[0]).toMatch(/^1 pair of meshes .*1\.00 m² in all.*"floor" and "rug"/);
  expect(said({ rug: { role: 'around' } })).toEqual([]);
});
