/**
 * A thing held to another thing, or to where it is in the world, by a joint: a door on its hinge, a lamp on its cord, a
 * plank of a bridge on the next, a drawer on its runner. Each is made once its thing has a loose body, and says a message
 * when it breaks, which rules wait for.
 *
 * Made between steps rather than with the body, because what it is held to may come into the scene after it. A thing whose
 * body is made again, because it grew or changed its kind, has its joint made again with it; one broken by a pull stays
 * broken, as a rope does.
 */
import {
  JOINT_DISTANCE,
  JOINT_FIXED,
  JOINT_PRISMATIC,
  JOINT_REVOLUTE,
  JOINT_SPHERICAL,
} from '@driftengine/physics';
import type { JointDesc, JointType, PhysicsWorld } from '@driftengine/physics';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

const KINDS: Readonly<Record<string, JointType>> = {
  hinge: JOINT_REVOLUTE,
  ball: JOINT_SPHERICAL,
  rope: JOINT_DISTANCE,
  weld: JOINT_FIXED,
  slider: JOINT_PRISMATIC,
};

const AXES: Readonly<Record<string, readonly [number, number, number]>> = {
  x: [1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1],
};

/** What a thing's joint is, once made: its index in the world, and whether its breaking has been said. */
interface Made {
  readonly index: number;
  said: boolean;
}

/** Make the joints that can be made now, and say those that broke. Before the world steps. */
export function stepJoints(play: Play): void {
  const { world } = play.solids;
  for (const thing of play.having('joint')) {
    const made = thing.memory.get('joint') as Made | undefined;
    if (made !== undefined) {
      if (!made.said && world.joints.broken[made.index] === 1) {
        made.said = true;
        const message = thing.text('joint', 'says');
        if (message !== '') play.rules.emit({ type: 'message', message, who: thing });
      }
      continue;
    }
    if (thing.body < 0 || !play.solids.isLoose(thing) || !thing.shown) continue;
    const index = join(play, world, thing);
    if (index >= 0) thing.memory.set('joint', { index, said: false });
  }
}

/** Where a thing's joint is in the world's joints, or -1 while it has not been made. */
export function madeJoint(thing: Thing): number {
  return (thing.memory.get('joint') as Made | undefined)?.index ?? -1;
}

/** Forget a thing's joint, so that it is made again when its body is: the world broke the one it had with the body. */
export function unjoin(thing: Thing): void {
  thing.memory.delete('joint');
}

function join(play: Play, world: PhysicsWorld, thing: Thing): number {
  const type = KINDS[thing.text('joint', 'kind')] ?? JOINT_REVOLUTE;
  const named = thing.text('joint', 'to');
  const target = named === '' ? undefined : play.find(named, thing);
  const m = thing.node.worldMatrix;
  const [ax, ay, az] = (thing.components.get('joint')?.['at'] as unknown as
    [number, number, number] | undefined) ?? [0, 0, 0];
  /* Where the joint is in the world: the point of the thing it names, carried by the thing's own matrix. */
  const px =
    (m[0] as number) * ax + (m[4] as number) * ay + (m[8] as number) * az + (m[12] as number);
  const py =
    (m[1] as number) * ax + (m[5] as number) * ay + (m[9] as number) * az + (m[13] as number);
  const pz =
    (m[2] as number) * ax + (m[6] as number) * ay + (m[10] as number) * az + (m[14] as number);
  const length = thing.number('joint', 'length');
  /* A rope held to nothing hangs from a point straight over it, as long as it is. */
  const hung = type === JOINT_DISTANCE && (target === undefined || target.body < 0);
  const bodyA =
    target !== undefined && target.body >= 0 && target !== thing
      ? target.body
      : play.solids.anchor(px, hung ? py + Math.max(0.1, length || 1) : py, pz);
  const bodyB = thing.body;
  /*
   * A rope tied to another thing runs from that thing's middle to this one's point, as long as they are apart. Every other
   * joint is one point the two share. A rope once took the shared point too: it began at no length, and being held at its
   * length it threw the thing that far from where it lay, through the ground, wherever the push happened to go.
   */
  const [qx, qy, qz] =
    type === JOINT_DISTANCE && !hung && target !== undefined
      ? [target.x, target.y, target.z]
      : [px, hung ? py + Math.max(0.1, length || 1) : py, pz];
  const anchorA = local(world, bodyA, qx, qy, qz);
  const anchorB = local(world, bodyB, px, py, pz);
  const along = AXES[thing.text('joint', 'axis')] ?? AXES['y'];
  const [wx, wy, wz] = along as readonly [number, number, number];
  /* The axis as the thing is turned, then in A's own frame, which is where the world keeps it. */
  const axis = turnedBack(
    world,
    bodyA,
    (m[0] as number) * wx + (m[4] as number) * wy + (m[8] as number) * wz,
    (m[1] as number) * wx + (m[5] as number) * wy + (m[9] as number) * wz,
    (m[2] as number) * wx + (m[6] as number) * wy + (m[10] as number) * wz,
  );
  const from = thing.number('joint', 'lowest');
  const to = thing.number('joint', 'highest');
  const limited = from !== 0 || to !== 0;
  /* A hinge's limits are the sines of half its angles; a slider's are metres. */
  const limit = (v: number): number =>
    type === JOINT_REVOLUTE ? Math.sin((v * Math.PI) / 360) : v;
  const breaks = thing.number('joint', 'breaks');
  const desc: JointDesc = {
    type,
    bodyA,
    bodyB,
    anchorAX: anchorA[0],
    anchorAY: anchorA[1],
    anchorAZ: anchorA[2],
    anchorBX: anchorB[0],
    anchorBY: anchorB[1],
    anchorBZ: anchorB[2],
    axisX: axis[0],
    axisY: axis[1],
    axisZ: axis[2],
    /* A rope is slack up to its length and holds there: a range, not a rod of one length. */
    ...(type === JOINT_DISTANCE
      ? { lower: 0, upper: length > 0 ? length : distance(world, bodyA, anchorA, bodyB, anchorB) }
      : {}),
    ...(limited && (type === JOINT_REVOLUTE || type === JOINT_PRISMATIC)
      ? { lower: limit(Math.min(from, to)), upper: limit(Math.max(from, to)) }
      : {}),
    ...(type === JOINT_REVOLUTE && thing.number('joint', 'motor') !== 0
      ? {
          motorSpeed: (thing.number('joint', 'motor') * Math.PI) / 180,
          motorMaxForce: thing.number('joint', 'strength'),
        }
      : {}),
    breakImpulse: breaks > 0 ? breaks : Infinity,
  };
  return world.addJoint(desc);
}

