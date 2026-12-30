import { MeshBuilder } from '@driftengine/core';
import { expect, test } from 'vitest';
import { room, sheet } from '../test/rooms.ts';
import { prepare } from './prepare.ts';
import type { BakeScene } from './scene.ts';
import { createTracer } from './trace.ts';
import { GATHERED, PLACE } from './traceData.ts';

/** What arrives at one place, part by part: red, green and blue, and how it would be turned. */
function at(
  level: BakeScene,
  place: number[],
  normal: number[],
  rays = 2000,
  bounces = 24,
  seed = 0,
) {
  const { scene, parts } = prepare(level, { bounces, seed });
  const out = new Float32Array(scene.parts * GATHERED);
  const buried = new Float32Array(1);
  const places = new Float32Array(PLACE);
  places.set([...place, ...normal, ...normal]);
  createTracer(scene).gather(places, 0, 1, rays, out, buried, 0);
  const of = (name: string): number[] => [
    ...out.subarray(parts.indexOf(name) * GATHERED, parts.indexOf(name) * GATHERED + GATHERED),
  ];
  return {
    of,
    buried: buried[0] as number,
    all: [0, 1, 2].map((c) =>
      parts.reduce((sum, _, p) => sum + (out[p * GATHERED + c] as number), 0),
    ),
  };
}

test('A CLOSED BOX THAT GLOWS READS E / (1 - a) EVERYWHERE: 2 for a glow of 1 on walls of a half', () => {
  const box: BakeScene = { meshes: room(4, 3, 5, { glow: [1, 1, 1] }) };
  for (const [place, normal] of [
    [
      [2, 0, 2.5],
      [0, 1, 0],
    ],
    [
      [0, 1.4, 1],
      [1, 0, 0],
    ],
    [
      [3.9, 0, 4.9],
      [0, 1, 0],
    ],
  ] as const) {
    const { of, buried } = at(box, [...place], [...normal]);
    for (const c of [0, 1, 2]) expect(Math.abs(of('glow')[c]! - 2)).toBeLessThan(0.04);
    expect(buried).toBe(0);
  }
});

test('THE SKY OVER OPEN GROUND IS WHAT THE FRAME HAS FOR IT, whichever way a surface looks', () => {
  const level: BakeScene = {
    meshes: [{ mesh: sheet([100, -50, 100], [0, 0, 1], [1, 0, 0]) }],
    sky: { above: [0.6, 0.7, 0.9], below: [0.1, 0.2, 0.1] },
  };
  for (const normal of [
    [0, 1, 0],
    [0, -1, 0],
    [1, 0, 0],
    [0.6, 0.8, 0],
  ]) {
    const half = normal[1]! * 0.5 + 0.5;
    const { all } = at(level, [0, 0, 0], normal, 6000);
    [0.6, 0.7, 0.9].forEach((above, c) =>
      expect(all[c]).toBeCloseTo([0.1, 0.2, 0.1][c]! * (1 - half) + above * half, 1.7),
    );
  }
});

test('A LAMP GIVES WHAT IT GIVES IN THE FRAME, a wall stops it, and turned the surface would have what the lamp gives it there', () => {
  const lamp = { x: 0, y: 2, z: 0, r: 3, g: 2, b: 1, radius: 8, sourceRadius: 0 };
  const floor = { mesh: sheet([-5, 0, -5], [0, 0, 10], [10, 0, 0], [0, 0, 0]) };
  const there = at({ meshes: [floor], lamps: [lamp] }, [1, 0, 0], [0, 1, 0]);
  const away = Math.sqrt(5);
  const facing = 2 / away;
  const wanted = (1 - away / 8) ** 2 * facing;
  expect(there.of('lamps')[0]).toBeCloseTo(3 * wanted, 3);
  expect(there.of('lamps')[2]).toBeCloseTo(1 * wanted, 3);
  /* Turned by `TILT` it has the lamp's light at that angle more, and it gains most toward the lamp: all by hand. */
  const bright = (0.2126 * 3 + 0.7152 * 2 + 0.0722) * (1 - away / 8) ** 2;
  const [turned, x, y, z, unsure] = there.of('lamps').slice(3) as [
    number,
    number,
    number,
    number,
    number,
  ];
  expect(turned).toBeCloseTo(bright * facing * Math.cos(0.7), 3);
  expect(x).toBeCloseTo(bright * (-1 / away), 3);
  expect(Math.hypot(y, z)).toBeLessThan(1e-4);
  expect(unsure).toBeLessThan(1e-9);
  const wall = { mesh: sheet([0.5, 0, -2], [0, 0, 4], [0, 1.5, 0]) };
  expect(
    at({ meshes: [floor, wall], lamps: [lamp] }, [1, 0, 0], [0, 1, 0]).of('lamps')[0],
  ).toBeLessThan(0.05);
});

