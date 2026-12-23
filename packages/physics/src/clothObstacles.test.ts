/** What a garment meets of the world: found near it, whatever it is, and met at its surface by the solver. */
import { describe, expect, it } from 'vitest';
import { BODY_KINEMATIC, BODY_STATIC } from './bodies.ts';
import { ClothObstacles } from './clothObstacles.ts';
import { meshShape } from './meshShape.ts';
import { boxShape, capsuleShape, cylinderShape, hullShape, sphereShape } from './shape.ts';
import { SkinnedCloth } from './skinnedCloth.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';
import { PhysicsWorld } from './world.ts';

const IDENTITY = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** Free points and nothing between them, with no weight. */
const points = (
  positions: number[],
  extra: Partial<SkinnedClothSetup> = {},
): SkinnedClothSetup => ({
  positions: Float32Array.from(positions),
  inverseMass: new Float32Array(positions.length / 3).fill(1),
  distance: {
    pairs: new Uint32Array(0),
    rest: new Float32Array(0),
    compliance: new Float32Array(0),
  },
  parameters: { gravity: [0, 0, 0] },
  obstacles: 8,
  ...extra,
});
const near = (
  actual: ArrayLike<number>,
  at: number,
  expected: readonly number[],
  digits = 4,
): void =>
  expected.forEach((v, k) => expect(actual[at * 3 + k], `${at}.${k}`).toBeCloseTo(v, digits));
/** A quarter of a turn about y and an eighth, as a body has it. */
const TURNED = { qy: Math.sin(Math.PI / 8), qw: Math.cos(Math.PI / 8) };

