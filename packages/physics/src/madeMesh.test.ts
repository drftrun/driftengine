import { expect, test } from 'vitest';
import {
  BODY_STATIC,
  MeshShapeBuild,
  PhysicsWorld,
  boxShape,
  createRayHit,
  madeMesh,
  meshShape,
} from './index.ts';
import type { ConvexShape } from './index.ts';
import { DynamicTree } from './tree.ts';

/** Hills of so many squares a side, a metre each, a triangle pair to a square. */
function hills(n: number): { readonly positions: Float32Array; readonly indices: Uint32Array } {
  const positions = new Float32Array((n + 1) ** 2 * 3);
  for (let i = 0; i < (n + 1) ** 2; i++)
    positions.set(
      [i % (n + 1), Math.round(Math.sin(i * 0.7) * 40) / 100, Math.floor(i / (n + 1))],
      i * 3,
    );
  const indices: number[] = [];
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const a = z * (n + 1) + x;
      indices.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  return { positions, indices: Uint32Array.from(indices) };
}

test('A MESH MADE BEFORE IS THE SAME MESH: the same tree to every query, in the same order, and the same edges', () => {
  const { positions, indices } = hills(24);
  const first = meshShape(positions, indices);
  const again = meshShape(positions, indices, structuredClone(madeMesh(first)));
  expect(again.vertices).toEqual(first.vertices);
  expect(again.triangles!.planes).toEqual(first.triangles!.planes);
  expect(again.triangles!.convexEdges).toEqual(first.triangles!.convexEdges);
  const [a, b] = [new Int32Array(4000), new Int32Array(4000)];
  for (let i = 0; i < 40; i++) {
    const [x, z] = [(i * 7) % 20, (i * 11) % 20];
    const box = {
      minX: x,
      minY: -1,
      minZ: z,
      maxX: x + 1 + (i % 5),
      maxY: 1,
      maxZ: z + 1 + (i % 3),
    };
    const n = first.triangles!.tree!.query(box, a);
    expect(again.triangles!.tree!.query(box, b)).toBe(n);
    expect(b.subarray(0, n)).toEqual(a.subarray(0, n));
  }
  expect(() => meshShape(positions, indices.slice(0, -3), madeMesh(first))).toThrow(
    /of another mesh/,
  );
  expect(DynamicTree.restore(Int32Array.from([-1, 0, 5]), 2, () => {})).toBeNull();
});

test('ONE MADE A LITTLE AT A TIME IS THAT ONE TOO, and is not given out before it is there', () => {
  const { positions, indices } = hills(50);
  const build = new MeshShapeBuild(positions, indices);
  let clock = 0;
  let steps = 0;
  expect(() => build.shape).toThrow(/not all there yet/);
  while (!build.step(2, () => (clock += 1.5))) steps += 1;
  expect(steps).toBeGreaterThan(1);
  expect(build.done).toBe(1);
  expect(build.shape.triangles!.tree!.save()).toEqual(
    meshShape(positions, indices).triangles!.tree!.save(),
  );
});

test('A RAY SAYS WHICH TRIANGLE IT MET, far away or near, as looking at every one of them would', () => {
  const { positions, indices } = hills(40);
  const world = new PhysicsWorld();
  world.addBody({ shape: meshShape(positions, indices), type: BODY_STATIC });
  const hit = createRayHit();
  const corner = (t: number, k: number): readonly number[] =>
    [0, 1, 2].map((c) => positions[indices[t * 3 + k]! * 3 + c]!);
  let met = 0;
  for (let i = 0; i < 60; i++) {
    const from = [(i * 13) % 40, 3 + (i % 4), (i * 17) % 40] as const;
    const to = [(i * 29) % 40, -2, (i * 5) % 40] as const;
    const d = to.map((x, c) => x - from[c]!) as unknown as readonly [number, number, number];
    if (!world.raycast(...from, ...d, Math.hypot(...d), hit)) continue;
    met += 1;
    expect(hit.triangle).toBeGreaterThanOrEqual(0);
    /* The place it met lies in that triangle: the three smaller ones to its corners are together as large as it. */
    const [a, b, c] = [
      corner(hit.triangle!, 0),
      corner(hit.triangle!, 1),
      corner(hit.triangle!, 2),
    ] as [number[], number[], number[]];
    const area = (p: readonly number[], q: readonly number[], r: readonly number[]): number => {
      const [u, v] = [q.map((x, k) => x - p[k]!), r.map((x, k) => x - p[k]!)] as [
        number[],
        number[],
      ];
      return (
        Math.hypot(
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ) / 2
      );
    };
    const at = [hit.x, hit.y, hit.z];
    expect(area(at, a, b) + area(at, b, c) + area(at, c, a)).toBeCloseTo(area(a, b, c), 3);
  }
  expect(met).toBeGreaterThan(40);
});

test('WHAT STANDS BEHIND A MESH IN THE LIST IS STILL TRIED: a ray through boxes and hills meets the nearest, whichever was added first', () => {
  const { positions, indices } = hills(20);
  let seed = 3;
  const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /* Each alone, which is how near it is with nothing else to be taken for it. */
  const alone = (
    shape: ConvexShape,
    at: { x?: number; y?: number; z?: number },
  ): ((from: readonly number[], d: readonly number[]) => number) => {
    const world = new PhysicsWorld();
    world.addBody({ shape, type: BODY_STATIC, ...at });
    const hit = createRayHit();
    return ([x, y, z], [dx, dy, dz]) =>
      world.raycast(x!, y!, z!, dx!, dy!, dz!, Math.hypot(dx!, dy!, dz!), hit)
        ? hit.fraction
        : Infinity;
  };
  const [ground, box] = [meshShape(positions, indices), boxShape(0.4, 0.4, 0.4)];
  for (let round = 0; round < 12; round++) {
    const world = new PhysicsWorld();
    const each: { readonly id: number; readonly near: ReturnType<typeof alone> }[] = [];
    const meshAt = round % 10;
    for (let i = 0; i < 10; i++) {
      if (i === meshAt)
        each.push({
          id: world.addBody({ shape: ground, type: BODY_STATIC }),
          near: alone(ground, {}),
        });
      const at = { x: random() * 20, y: 0.6 + random() * 2, z: random() * 20 };
      each.push({
        id: world.addBody({ shape: box, type: BODY_STATIC, ...at }),
        near: alone(box, at),
      });
    }
    const hit = createRayHit();
    for (let k = 0; k < 20; k++) {
      const from = [random() * 20, 4, random() * 20];
      const d = [random() * 20 - from[0]!, -5, random() * 20 - from[2]!];
      world.raycast(from[0]!, 4, from[2]!, d[0]!, -5, d[2]!, Math.hypot(...d), hit);
      const nearest = each.reduce((best, one) =>
        one.near(from, d) < best.near(from, d) ? one : best,
      );
      expect(hit.body).toBe(nearest.near(from, d) === Infinity ? -1 : nearest.id);
      expect(hit.triangle! >= 0).toBe(hit.body >= 0 && hit.body === each[meshAt]!.id);
    }
  }
});
