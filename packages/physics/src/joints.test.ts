import { describe, expect, it } from 'vitest';
import { BODY_DYNAMIC, BODY_KINEMATIC, BODY_STATIC } from './bodies.ts';
import {
  JOINT_CONE_TWIST,
  JOINT_DISTANCE,
  JOINT_FIXED,
  JOINT_PRISMATIC,
  JOINT_REVOLUTE,
  JOINT_SIX_DOF,
  JOINT_SPHERICAL,
} from './joints.ts';
import type { JointType } from './joints.ts';
import { boxShape, sphereShape } from './shape.ts';
import { PhysicsWorld } from './world.ts';

const DT = 1 / 60;

/**
 * Jointed bodies are put on layers that do not see each other.
 *
 * A hinge's post and its door touch at the hinge by construction, and a slider's car sits inside
 * its rail. Left colliding, the contact fights the joint and every measurement is of the two
 * together — which is what four of these tests measured before they said so.
 */
const A_ONLY = { layer: 1, mask: 4 };
const B_ONLY = { layer: 2, mask: 4 };
const run = (w: PhysicsWorld, n: number): void => {
  for (let i = 0; i < n; i++) w.step(DT);
};

/** An anchor body pinned in space, and a free body hanging off it. */
function pair(gravityY = -9.81): { world: PhysicsWorld; anchor: number; free: number } {
  const world = new PhysicsWorld({ gravityY, allowSleep: false });
  const anchor = world.addBody({
    type: BODY_STATIC,
    shape: boxShape(0.2, 0.2, 0.2),
    y: 5,
    ...A_ONLY,
  });
  const free = world.addBody({
    type: BODY_DYNAMIC,
    shape: boxShape(0.3, 0.3, 0.3),
    y: 3,
    density: 500,
    ...B_ONLY,
  });
  return { world, anchor, free };
}

const dist = (w: PhysicsWorld, a: number, b: number): number => {
  const dx = (w.bodies.posX[b] ?? 0) - (w.bodies.posX[a] ?? 0);
  const dy = (w.bodies.posY[b] ?? 0) - (w.bodies.posY[a] ?? 0);
  const dz = (w.bodies.posZ[b] ?? 0) - (w.bodies.posZ[a] ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};

describe('a distance joint', () => {
  it('holds two bodies the length apart', () => {
    const { world, anchor, free } = pair();
    world.addJoint({ type: JOINT_DISTANCE, bodyA: anchor, bodyB: free, length: 2 });
    run(world, 300);
    expect(dist(world, anchor, free)).toBeCloseTo(2, 2);
  });

  it('holds it while the body swings sideways', () => {
    const { world, anchor, free } = pair();
    world.addJoint({ type: JOINT_DISTANCE, bodyA: anchor, bodyB: free, length: 2 });
    world.bodies.velX[free] = 5;
    run(world, 200);
    expect(dist(world, anchor, free)).toBeCloseTo(2, 1);
    expect(Math.abs(world.bodies.posX[free] ?? 0)).toBeGreaterThan(0.2);
  });

  it('lets a body hang free between its limits and catches it at the end', () => {
    const { world, anchor, free } = pair();
    world.addJoint({ type: JOINT_DISTANCE, bodyA: anchor, bodyB: free, lower: 0.5, upper: 3 });
    run(world, 300);
    expect(dist(world, anchor, free)).toBeCloseTo(3, 1);
  });
});

describe('a spherical joint', () => {
  it('keeps two anchors coincident under load', () => {
    const { world, anchor, free } = pair();
    world.addJoint({
      type: JOINT_SPHERICAL,
      bodyA: anchor,
      bodyB: free,
      anchorAY: -0.2,
      anchorBY: 0.3,
    });
    run(world, 300);
    const ax = world.bodies.posX[anchor] ?? 0;
    const ay = (world.bodies.posY[anchor] ?? 0) - 0.2;
    expect(Math.abs((world.bodies.posX[free] ?? 0) - ax)).toBeLessThan(0.05);
    expect(Math.abs((world.bodies.posY[free] ?? 0) + 0.3 - ay)).toBeLessThan(0.05);
  });

  /**
   * A ball joint frees rotation about the anchor, not about the body's own centre.
   *
   * The first version of this test put the anchor 0.3 off the centre and expected the spin to
   * survive. It should not: spinning about the centre moves an offset anchor, so the point
   * constraint converts the spin into orbital motion, which is exactly what a ball joint is for.
   * Coincident anchors are where free spin actually lives.
   */
  it('lets the body spin freely when the anchor is its own centre', () => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const anchor = world.addBody({ type: BODY_STATIC, shape: boxShape(0.2, 0.2, 0.2), ...A_ONLY });
    const free = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.3, 0.3, 0.3),
      density: 500,
      ...B_ONLY,
    });
    world.addJoint({ type: JOINT_SPHERICAL, bodyA: anchor, bodyB: free });
    world.bodies.angZ[free] = 8;
    run(world, 60);
    expect(Math.abs(world.bodies.angZ[free] ?? 0)).toBeGreaterThan(6);
  });
});

