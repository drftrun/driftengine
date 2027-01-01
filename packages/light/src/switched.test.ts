import type { MeshData } from '@driftengine/drft';
import { readDrft, writeDrft } from '@driftengine/drft';
import { unpackRgb9e5 } from '@driftengine/core';
import { expect, it } from 'vitest';
import { bakeLight } from './bake.ts';
import { grade } from './grade.ts';
import { levelOf, litLevel } from './levelFile.ts';
import { switchedLight } from './switched.ts';

/** A level stretch of floor from one x to another, two metres deep, in squares of half a metre. */
const floor = (from: number, to: number, y = 0): MeshData => {
  const [n, m] = [(to - from) * 2, 4];
  const at = Array.from({ length: (n + 1) * (m + 1) }, (_, i) => [
    from + (i % (n + 1)) / 2,
    y,
    1 - Math.floor(i / (n + 1)) / 2,
  ]);
  const faces = Array.from({ length: n * m }, (_, i) => {
    const o = Math.floor(i / n) * (n + 1) + (i % n);
    return [o, o + 1, o + n + 2, o, o + n + 2, o + n + 1];
  });
  return {
    positions: new Float32Array(at.flat()),
    normals: new Float32Array(at.flatMap(() => [0, 1, 0])),
    colors: new Float32Array(at.length * 3).fill(0.5),
    emissive: new Float32Array(at.length),
    indices: new Uint32Array(faces.flat()),
  };
};
const NAMES = ['hall', 'porch'];
const LEVEL = readDrft(
  writeDrft({
    meshes: [floor(-6, 6), floor(20, 22)],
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
const lamp = (x: number, group: string) => ({
  x,
  y: 1.5,
  z: 0,
  r: 2,
  g: 2,
  b: 2,
  radius: 14,
  sourceRadius: 0.05,
  group,
});
const PLAN = {
  lamps: [lamp(-4, 'shop'), lamp(4, 'office')],
  sky: { above: [0.05, 0.05, 0.05], below: [0, 0, 0] },
} as const;
const OUT = [0, 0, 0];

it('LAMPS THAT ARE SWITCHED BY THEMSELVES: each has its own ground, the floor is cut where that ends, and with all of them on it is the light there was', async () => {
  const { scene } = levelOf(LEVEL, PLAN as never, () => null);
  const baked = await bakeLight(scene, { threads: 0, density: 6, rays: 64 });
  const level = readDrft(writeDrft(litLevel(LEVEL, baked)));
  const whole = grade(baked.parts);
  const made = switchedLight(level, baked.parts, ['shop', 'office'], {});
  const file = readDrft(writeDrft({ ...litLevel(LEVEL, baked), ...made.changed }));

  /* Every triangle is there once. */
  const half = (mesh: number): number[] => {
    const { positions, indices } = file.meshes[mesh]!;
    return Array.from({ length: indices.length / 3 }, (_, t) =>
      [0, 1, 2].reduce((sum, k) => sum + positions[indices[t * 3 + k]! * 3]! / 3, 0),
    );
  };
  expect(file.meshes).toHaveLength(3);
  expect(half(0).length + half(2).length).toBe(LEVEL.meshes[0]!.indices.length / 3);
  const groupOf = (mesh: number) =>
    file.lightBinds.find((bind) => bind.mesh === mesh)?.second?.group;
  const [left, right] = half(0)[0]! < 0 ? [0, 2] : [2, 0];
  expect([groupOf(left), groupOf(right)]).toEqual(['shop', 'office']);
  expect(Math.max(...half(left))).toBeLessThan(0.6);
  expect(Math.min(...half(right))).toBeGreaterThan(-0.6);
  expect(
    file.nodes
      .filter(({ name }) => name.startsWith('hall'))
      .map(({ mesh }) => mesh)
      .sort(),
  ).toEqual([0, 2]);
  /* No lamp reaches the porch, which then reads no more than it did. */
  expect(groupOf(1)).toBeUndefined();

  /* Both pages together are what one was, and the first alone has no lamp in it. */
  const light = (
    mesh: number,
    x: number,
  ): { readonly was: number; readonly own: number; readonly second: number } => {
    const bind = file.lightBinds.find((one) => one.mesh === mesh)!;
    const { positions, lightmapUvs: uvs } = file.meshes[mesh]!;
    let best = 0;
    for (let v = 0; v < positions.length / 3; v++)
      if (
        Math.hypot(positions[v * 3]! - x, positions[v * 3 + 2]!) <
        Math.hypot(positions[best * 3]! - x, positions[best * 3 + 2]!)
      )
        best = v;
    const at = (page: {
      readonly width: number;
      readonly height: number;
      readonly irradiance: Uint32Array;
    }): number => {
      const [u, v] = [
        uvs![best * 2]! * bind.region[0] + bind.region[2],
        uvs![best * 2 + 1]! * bind.region[1] + bind.region[3],
      ];
      unpackRgb9e5(
        page.irradiance[Math.floor(v * page.height) * page.width + Math.floor(u * page.width)]!,
        OUT,
      );
      return OUT[0]!;
    };
    return {
      was: at(whole[level.lightBinds.find((one) => one.mesh === 0)!.page]!),
      own: at(file.lightPages[bind.page]!),
      second: at(file.lightPages[bind.second!.page]!),
    };
  };
  for (const [mesh, x] of [
    [left, -4],
    [left, -2.5],
    [right, 4],
    [right, 5],
  ] as const) {
    const { was, own, second } = light(mesh, x);
    expect(own, `${x}: what is there with them out`).toBeLessThan(was * 0.2);
    /* What the other lamp gives there, six and a half metres from it, is a tenth of it at the most and is left out. */
    expect((own + second) / was, `${x}: both together`).toBeGreaterThan(0.87);
    expect((own + second) / was, `${x}: both together`).toBeLessThan(1.1);
  }
  /* What of one lamp falls on the other one's ground is left out, and how much that is is said. */
  expect(made.notes.join(' ')).toMatch(/shop.*%|office.*%/);
});

it('A GROUP THAT IS NOT IN THE LIGHT IS REFUSED BY NAME', async () => {
  const { scene } = levelOf(LEVEL, PLAN as never, () => null);
  const { parts } = await bakeLight(scene, { threads: 0, density: 2, rays: 8 });
  expect(() => switchedLight(LEVEL, parts, ['cellar'], {})).toThrow(/cellar.*shop/);
});
