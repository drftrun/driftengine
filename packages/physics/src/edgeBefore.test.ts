import { describe, expect, it } from 'vitest';

import { createEdgeFound, edgeBefore } from './edgeBefore.ts';
import type { EdgeSearch } from './edgeBefore.ts';
import { BODY_STATIC } from './bodies.ts';
import { createRayHit } from './query.ts';
import { boxShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

type Box = readonly [
  middle: readonly [number, number, number],
  half: readonly [number, number, number],
];
const FLOOR: Box = [
  [0, -0.5, 0],
  [10, 0.5, 10],
];
/** A wall whose face is a metre ahead, two metres thick, so high. */
const wall = (high: number): Box => [
  [0, high / 2, 2],
  [3, high / 2, 1],
];
const worldOf = (...boxes: readonly Box[]): PhysicsWorld => {
  const world = new PhysicsWorld({ allowSleep: false });
  for (const [[x, y, z], [a, b, c]] of [FLOOR, ...boxes])
    world.addBody({ type: BODY_STATIC, shape: boxShape(a, b, c), x, y, z });
  return world;
};
/** Half a metre from the wall, toward it. */
const COMES: EdgeSearch = { from: [0.3, 0, 0.5], toward: [0, 0, 1] };
const look = (world: PhysicsWorld, search: Partial<EdgeSearch> = {}) => {
  const found = createEdgeFound();
  const is = edgeBefore(world, { ...COMES, ...search }, found);
  return { is, ...found };
};

describe('the edge before somebody', () => {
  it('IS WHERE THE FACE OF A WALL MEETS ITS TOP, from a belt to one that is hung from, and out of the wall is toward them', () => {
    for (const high of [0.6, 1.1, 1.73, 2.3]) {
      const { is, at, out, height, hasWall, climbs, before, above } = look(worldOf(wall(high)));
      expect([is, hasWall, climbs], `${high} m`).toEqual([true, true, true]);
      expect(at[0]).toBeCloseTo(0.3, 5);
      expect(at[1]).toBeCloseTo(high, 3);
      expect(at[2]).toBeCloseTo(1, 3);
      expect([...out].map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([0, 0, -1]);
      expect(height).toBeCloseTo(high, 3);
      expect([before, above].map((v) => Math.round(v * 100))).toEqual([145, 180]);
    }
  });

  it('CLIMBS THROUGH NO CEILING ON THE SIDE THEY COME FROM, though there is all the room there is on top', () => {
    /* Two metres and ten over the floor before the wall, and nothing over the wall itself. */
    const beam: Box = [
      [0, 2.2, 0],
      [3, 0.1, 0.95],
    ];
    const { is, climbs, before, above } = look(worldOf(wall(1.2), beam));
    expect(is).toBe(true);
    expect(before).toBeCloseTo(0.9, 1);
    expect(above).toBeCloseTo(1.8, 5);
    expect(climbs).toBe(false);
    /* As high as they are when they are bent over it, and it is out of their way. */
    const higher: Box = [
      [0, 2.8, 0],
      [3, 0.1, 0.95],
    ];
    expect(look(worldOf(wall(1.2), higher)).climbs).toBe(true);
  });

  it('and through none on top, where somebody small still goes', () => {
    const roof: Box = [
      [0, 2.6, 2],
      [3, 0.1, 1],
    ];
    const world = worldOf(wall(1.2), roof);
    expect(look(world)).toMatchObject({ is: true, climbs: false });
    expect(look(world).above).toBeCloseTo(1.3, 1);
    expect(look(world, { tall: 1.2 }).climbs).toBe(true);
  });

  it('is no step, nothing out of reach, nothing they come to from the side and no wall that goes on up', () => {
    expect(look(worldOf(wall(0.3))).is).toBe(false);
    expect(look(worldOf(wall(3.5))).is).toBe(false);
    expect(look(worldOf(wall(1.2)), { from: [0.3, 0, 0] }).is).toBe(false);
    expect(look(worldOf(wall(1.2)), { toward: [0.95, 0, 0.3], reach: 3 }).is).toBe(false);
    expect(look(worldOf()).is).toBe(false);
  });

  it('is the edge of a slab as well, with no wall under it for their feet, and their own body is not in the way', () => {
    const slab: Box = [
      [0, 1.9, 2],
      [3, 0.1, 1],
    ];
    const world = worldOf(slab);
    const own = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.25, 0.9, 0.25),
      x: 0.3,
      y: 0.9,
      z: 0.5,
    });
    expect(look(world, { filter: { ignore: own } })).toMatchObject({
      is: true,
      hasWall: false,
      climbs: true,
    });
    /* Nobody told who they are is inside of something, and that is no edge. */
    expect(look(world).is).toBe(false);
  });

  it('and a bank they can walk up is none, however high it goes', () => {
    const world = worldOf();
    const half = Math.PI / 8;
    world.addBody({
      type: BODY_STATIC,
      shape: boxShape(3, 1, 4),
      y: 1 - Math.SQRT1_2,
      z: 2 + Math.SQRT1_2,
      qx: -Math.sin(half),
      qw: Math.cos(half),
    });
    const hit = createRayHit();
    expect(world.raycast(0.3, 0.6, 0.5, 0, 0, 1, 2, hit)).toBe(true);
    expect(hit.ny).toBeGreaterThan(0.7);
    expect(look(world, { reach: 2 }).is).toBe(false);
  });
});
