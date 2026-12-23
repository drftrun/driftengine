/**
 * A ball in a socket that goes farther one way than another: what a shoulder, a hip or a neck is, where a cone is the same all round.
 *
 * Told in axes of its own, the bone as x and the first way it swings as y, so that whatever says how far a skeleton's joints go says it to
 * a ragdoll in the same numbers and the two cannot come apart. A swing is held inside an ellipse of sines of half its angle, a
 * different quarter of one each way, and a twist between two of them; `@driftengine/animation` keeps a pose to the same region.
 *
 * **No angle is asked for**, as nowhere in this package. What is past the edge is pushed back across it by the shortest way, to first
 * order: a swing far outside a narrow room is not told exactly where its nearest edge is, and has it as it comes nearer.
 */
import type { BodySet } from './bodies.ts';
import { angularAxisMass, applyAngular, relativeRotation } from './joints.ts';
import type { JointSet } from './joints.ts';

/** How far a socket goes. Every end is the sine of half its angle: 1 is right round. */
export interface SocketRoom {
  /** The axes it is told in, as four numbers, in body A's frame and in body B's: in one line with each other in the middle of its room. */
  readonly frameA: ArrayLike<number>;
  readonly frameB: ArrayLike<number>;
  /** How far the bone swings: toward y, away from it, toward z, and away from that. */
  readonly swing: readonly [number, number, number, number];
  /** And twists about itself, the first not more than the second. */
  readonly twist: readonly [number, number];
  /**
   * How far it twists where that depends on which way the bone points: `side` by `side` of each, a row a step from away from y to toward it
   * and a column a step from away from z to toward it, both from -1 to 1. Then this is asked and `twist` is not.
   */
  readonly twists?: {
    readonly side: number;
    readonly from: ArrayLike<number>;
    readonly to: ArrayLike<number>;
  };
}

/** Two frames of four numbers, four ends of a swing and two of a twist. */
export const SOCKET_STRIDE = 14;
/** A way with no room in it is this much, so that what is measured in it is a number. */
const HAIR = 1e-4;

/** A socket's numbers put away with a joint's. Throws where there are none, or an end is no sine. */
export function putSocket(room: SocketRoom | undefined, out: Float32Array, at: number): void {
  if (room === undefined)
    throw new Error('a socket joint is told how far it goes: give it a `socket` with its room');
  const ends = [...room.swing, ...room.twist];
  if (
    ends.some((one, k) => !(one <= 1 && one >= (k < 4 ? 0 : -1))) ||
    room.twist[0] > room.twist[1]
  )
    throw new Error(`a socket goes ${ends.join(', ')}: each is the sine of half an angle`);
  for (let k = 0; k < 4; k++) {
    out[at + k] = room.frameA[k] ?? 0;
    out[at + 4 + k] = room.frameB[k] ?? 0;
    out[at + 8 + k] = Math.max(HAIR, room.swing[k] ?? 0);
  }
  out[at + 12] = room.twist[0];
  out[at + 13] = room.twist[1];
}

/** The grids sockets have, one after another: how many a side, and then all of `from` and all of `to`. Answers them with one more, and where that is. */
export function withGrid(
  grids: Float32Array,
  { side, from, to }: NonNullable<SocketRoom['twists']>,
): readonly [grids: Float32Array, at: number] {
  const cells = side * side;
  if (!Number.isInteger(side) || side < 2 || from.length !== cells || to.length !== cells)
    throw new Error(`a socket's twists are ${side} a side, and as many of each as that squared`);
  const out = new Float32Array(grids.length + 1 + cells * 2);
  out.set(grids);
  out[grids.length] = side;
  out.set(from, grids.length + 1);
  out.set(to, grids.length + 1 + cells);
  return [out, grids.length];
}

/** What a grid says where a bone has swung so far toward y and toward z, between the four it is among: into `ENDS`. */
function twistsAt(grids: Float32Array, at: number, toY: number, toZ: number): void {
  const side = grids[at] ?? 2;
  const row = Math.min(side - 1, Math.max(0, ((toY + 1) / 2) * (side - 1)));
  const column = Math.min(side - 1, Math.max(0, ((toZ + 1) / 2) * (side - 1)));
  const r = Math.min(side - 2, Math.floor(row));
  const c = Math.min(side - 2, Math.floor(column));
  const v = row - r;
  const u = column - c;
  for (let k = 0; k < 2; k++) {
    const o = at + 1 + r * side + c + k * side * side;
    const low = (grids[o] ?? 0) * (1 - u) + (grids[o + 1] ?? 0) * u;
    const high = (grids[o + side] ?? 0) * (1 - u) + (grids[o + side + 1] ?? 0) * u;
    ENDS[k] = low * (1 - v) + high * v;
  }
}

