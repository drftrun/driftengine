import { unpackRgb9e5 } from '@driftengine/core';
import type { DrftLightPage } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { type BakeOptions, type BakedLight, bakeLight } from './bake.ts';
import { grade } from './grade.ts';
import { layOut } from './layout.ts';
import { prepare } from './prepare.ts';
import type { BakeMesh, BakeScene } from './scene.ts';
import { room, sheet } from '../test/rooms.ts';
import { texelsOf } from './texels.ts';
import { createWork } from './texelWork.ts';
import { PLACE, WALL_DOWN, WALL_RIGHT } from './traceData.ts';

const QUICK: BakeOptions = { threads: 0, density: 6, rays: 64 };

/** What the frame shows at a place of a page for a surface that faces `n`: its texels mixed as the lit stage mixes them. */
function seen(
  { width, height, irradiance, direction }: DrftLightPage,
  u: number,
  v: number,
  n: readonly number[],
): number[] {
  const x = u * width - 0.5;
  const y = v * height - 0.5;
  const light = [0, 0, 0];
  const way = [0, 0, 0, 0];
  const word = new Float32Array(3);
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const cx = Math.min(width - 1, Math.max(0, Math.floor(x) + dx));
    const cy = Math.min(height - 1, Math.max(0, Math.floor(y) + dy));
    const w =
      (dx === 1 ? x - Math.floor(x) : 1 - x + Math.floor(x)) *
      (dy === 1 ? y - Math.floor(y) : 1 - y + Math.floor(y));
    const t = cy * width + cx;
    unpackRgb9e5(irradiance[t]!, word, 0);
    for (let c = 0; c < 3; c++) light[c] = light[c]! + word[c]! * w;
    for (let c = 0; c < 4; c++) way[c] = way[c]! + (direction![t * 4 + c]! / 127.5 - 1) * w;
  }
  const facing = Math.max(0, way[0]! * n[0]! + way[1]! * n[1]! + way[2]! * n[2]! + way[3]!);
  return light.map((e) => e * facing);
}
/** The light on a sheet, a share of the way along its two sides. */
function on(
  baked: BakedLight,
  mesh: number,
  s: number,
  t: number,
  n?: readonly number[],
): number[] {
  const { mesh: laid, page } = baked.layout.meshes[mesh]!;
  /* By where it is on the surface, since charts are turned as they fit. */
  const p = laid.positions;
  const place = [0, 1, 2].map((c) => p[c]! + (p[3 + c]! - p[c]!) * s + (p[9 + c]! - p[c]!) * t);
  let best = [Infinity, 0, 0];
  for (let i = 0; i <= 200; i++)
    for (let j = 0; j <= 200; j++) {
      const q = [i / 200, j / 200] as const;
      const at = [0, 1, 2].map(
        (c) => p[c]! + (p[3 + c]! - p[c]!) * q[0] + (p[9 + c]! - p[c]!) * q[1],
      );
      const far = Math.hypot(...at.map((x, c) => x - place[c]!));
      if (far < best[0]!) {
        const uv = laid.lightmapUvs!;
        best = [
          far,
          uv[0]! + (uv[2]! - uv[0]!) * q[0] + (uv[6]! - uv[0]!) * q[1],
          uv[1]! + (uv[3]! - uv[1]!) * q[0] + (uv[7]! - uv[1]!) * q[1],
        ];
      }
    }
  return seen(baked.pages[page]!, best[1]!, best[2]!, n ?? [...laid.normals.subarray(0, 3)]);
}

test('A CLOSED BOX THAT GLOWS IS 2 ON EVERY WALL AND IN EVERY CORNER, through the page as the frame reads it', async () => {
  const baked = await bakeLight(
    { meshes: room(3, 2, 4, { glow: [1, 1, 1] }) },
    { ...QUICK, bounces: 24, rays: 256 },
  );
  expect(baked.notes).toEqual([]);
  for (let wall = 0; wall < 6; wall++)
    for (const [s, t] of [
      [0.5, 0.5],
      [0, 0],
      [1, 0.3],
      [0.02, 0.98],
    ] as const)
      for (const x of on(baked, wall, s, t)) expect(Math.abs(x / 2 - 1)).toBeLessThan(0.02);
  /* From all sides alike: a stone leaning on the wall has what the wall has, less what it leans away. */
  expect(on(baked, 0, 0.5, 0.5, [0.3, 0.954, 0])[0]! / 2).toBeGreaterThan(0.95);
});

