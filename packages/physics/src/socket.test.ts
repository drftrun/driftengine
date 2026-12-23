import { describe, expect, it } from 'vitest';

import { BODY_DYNAMIC, BODY_STATIC } from './bodies.ts';
import { JOINT_SOCKET } from './joints.ts';
import { boxShape } from './shape.ts';
import type { SocketRoom } from './socket.ts';
import { PhysicsWorld } from './world.ts';

const RAD = Math.PI / 180;
type Four = readonly [number, number, number, number];
type Three = readonly [number, number, number];
const turn = ([x, y, z]: Three, degrees: number): Four => {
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
const half = (degrees: number): number => Math.sin((degrees * RAD) / 2);
const NONE: Four = [0, 0, 0, 1];

/** Up 80, down 20, 50 to one side and 10 to the other, and twisted from -15 to 40. The bone is x and up is y. */
const ROOM = {
  swing: [half(80), half(20), half(50), half(10)] as const,
  twist: [half(-15), half(40)] as const,
};

type SocketRoomGiven = Omit<SocketRoom, 'frameA' | 'frameB'>;
/**
 * A box in a socket pushed about one of the socket's own lines for three seconds: how it is then turned from the middle of its room, in
 * the socket's own axes. `parent` is how the body it is told in is turned, and the frames how the socket lies in each.
 */
function ended(
  line: Three,
  parent: Four = NONE,
  frame: Four = NONE,
  inB: Four = frame,
  room: SocketRoomGiven = ROOM,
  begins = 0,
): Four {
  const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
  const as = (q: Four) => ({ qx: q[0], qy: q[1], qz: q[2], qw: q[3] });
  const shape = boxShape(0.1, 0.1, 0.1);
  const a = world.addBody({ type: BODY_STATIC, shape, ...as(parent) });
  const held = times(parent, frame);
  const b = world.addBody({
    type: BODY_DYNAMIC,
    shape,
    density: 100,
    ...as(times(held, back(inB))),
  });
  world.ignorePair(a, b);
  const { bodies } = world;
  const at = { anchorAX: 0, anchorAY: 0, anchorAZ: 0, anchorBX: 0, anchorBY: 0, anchorBZ: 0 };
  const socket = { frameA: frame, frameB: inB, ...room };
  world.addJoint({ type: JOINT_SOCKET, bodyA: a, bodyB: b, socket, ...at });
  /* Begun swung up so far, and held there by nothing. */
  if (begins !== 0)
    [bodies.rotX[b], bodies.rotY[b], bodies.rotZ[b], bodies.rotW[b]] = turn([0, 0, 1], begins);
  const [x, y, z] = times(times(held, [...line, 0]), back(held));
  for (let i = 0; i < 180; i++) {
    bodies.angX[b] = (bodies.angX[b] ?? 0) + x * 0.15;
    bodies.angY[b] = (bodies.angY[b] ?? 0) + y * 0.15;
    bodies.angZ[b] = (bodies.angZ[b] ?? 0) + z * 0.15;
    world.step(1 / 60);
  }
  const { rotX, rotY, rotZ, rotW } = bodies;
  const now: Four = [rotX[b] ?? 0, rotY[b] ?? 0, rotZ[b] ?? 0, rotW[b] ?? 1];
  return times(times(back(held), now), inB);
}
/** And how far that is, in degrees. */
const pushed = (...how: Parameters<typeof ended>): number =>
  (2 * Math.acos(Math.min(1, Math.abs(ended(...how)[3])))) / RAD;

/** x carried to y is a turn about z; x carried to z is one about minus y. */
const WAYS: readonly (readonly [string, Three, number])[] = [
  ['up', [0, 0, 1], 80],
  ['down', [0, 0, -1], 20],
  ['to the one side', [0, -1, 0], 50],
  ['to the other', [0, 1, 0], 10],
  ['twisted on', [1, 0, 0], 40],
  ['twisted back', [-1, 0, 0], 15],
];

describe('a socket', () => {
  it('GOES AS FAR EACH WAY AS IT IS TOLD, and no two of them alike', () => {
    for (const [name, line, far] of WAYS) {
      expect(pushed(line), name).toBeGreaterThan(far - 1);
      expect(pushed(line), name).toBeLessThan(far + 3);
    }
  });

  it('HOWEVER THE BODY IT IS IN IS TURNED, and however the socket lies in either of the two', () => {
    const parent = times(turn([0, 1, 0], 130), turn([0.6, 0, 0.8], 75));
    const [frame, inB] = [turn([0.36, 0.48, 0.8], 100), turn([0.8, -0.6, 0], 65)];
    for (const [name, line, far] of WAYS) {
      const got = pushed(line, parent, frame, inB);
      expect(got, name).toBeGreaterThan(far - 1);
      expect(got, name).toBeLessThan(far + 3);
    }
  });

  it('and between two of its ways it stops at an ellipse', () => {
    for (const [y, z] of [
      [-0.7, 0.7],
      [-0.9, 0.3],
      [0.7, 0.7],
      [-0.7, -0.7],
    ] as const) {
      const [qx, qy, qz, qw] = ended([0, y, z]);
      /* Its swing by itself: up is about z and the one side about minus y. It glides along the edge, so which quarter it is in is looked at. */
      const c = Math.hypot(qx, qw);
      const up = (qy * qx + qz * qw) / c;
      const aside = (qz * qx - qy * qw) / c;
      const reach = Math.hypot(up / half(up > 0 ? 80 : 20), aside / half(aside > 0 ? 50 : 10));
      expect(reach, `${y} ${z}`).toBeGreaterThan(0.98);
      expect(reach, `${y} ${z}`).toBeLessThan(1.04);
    }
  });

  it('TWISTS AS FAR AS IT DOES WHERE IT POINTS, by a grid it is given', () => {
    /* 20 either way in the middle and 70 where it is right up; at 60 up, half way there in sines, 2 asin of half way between is 43.88. */
    const row = (x: number): number[] => [half(x), half(x), half(x)];
    const twists = {
      side: 3,
      from: [...row(-20), ...row(-20), ...row(-70)],
      to: [...row(20), ...row(20), ...row(70)],
    };
    const room = { ...ROOM, twists };
    const twisted = (q: Four): number => (2 * Math.atan2(q[0], q[3])) / RAD;
    expect(twisted(ended([1, 0, 0], NONE, NONE, NONE, room))).toBeCloseTo(20, 0);
    expect(twisted(ended([-1, 0, 0], NONE, NONE, NONE, room))).toBeCloseTo(-20, 0);
    /* Pushed about its bone, which is up at 60: it stays there and is turned over as far as it goes there. */
    const up = ended([Math.cos(60 * RAD), Math.sin(60 * RAD), 0], NONE, NONE, NONE, room, 60);
    expect(twisted(up)).toBeGreaterThan(41);
    expect(twisted(up)).toBeLessThan(47);
  });

  it('leaves what is inside its room alone', () => {
    /* Half a radian of its 80 degrees, with a socket and with none. */
    const [jointed, free] = [true, false].map((is) => {
      const world = new PhysicsWorld({ gravityY: 0, allowSleep: false });
      const shape = boxShape(0.1, 0.1, 0.1);
      const a = world.addBody({ type: BODY_STATIC, shape });
      const b = world.addBody({ type: BODY_DYNAMIC, shape, density: 100 });
      world.ignorePair(a, b);
      const at = { anchorAX: 0, anchorAY: 0, anchorAZ: 0, anchorBX: 0, anchorBY: 0, anchorBZ: 0 };
      const socket = { frameA: NONE, frameB: NONE, ...ROOM };
      if (is) world.addJoint({ type: JOINT_SOCKET, bodyA: a, bodyB: b, socket, ...at });
      world.bodies.angZ[b] = 1;
      for (let i = 0; i < 30; i++) world.step(1 / 60);
      return world.bodies.angZ[b];
    });
    expect(jointed).toBeCloseTo(free as number, 6);
  });

  it('refuses to be made without its room, or with an end that is no sine', () => {
    const world = new PhysicsWorld();
    const shape = boxShape(0.1, 0.1, 0.1);
    const [a, b] = [0, 1].map(() => world.addBody({ type: BODY_DYNAMIC, shape })) as [
      number,
      number,
    ];
    expect(() => world.addJoint({ type: JOINT_SOCKET, bodyA: a, bodyB: b })).toThrow(/socket/);
    const socket = {
      frameA: NONE,
      frameB: NONE,
      swing: [2, 0, 0, 0] as const,
      twist: [0, 0] as const,
    };
    expect(() => world.addJoint({ type: JOINT_SOCKET, bodyA: a, bodyB: b, socket })).toThrow(
      /sine/,
    );
  });
});