/** The swing and the twist of one socket, a row each, and neither while it is inside its room. */
export function solveSocket(
  bodies: BodySet,
  joints: JointSet,
  j: number,
  a: number,
  b: number,
  biasRate: number,
  massScale: number,
  impulseScale: number,
): void {
  const s = joints.socket;
  const o = j * SOCKET_STRIDE;
  /* conj(FA) conj(qA) qB FB: how B is turned from the middle of the room, in the socket's own axes. */
  relativeRotation(bodies, a, b, REL, 0);
  product(
    Q,
    -(s[o] ?? 0),
    -(s[o + 1] ?? 0),
    -(s[o + 2] ?? 0),
    s[o + 3] ?? 1,
    REL[0],
    REL[1],
    REL[2],
    REL[3],
  );
  product(Q, Q[0], Q[1], Q[2], Q[3], s[o + 4] ?? 0, s[o + 5] ?? 0, s[o + 6] ?? 0, s[o + 7] ?? 1);
  const sign = Q[3] < 0 ? -1 : 1;
  const x = Q[0] * sign;
  const y = Q[1] * sign;
  const z = Q[2] * sign;
  const w = Q[3] * sign;
  /* A twist about the bone and then a swing of it. Swung right over there is no telling them apart. */
  const c = Math.sqrt(x * x + w * w);
  const ts = c > 1e-9 ? x / c : 0;
  const tc = c > 1e-9 ? w / c : 1;
  const sy = y * tc - z * ts;
  const sz = y * ts + z * tc;

  /* The axes of the socket as A holds them now, in the world. */
  product(
    FRAME,
    bodies.rotX[a] ?? 0,
    bodies.rotY[a] ?? 0,
    bodies.rotZ[a] ?? 0,
    bodies.rotW[a] ?? 1,
    s[o] ?? 0,
    s[o + 1] ?? 0,
    s[o + 2] ?? 0,
    s[o + 3] ?? 1,
  );
  const toY = (sz > 0 ? s[o + 8] : s[o + 9]) ?? 1;
  const toZ = (sy < 0 ? s[o + 10] : s[o + 11]) ?? 1;
  const reach = Math.sqrt((sz / toY) * (sz / toY) + (sy / toZ) * (sy / toZ));
  const at = j * 6 + 3;
  if (reach > 1) {
    const gy = sy / (toZ * toZ);
    const gz = sz / (toY * toY);
    const steep = Math.sqrt(gy * gy + gz * gz);
    direction(FRAME, 0, gy / steep, gz / steep);
    /* A turn moves a sine of half an angle by half its cosine, which is made good so that a joint far over is not pushed softly. */
    const over = (2 * ((reach - 1) * reach)) / steep / Math.max(c, 0.2);
    row(bodies, joints, a, b, at, over, 1, biasRate, massScale, impulseScale);
  } else {
    joints.impulse[at] = 0;
  }

  const grid = joints.gridAt[j] ?? -1;
  if (grid < 0) {
    ENDS[0] = s[o + 12] ?? -1;
    ENDS[1] = s[o + 13] ?? 1;
  } else twistsAt(joints.grids, grid, sz, -sy);
  const low = ENDS[0];
  const high = ENDS[1];
  if (ts > high || ts < low) {
    /* About the bone where the swing has taken it, which is what turns it and does not swing it. */
    product(FRAME, FRAME[0], FRAME[1], FRAME[2], FRAME[3], 0, sy, sz, c);
    direction(FRAME, 1, 0, 0);
    const over = (2 * (ts > high ? ts - high : ts - low)) / Math.max(tc, 0.2);
    row(bodies, joints, a, b, at + 1, over, ts > high ? 1 : -1, biasRate, massScale, impulseScale);
  } else {
    joints.impulse[at + 1] = 0;
  }
}

/** One row about `N`: what is `over` is taken back, and never more than taken back, since an edge pushes and does not pull. */
function row(
  bodies: BodySet,
  joints: JointSet,
  a: number,
  b: number,
  at: number,
  over: number,
  side: 1 | -1,
  biasRate: number,
  massScale: number,
  impulseScale: number,
): void {
  const mass = angularAxisMass(N[0], N[1], N[2]);
  const wx = (bodies.angX[b] ?? 0) - (bodies.angX[a] ?? 0);
  const wy = (bodies.angY[b] ?? 0) - (bodies.angY[a] ?? 0);
  const wz = (bodies.angZ[b] ?? 0) - (bodies.angZ[a] ?? 0);
  const cdot = wx * N[0] + wy * N[1] + wz * N[2];
  const old = joints.impulse[at] ?? 0;
  let next = old - mass * massScale * (cdot + biasRate * over) - impulseScale * old;
  if (next * side > 0) next = 0;
  const p = next - old;
  joints.impulse[at] = next;
  applyAngular(bodies, a, b, N[0] * p, N[1] * p, N[2] * p);
}

function product(
  out: Four,
  ax: number,
  ay: number,
  az: number,
  aw: number,
  bx: number,
  by: number,
  bz: number,
  bw: number,
): void {
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** A direction in a frame, in the world, into `N`. */
function direction(q: Four, x: number, y: number, z: number): void {
  const tx = 2 * (q[1] * z - q[2] * y);
  const ty = 2 * (q[2] * x - q[0] * z);
  const tz = 2 * (q[0] * y - q[1] * x);
  N[0] = x + q[3] * tx + (q[1] * tz - q[2] * ty);
  N[1] = y + q[3] * ty + (q[2] * tx - q[0] * tz);
  N[2] = z + q[3] * tz + (q[0] * ty - q[1] * tx);
}

type Four = Float64Array & [number, number, number, number];
const REL = new Float64Array(4) as Four;
const Q = new Float64Array(4) as Four;
const FRAME = new Float64Array(4) as Four;
const ENDS = new Float64Array(2) as Float64Array & [number, number];
const N = new Float64Array(3) as Float64Array & [number, number, number];
