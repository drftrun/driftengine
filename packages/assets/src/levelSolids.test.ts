import { expect, test } from 'vitest';
import { PhysicsWorld, BODY_STATIC, createRayHit } from '@driftengine/core';
import { type DrftSource, readDrft, writeDrft } from '@driftengine/drft';
import { isSolidsData, levelSolids, packSolids, solidsIn } from './levelSolids.ts';

/** A flat square of so much from its middle, seen from above, at a height. */
const floor = (half: number, y: number, x = 0) => ({
  positions: Float32Array.from([
    x - half,
    y,
    -half,
    x - half,
    y,
    half,
    x + half,
    y,
    half,
    x + half,
    y,
    -half,
  ]),
  normals: Float32Array.from([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  colors: new Float32Array(12).fill(1),
  emissive: new Float32Array(4),
  indices: Uint32Array.from([0, 1, 2, 0, 2, 3]),
});
const material = (name: string) => ({
  name,
  color: [1, 1, 1] as const,
  specular: 0,
  roughness: 0.5,
  emissive: 0,
  emissiveColor: [-1, -1, -1] as const,
  opacity: 1,
  albedo: -1,
  normalMap: -1,
  ormMap: -1,
  emissiveMap: -1,
  roughnessScale: 1,
  metallicScale: 1,
  occlusionStrength: 0,
  reflectivity: 0,
  cutout: 0,
});
const node = (name: string, mesh: number, role?: string) => ({
  name,
  mesh,
  parent: -1,
  translation: [0, 0, 0] as const,
  rotation: [0, 0, 0, 1] as const,
  scale: [1, 1, 1] as const,
  ...(role === undefined ? {} : { props: { role } }),
});
const LEVEL: DrftSource = {
  meshes: [floor(5, 0), floor(2, 3), floor(1, 6), floor(0.5, 1)],
  materials: [material('sand'), material('oak planks'), material('leaves'), material('crate')],
  nodes: [node('ground', 0, 'ground'), node('deck', 1), node('tree', 2, 'none'), node('crate', 3)],
  substances: [{ material: 1, substance: 'wood' }],
  instances: [
    {
      mesh: 3,
      transforms: Float32Array.from([
        1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -3, 0,
        0, 1,
      ]),
    },
  ],
};

test('A SHOT SAYS WHAT IT HIT, out of the level that is drawn: the plank, the sand, a copy of a crate, and never the leaves', () => {
  const solids = levelSolids(readDrft(writeDrft(LEVEL)));
  const world = new PhysicsWorld();
  world.addBody({ shape: solids.shape, type: BODY_STATIC });
  const hit = createRayHit();
  const under = (x: number, z: number) =>
    world.raycast(x, 9, z, 0, -1, 0, 20, hit) ? solids.at(hit.triangle) : null;
  expect(under(0, 0)).toEqual({
    name: 'deck',
    material: 'oak planks',
    substance: 'wood',
    role: 'solid',
  });
  expect(under(4, 4)).toMatchObject({ name: 'ground', role: 'ground' });
  expect(under(3.2, 0.1)?.name).toBe('crate');
  expect(under(-3.2, 0.1)?.name).toBe('crate');
  expect(under(9, 9)).toBeNull();
  expect(solids.parts.map(({ name }) => name)).not.toContain('tree');
});

test('EVERY FLOOR OVER A PLACE IS THERE, from the highest down, and none twice where two triangles meet', () => {
  const solids = levelSolids(readDrft(writeDrft(LEVEL)));
  expect(solids.floorsAt(0, 0).map(({ y, part }) => [y, part.name])).toEqual([
    [3, 'deck'],
    [0, 'ground'],
  ]);
  expect(solids.floorsAt(3, 0).map(({ y }) => y)).toEqual([1, 0]);
  expect(solids.floorsAt(20, 0)).toEqual([]);
});

test('WHOEVER BUILDS THE GAME HAS THE LAST WORD ON A ROLE, by name or by what a part is of', () => {
  const asset = readDrft(writeDrft(LEVEL));
  const solids = levelSolids(asset, { roles: { 'oak*': 'climb', tree: 'solid', 'crat?': 'none' } });
  expect(solids.parts.map(({ name, role }) => [name, role])).toEqual([
    ['ground', 'ground'],
    ['deck', 'climb'],
    ['tree', 'solid'],
    ['crate', 'solid'],
  ]);
  expect(solids.floorsAt(0, 0).map(({ part }) => part.name)).toEqual(['tree', 'ground']);
  expect(() => levelSolids(asset, { roles: { '*': 'none' } })).toThrow(
    /nothing in this level is solid/,
  );
});

test('A LEVEL KEEPS THEM IN ITS FILE and has the same ones back, tree and all', () => {
  const asset = readDrft(writeDrft(LEVEL));
  const first = levelSolids(asset);
  const kept = readDrft(
    writeDrft({ ...LEVEL, data: [{ name: 'doors', values: 'two' }, ...packSolids(first)] }),
  );
  const again = solidsIn(kept.data)!;
  expect(again.parts).toEqual(first.parts);
  expect([...again.partOf]).toEqual([...first.partOf]);
  expect(again.shape.triangles!.tree!.save()).toEqual(first.shape.triangles!.tree!.save());
  expect(again.floorsAt(3, 0)).toEqual(first.floorsAt(3, 0));
  expect(kept.data.filter((one) => !isSolidsData(one)).map(({ name }) => name)).toEqual(['doors']);
  expect(solidsIn(asset.data)).toBeNull();
});