describe('a revolute joint', () => {
  it('lets a door swing about its hinge and not otherwise', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    const post = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.1, 1, 0.1),
      y: 2,
      ...A_ONLY,
    });
    const door = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.8, 1, 0.05),
      x: 0.9,
      y: 2,
      density: 300,
      ...B_ONLY,
    });
    world.addJoint({
      type: JOINT_REVOLUTE,
      bodyA: post,
      bodyB: door,
      anchorAX: 0.1,
      anchorBX: -0.8,
      axisX: 0,
      axisY: 1,
      axisZ: 0,
    });
    world.bodies.angY[door] = 3;
    run(world, 120);
    // It turned about y, and barely at all about the other two.
    expect(Math.abs(world.bodies.rotY[door] ?? 0)).toBeGreaterThan(0.1);
    expect(Math.abs(world.bodies.rotX[door] ?? 0)).toBeLessThan(0.05);
    expect(Math.abs(world.bodies.rotZ[door] ?? 0)).toBeLessThan(0.05);
  });

  it('keeps the hinge anchor together', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    const post = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.1, 1, 0.1),
      y: 2,
      ...A_ONLY,
    });
    const door = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.8, 1, 0.05),
      x: 0.9,
      y: 2,
      density: 300,
      ...B_ONLY,
    });
    world.addJoint({
      type: JOINT_REVOLUTE,
      bodyA: post,
      bodyB: door,
      anchorAX: 0.1,
      anchorBX: -0.8,
      axisY: 1,
    });
    run(world, 300);
    expect(world.bodies.posY[door] ?? 0).toBeGreaterThan(1.9);
  });

  it('drives a hinge with a motor', () => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const post = world.addBody({ type: BODY_STATIC, shape: boxShape(0.1, 1, 0.1), ...A_ONLY });
    const arm = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.8, 0.1, 0.1),
      x: 0.9,
      density: 300,
      ...B_ONLY,
    });
    world.addJoint({
      type: JOINT_REVOLUTE,
      bodyA: post,
      bodyB: arm,
      anchorAX: 0.1,
      anchorBX: -0.8,
      axisY: 1,
      motorSpeed: 4,
      motorMaxForce: 500,
    });
    run(world, 60);
    expect(world.bodies.angY[arm] ?? 0).toBeGreaterThan(2);
  });

  it('leaves a hinge alone when its motor has no force', () => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const post = world.addBody({ type: BODY_STATIC, shape: boxShape(0.1, 1, 0.1), ...A_ONLY });
    const arm = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.8, 0.1, 0.1),
      x: 0.9,
      density: 300,
      ...B_ONLY,
    });
    world.addJoint({
      type: JOINT_REVOLUTE,
      bodyA: post,
      bodyB: arm,
      anchorAX: 0.1,
      anchorBX: -0.8,
      axisY: 1,
      motorSpeed: 4,
      motorMaxForce: 0,
    });
    run(world, 60);
    expect(Math.abs(world.bodies.angY[arm] ?? 0)).toBeLessThan(0.2);
  });

  it('stops a hinge at its limit', () => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const post = world.addBody({ type: BODY_STATIC, shape: boxShape(0.1, 1, 0.1), ...A_ONLY });
    const arm = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.8, 0.1, 0.1),
      x: 0.9,
      density: 300,
      ...B_ONLY,
    });
    // Limits are sines of half-angles, never angles: 0.2 is about 23 degrees.
    world.addJoint({
      type: JOINT_REVOLUTE,
      bodyA: post,
      bodyB: arm,
      anchorAX: 0.1,
      anchorBX: -0.8,
      axisY: 1,
      lower: -0.2,
      upper: 0.2,
      motorSpeed: 6,
      motorMaxForce: 2000,
    });
    run(world, 180);
    expect(Math.abs(world.bodies.rotY[arm] ?? 0)).toBeLessThan(0.35);
  });
});

