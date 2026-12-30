import { expect, test } from 'vitest';
import { BODY_STATIC, PhysicsWorld, boxShape, meshShape } from '@driftengine/physics';
import { boomInWorld } from './boomInWorld.ts';

/** A cave mouth: rock over and behind somebody, as triangles, with a crack a hand wide in it. */
function cave(): { positions: Float32Array; indices: Uint32Array } {
  const at: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]): void =>
    void at.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const [left, right] of [
    [-6, -0.05],
    [0.05, 6],
  ] as const)
    quad([left, 0, 4], [left, 4, 3], [right, 4, 3], [right, 0, 4]);
  return {
    positions: Float32Array.from(at),
    indices: Uint32Array.from({ length: at.length / 3 }, (_, i) => i),
  };
}

test('THE ARM STOPS A CAMERA’S WIDTH BEFORE THE ROCK, and does not slip through a crack in it', () => {
  const world = new PhysicsWorld();
  const { positions, indices } = cave();
  world.addBody({ shape: meshShape(positions, indices), type: BODY_STATIC });
  const boom = boomInWorld(world);
  const far = boom.distance(0, 1.5, 0, 0, 1, 6, 0.25);
  expect(far).not.toBeNull();
  /* The rock leans in: at 2 m up it stands 3.5 m away. */
  const [y, z] = [1.5 + (far! / Math.hypot(1, 6)) * 1, (far! / Math.hypot(1, 6)) * 6];
  const rockAt = 4 - y / 4;
  expect(z).toBeLessThan(rockAt - 0.24);
  expect(z).toBeGreaterThan(rockAt - 0.4);
  expect(boom.distance(0, 1.5, 0, 0, 1, -6, 0.25)).toBeNull();
});

test('WHAT IS LEFT OUT BY ITS LAYER IS SEEN THROUGH', () => {
  const world = new PhysicsWorld();
  world.addBody({ shape: boxShape(0.1, 3, 0.1), type: BODY_STATIC, z: 2, layer: 2 });
  expect(boomInWorld(world).distance(0, 1, 0, 0, 0, 5, 0.2)).toBeCloseTo(1.68, 1);
  expect(boomInWorld(world, { mask: 1 }).distance(0, 1, 0, 0, 0, 5, 0.2)).toBeNull();
});
