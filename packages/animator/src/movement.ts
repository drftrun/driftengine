/**
 * A movement as it is worked on: every joint's turn and the hips' place, a frame at a time, at sixty a second.
 *
 * Turns are in the body's own space and not in the joint above, which is how people are compared with each other and how a
 * foot is said to be flat on the floor. `ownTurns` makes the other, for playing it and for what is evened limb by limb.
 */
import type { PersonJoint, PersonRig } from './person.ts';
import { offsetOf } from './person.ts';
import type { Q, V } from './turns.ts';
import { back, between, joined, quat, tidy, turned, vec } from './turns.ts';

/** Frames a second, of every movement here. */
export const RATE = 60;

/** What a body does: every joint's turn and the hips' place, frame by frame. `placesOf` says where its joints are. */
export interface Movement {
  readonly rig: PersonRig;
  readonly frames: number;
  /** Four numbers a joint, a joint after a joint, a frame after a frame. */
  readonly turns: Float64Array;
  /** Where the hips are, three numbers a frame. */
  readonly hips: Float64Array;
}

/** Standing as it was built, for so many frames. */
export function still(rig: PersonRig, frames: number): Movement {
  const turns = new Float64Array(frames * rig.joints.length * 4);
  for (let i = 3; i < turns.length; i += 4) turns[i] = 1;
  const hips = new Float64Array(frames * 3);
  for (let f = 0; f < frames; f += 1) hips.set(vec(rig.at, rig.part.hips * 3), f * 3);
  return { rig, frames, turns, hips };
}

export const copied = (m: Movement): Movement => ({
  ...m,
  turns: m.turns.slice(),
  hips: m.hips.slice(),
});

export const turnAt = (m: Movement, f: number, j: number): Q =>
  quat(m.turns, (f * m.rig.joints.length + j) * 4);
export const setTurn = (m: Movement, f: number, j: number, q: Q): void =>
  m.turns.set(q, (f * m.rig.joints.length + j) * 4);
export const hipsAt = (m: Movement, f: number): V => vec(m.hips, f * 3);

/** Every joint's place, three numbers a joint, a frame after a frame. */
export function placesOf(
  m: Movement,
  out = new Float64Array(m.frames * m.rig.joints.length * 3),
): Float64Array {
  for (let f = 0; f < m.frames; f += 1) placeFrame(m, f, out, f * m.rig.joints.length * 3);
  return out;
}

const offsets = new WeakMap<PersonRig, Float64Array>();
function offsetsOf(rig: PersonRig): Float64Array {
  let known = offsets.get(rig);
  if (known === undefined) {
    known = Float64Array.from(rig.joints.flatMap((_, j) => offsetOf(rig, j)));
    offsets.set(rig, known);
  }
  return known;
}

/** One frame of the same, written at an offset. */
export function placeFrame(m: Movement, f: number, out: Float64Array, at: number): void {
  const { joints } = m.rig;
  const off = offsetsOf(m.rig);
  const n = joints.length;
  const t = m.turns;
  for (let j = 0; j < n; j += 1) {
    const { parent } = joints[j] as PersonJoint;
    const o = at + j * 3;
    if (parent < 0) {
      out[o] = m.hips[f * 3] as number;
      out[o + 1] = m.hips[f * 3 + 1] as number;
      out[o + 2] = m.hips[f * 3 + 2] as number;
      continue;
    }
    const i = (f * n + parent) * 4;
    const [x, y, z, w] = [t[i], t[i + 1], t[i + 2], t[i + 3]] as Q;
    const [vx, vy, vz] = [off[j * 3], off[j * 3 + 1], off[j * 3 + 2]] as V;
    const tx = 2 * (y * vz - z * vy);
    const ty = 2 * (z * vx - x * vz);
    const tz = 2 * (x * vy - y * vx);
    const p = at + parent * 3;
    out[o] = (out[p] as number) + vx + w * tx + y * tz - z * ty;
    out[o + 1] = (out[p + 1] as number) + vy + w * ty + z * tx - x * tz;
    out[o + 2] = (out[p + 2] as number) + vz + w * tz + x * ty - y * tx;
  }
}

export const placeOf = (places: Float64Array, m: Movement, f: number, j: number): V =>
  vec(places, (f * m.rig.joints.length + j) * 3);

/** Each joint's turn in the one it hangs from, kept on one side from frame to frame. */
export function ownTurns(m: Movement): Float64Array {
  const { joints } = m.rig;
  const n = joints.length;
  const out = new Float64Array(m.turns.length);
  for (let f = 0; f < m.frames; f += 1)
    for (let j = 0; j < n; j += 1) {
      const { parent } = joints[j] as PersonJoint;
      let q = parent < 0 ? turnAt(m, f, j) : joined(back(turnAt(m, f, parent)), turnAt(m, f, j));
      if (f > 0) {
        const o = ((f - 1) * n + j) * 4;
        const d =
          q[0] * (out[o] as number) +
          q[1] * (out[o + 1] as number) +
          q[2] * (out[o + 2] as number) +
          q[3] * (out[o + 3] as number);
        if (d < 0) q = [-q[0], -q[1], -q[2], -q[3]];
      }
      out.set(q, (f * n + j) * 4);
    }
  return out;
}