test('A LAMP IS TOLD WITH WHERE IT COMES FROM: a stone that faces it is as bright as the lamp makes it', async () => {
  const lamp = { x: 1, y: 2, z: 3, r: 3, g: 3, b: 3, radius: 9, sourceRadius: 0 };
  const baked = await bakeLight(
    { meshes: [{ mesh: sheet([0, 0, 0], [0, 0, 6], [6, 0, 0], [0, 0, 0]) }], lamps: [lamp] },
    QUICK,
  );
  const place = [4, 0, 3];
  const away = Math.hypot(place[0]! - 1, 2);
  const to = [(1 - place[0]!) / away, 2 / away, 0];
  const bright = 3 * (1 - away / 9) ** 2;
  for (const lean of [0, -0.3, -0.6, 0.3]) {
    const n = [Math.sin(lean), Math.cos(lean), 0];
    const wanted = bright * Math.max(0, n[0]! * to[0]! + n[1]! * to[1]!);
    expect(Math.abs(on(baked, 0, 0.5, 4 / 6, n)[0]! - wanted), `leaning by ${lean}`).toBeLessThan(
      0.03 * bright,
    );
  }
});

test.each([
  ['a floor', 0],
  ['a slope of 45 degrees', Math.PI / 4],
  ['a slope of 30 degrees', Math.PI / 6],
])(
  'LIGHT THAT ONLY GRAZES LEAVES NO BRIGHT DOTS: %s, whose page says no more than a few times what it has',
  async (_, slope) => {
    const [c, s] = [Math.cos(slope), Math.sin(slope)];
    /* A lamp five centimetres over it: at the far end its light comes in at half a degree. */
    const over = (along: number, up: number): [number, number] => [
      along * c - up * s,
      along * s + up * c,
    ];
    const [x, y] = over(-1, 0.05);
    const n = [-s, c, 0];
    const baked = await bakeLight(
      {
        meshes: [{ mesh: sheet([0, 0, 0], [0, 0, 6], [6 * c, 6 * s, 0], [0, 0, 0]) }],
        lamps: [{ x, y, z: 3, r: 40, g: 40, b: 40, radius: 20, sourceRadius: 0 }],
      },
      QUICK,
    );
    const { irradiance, direction } = baked.pages[0]!;
    const word = new Float32Array(3);
    let most = 0;
    for (let t = 0; t < irradiance.length; t++) {
      unpackRgb9e5(irradiance[t]!, word, 0);
      if (word[0]! < 1e-6) continue;
      const [dx, dy, dz, w] = [0, 1, 2, 3].map((at) => direction![t * 4 + at]! / 127.5 - 1);
      /* What a small face that looks elsewhere gets of it at the worst, beside what the surface itself gets. */
      const itself = dx! * n[0]! + dy! * n[1]! + w!;
      most = Math.max(most, (Math.hypot(dx!, dy!, dz!) + w!) / Math.max(itself, 1e-6));
    }
    /* A stone that faces the lamp is brighter by a good deal, and by no more than a page can say. */
    expect(most).toBeGreaterThan(4);
    expect(most).toBeLessThan(16);
    /* And the surface itself has what the lamp gives it, by the sine of how low that stands. */
    const away = Math.hypot(4, 0.05);
    const wanted = 40 * (1 - away / 20) ** 2 * (0.05 / away);
    const has = on(baked, 0, 0.5, 0.5, n)[0]!;
    expect(has / wanted).toBeGreaterThan(0.9);
    expect(has / wanted).toBeLessThan(1.1);
  },
);

