/**
 * The joints of a ragdoll that give: one that is broken and hangs, and one that is off, with whatever hung from it a body of its own.
 *
 * **None ever does unless it is told what it bears**, or told to outright. What that is is data, a joint after a joint, and what comes of it
 * is told to the game with the joint, how hard and where, because the sound, the rules and what is seen of it are the game's.
 *
 * All of it is two bits a joint, `save` and `load`, so that a replay and another computer have the same body in the same pieces.
 */
import { BODY_DYNAMIC } from './bodies.ts';
import { JOINT_SPHERICAL } from './joints.ts';
import type { JointType } from './joints.ts';
import type { Ragdoll } from './ragdoll.ts';
import type { PhysicsWorld } from './world.ts';

/** `whole` holds to its limits, `broken` hangs by its socket and goes anywhere, and `severed` holds nothing. */
export type DollJointState = 'whole' | 'broken' | 'severed';
const STATES: readonly DollJointState[] = ['whole', 'broken', 'severed'];

/** How hard a joint is pulled apart and turned, in what it takes to stop a kilogram going a metre a second: newton seconds, in one tick. */
export interface Force {
  /** Along the bone or across it, in newton seconds. */
  readonly pull?: number;
  /** Bent or twisted against its end, in newton metre seconds. */
  readonly turn?: number;
}
/** What one joint bears, by the joint that turns as limits are: more than this in one tick, and it gives. */
export interface JointStrength {
  readonly joint: number;
  readonly breaks?: Force;
  readonly severs?: Force;
  /**
   * A joint that is worn down: whatever is over this in a tick is added up, and it gives when that has come to what it bears. Without it only
   * one blow that is hard enough does it, and what it carries as it hangs is never counted.
   *
   * Measured on a person of ordinary build with their own limits: lying still a joint bears up to 3.5 newton seconds a tick, and 16 as they
   * fall from standing. What wears a joint down begins over the first of those.
   */
  readonly wears?: Force;
}
/** A joint that gave, in the tick it did. */
export interface JointGave {
  readonly joint: number;
  readonly state: DollJointState;
  readonly pull: number;
  readonly turn: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * The state of every joint of one ragdoll. `step` it after the world, `set` a joint outright, give `holds` to `Ragdoll.drive` so that what gave
 * is not driven any more, and `save` and `load` it with everything else a replay keeps.
 */
export class DollStates {
  /** How much of its strength each joint has left for a pose it is driven toward, for `Ragdoll.drive`: 1, or 0 once it gave. By the joint that turns. */
  readonly holds: Float32Array;
  private readonly states: Uint8Array;
  /** What each physics joint was before it gave. */
  private readonly types: Uint8Array;
  private readonly worn: Float32Array;

  constructor(
    private readonly doll: Ragdoll,
    private readonly strengths: readonly JointStrength[] = [],
  ) {
    const n = doll.jointAt.length;
    for (const { joint } of strengths)
      if (!(joint >= 0 && joint < n))
        throw new Error(`DollStates: joint ${joint} bears something, and the doll has ${n}`);
    this.holds = new Float32Array(n).fill(1);
    this.states = new Uint8Array(n);
    this.types = new Uint8Array(n);
    this.worn = new Float32Array(strengths.length * 2);
  }

  stateOf(joint: number): DollJointState {
    return STATES[this.states[joint] ?? 0] as DollJointState;
  }

  /** Whether any of them is anything but whole. */
  get given(): boolean {
    return this.states.some((state) => state !== 0);
  }

  /** Break a joint, take it off, or make it whole again, by the joint that turns: an elbow, and with it the forearm and what hangs from that. */
  set(world: PhysicsWorld, joint: number, state: DollJointState): void {
    const is = STATES.indexOf(state);
    const was = this.states[joint];
    if (was === undefined || was === is) return;
    const { doll } = this;
    const { joints } = world;
    for (let bone = 0; bone < doll.jointAt.length; bone += 1) {
      const k = doll.jointAt[bone] ?? -1;
      if (k < 0 || doll.parents[bone] !== joint) continue;
      if (was === 0) this.types[bone] = joints.type[k] ?? 0;
      joints.type[k] = is === 0 ? (this.types[bone] as JointType) : JOINT_SPHERICAL;
      joints.broken[k] = is === 2 ? 1 : 0;
      /* Two bones that share an end are in each other while they do, and meet like any two bodies once they do not. */
      const [a, b] = [joints.bodyA[k] ?? 0, joints.bodyB[k] ?? 0];
      if (is === 2) world.allowPair(a, b);
      else world.ignorePair(a, b);
    }
    this.states[joint] = is;
    this.holds[joint] = is === 0 ? 1 : 0;
    doll.severed[joint] = is === 2 ? 1 : 0;
  }