/** The other way about: a movement from each joint's turn in the one it hangs from. */
export function fromOwn(rig: PersonRig, own: ArrayLike<number>, hips: Float64Array): Movement {
  const n = rig.joints.length;
  const frames = hips.length / 3;
  const m: Movement = { rig, frames, turns: new Float64Array(frames * n * 4), hips };
  for (let f = 0; f < frames; f += 1)
    for (let j = 0; j < n; j += 1) {
      const { parent } = rig.joints[j] as PersonJoint;
      const q = tidy(quat(own, (f * n + j) * 4));
      setTurn(m, f, j, parent < 0 ? q : joined(turnAt(m, f, parent), q));
    }
  return m;
}

/**
 * A joint's turn made part of the way to another's, frame by frame, as much as `share` says. With `on`, as it is turned in that
 * joint, which `out` has to have already.
 *
 * **Told in the body's space alone each joint takes its own short way**, and where two movements face nearly opposite ways the
 * hips take one and the chest the other: a body that is wrung right round. So a trunk goes over on its hips. What is left
 * without `on` is what has to end as it was told in the world: a hand that lands, a head that looks.
 */
export function blendJoint(
  out: Movement,
  j: number,
  from: Movement,
  to: Movement,
  share: ArrayLike<number> | number,
  on = -1,
): void {
  for (let f = 0; f < out.frames; f += 1) {
    const w = typeof share === 'number' ? share : (share[f] as number);
    if (on < 0) setTurn(out, f, j, between(turnAt(from, f, j), turnAt(to, f, j), w));
    else setTurn(out, f, j, overOn(turnAt(out, f, on), [from, f], [to, f], on, j, w));
  }
}

/** A movement at one of its frames. */
type Moment = readonly [m: Movement, f: number];
/** A joint's turn part of the way from one moment to another, as it is turned in `on`, which is turned by `held` now. */
function overOn(held: Q, [a, f]: Moment, [b, g]: Moment, on: number, j: number, w: number): Q {
  const its = (m: Movement, at: number): Q => joined(back(turnAt(m, at, on)), turnAt(m, at, j));
  return joined(held, between(its(a, f), its(b, g), w));
}

/**
 * Part of the way from one whole body to another, into a frame of `out`: the hips in the world, and every other joint as it is
 * turned in them.
 *
 * In the hips and not in the joint above, which would keep a body together as well: a sole that is flat in both is flat all the
 * way there, where a chain of joints each going its own way tips it. What would make it wrong is two bodies wrung within
 * themselves by more than half a turn, from hips to head, and nobody is.
 */
export function blendBody(out: Movement, f: number, from: Moment, to: Moment, w: number): void {
  const { rig } = out;
  const { hips } = rig.part;
  const held = between(turnAt(from[0], from[1], hips), turnAt(to[0], to[1], hips), w);
  const hands = fingersOf(rig);
  for (let j = 0; j < rig.joints.length; j += 1) {
    const hand = hands[j] as number;
    if (j === hips) setTurn(out, f, j, held);
    else if (hand < 0) setTurn(out, f, j, overOn(held, from, to, hips, j, w));
    else setTurn(out, f, j, overOn(turnAt(out, f, hand), from, to, hand, j, w));
  }
}

const known = new WeakMap<PersonRig, Int32Array>();
/**
 * The hand each joint is a finger of, or -1. A finger goes over on its hand and not in the body: from flat to a fist its end turns by up to
 * 300 degrees, and the short way for that is backwards through the back of the hand.
 */
export function fingersOf(rig: PersonRig): Int32Array {
  let found = known.get(rig);
  if (found === undefined) {
    found = new Int32Array(rig.joints.length).fill(-1);
    for (const hand of [rig.part['hand.L'], rig.part['hand.R']])
      for (const j of below(rig, hand)) found[j] = hand;
    known.set(rig, found);
  }
  return found;
}

/** Whatever hangs from a joint turned along with it: `by` is what it was turned by, in the body's space. */
export function carry(m: Movement, f: number, joints: readonly number[], by: Q): void {
  for (const j of joints) setTurn(m, f, j, joined(by, turnAt(m, f, j)));
}

/** The joints that hang from one, through any number of others, itself left out. */
export function below(rig: PersonRig, from: number): number[] {
  const out: number[] = [];
  const known = new Set([from]);
  rig.joints.forEach(({ parent }, j) => {
    if (!known.has(parent)) return;
    known.add(j);
    out.push(j);
  });
  return out;
}

export { turned };