describe('a prismatic joint', () => {
  it('slides along its axis and rotates about none', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    const rail = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.1, 2, 0.1),
      y: 3,
      ...A_ONLY,
    });
    const car = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.3, 0.3, 0.3),
      y: 3,
      density: 400,
      ...B_ONLY,
    });
    world.addJoint({ type: JOINT_PRISMATIC, bodyA: rail, bodyB: car, axisY: 1 });
    run(world, 120);
    expect(world.bodies.posY[car] ?? 0).toBeLessThan(2.5);
    expect(Math.abs(world.bodies.posX[car] ?? 0)).toBeLessThan(0.02);
    expect(Math.abs(world.bodies.posZ[car] ?? 0)).toBeLessThan(0.02);
    expect(Math.abs(world.bodies.rotZ[car] ?? 0)).toBeLessThan(0.02);
  });

  it('stops at its lower limit', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    const rail = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.1, 2, 0.1),
      y: 3,
      ...A_ONLY,
    });
    const car = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.3, 0.3, 0.3),
      y: 3,
      density: 400,
      ...B_ONLY,
    });
    world.addJoint({
      type: JOINT_PRISMATIC,
      bodyA: rail,
      bodyB: car,
      axisY: 1,
      lower: -1,
      upper: 1,
    });
    run(world, 300);
    expect(world.bodies.posY[car] ?? 0).toBeGreaterThan(1.85);
    expect(world.bodies.posY[car] ?? 0).toBeLessThan(2.15);
  });
});

describe('a fixed joint', () => {
  it('holds a relative pose against gravity', () => {
    const { world, anchor, free } = pair();
    world.addJoint({ type: JOINT_FIXED, bodyA: anchor, bodyB: free });
    run(world, 300);
    expect(Math.abs((world.bodies.posY[free] ?? 0) - 3)).toBeLessThan(0.15);
    expect(Math.abs(world.bodies.rotZ[free] ?? 0)).toBeLessThan(0.05);
  });

  it('holds the rotation too, not only the position', () => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const a = world.addBody({ type: BODY_STATIC, shape: boxShape(0.2, 0.2, 0.2), ...A_ONLY });
    const b = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.2, 0.2, 0.2),
      x: 1,
      density: 400,
      ...B_ONLY,
    });
    world.addJoint({ type: JOINT_FIXED, bodyA: a, bodyB: b });
    world.bodies.angY[b] = 6;
    run(world, 120);
    expect(Math.abs(world.bodies.rotY[b] ?? 0)).toBeLessThan(0.05);
  });
});

describe('a cone-twist joint', () => {
  it('holds a limb inside its cone', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    const torso = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.3, 0.3, 0.3),
      y: 4,
      ...A_ONLY,
    });
    const limb = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.1, 0.5, 0.1),
      y: 3.2,
      density: 400,
      ...B_ONLY,
    });
    world.addJoint({
      type: JOINT_CONE_TWIST,
      bodyA: torso,
      bodyB: limb,
      anchorAY: -0.3,
      anchorBY: 0.5,
      axisY: -1,
      // cos(30 degrees): the limb may swing 30 degrees off the axis and no further.
      swingCos: Math.cos(Math.PI / 6),
    });
    world.bodies.velX[limb] = 6;
    run(world, 300);
    const dx = (world.bodies.posX[limb] ?? 0) - (world.bodies.posX[torso] ?? 0);
    const dy = (world.bodies.posY[limb] ?? 0) - (world.bodies.posY[torso] ?? 0);
    // Inside a 30 degree cone about straight down, tan(30) is about 0.58.
    expect(Math.abs(dx / dy)).toBeLessThan(0.75);
  });
});

