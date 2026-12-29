import { describe, expect, it } from 'vitest';
import { BODY_KINEMATIC, BODY_STATIC } from './bodies.ts';
import { CharacterController, GROUNDED } from './controller.ts';
import type { ControllerInput, ControllerOptions } from './controller.ts';
import { createRayHit } from './query.ts';
import { unheldGround } from './unheldGround.ts';
import { boxShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

const DT = 1 / 60;
const STILL: ControllerInput = { moveX: 0, moveZ: 0, jump: false };

/** Ten metres by ten to stand on, and nothing at all round it. */
function island(turned = 0): PhysicsWorld {
  const world = new PhysicsWorld();
  const half = (turned * Math.PI) / 360;
  const about = { qy: Math.sin(half), qw: Math.cos(half) };
  world.addBody({ type: BODY_STATIC, shape: boxShape(5, 1, 5), y: -1, ...about });
  return world;
}
function placed(world: PhysicsWorld, options: ControllerOptions = {}): CharacterController {
  const one = new CharacterController({ overNothing: 'stays', ...options });
  one.teleport(0, 1.2, 0);
  for (let i = 0; i < 90; i++) one.move(world, DT, STILL);
  return one;
}
const isOver = (world: PhysicsWorld, { x, y, z }: CharacterController): boolean => {
  const hit = createRayHit();
  return world.raycast(x, y, z, 0, -1, 0, 500, hit);
};

describe('where there is nothing at all below', () => {
  it('NOBODY WALKS, RUNS OR JUMPS TO IT, on any side and however they come at it', () => {
    let kept = 0;
    for (const turned of [0, 31])
      for (let way = 0; way < 360; way += 15)
        for (const jump of [false, true]) {
          const world = island(turned);
          const one = placed(world);
          const angle = (way * Math.PI) / 180;
          for (let i = 0; i < 240; i++) {
            one.move(world, DT, {
              moveX: 5 * Math.sin(angle),
              moveZ: 5 * Math.cos(angle),
              jump: jump && i % 70 > 40,
            });
            if (!isOver(world, one))
              throw new Error(`${turned} ${way} ${jump}: over nothing at ${one.x}, ${one.z}`);
            if (one.brink?.isKept === true) kept += 1;
          }
        }
    expect(kept, 'and each of them came to the edge').toBeGreaterThan(1000);
  });

  it('THEY GO ALONG THE EDGE where they come at it slantwise, and stand where they come straight', () => {
    const world = island();
    const along = placed(world);
    for (let i = 0; i < 150; i++) along.move(world, DT, { moveX: 4, moveZ: 1, jump: false });
    expect(along.x).toBeGreaterThan(4.9);
    expect(along.z, 'and on').toBeGreaterThan(2);
    const straight = placed(world);
    for (let i = 0; i < 150; i++) straight.move(world, DT, { moveX: 4, moveZ: 0, jump: false });
    expect(straight.x).toBeGreaterThan(4.9);
    expect(Math.abs(straight.z)).toBeLessThan(0.02);
    expect(Math.hypot(straight.velX, straight.velZ), 'and does not run on the spot').toBeLessThan(
      1,
    );
    expect(straight.state).toBe(GROUNDED);
  });

  it('A PIT WITH A FLOOR IS A PIT, and is walked into as before', () => {
    const world = new PhysicsWorld();
    world.addBody({ type: BODY_STATIC, shape: boxShape(5, 1, 5), y: -1 });
    world.addBody({ type: BODY_STATIC, shape: boxShape(5, 1, 5), x: 10, y: -5 });
    const one = placed(world);
    for (let i = 0; i < 180; i++) one.move(world, DT, { moveX: 4, moveZ: 0, jump: false });
    expect(one.x).toBeGreaterThan(6);
    expect(one.y).toBeLessThan(-2.9);
  });

  it('WHOEVER IS PUT OVER IT ALL THE SAME IS BACK WHERE THEY LAST STOOD before they have fallen much further than they are tall', () => {
    const world = island();
    const one = placed(world);
    for (let i = 0; i < 60; i++) one.move(world, DT, { moveX: 1, moveZ: 0, jump: false });
    const [x, z] = [one.x, one.z];
    one.x = 400;
    let deepest = 0;
    for (let i = 0; i < 120; i++) {
      one.move(world, DT, STILL);
      deepest = Math.min(deepest, one.y);
    }
    expect(Math.hypot(one.x - x, one.z - z), 'within a second of walking').toBeLessThan(1.1);
    expect(one.state).toBe(GROUNDED);
    expect(deepest).toBeGreaterThan(-1.6);
    expect(one.brink?.broughtBack).toBe(1);
  });

  it('and never where what they stood on may have moved away from', () => {
    const world = island();
    const lift = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(1, 0.5, 1), x: 3, y: 0.5 });
    const one = new CharacterController({ overNothing: 'stays' });
    one.teleport(0, 1.2, 0);
    for (let i = 0; i < 60; i++) one.move(world, DT, STILL);
    one.teleport(3, 2.2, 0);
    for (let i = 0; i < 120; i++) one.move(world, DT, STILL);
    expect(one.groundBody).toBe(lift);
    one.x = 400;
    for (let i = 0; i < 120; i++) one.move(world, DT, STILL);
    expect(one.x, 'on the ground they came from').toBeCloseTo(0, 1);
  });

  it('is fallen into for ever by whoever was not told to stay, which is every game there was', () => {
    const world = island();
    const one = placed(world, { overNothing: undefined });
    for (let i = 0; i < 240; i++) one.move(world, DT, { moveX: 4, moveZ: 0, jump: false });
    expect(one.brink).toBeNull();
    expect(one.y).toBeLessThan(-10);
  });

  it('GROUND BESIDE THE BODIES COUNTS, and is left no more than a body is', () => {
    const world = new PhysicsWorld();
    const ground = {
      sample(
        x: number,
        z: number,
        out: { y: number; normalX: number; normalY: number; normalZ: number },
      ) {
        if (Math.abs(x) > 6 || Math.abs(z) > 6) return false;
        Object.assign(out, { y: 0, normalX: 0, normalY: 1, normalZ: 0 });
        return true;
      },
    };
    const one = placed(world, { ground });
    for (let i = 0; i < 240; i++) one.move(world, DT, { moveX: 5, moveZ: 0, jump: false });
    expect(one.x).toBeGreaterThan(5.9);
    expect(one.x).toBeLessThanOrEqual(6);
    expect(one.state).toBe(GROUNDED);
  });
});