  /**
   * Look at what every joint bore in the tick that was just stepped, and let give what bore too much. `gave` hears of each.
   *
   * What is broken is slowed here too: it goes anywhere and has no limit left to settle against, and swung for as long as a pendulum does.
   */
  step(world: PhysicsWorld, gave?: (one: JointGave) => void): void {
    const { doll, strengths, worn } = this;
    for (let bone = 0; bone < doll.jointAt.length; bone += 1) {
      const body = doll.bodyOf[bone] ?? -1;
      if (body < 0) continue;
      /* The nearest joint above it that is not whole: what is off is slowed by nothing. */
      let up = bone;
      while (up >= 0 && this.states[doll.parents[up] ?? 0] === 0) up = doll.parents[up] ?? -1;
      const k = up < 0 ? -1 : (doll.jointAt[up] ?? -1);
      if (k >= 0 && this.states[doll.parents[up] ?? 0] === 1)
        slowed(world, body, world.joints.bodyA[k] ?? 0);
    }
    for (let i = 0; i < strengths.length; i += 1) {
      const { joint, breaks, severs, wears } = strengths[i] as JointStrength;
      const is = this.states[joint] ?? 0;
      if (is === 2) continue;
      let pull = 0;
      let turn = 0;
      let at = -1;
      for (let bone = 0; bone < doll.jointAt.length; bone += 1) {
        const k = doll.jointAt[bone] ?? -1;
        if (k < 0 || doll.parents[bone] !== joint) continue;
        /* Between two bones an animation carries nothing is solved, and what is left there is of the last time it was. */
        if (!isSolved(world, k)) continue;
        const p = world.joints.impulse;
        const o = k * 6;
        pull = Math.max(pull, size(p, o));
        turn = Math.max(turn, size(p, o + 3));
        if (at < 0) at = k;
      }
      if (at < 0) continue;
      if (wears !== undefined) {
        worn[i * 2] = (worn[i * 2] ?? 0) + Math.max(0, pull - (wears.pull ?? Infinity));
        worn[i * 2 + 1] = (worn[i * 2 + 1] ?? 0) + Math.max(0, turn - (wears.turn ?? Infinity));
        pull = Math.max(pull, worn[i * 2] ?? 0);
        turn = Math.max(turn, worn[i * 2 + 1] ?? 0);
      }
      const state = over(severs, pull, turn)
        ? 'severed'
        : is === 0 && over(breaks, pull, turn)
          ? 'broken'
          : null;
      if (state === null) continue;
      const { joints, bodies } = world;
      const b = joints.bodyA[at] ?? 0;
      placed(bodies, b, joints.localA, at * 3);
      const [x, y, z] = AT;
      this.set(world, joint, state);
      gave?.({ joint, state, pull, turn, x, y, z });
    }
  }

  /** Every joint's state in two bits each: a person's in six bytes. */
  save(): Uint8Array {
    const out = new Uint8Array(Math.ceil(this.states.length / 4));
    this.states.forEach(
      (state, j) => (out[j >> 2] = (out[j >> 2] ?? 0) | (state << ((j & 3) * 2))),
    );
    return out;
  }

  /** And every joint put in the state that was saved. Throws where it is of a body with another number of joints. */
  load(world: PhysicsWorld, saved: Uint8Array): void {
    if (saved.length !== Math.ceil(this.states.length / 4))
      throw new Error(
        `DollStates: ${saved.length} bytes are not the state of ${this.states.length} joints`,
      );
    for (let j = 0; j < this.states.length; j += 1)
      this.set(world, j, STATES[((saved[j >> 2] ?? 0) >> ((j & 3) * 2)) & 3] ?? 'whole');
  }
}

/** How much of its going against what it hangs from a broken limb loses in a tick: it swings half as far after half a second. */
const SLOWED = 0.045;
function slowed({ bodies: b }: PhysicsWorld, body: number, from: number): void {
  if (b.type[body] !== BODY_DYNAMIC) return;
  const x = (b.posX[body] ?? 0) - (b.posX[from] ?? 0);
  const y = (b.posY[body] ?? 0) - (b.posY[from] ?? 0);
  const z = (b.posZ[body] ?? 0) - (b.posZ[from] ?? 0);
  const [wx, wy, wz] = [b.angX[from] ?? 0, b.angY[from] ?? 0, b.angZ[from] ?? 0];
  /* Against where it would go if it were one with that, turned with it and all. */
  b.velX[body] = toward(b.velX[body], (b.velX[from] ?? 0) + wy * z - wz * y);
  b.velY[body] = toward(b.velY[body], (b.velY[from] ?? 0) + wz * x - wx * z);
  b.velZ[body] = toward(b.velZ[body], (b.velZ[from] ?? 0) + wx * y - wy * x);
  b.angX[body] = toward(b.angX[body], wx);
  b.angY[body] = toward(b.angY[body], wy);
  b.angZ[body] = toward(b.angZ[body], wz);
}
const toward = (is = 0, to: number): number => is + (to - is) * SLOWED;
const isSolved = ({ joints, bodies }: PhysicsWorld, k: number): boolean =>
  bodies.type[joints.bodyA[k] ?? 0] === BODY_DYNAMIC ||
  bodies.type[joints.bodyB[k] ?? 0] === BODY_DYNAMIC;

const over = (force: Force | undefined, pull: number, turn: number): boolean =>
  force !== undefined && (pull > (force.pull ?? Infinity) || turn > (force.turn ?? Infinity));
const size = (p: Float32Array, o: number): number => {
  const [x, y, z] = [p[o] ?? 0, p[o + 1] ?? 0, p[o + 2] ?? 0];
  return Math.sqrt(x * x + y * y + z * z);
};

/** A point of a body in the world, into `AT`. */
function placed(b: PhysicsWorld['bodies'], body: number, local: Float32Array, at: number): void {
  const [x, y, z] = [local[at] ?? 0, local[at + 1] ?? 0, local[at + 2] ?? 0];
  const [qx, qy, qz, qw] = [
    b.rotX[body] ?? 0,
    b.rotY[body] ?? 0,
    b.rotZ[body] ?? 0,
    b.rotW[body] ?? 1,
  ];
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  AT[0] = (b.posX[body] ?? 0) + x + qw * tx + (qy * tz - qz * ty);
  AT[1] = (b.posY[body] ?? 0) + y + qw * ty + (qz * tx - qx * tz);
  AT[2] = (b.posZ[body] ?? 0) + z + qw * tz + (qx * ty - qy * tx);
}
const AT: [number, number, number] = [0, 0, 0];