describe('what is near', () => {
  it('IS EVERY KIND OF BODY, at its surface: a crate that is turned, a ball, a post and somebody', () => {
    const world = new PhysicsWorld();
    world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.5, 0.2, 0.3),
      x: 0,
      y: 0,
      z: 0,
      ...TURNED,
    });
    world.addBody({ type: BODY_STATIC, shape: sphereShape(0.4), x: 3 });
    world.addBody({ type: BODY_STATIC, shape: cylinderShape(0.25, 1), x: 6 });
    world.addBody({ type: BODY_STATIC, shape: capsuleShape(0.3, 0.5), x: 9 });
    world.addBody({ type: BODY_STATIC, shape: sphereShape(0.4), x: 40 });
    const found = new ClothObstacles(8);
    expect(found.gather(world, 4.5, 0, 0, 7)).toBe(4);
    /* A hand's breadth inside each: over the crate, before the ball, and beside the post and the person half way up. */
    const cloth = new SkinnedCloth(points([0.1, 0.15, 0, 3, 0, 0.3, 6.2, 0.5, 0, 9, 0.2, -0.2]));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set([0.1, 0.15, 0, 3, 0, 0.3, 6.2, 0.5, 0, 9, 0.2, -0.2]);
    cloth.advance(1 / 60);
    near(cloth.positions, 0, [0.1, 0.2, 0]);
    near(cloth.positions, 1, [3, 0, 0.4]);
    near(cloth.positions, 2, [6.25, 0.5, 0]);
    near(cloth.positions, 3, [9, 0.2, -0.3]);
  });

  it('comes out of a crate by its nearest side, corners and all, and as far off as it is thick', () => {
    const world = new PhysicsWorld();
    world.addBody({ type: BODY_STATIC, shape: boxShape(1, 1, 1) });
    const found = new ClothObstacles(4);
    found.gather(world, 0, 0, 0, 3);
    const start = [0.9, 0.2, 0.1, 1.02, 1.02, 0, -0.3, -0.95, 0.4, 1.2, 0, 0];
    const cloth = new SkinnedCloth(
      points(start, { limits: { thickness: new Float32Array(4).fill(0.05) } }),
    );
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set(start);
    cloth.advance(1 / 60);
    const edge = 1 + 0.05 * Math.SQRT1_2;
    near(cloth.positions, 0, [1.05, 0.2, 0.1]);
    near(cloth.positions, 1, [edge, edge, 0]);
    near(cloth.positions, 2, [-0.3, -1.05, 0.4]);
    near(cloth.positions, 3, [1.2, 0, 0]);
  });

  it('is the wall of a mesh as well, where a line out from the garment meets it', () => {
    const world = new PhysicsWorld();
    const wall = Float32Array.from([1, -2, -3, 1, -2, 3, 1, 2, 3, 1, 2, -3]);
    world.addBody({
      type: BODY_STATIC,
      shape: meshShape(wall, Uint32Array.from([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2])),
    });
    const found = new ClothObstacles(12);
    expect(found.gather(world, 0, 0, 0, 1.4)).toBeGreaterThan(0);
    const cloth = new SkinnedCloth(points([1.05, 0, 0], { obstacles: 12 }));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set([1.05, 0, 0]);
    cloth.advance(1 / 60);
    expect(cloth.positions[0]).toBeCloseTo(1, 3);
  });

  it('leaves the air over a ramp free, and is its slope: a hull is not the box round it', () => {
    const world = new PhysicsWorld();
    /* Two metres long, a metre high at its far end. */
    const ramp = [-1, 0, 0, 1, 0, 0, -1, 0, 2, 1, 0, 2, -1, 1, 2, 1, 1, 2];
    world.addBody({ type: BODY_STATIC, shape: hullShape(ramp) });
    const found = new ClothObstacles(12);
    found.gather(world, 0, 1.2, 0.8, 1.2);
    expect(found.count).toBeGreaterThan(0);
    /* A hand over the slope and a little under it, in the middle. */
    const start = [0, 0.5, 0.8, 0, 0.36, 0.8];
    const cloth = new SkinnedCloth(points(start, { obstacles: 12 }));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set(start);
    cloth.advance(1 / 60);
    near(cloth.positions, 0, [0, 0.5, 0.8]);
    /* Its height over the slope, square to it: up less half of how far along. */
    const over =
      ((cloth.positions[4] as number) - (cloth.positions[5] as number) / 2) *
      Math.cos(Math.atan(0.5));
    expect(over).toBeCloseTo(0, 3);
  });

  it("IS A DISC WHERE A CYLINDER IS FLAT, and not a ball as wide: a round stage throws nobody's coat into the air", () => {
    const world = new PhysicsWorld();
    world.addBody({ type: BODY_STATIC, shape: cylinderShape(8, 0.25), y: -0.25 });
    const found = new ClothObstacles(12);
    expect(found.gather(world, 1, 1, 0, 1.3)).toBeGreaterThan(0);
    const start = [1, 0.4, 0, 1.1, -0.03, 0.1];
    const cloth = new SkinnedCloth(points(start, { obstacles: 12 }));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set(start);
    cloth.advance(1 / 60);
    near(cloth.positions, 0, [1, 0.4, 0]);
    near(cloth.positions, 1, [1.1, 0, 0.1], 3);
  });

  it('goes by how far its surface is: a long wall behind does not come before what stands beside', () => {
    const world = new PhysicsWorld();
    world.addBody({ type: BODY_STATIC, shape: boxShape(20, 2, 0.1), z: 2 });
    world.addBody({ type: BODY_STATIC, shape: sphereShape(0.2), x: 0.9 });
    const found = new ClothObstacles(1);
    expect(found.gather(world, 0, 0, 0, 3)).toBe(1);
    expect(found.list[0]?.radius).toBeCloseTo(0.2, 6);
  });

  it('is somebody else, by what their own cloth is kept out of', () => {
    const world = new PhysicsWorld();
    const found = new ClothObstacles(4);
    found.gather(world, 0, 0, 0, 1);
    /* A leg that hangs from a joint a metre up, of somebody who stands 0.3 to the right, and an arm that is far off. */
    const leg = {
      joint: 0,
      radius: 0.1,
      radius2: 0.06,
      length: 1,
      frame: Float32Array.from([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]),
    };
    const arm = { ...leg, joint: 1 };
    const floor = { plane: true, frame: IDENTITY };
    const joints = new Float32Array(32);
    joints.set(IDENTITY);
    joints[13] = 1;
    joints.set(IDENTITY, 16);
    joints[28] = 5;
    const stands = IDENTITY.slice();
    stands[12] = 0.3;
    expect(found.addRig([leg, arm, floor], joints, stands, 700, 0, 0.5, 0, 1)).toBe(1);
    const start = [0.25, 0.5, 0];
    const cloth = new SkinnedCloth(points(start));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set(start);
    cloth.advance(1 / 60);
    near(cloth.positions, 0, [0.3 - 0.08, 0.5, 0]);
  });

  it('TAKES SOMEBODY ELSE AS THEY WERE DESCRIBED: how hard cloth slides on a limb, and that one only pushes to a side', () => {
    const found = new ClothObstacles(2);
    const arm = { joint: 0, radius: 0.1, friction: 0.7, isAside: true };
    found.clear();
    found.addRig([arm], IDENTITY, IDENTITY, 5, 0, 0, 0, 1);
    expect(found.list[0]).toMatchObject({ friction: 0.7, isAside: true });
    /* High on its shoulder, cloth goes out in the level, where a ball that bears it would lift it. */
    const cloth = new SkinnedCloth(points([0.03, 0.06, 0]));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.advance(1 / 60);
    near(cloth.positions, 0, [0.08, 0.06, 0]);
    /* And whatever is found next in that place is nobody's arm. */
    const world = new PhysicsWorld();
    world.addBody({ type: BODY_STATIC, shape: sphereShape(0.2), x: 0.5 });
    expect(found.gather(world, 0, 0, 0, 1)).toBe(1);
    expect(found.list[0]?.isAside ?? false).toBe(false);
    expect(found.list[0]?.friction).toBeUndefined();
  });

  it('is emptied by itself for who has other people round them and no world', () => {
    const found = new ClothObstacles(4);
    const limb = [{ joint: 0, radius: 0.1, length: 0.3 }];
    for (let frame = 0; frame < 3; frame += 1) {
      found.clear();
      expect(found.count).toBe(0);
      expect(found.addRig(limb, IDENTITY, IDENTITY, 9, 0.2, 0, 0, 1)).toBe(1);
    }
    found.clear();
    const cloth = new SkinnedCloth(points([0.05, 0, 0]));
    cloth.setObstacles(found.list, found.count);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.advance(1 / 60);
    near(cloth.positions, 0, [0.05, 0, 0]);
  });

  it('has the nearest where there are more than there is room for, and none of what is told apart', () => {
    const world = new PhysicsWorld();
    const all = [3, 1, 2, 0.8].map((x) =>
      world.addBody({ type: BODY_STATIC, shape: sphereShape(0.2), x }),
    );
    const found = new ClothObstacles(2);
    expect(found.gather(world, 0, 0, 0, 9)).toBe(2);
    expect(
      found.list
        .slice(0, 2)
        .map(({ frame }) => frame?.[12]?.toFixed(1))
        .sort(),
    ).toEqual(['0.8', '1.0']);
    expect(found.gather(world, 0, 0, 0, 9, { ignore: all[3] as number })).toBe(2);
    expect(
      found.list
        .slice(0, 2)
        .map(({ frame }) => frame?.[12]?.toFixed(1))
        .sort(),
    ).toEqual(['1.0', '2.0']);
  });
});