test('WHERE LIGHT COMES FROM IS TOLD IN THE PLANE OF EACH FACE, also where it was smoothed over the edge of a bevelled stone', async () => {
  /* A wall that goes over into a ledge in steps of 22 degrees, which are one surface to the light, under a sky and a lamp to one side. */
  const faces = [0, 1, 2, 3, 4]
    .map((step) => (step * Math.PI) / 8)
    .map((turn) => ({
      up: Math.cos(turn),
      out: Math.sin(turn),
    }));
  const corners: [number, number][] = [[0, 0]];
  for (const { up, out } of faces) {
    const [x, y] = corners.at(-1)!;
    corners.push([x + out * 0.6, y + up * 0.6]);
  }
  const meshes = faces.map(({ up, out }, i) => ({
    mesh: sheet([corners[i]![0], corners[i]![1], 0], [0, 0, 3], [out * 0.6, up * 0.6, 0]),
  }));
  const { parts, pages } = await bakeLight(
    {
      meshes,
      sky: { above: [1, 1, 1], below: [0.2, 0.2, 0.2] },
      lamps: [{ x: -0.4, y: 0.2, z: 1.5, r: 3, g: 3, b: 3, radius: 6, sourceRadius: 0.05 }],
    },
    { ...QUICK, rays: 32 },
  );
  const { cells, light } = parts;
  let out = 0;
  for (const part of light)
    for (let i = 0; i < cells.at.length; i++) {
      const bright = part[i * 7]!;
      if (bright < 1e-4) continue;
      const along = [0, 1, 2].reduce(
        (sum, c) => sum + part[i * 7 + 4 + c]! * cells.normals[i * 3 + c]!,
        0,
      );
      out = Math.max(out, Math.abs(along) / bright);
    }
  expect(out).toBeLessThan(0.02);
  /* So no page says more than its bound times what the face has, and a byte's rounding. */
  let most = 0;
  for (let i = 0; i < cells.at.length; i++) {
    const d = pages[cells.page[i]!]!.direction!;
    const by = [0, 1, 2, 3].map((c) => d[cells.at[i]! * 4 + c]! / 127.5 - 1);
    const itself = [0, 1, 2].reduce((sum, c) => sum + by[c]! * cells.normals[i * 3 + c]!, by[3]!);
    most = Math.max(most, 1 / Math.max(itself, 1e-6));
  }
  expect(most).toBeLessThan(9);
});

test('LIGHT DOES NOT COME UNDER A WALL: a floor goes on under it, and on the dark side it is dark up to the joint', async () => {
  const wall = room(0.12, 2, 6).map((one) => one.mesh);
  const block: BakeMesh[] = wall.map((mesh) => ({
    /* The room's walls face in: turned out, they are a block. */
    mesh: {
      ...mesh,
      positions: mesh.positions.map((x, i) => (i % 3 === 0 ? x + 3 : x)),
      normals: mesh.normals.map((x) => -x),
      indices: mesh.indices.slice().reverse(),
    },
  }));
  const floor = { mesh: sheet([0, 0, 0], [0, 0, 6], [6, 0, 0], [0, 0, 0]) };
  const lid = { mesh: sheet([3, 2, 0], [6, 0, 0], [0, 0, 6], [0, 0, 0]) };
  const ends = [
    sheet([3, 0, 0], [3, 0, 0], [0, 2, 0], [0, 0, 0]),
    sheet([6, 0, 6], [-3, 0, 0], [0, 2, 0], [0, 0, 0]),
    sheet([6, 0, 0], [0, 0, 6], [0, 2, 0], [0, 0, 0]),
  ];
  const level: BakeScene = {
    meshes: [floor, ...block, lid, ...ends.map((mesh) => ({ mesh }))],
    sky: { above: [1, 1, 1], below: [1, 1, 1] },
  };
  const baked = await bakeLight(level, { ...QUICK, density: 20 });
  expect(baked.numbers.buried).toBeGreaterThan(100);
  expect(on(baked, 0, 0.5, 2.7 / 6)[0]!, 'before the wall').toBeGreaterThan(0.4);
  expect(on(baked, 0, 0.5, 3.15 / 6)[0]!, 'and right behind it').toBeLessThan(0.01);
  /* Nor is the lit side dark where the wall stands on it. */
  expect(on(baked, 0, 0.5, 2.98 / 6)[0]!).toBeGreaterThan(0.4);
});

