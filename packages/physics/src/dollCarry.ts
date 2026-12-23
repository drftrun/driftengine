/**
 * The bones of a ragdoll moved by an animation and not by the world: all of them, or all but a limb that hangs.
 *
 * A ragdoll is only ever limp or steered by itself, and somebody with a broken arm is neither: they stand and walk as they are animated and
 * the arm swings from them. So a bone may be **carried**, put where the pose has it each tick and as heavy as a wall while it is, which is
 * what a joint can hang something from. Let go, it has its own weight again and goes on at the speed it was carried at, which is why
 * somebody who is felled in a run falls the way they ran.
 */
import { BODY_DYNAMIC, BODY_KINEMATIC } from './bodies.ts';
import type { PhysicsWorld } from './world.ts';

/** What of a ragdoll is carried, and by whom. */
export interface Carried {
  /**
   * Move the bones to where a pose has them, in the tick that is about to be stepped, by sixteen floats a joint as `sync` takes. `loose` has
   * something other than 0 for each joint that is not carried, by the joint that turns, and whatever hangs from one is loose as well.
   */
  carry(
    world: PhysicsWorld,
    worldMatrices: Float32Array,
    dt: number,
    loose?: ArrayLike<number>,
  ): void;
  /** Give every bone its own weight again, going as fast as it was carried. */
  release(world: PhysicsWorld): void;
  /** Take every bone out of the way: it is held where it is and meets nothing, until it is carried or let go again. */
  away(world: PhysicsWorld): void;
}

/** What the ragdoll says of its bones: which there are, what each begins at, and where one is in a pose, as a place and a turn. */
export interface CarriedBones {
  readonly bodyOf: Int32Array;
  readonly parents: ArrayLike<number>;
  place(joint: number, worldMatrices: Float32Array, out: Float64Array): void;
}

const HELD = 1;
const AWAY = 2;

export function carriedBones(
  world: PhysicsWorld,
  { bodyOf, parents, place }: CarriedBones,
): Carried {
  const n = bodyOf.length;
  /* What each bone weighs, and the layer it is in, for when it is given back. On none, it is met by nothing and meets nothing. */
  const weights = new Float32Array(n * 7);
  const layers = new Uint32Array(n);
  const how = new Uint8Array(n);
  const free = new Uint8Array(n);
  for (let j = 0; j < n; j += 1) {
    const body = bodyOf[j] ?? -1;
    if (body < 0) continue;
    const b = world.bodies;
    weights[j * 7] = b.invMass[body] ?? 0;
    for (let k = 0; k < 6; k += 1) weights[j * 7 + 1 + k] = b.invInertia[body * 6 + k] ?? 0;
    layers[j] = b.layer[body] ?? 1;
  }
  const hold = (w: PhysicsWorld, j: number, as: number): void => {
    const body = bodyOf[j] ?? -1;
    const b = w.bodies;
    how[j] = as;
    b.type[body] = as === 0 ? BODY_DYNAMIC : BODY_KINEMATIC;
    b.invMass[body] = as === 0 ? (weights[j * 7] ?? 0) : 0;
    for (let k = 0; k < 6; k += 1)
      b.invInertia[body * 6 + k] = as === 0 ? (weights[j * 7 + 1 + k] ?? 0) : 0;
    b.layer[body] = as === AWAY ? 0 : (layers[j] ?? 1);
    if (as === AWAY) still(w, body);
  };
  return {
    carry(w, worldMatrices, dt, loose): void {
      const b = w.bodies;
      if (loose !== undefined)
        for (let j = 0; j < n; j += 1) {
          free[j] = 0;
          for (let up = j; up >= 0 && free[j] === 0; up = parents[up] ?? -1)
            if ((loose[up] ?? 0) !== 0) free[j] = 1;
        }
      for (let j = 0; j < n; j += 1) {
        const body = bodyOf[j] ?? -1;
        if (body < 0) continue;
        const was = how[j] ?? 0;
        const isFree = loose !== undefined && free[parents[j] ?? 0] === 1;
        if (isFree && was !== AWAY) {
          if (was !== 0) hold(w, j, 0);
          w.wakeIsland(body);
          continue;
        }
        place(j, worldMatrices, TO);
        const [x, y, z, qx, qy, qz, qw] = TO as unknown as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ];
        /* One that was out of the way comes back where it is, and not flying there. */
        if (was === AWAY || !(dt > 0)) still(w, body);
        else {
          b.velX[body] = (x - (b.posX[body] ?? 0)) / dt;
          b.velY[body] = (y - (b.posY[body] ?? 0)) / dt;
          b.velZ[body] = (z - (b.posZ[body] ?? 0)) / dt;
          turning(b, body, qx, qy, qz, qw, dt);
        }
        if (isFree || was !== HELD) hold(w, j, isFree ? 0 : HELD);
        b.posX[body] = x;
        b.posY[body] = y;
        b.posZ[body] = z;
        b.rotX[body] = qx;
        b.rotY[body] = qy;
        b.rotZ[body] = qz;
        b.rotW[body] = qw;
      }
    },
    release(w): void {
      for (let j = 0; j < n; j += 1) {
        const body = bodyOf[j] ?? -1;
        if (body < 0) continue;
        if (how[j] !== 0) hold(w, j, 0);
        w.wakeIsland(body);
      }
    },
    away(w): void {
      for (let j = 0; j < n; j += 1) if ((bodyOf[j] ?? -1) >= 0) hold(w, j, AWAY);
    },
  };
}

function still(w: PhysicsWorld, body: number): void {
  const b = w.bodies;
  b.velX[body] = 0;
  b.velY[body] = 0;
  b.velZ[body] = 0;
  b.angX[body] = 0;
  b.angY[body] = 0;
  b.angZ[body] = 0;
}

/** How fast a body turns to be at a turn in one tick: twice the tangent of half of it, which is what the step's own turning undoes. */
function turning(
  b: PhysicsWorld['bodies'],
  body: number,
  x: number,
  y: number,
  z: number,
  w: number,
  dt: number,
): void {
  const [ax, ay, az, aw] = [
    b.rotX[body] ?? 0,
    b.rotY[body] ?? 0,
    b.rotZ[body] ?? 0,
    b.rotW[body] ?? 1,
  ];
  /* to · conj(from) */
  const ex = -w * ax + x * aw - y * az + z * ay;
  const ey = -w * ay + x * az + y * aw - z * ax;
  const ez = -w * az - x * ay + y * ax + z * aw;
  const ew = w * aw + x * ax + y * ay + z * az;
  /* The short way round, and never the half turn whose tangent there is not. */
  const k = (2 / dt / Math.max(0.05, Math.abs(ew))) * (ew < 0 ? -1 : 1);
  b.angX[body] = ex * k;
  b.angY[body] = ey * k;
  b.angZ[body] = ez * k;
}
const TO = new Float64Array(7);