describe('joints and the rest of the world', () => {
  it('makes two jointed bodies one island', () => {
    const world = new PhysicsWorld({ gravityY: 0 });
    const a = world.addBody({ type: BODY_DYNAMIC, shape: sphereShape(0.3), density: 400 });
    const b = world.addBody({ type: BODY_DYNAMIC, shape: sphereShape(0.3), x: 3, density: 400 });
    world.addJoint({ type: JOINT_DISTANCE, bodyA: a, bodyB: b, length: 3 });
    world.step(DT);
    expect(world.islandCount).toBe(1);
  });

  it('breaks a joint carrying more than it was told to', () => {
    const { world, anchor, free } = pair();
    const j = world.addJoint({
      type: JOINT_DISTANCE,
      bodyA: anchor,
      bodyB: free,
      length: 2,
      breakImpulse: 1,
    });
    run(world, 120);
    expect(world.joints.broken[j]).toBe(1);
    expect(world.bodies.posY[free] ?? 0).toBeLessThan(0);
  });

  it('does not break one within its threshold', () => {
    const { world, anchor, free } = pair();
    const j = world.addJoint({
      type: JOINT_DISTANCE,
      bodyA: anchor,
      bodyB: free,
      length: 2,
      breakImpulse: 1e9,
    });
    run(world, 300);
    expect(world.joints.broken[j]).toBe(0);
  });

  it('leaves a broken joint out of the island graph', () => {
    const world = new PhysicsWorld({ gravityY: 0 });
    const a = world.addBody({ type: BODY_DYNAMIC, shape: sphereShape(0.3), density: 400 });
    const b = world.addBody({ type: BODY_DYNAMIC, shape: sphereShape(0.3), x: 3, density: 400 });
    const j = world.addJoint({ type: JOINT_DISTANCE, bodyA: a, bodyB: b, length: 3 });
    world.joints.broken[j] = 1;
    world.step(DT);
    expect(world.islandCount).toBe(2);
  });

  it('never produces a NaN in a chain of joints', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    let previous = world.addBody({ type: BODY_STATIC, shape: sphereShape(0.2), y: 8 });
    for (let i = 0; i < 8; i++) {
      const link = world.addBody({
        type: BODY_DYNAMIC,
        shape: sphereShape(0.2),
        y: 8 - (i + 1) * 0.5,
        density: 400,
      });
      world.addJoint({
        type: JOINT_SPHERICAL,
        bodyA: previous,
        bodyB: link,
        anchorAY: -0.25,
        anchorBY: 0.25,
      });
      previous = link;
    }
    run(world, 400);
    for (let i = 0; i < world.bodies.count; i++) {
      expect(Number.isFinite(world.bodies.posY[i] ?? NaN)).toBe(true);
      expect(Number.isFinite(world.bodies.rotW[i] ?? NaN)).toBe(true);
    }
  });

  it('hangs a chain roughly straight down', () => {
    const world = new PhysicsWorld({ allowSleep: false });
    let previous = world.addBody({ type: BODY_STATIC, shape: sphereShape(0.2), y: 8 });
    const links: number[] = [];
    for (let i = 0; i < 6; i++) {
      const link = world.addBody({
        type: BODY_DYNAMIC,
        shape: sphereShape(0.2),
        y: 8 - (i + 1) * 0.5,
        density: 400,
      });
      world.addJoint({
        type: JOINT_SPHERICAL,
        bodyA: previous,
        bodyB: link,
        anchorAY: -0.25,
        anchorBY: 0.25,
      });
      links.push(link);
      previous = link;
    }
    run(world, 400);
    const last = links[5] ?? 0;
    expect(world.bodies.posY[last] ?? 0).toBeLessThan(6);
    expect(Math.abs(world.bodies.posX[last] ?? 0)).toBeLessThan(0.6);
  });
});