describe('what comes near and goes', () => {
  const floor = (friction: number) => ({
    parameters: { substeps: 2, friction },
    inverseMass: Float32Array.of(1),
  });

  it('TAKES CLOTH ALONG AS IT GOES, and as it turns, once it has been there before', () => {
    const carried = (friction: number, turns: boolean): [number, number] => {
      const world = new PhysicsWorld();
      const cart = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(2, 0.5, 2), y: -0.5 });
      const found = new ClothObstacles(4);
      const cloth = new SkinnedCloth(points([1, 0, 0], floor(friction)));
      cloth.setPose(IDENTITY, IDENTITY);
      cloth.positions.set([1, 0, 0]);
      for (let t = 1; t <= 90; t += 1) {
        if (turns) {
          world.bodies.rotY[cart] = Math.sin(t * 0.004);
          world.bodies.rotW[cart] = Math.cos(t * 0.004);
        } else world.bodies.posX[cart] = t * 0.005;
        found.gather(world, 0, 0.2, 0, 4);
        cloth.setObstacles(found.list, found.count);
        cloth.setPose(IDENTITY, IDENTITY);
        cloth.advance(1 / 60);
      }
      return [cloth.positions[0] as number, cloth.positions[2] as number];
    };
    /* 0.45 m along, less the few millimetres in which it was got up to speed. */
    expect(carried(0.6, false)[0]).toBeCloseTo(1.44, 2);
    expect(carried(0, false)[0]).toBeCloseTo(1, 4);
    /* And 0.72 radians round, on a circle of a metre: z goes down as it turns to the left. */
    const [x, z] = carried(0.8, true);
    expect(Math.atan2(-z, x)).toBeCloseTo(0.71, 1);
    expect(Math.hypot(x, z)).toBeCloseTo(1, 1);
  });

  it('is not thrown by one that was somewhere else a moment ago, or by one that went away', () => {
    const cloth = new SkinnedCloth(points([0, 0, 0], floor(1)));
    const frame = (y: number, x: number): Float32Array =>
      Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.setObstacles([{ id: 1, box: [2, 0.5, 2], frame: frame(-0.5, 0) }], 1);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.advance(1 / 60);
    /* Another of the same kind in the same place, whose own way there is nobody's business. */
    cloth.setObstacles([{ id: 2, box: [2, 0.5, 2], frame: frame(-0.5, 1.5) }], 1);
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.advance(1 / 60);
    expect(cloth.positions[0]).toBeCloseTo(0, 5);
    cloth.setObstacles([], 0);
    cloth.setPose(IDENTITY, IDENTITY);
    for (let t = 0; t < 30; t += 1) cloth.advance(1 / 60);
    expect(cloth.positions[1] as number).toBeLessThan(-1);
  });

  it('refuses more than it was made for', () => {
    const cloth = new SkinnedCloth(points([0, 0, 0], { obstacles: 1 }));
    const ball = { id: 1, radius: 1 };
    expect(() => cloth.setObstacles([ball, { ...ball, id: 2 }], 2)).toThrow(/2 obstacles for 1/);
  });
});

