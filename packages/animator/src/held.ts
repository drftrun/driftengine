/**
 * A movement kept to how far a body's joints go: an elbow or a knee swung round until its shoulder or its hip is somewhere it can be, a trunk
 * and a neck that turn no farther than one does, and what is left of it stopped. Hands and feet stay where they are, since that is what a
 * movement is for.
 *
 * How far that is comes from outside, as whoever plays the movement has it: this package depends on nothing, and two lists of what a body
 * does would be two bodies. `JointLimits` of `@driftengine/animation` is one, made for the rig as it stands with no joint turned.
 */
import { soften } from './evened.ts';
import type { Movement } from './movement.ts';
import { fromOwn, ownTurns, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import type { PersonJoint, PersonRig, Side } from './person.ts';
import { SIDES } from './person.ts';
import { handOf, reachArm, reachLeg } from './reach.ts';
import type { V } from './turns.ts';
import {
  RAD,
  STILL,
  about,
  across,
  axisOf,
  back,
  joined,
  long,
  minus,
  plus,
  quat,
  times,
  turnOf,
  turned,
  unit,
  vec,
} from './turns.ts';

/** What says how far each joint of a rig goes, told as it is turned in the joint above it. */
export interface Limits {
  /** Whether a joint has an end at all. */
  has(joint: number): boolean;
  /** How far past it a joint would be, in degrees, turned as the four numbers at `at` say. */
  pastOf(joint: number, turn: ArrayLike<number>, at?: number): number;
  /** The same turn brought back to where it goes, in place. */
  hold(
    joint: number,
    turn: { readonly length: number; [index: number]: number },
    at?: number,
    mode?: 'hard',
  ): number;
}

/** How far past an end is let by, in degrees: what evening a movement over time takes back of it. */
export const LET_BY = 3;
/** How often all of it is gone over. What puts one joint right may put another out. */
const ROUNDS = 4;
/** The ways round a limb that are looked at, so many degrees apart, to either side of the one it has. */
const STEP = 5;
const EACH = 20;
const WAYS = EACH * 2 + 1;
/** How many of them it goes in a frame, at most. */
const FAST = 3;

/** How far each joint is past where it goes, in degrees, a joint after a joint, a frame after a frame. */
export function pastEnds(m: Movement, limits: Limits): Float64Array {
  const own = ownTurns(m);
  const n = m.rig.joints.length;
  const out = new Float64Array(m.frames * n);
  for (let j = 0; j < n; j += 1)
    if (limits.has(j))
      for (let f = 0; f < m.frames; f += 1) out[f * n + j] = limits.pastOf(j, own, (f * n + j) * 4);
  return out;
}

/** The same movement with every joint where it goes, or as near to it as leaves its hands and its feet where they are. */
export function heldTo(m: Movement, limits: Limits): Movement {
  const { rig } = m;
  let now = m;
  for (let go = 0; go < ROUNDS; go += 1) {
    const past = pastEnds(now, limits);
    if (!past.some((x) => x > LET_BY)) break;
    now = trunkHeld(now, limits, past);
    for (const side of SIDES)
      for (const kind of ['arm', 'leg'] as const) now = swungClear(now, limits, side, kind);
    now = stopped(now, limits, limbJoints(rig));
  }
  return now;
}

const ARM = ['upperArm', 'forearm', 'hand'] as const;
const LEG = ['thigh', 'shin', 'foot'] as const;
/** Every joint from a shoulder or a hip down. */
function limbJoints(rig: PersonRig): Set<number> {
  const out = new Set<number>();
  const from = SIDES.flatMap((s) => [rig.part[`upperArm.${s}`], rig.part[`thigh.${s}`]]);
  rig.joints.forEach(({ parent }, j) => {
    if (from.includes(j) || out.has(parent)) out.add(j);
  });
  return out;
}

/** A trunk, a neck, a head and two collar bones brought back, and both hands put back where they were. */
function trunkHeld(m: Movement, limits: Limits, past: Float64Array): Movement {
  const { rig, frames } = m;
  const limb = limbJoints(rig);
  const n = rig.joints.length;
  const rest = new Set(rig.joints.flatMap((_, j) => (limb.has(j) ? [] : [j])));
  if (![...rest].some((j) => past.some((x, i) => i % n === j && x > LET_BY))) return m;
  const now = stopped(m, limits, rest);
  const [was, is] = [placesOf(m), placesOf(now)];
  let out = now;
  for (const side of SIDES) {
    const [upper, fore, hand] = ARM.map((one) => rig.part[`${one}.${side}`]) as [
      number,
      number,
      number,
    ];
    const wrist = (f: number): V => placeOf(was, m, f, hand);
    const moved = Array.from({ length: frames }, (_, f) =>
      long(minus(placeOf(is, now, f, hand), wrist(f))),
    );
    if (Math.max(...moved) < 1e-3) continue;
    out = reachArm(out, side, wrist, (f) =>
      minus(placeOf(was, m, f, fore), plus(times(placeOf(was, m, f, upper), 0.5), wrist(f), 0.5)),
    );
    /* A hand is turned as it was, wherever its arm comes from now. */
    for (let f = 0; f < frames; f += 1)
      for (const j of handOf(rig, side)) setTurn(out, f, j, turnAt(m, f, j));
  }
  return out;
}

/** The turn of a limb's two bones about the line between its ends that lets its first joint, and the hand or foot at its end, go no farther than they do. */
function swungClear(m: Movement, limits: Limits, side: Side, kind: 'arm' | 'leg'): Movement {
  const { rig, frames } = m;
  const names = kind === 'arm' ? ARM : LEG;
  const [first, second, end] = names.map((one) => rig.part[`${one}.${side}`]) as [
    number,
    number,
    number,
  ];
  const above = (rig.joints[first] as PersonJoint).parent;
  const p = placesOf(m);
  const line = (f: number): V => unit(minus(placeOf(p, m, f, end), placeOf(p, m, f, first)));
  /** What a way round costs on a frame: what it leaves past, and a little for how far it is from how the limb was. */
  const cost = (f: number, by: number): number => {
    const turn = about(line(f), by * RAD);
    const upper = joined(back(turnAt(m, f, above)), joined(turn, turnAt(m, f, first)));
    const last = joined(back(joined(turn, turnAt(m, f, second))), turnAt(m, f, end));
    return limits.pastOf(first, upper) + limits.pastOf(end, last) * 0.6 + Math.abs(by) * 0.04;
  };
  if (!Array.from({ length: frames }, (_, f) => cost(f, 0)).some((x) => x > LET_BY)) return m;
  /* One line through all of the frames, of what costs least and goes from one to the next no faster than an elbow does. */
  const sum = new Float64Array(frames * WAYS);
  const from = new Int32Array(frames * WAYS);
  for (let f = 0; f < frames; f += 1)
    for (let w = 0; w < WAYS; w += 1) {
      let [best, at] = [f === 0 ? 0 : Infinity, 0];
      if (f > 0)
        for (let v = Math.max(0, w - FAST); v <= Math.min(WAYS - 1, w + FAST); v += 1) {
          const c = sum[(f - 1) * WAYS + v] as number;
          if (c < best) [best, at] = [c, v];
        }
      sum[f * WAYS + w] = best + cost(f, (w - EACH) * STEP);
      from[f * WAYS + w] = at;
    }
  const by = new Float64Array(frames);
  let w = 0;
  for (let v = 1; v < WAYS; v += 1)
    if ((sum[(frames - 1) * WAYS + v] as number) < (sum[(frames - 1) * WAYS + w] as number)) w = v;
  for (let f = frames - 1; f >= 0; f -= 1) {
    by[f] = (w - EACH) * STEP;
    w = from[f * WAYS + w] as number;
  }
  const even = soften(by, 1.6);
  if (!even.some((x) => Math.abs(x) > 0.05)) return m;
  /* Reached for again and not only turned, so that the limb is what the rest of this makes of one. */
  const pole = (f: number): V => {
    const [a, b, c] = [first, second, end].map((j) => placeOf(p, m, f, j)) as [V, V, V];
    const out = across(minus(b, plus(times(a, 0.5), c, 0.5)), line(f));
    const turn = about(line(f), (even[f] as number) * RAD);
    return turned(turn, long(out) < 1e-4 ? sideOf(rig, m, f, first) : out);
  };
  const goal = (f: number): V => placeOf(p, m, f, end);
  const out = kind === 'arm' ? reachArm(m, side, goal, pole) : reachLeg(m, side, goal, pole);
  if (kind === 'arm')
    for (let f = 0; f < frames; f += 1)
      for (const j of handOf(rig, side)) setTurn(out, f, j, turnAt(m, f, j));
  return out;
}
/** Which way a limb that is straight would bend: as its first joint has it. */
const sideOf = (rig: PersonRig, m: Movement, f: number, j: number): V =>
  turned(joined(turnAt(m, f, j), rig.axes[j] ?? STILL), [0, 0, 1]);

/** Joints brought back to where they go, each in the one above it, begun before it is needed and let go of after so that it is not a stop. */
function stopped(m: Movement, limits: Limits, which: ReadonlySet<number>): Movement {
  const { rig, frames } = m;
  const n = rig.joints.length;
  const own = ownTurns(m);
  let some = false;
  for (const j of which) {
    if (!limits.has(j)) continue;
    const off = new Float64Array(frames * 3);
    let most = 0;
    for (let f = 0; f < frames; f += 1) {
      const at = (f * n + j) * 4;
      const past = limits.pastOf(j, own, at);
      if (past <= LET_BY * 0.5) continue;
      const turn = quat(own, at);
      limits.hold(j, turn, 0, 'hard');
      off.set(axisOf(joined(turn, back(quat(own, at)))), f * 3);
      most = Math.max(most, past);
    }
    if (most === 0) continue;
    some = true;
    const even = frames < 5 ? off : soften(off, 1.6, 3);
    for (let f = 0; f < frames; f += 1) {
      const at = (f * n + j) * 4;
      /* Evened out it is less than it was where it was most, which is made good, and never more than all of it. */
      const [a, b] = [vec(even, f * 3), vec(off, f * 3)];
      const by = long(b) > long(a) ? plus(a, minus(b, a), 0.6) : a;
      own.set(joined(turnOf(times(by, 1.1)), quat(own, at)), at);
    }
  }
  return some ? fromOwn(rig, own, m.hips) : m;
}