describe('a joint whose body is taken away', () => {
  /*
   * Bodies are removed by moving the last into the gap, so every index past the removed one can change. A joint keeps
   * the indices it was made with, and one left holding them joined whatever body came to sit there: the lamp on its
   * cord was hung from the crate that took the hook's place.
   */
  it('IS BROKEN WITH IT, and one holding the body that moved follows it to its new index', () => {
    const world = new PhysicsWorld({ gravityY: -9.81, allowSleep: false });
    const hook = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.2, 0.2, 0.2),
      y: 5,
      ...A_ONLY,
    });
    const crate = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.3, 0.3, 0.3),
      x: 4,
      y: 3,
      ...B_ONLY,
    });
    const post = world.addBody({
      type: BODY_STATIC,
      shape: boxShape(0.2, 0.2, 0.2),
      x: -4,
      y: 5,
      ...A_ONLY,
    });
    const lamp = world.addBody({
      type: BODY_DYNAMIC,
      shape: sphereShape(0.2),
      x: -4,
      y: 3,
      ...B_ONLY,
    });
    const cord = world.addJoint({ type: JOINT_DISTANCE, bodyA: hook, bodyB: crate, length: 2 });
    const chain = world.addJoint({ type: JOINT_DISTANCE, bodyA: post, bodyB: lamp, length: 2 });

    /* The hook goes: the lamp, the last body, moves into its index. */
    const moved = world.removeBody(hook);
    expect(moved).toBe(lamp);
    expect(world.joints.broken[cord], 'the cord went with its hook').toBe(1);
    expect(world.joints.bodyB[chain], 'the chain holds the lamp where it is now').toBe(hook);
    expect(world.joints.broken[chain]).toBe(0);
    run(world, 240);
    /* The lamp, now at index 0, still hangs two metres from its post. */
    expect(dist(world, post, hook)).toBeCloseTo(2, 1);
  });
});

/**
 * A limit is told in body A's own frame, so it is the same limit however A is turned. Until 4.27.0 the turn was read in A's frame and
 * the axis in the world's, and the two are one only while A is not turned at all: a door in a wall that faced east went right
 * through its stop, and a doll's twist was held to nothing from the moment it began to fall.
 */