describe('ground that is drawn and not held', () => {
  /** A square of two triangles, so high, its corners at so far each way. */
  const square = (x0: number, x1: number, z0: number, z1: number, y: number) => ({
    positions: [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1],
    indices: [0, 2, 1, 0, 3, 2],
  });

  it('IS FOUND WHERE THE SAND GOES ON AND THE SOLID ENDS', () => {
    const world = island();
    const found = unheldGround(world, square(-5, 8, -5, 5, 0.02), { every: 0.5 });
    /* Three metres of thirteen, ten metres long. */
    expect(found.area).toBeGreaterThan(28);
    expect(found.area).toBeLessThan(32);
    expect(found.places.length).toBeGreaterThan(0);
    for (const [x] of found.places) expect(x).toBeGreaterThan(5);
  });

  it('and is nothing where the two are as large, on a wall, or a ceiling', () => {
    const world = island();
    expect(unheldGround(world, square(-5, 5, -5, 5, 0.02)).area).toBe(0);
    const wall = { positions: [20, 0, 0, 20, 5, 0, 20, 5, 5], indices: [0, 1, 2] };
    expect(unheldGround(world, wall).area).toBe(0);
    const { positions, indices } = square(20, 30, 0, 10, 3);
    expect(unheldGround(world, { positions, indices: [...indices].reverse() }).area).toBe(0);
  });

  it('IS NOT HELD BY WHAT IS FAR BELOW IT', () => {
    const world = island();
    expect(unheldGround(world, square(-2, 2, -2, 2, 3)).area).toBeGreaterThan(15);
    expect(unheldGround(world, square(-2, 2, -2, 2, 3), { within: 4 }).area).toBe(0);
  });
});