it('SLIDES OFF WHAT ONLY PUSHES TO A SIDE, and lies on what does not', () => {
  const start = [0.03, 0.2985, 0];
  const lies = (isAside: boolean): readonly number[] => {
    const cloth = new SkinnedCloth(
      points(start, {
        obstacles: 0,
        parameters: { friction: 1, substeps: 4 },
        colliders: [{ radius: 0.3, isAside }],
      }),
    );
    cloth.setPose(IDENTITY, IDENTITY);
    cloth.positions.set(start);
    for (let t = 0; t < 30; t += 1) cloth.advance(1 / 60);
    return Array.from(cloth.positions);
  };
  const [x, y] = lies(false) as [number, number];
  expect(y).toBeGreaterThan(0.29);
  expect(x).toBeLessThan(0.06);
  const [far, low, aside] = lies(true) as [number, number, number];
  expect(low).toBeLessThan(0);
  expect(far).toBeGreaterThan(0.29);
  expect(aside).toBeCloseTo(0, 6);
});

it('IS HELD BY NO MORE THAN TWICE ITS WEIGHT, however hard it is drawn against a wall: it slides down it', () => {
  /* A point on a wall, on a thread 5 cm too short to somebody inside it who goes down by 0.6 m in half a second. */
  const cloth = new SkinnedCloth({
    ...points([1, 0, 0, 0.5, 0, 0]),
    obstacles: 0,
    inverseMass: Float32Array.of(1, 0),
    distance: {
      pairs: Uint32Array.of(0, 1),
      rest: Float32Array.of(0.45),
      compliance: new Float32Array(1),
    },
    parameters: { friction: 0.4, substeps: 4, teleportDistance: 9 },
    colliders: [{ box: [1, 9, 9] }],
  });
  for (let t = 0; t <= 30; t += 1) {
    const down = IDENTITY.slice();
    down[13] = -0.02 * t;
    cloth.setPose(IDENTITY, down);
    cloth.advance(1 / 60);
  }
  expect(cloth.positions[0]).toBeCloseTo(1, 3);
  expect(cloth.positions[1]).toBeLessThan(-0.5);
});