test('A WALL AS THIN AS A SHEET STILL PARTS WHAT IS ON EITHER SIDE OF IT', () => {
  const floor = { mesh: sheet([0, 0, 0], [0, 0, 6], [6, 0, 0]) };
  const wall = {
    mesh: sheet([3.1, 0, 0], [0, 0, 6], [0, 2, 0]),
    material: { twoSided: true },
    role: 'around',
  } as const;
  const layout = layOut([floor, wall], { density: 4 });
  const { mesh } = layout.meshes[0]!;
  const texels = texelsOf(layout, [
    {
      mesh: 0,
      copy: 0,
      positions: mesh.positions,
      normals: mesh.normals,
      indices: mesh.indices,
      isTwoSided: false,
    },
  ]);
  const { scene } = prepare({ meshes: [floor, wall] });
  const { marks } = createWork({
    scene,
    ...texels,
    air: new Float32Array(0),
    looks: new Uint32Array(0),
  })({
    kind: 'texels',
    from: 0,
    count: texels.at.length,
    rays: 1,
  });
  let crossings = 0;
  for (const [mark, beside] of [
    [WALL_RIGHT, texels.right],
    [WALL_DOWN, texels.down],
  ] as const)
    marks.forEach((bits, t) => {
      const other = beside[t]!;
      if (other < 0) return;
      const [a, b] = [t, other].map((k) => texels.places[texels.first[k]! * PLACE]! - 3.1) as [
        number,
        number,
      ];
      expect((bits & mark) !== 0, `from ${a} to ${b} of the wall`).toBe(a * b < 0);
      if (a * b < 0) crossings += 1;
    });
  expect(crossings).toBe(25);
});

test('TWO HALVES OF A WALL MEET IN ONE LIGHT, though each has a place of its own on the page and noise of its own', async () => {
  const halves = [
    sheet([0, 0, 0], [3, 0, 0], [0, 2, 0]),
    sheet([3, 0, 0], [3, 0, 0], [0, 2, 0]),
  ].map((mesh) => ({ mesh }));
  const over = { mesh: sheet([0, 2.1, 0], [6, 0, 0], [0, 0, 1.5]) };
  const baked = await bakeLight(
    { meshes: [...halves, over], sky: { above: [1, 1, 1], below: [0.1, 0.1, 0.1] } },
    { ...QUICK, density: 5, rays: 4 },
  );
  let most = 0;
  for (let k = 0; k <= 20; k++) {
    const [left, right] = [on(baked, 0, 1, k / 20)[0]!, on(baked, 1, 0, k / 20)[0]!];
    most = Math.max(most, Math.abs(left / right - 1));
  }
  /* 0.029 where each is left as it is; what is left is a page's own rounding. */
  expect(most).toBeLessThan(0.008);
});

test('THE SAME LEVEL BAKES THE SAME, on however many threads', async () => {
  const level: BakeScene = {
    meshes: room(3, 2, 4),
    lamps: [{ x: 1, y: 1.5, z: 1, r: 2, g: 1, b: 1, radius: 6, sourceRadius: 0.1 }],
  };
  const [one, many] = await Promise.all([
    bakeLight(level, QUICK),
    bakeLight(level, { ...QUICK, threads: 3 }),
  ]);
  expect(many.pages[0]!.irradiance).toEqual(one.pages[0]!.irradiance);
  expect(many.pages[0]!.direction).toEqual(one.pages[0]!.direction);
});