test('RED AND GREEN WALLS BLEED ON A WHITE FLOOR, each on its own side', () => {
  const walls = [
    { mesh: sheet([0, 0, 0], [0, 0, 6], [6, 0, 0], [0.8, 0.8, 0.8]) },
    { mesh: sheet([0, 0, 6], [0, 0, -6], [0, 4, 0], [0.8, 0.05, 0.05]) },
    { mesh: sheet([6, 0, 0], [0, 0, 6], [0, 4, 0], [0.05, 0.8, 0.05]) },
  ];
  const level: BakeScene = { meshes: walls, sky: { above: [1, 1, 1], below: [0, 0, 0] } };
  const [left, right] = [0.4, 5.6].map((x) => at(level, [x, 0, 3], [0, 1, 0], 4000).all) as [
    number[],
    number[],
  ];
  expect(left[0]! / left[1]!).toBeGreaterThan(1.15);
  expect(right[1]! / right[0]!).toBeGreaterThan(1.15);
});

test('THE SUN ON A FLOOR UNDER A WINDOW LIGHTS THE ROOM, as evenly as if a thousand times the rays had looked for it', () => {
  /* A shut room with a hole of a third of a metre in its roof. */
  const [x, y, z] = [6, 3, 6];
  const shell = room(x, y, z, undefined, [0.7, 0.7, 0.7]).filter((_, i) => i !== 1);
  const roof = [
    sheet([0, y, 0], [2.8, 0, 0], [0, 0, z], [0.7, 0.7, 0.7]),
    sheet([3.13, y, 0], [2.87, 0, 0], [0, 0, z], [0.7, 0.7, 0.7]),
    sheet([2.8, y, 0], [0.33, 0, 0], [0, 0, 2.8], [0.7, 0.7, 0.7]),
    sheet([2.8, y, 3.13], [0.33, 0, 0], [0, 0, 2.87], [0.7, 0.7, 0.7]),
  ].map((mesh) => ({ mesh }));
  const level: BakeScene = {
    meshes: [...shell, ...roof],
    sun: { toward: [0.1, 1, 0.05], color: [10, 10, 10], angle: 0 },
  };
  expect(prepare(level).scene.aims.length).toBeGreaterThan(0);
  const one = (rays: number, seed: number): number =>
    at(level, [0, 1, 3], [1, 0, 0], rays, 8, seed).of('bounce')[0]!;
  const bakes = Array.from({ length: 24 }, (_, i) => one(1024, i));
  const mean = bakes.reduce((a, b) => a + b, 0) / bakes.length;
  const spread = Math.sqrt(bakes.reduce((sum, v) => sum + (v / mean - 1) ** 2, 0) / bakes.length);
  /* Not aimed at, they differed by 0.45; aimed at from the first surface alone, by 0.41. */
  expect(spread, 'how much bakes of the same place differ').toBeLessThan(0.08);
  /* A million rays that were not aimed gave 0.0212. */
  expect(Math.abs(mean / 0.0212 - 1)).toBeLessThan(0.05);
});

test('LEAVES LET LIGHT THROUGH THEIR HOLES, glass lets it through in its colour, and a place inside of a wall says so', () => {
  const floor = { mesh: sheet([-3, 0, -3], [0, 0, 6], [6, 0, 0], [0, 0, 0]) };
  const over = sheet([-3, 1, -3], [6, 0, 0], [0, 0, 6]);
  const half = {
    width: 2,
    height: 1,
    rgba: new Uint8Array([255, 255, 255, 255, 255, 255, 255, 0]),
  };
  const sky = { above: [1, 1, 1], below: [0, 0, 0] } as const;
  const leaf = at(
    {
      meshes: [floor, { mesh: over, material: { picture: half, cutout: 0.5, twoSided: true } }],
      sky,
    },
    [0, 0, 0],
    [0, 1, 0],
    6000,
  ).all[0]!;
  expect(leaf).toBeGreaterThan(0.4);
  expect(leaf).toBeLessThan(0.7);
  const sun = { toward: [0, 1, 0], color: [1, 1, 1], angle: 0, bake: 'whole' } as const;
  const glass = at(
    {
      meshes: [
        floor,
        { mesh: over, material: { through: 0.5, tint: [1, 0.5, 0], twoSided: true } },
      ],
      sun,
    },
    [0, 0, 0],
    [0, 1, 0],
  ).of('sun');
  expect(glass.slice(0, 3)).toEqual([0.5, 0.25, 0]);
  const block = new MeshBuilder().addBox([0, 0, 0], [1, 1, 1], [0.5, 0.5, 0.5]).build();
  expect(at({ meshes: [{ mesh: block }], sky }, [0, 0, 0], [0, 1, 0], 200).buried).toBe(1);
  expect(at({ meshes: [{ mesh: block }], sky }, [0, 1, 0], [0, 1, 0], 200).buried).toBe(0);
});