/** A point of the world in a body's own frame. */
function local(world: PhysicsWorld, body: number, x: number, y: number, z: number): number[] {
  const b = world.bodies;
  return turnedBack(
    world,
    body,
    x - (b.posX[body] as number),
    y - (b.posY[body] as number),
    z - (b.posZ[body] as number),
  );
}

/** A direction of the world turned back by a body's turn: the conjugate of its quaternion. */
function turnedBack(world: PhysicsWorld, body: number, x: number, y: number, z: number): number[] {
  const b = world.bodies;
  const qx = -(b.rotX[body] as number);
  const qy = -(b.rotY[body] as number);
  const qz = -(b.rotZ[body] as number);
  const qw = b.rotW[body] as number;
  /* v' = v + 2w(q × v) + 2 q × (q × v) */
  const cx = qy * z - qz * y;
  const cy = qz * x - qx * z;
  const cz = qx * y - qy * x;
  return [
    x + 2 * (qw * cx + (qy * cz - qz * cy)),
    y + 2 * (qw * cy + (qz * cx - qx * cz)),
    z + 2 * (qw * cz + (qx * cy - qy * cx)),
  ];
}

/** How far apart two anchors are in the world now, for a rope that keeps the length it starts at. */
function distance(
  world: PhysicsWorld,
  bodyA: number,
  anchorA: readonly number[],
  bodyB: number,
  anchorB: readonly number[],
): number {
  const at = (body: number, anchor: readonly number[]): number[] => {
    const b = world.bodies;
    const qx = b.rotX[body] as number;
    const qy = b.rotY[body] as number;
    const qz = b.rotZ[body] as number;
    const qw = b.rotW[body] as number;
    const [x, y, z] = anchor as [number, number, number];
    const cx = qy * z - qz * y;
    const cy = qz * x - qx * z;
    const cz = qx * y - qy * x;
    return [
      (b.posX[body] as number) + x + 2 * (qw * cx + (qy * cz - qz * cy)),
      (b.posY[body] as number) + y + 2 * (qw * cy + (qz * cx - qx * cz)),
      (b.posZ[body] as number) + z + 2 * (qw * cz + (qx * cy - qy * cx)),
    ];
  };
  const a = at(bodyA, anchorA);
  const b = at(bodyB, anchorB);
  return Math.hypot(
    (a[0] as number) - (b[0] as number),
    (a[1] as number) - (b[1] as number),
    (a[2] as number) - (b[2] as number),
  );
}
