import { cornerLightOf, readDrft, writeDrft } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { bakeLight } from './bake.ts';
import { levelOf, litLevel } from './levelFile.ts';
import type { LightPlan } from './levelFile.ts';

type V = readonly [number, number, number];
/** Squares put together as one mesh, each by its first corner and the two ways along it, with corners of its own. */
const mesh = (squares: readonly (readonly [V, V, V])[]) => {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  squares.forEach(([at, u, v], i) => {
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...n);
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      positions.push(...at.map((x, c) => x + a * u[c]! + b * v[c]!));
      normals.push(...n.map((x) => x / long));
    }
    indices.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
  });
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(positions.length).fill(0.5),
    emissive: new Float32Array(positions.length / 3),
    indices: new Uint32Array(indices),
  };
};
const floor = (x: number, z: number, wide: number): readonly [V, V, V] => [
  [x, 0, z + wide],
  [wide, 0, 0],
  [0, 0, -wide],
];
const LAMP = {
  x: 0,
  y: 1,
  z: 0,
  r: 4,
  g: 2,
  b: 1,
  radius: 60,
  sourceRadius: 0.01,
  castsShadow: true,
};
const bake = async (meshes: ReturnType<typeof mesh>[], plan: LightPlan) => {
  const file = readDrft(writeDrft({ meshes }));
  const { scene } = levelOf(file, { lamps: [LAMP], falloff: 'inverseSquare', ...plan }, () => null);
  const baked = await bakeLight(scene, { threads: 0, density: 12, rays: 128, bounces: 0 });
  return { baked, lit: readDrft(writeDrft(litLevel(file, baked))) };
};
it('LIGHT AT THE CORNERS IS WHAT A LAMP GIVES THERE, one number a colour a point, and the mesh is as it came', async () => {
  /* From high over it, and from so low that it grazes: there a page says its light by a brightness many times too high and a direction that takes it back. */
  for (const y of [1, 0.12]) {
    const plain = mesh([floor(0.6, -1, 1)]);
    const { baked, lit } = await bake([plain], {
      lamps: [{ ...LAMP, y }],
      meshes: { '*': { layout: 'corners' } },
    });
    const light = cornerLightOf(lit, 0)!;
    expect(light).toHaveLength(12);
    for (let v = 0; v < 4; v++) {
      const [x, , z] = plain.positions.subarray(v * 3, v * 3 + 3);
      /* By the square of how far it is, and by how much the floor faces it. */
      const should = y * (y ** 2 + x! ** 2 + z! ** 2) ** -1.5;
      for (const [c, of] of [4, 2, 1].entries()) {
        const share = light[v * 3 + c]! / (of * should);
        expect(share, `${y} over it, corner ${v}, colour ${c}`).toBeGreaterThan(0.85);
        expect(share, `${y} over it, corner ${v}, colour ${c}`).toBeLessThan(1.15);
      }
    }
    expect(lit.lightBinds).toEqual([]);
    expect(lit.lightPages).toEqual([]);
    expect(baked.pages).toEqual([]);
    expect([...lit.meshes[0]!.positions]).toEqual([...plain.positions]);
    expect(lit.meshes[0]!.lightmapUvs).toBeUndefined();
  }
});

it('THE REST OF THE LEVEL KEEPS ITS PAGES, whichever of them come first', async () => {
  const file = readDrft(
    writeDrft({
      meshes: [mesh([floor(-3, 0, 3)]), mesh([floor(0, 0, 0.5)]), mesh([floor(1, 1, 0.4)])],
      nodes: ['big', 'small', 'other'].map((name, i) => ({
        name,
        mesh: i,
        parent: -1,
        translation: [0, 0, 0],
        rotation: [0, 0, 0, 1],
        scale: [1, 1, 1],
      })),
    }),
  );
  const { scene } = levelOf(
    file,
    { lamps: [LAMP], meshes: { big: { layout: 'corners' } } },
    () => null,
  );
  const baked = await bakeLight(scene, { threads: 0, density: 6, rays: 16 });
  const lit = readDrft(writeDrft(litLevel(file, baked)));
  expect(lit.lightBinds.map((bind) => bind.mesh).sort()).toEqual([1, 2]);
  expect(Math.max(...lit.lightBinds.map(({ page }) => page))).toBeLessThan(lit.lightPages.length);
  expect(cornerLightOf(lit, 0)).toHaveLength(12);
  expect(cornerLightOf(lit, 1)).toBeNull();
});

it('A CORNER THAT SOMETHING LIES ON HAS WHAT IS BESIDE IT, and one that is in shade stays in shade', async () => {
  const plate = mesh([floor(0, -1, 1)]);
  const corner = (x: number, z: number): number =>
    [0, 1, 2, 3].find((v) => plate.positions[v * 3] === x && plate.positions[v * 3 + 2] === z)! * 3;
  const both = async (blockers: NonNullable<LightPlan['blockers']>) => {
    const plan = { meshes: { '*': { layout: 'corners' } }, blockers } as const;
    return cornerLightOf((await bake([plate], plan)).lit, 0)!;
  };
  const open = await both([]);
  /* The foot of a post that ends a centimetre over it, eight centimetres to every side: dark there and light a hand on. */
  const [far, near] = [corner(1, -1), corner(0, 0)];
  const under = await both([{ at: [1, 0.06, -1], size: [0.16, 0.1, 0.16] }]);
  expect(under[far]! / open[far]!).toBeGreaterThan(0.6);
  /* A board that keeps the light off as far as a corner looks. */
  const shade = await both([{ at: [0, 0.5, 0], size: [0.6, 0.02, 0.6] }]);
  expect(shade[near]! / open[near]!).toBeLessThan(0.05);
});