test('ITS PARTS ARE STRENGTHENED, TINTED AND LEFT OUT WITHOUT TRACING AGAIN, and a part there is none of is refused', async () => {
  const lamps = [
    { x: 0.5, y: 1.5, z: 1, r: 1, g: 1, b: 1, radius: 6, sourceRadius: 0, group: 'candles' },
    { x: 2.5, y: 1.5, z: 3, r: 1, g: 1, b: 1, radius: 6, sourceRadius: 0, group: 'moon' },
  ];
  const baked = await bakeLight({ meshes: room(3, 2, 4, undefined, [0, 0, 0]), lamps }, QUICK);
  expect(baked.parts.names).toEqual(['sun', 'bounce', 'sky', 'candles', 'moon', 'glow']);
  const level = (pages: readonly DrftLightPage[]): number[] => on({ ...baked, pages }, 0, 0.5, 0.5);
  const all = level(baked.pages);
  const candles = level(grade(baked.parts, { strength: { moon: 0 } }));
  const moon = level(grade(baked.parts, { strength: { candles: 0 }, tint: { moon: [0.5, 1, 2] } }));
  expect(candles[0]! + moon[1]!).toBeCloseTo(all[1]!, 1.7);
  expect(moon[2]! / moon[0]!).toBeCloseTo(4, 0);
  expect(
    level(grade(baked.parts, { strength: { moon: 0, candles: 0 }, least: 0.05 }))[0],
  ).toBeCloseTo(0.05, 3);
  expect(level(grade(baked.parts, { limit: 0.05 }))[0]).toBeLessThan(0.0501);
  expect(() => grade(baked.parts, { strength: { torches: 2 } })).toThrow(
    /no part "torches".*candles, moon/,
  );
});

test('PIECES THAT LIE ON EACH OTHER ARE REFUSED BY NAME, unless they are meant to', async () => {
  const two = [sheet([0, 0, 0], [0, 0, 1], [1, 0, 0]), sheet([3, 0, 0], [0, 0, 1], [1, 0, 0])];
  const both = {
    positions: Float32Array.from([...two[0]!.positions, ...two[1]!.positions]),
    normals: Float32Array.from([...two[0]!.normals, ...two[1]!.normals]),
    colors: new Float32Array(24).fill(0.5),
    emissive: new Float32Array(8),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 0, 4, 4]),
    lightmapUvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]),
  };
  const sky = { above: [1, 1, 1], below: [0, 0, 0] } as const;
  await expect(bakeLight({ meshes: [{ mesh: both }], sky }, QUICK)).rejects.toThrow(
    /mesh 0 .*on each other/,
  );
  const shared = await bakeLight({ meshes: [{ mesh: both, layout: 'shared' }], sky }, QUICK);
  expect(shared.pages.length).toBe(1);
  /* Laid so that they have one corner in common, a quarter of a metre each way: 2 texels by 2 of some 160, and no reason to stop. */
  const touching = {
    ...both,
    lightmapUvs: both.lightmapUvs.map((x, i) => (i < 8 ? x : x + 0.75)),
  };
  const baked = await bakeLight({ meshes: [{ mesh: touching }], sky }, { ...QUICK, density: 8 });
  expect(baked.notes).toEqual([
    expect.stringMatching(/^mesh 0 .*on each other in its lightmapUvs, on [1-4] texels of 1\d\d/),
  ]);
});

test('A PAGE THAT ASKS FOR THREADS HANDS OVER WHAT BEGINS ONE, and is told so where it did not; one that asks for none bakes', async () => {
  const level: BakeScene = {
    meshes: [{ mesh: sheet([0, 0, 0], [0, 0, 1], [1, 0, 0]) }],
    sky: { above: [1, 1, 1], below: [0, 0, 0] },
  };
  const { versions } = process;
  Object.defineProperty(process, 'versions', { value: {}, configurable: true });
  try {
    await expect(bakeLight(level, { ...QUICK, threads: 4 })).rejects.toThrow('spawnLightWorker');
    expect((await bakeLight(level, QUICK)).pages).toHaveLength(1);
    const { threads: _threads, ...unsaid } = QUICK;
    expect((await bakeLight(level, unsaid)).pages).toHaveLength(1);
  } finally {
    Object.defineProperty(process, 'versions', { value: versions, configurable: true });
  }
});