describe('a limit on a turn', () => {
  const RAD = Math.PI / 180;
  type Four = readonly [number, number, number, number];
  const turn = (x: number, y: number, z: number, degrees: number): Four => {
    const s = Math.sin((degrees * RAD) / 2);
    return [x * s, y * s, z * s, Math.cos((degrees * RAD) / 2)];
  };
  const times = (a: Four, b: Four): Four => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const back = ([x, y, z, w]: Four): Four => [-x, -y, -z, w];
  /** Turned about A's own x for two seconds, limited to 30 degrees either way, and the farthest it got from where it was made. */
  const pushed = (
    type: 2 | 5,
    parent: Four,
    child: Four,
    way: 1 | -1,
    { rest, begins = child }: { rest?: Four; begins?: Four } = {},
  ): number => {
    const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
    const as = (q: Four) => ({ qx: q[0], qy: q[1], qz: q[2], qw: q[3] });
    const shape = boxShape(0.1, 0.1, 0.1);
    const a = world.addBody({ type: BODY_STATIC, shape, ...as(parent), ...A_ONLY });
    const made = times(parent, begins);
    const b = world.addBody({ type: BODY_DYNAMIC, shape, density: 100, ...as(made), ...B_ONLY });
    const half = Math.sin(15 * RAD);
    const at = { anchorAX: 0, anchorAY: 0, anchorAZ: 0, anchorBX: 0, anchorBY: 0, anchorBZ: 0 };
    world.addJoint({
      type,
      bodyA: a,
      bodyB: b,
      axisX: 1,
      axisY: 0,
      axisZ: 0,
      lower: -half,
      upper: half,
      twistSin: half,
      ...(rest === undefined ? {} : { rest }),
      ...at,
    });
    const [x, y, z] = times(times(parent, [1, 0, 0, 0]), back(parent));
    let most = 0;
    for (let i = 0; i < 120; i++) {
      const { angX, angY, angZ, rotX, rotY, rotZ, rotW } = world.bodies;
      angX[b] = (angX[b] ?? 0) + x * 0.2 * way;
      angY[b] = (angY[b] ?? 0) + y * 0.2 * way;
      angZ[b] = (angZ[b] ?? 0) + z * 0.2 * way;
      run(world, 1);
      const now: Four = [rotX[b] ?? 0, rotY[b] ?? 0, rotZ[b] ?? 0, rotW[b] ?? 1];
      const from = times(times(back(parent), now), back(child));
      most = Math.max(most, (2 * Math.acos(Math.min(1, Math.abs(from[3])))) / RAD);
    }
    return most;
  };
  const NONE: Four = [0, 0, 0, 1];
  const parents: readonly (readonly [string, Four])[] = [
    ['not turned', NONE],
    ['turned a quarter about y', turn(0, 1, 0, 90)],
    ['turned right round', turn(0, 1, 0, 180)],
    ['turned a quarter about z', turn(0, 0, 1, 90)],
    ['turned every way at once', times(turn(0, 1, 0, 130), turn(0.6, 0, 0.8, 75))],
  ];
  const kinds = [
    ['a hinge', JOINT_REVOLUTE],
    ['a cone with a twist', JOINT_CONE_TWIST],
  ] as const;

  for (const [kind, type] of kinds)
    it(`HOLDS HOWEVER THE BODY IT IS TOLD IN IS TURNED, ${kind}`, () => {
      for (const [name, parent] of parents)
        for (const way of [1, -1] as const) {
          const most = pushed(type, parent, NONE, way);
          expect(most, `${name}, ${way}`).toBeGreaterThan(25);
          expect(most, `${name}, ${way}`).toBeLessThan(33);
        }
    });

  it('and is counted from how the two were made, where one was made turned in the other', () => {
    for (const way of [1, -1] as const) {
      const most = pushed(JOINT_REVOLUTE, turn(0, 1, 0, 90), turn(1, 0, 0, 70), way);
      expect(most).toBeGreaterThan(25);
      expect(most).toBeLessThan(33);
    }
  });

  it('or from how they are said to be at rest, for something that is jointed as it moves', () => {
    /* Made 40 round and told that it rests at 50: 30 from there either way, and not from where it was. */
    const [rest, begins] = [turn(1, 0, 0, 50), turn(1, 0, 0, 40)];
    for (const way of [1, -1] as const) {
      const most = pushed(JOINT_REVOLUTE, turn(0, 0, 1, 90), rest, way, { rest, begins });
      expect(most).toBeGreaterThan(25);
      expect(most).toBeLessThan(33);
    }
  });
});

describe('a joint on something that is moved and not pushed', () => {
  /** How far a weight has come from the hook it hangs by, after four seconds of the hook going at so many metres a second. */
  const gapAt = (speed: number, type: JointType): number => {
    const world = new PhysicsWorld({ allowSleep: false });
    const hook = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(0.1, 0.1, 0.1), y: 3 });
    const weight = world.addBody({
      type: BODY_DYNAMIC,
      shape: boxShape(0.05, 0.25, 0.05),
      y: 2.65,
      density: 900,
    });
    world.ignorePair(hook, weight);
    world.addJoint({
      type,
      bodyA: hook,
      bodyB: weight,
      anchorAY: -0.1,
      anchorBY: 0.25,
    });
    for (let i = 1; i <= 240; i += 1) {
      world.setPosition(hook, (speed * i) / 60, 3, 0);
      world.setVelocity(hook, speed, 0, 0);
      world.step(1 / 60);
    }
    const b = world.bodies;
    const [x, y, w] = [b.rotX[weight] ?? 0, b.rotY[weight] ?? 0, b.rotW[weight] ?? 1];
    const z = b.rotZ[weight] ?? 0;
    const end = (b.posX[weight] ?? 0) + 2 * 0.25 * (x * y - w * z);
    return Math.abs(end - (b.posX[hook] ?? 0));
  };

  it('STAYS ON IT HOWEVER FAST IT GOES, where it has said how fast that is', () => {
    for (const type of [JOINT_SPHERICAL, JOINT_FIXED, JOINT_REVOLUTE, JOINT_SIX_DOF] as const)
      expect(gapAt(10, type), `joint ${type}`).toBeLessThan(0.002);
  });
});
