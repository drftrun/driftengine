/** A leg bent so that its ankle is at a place, and an arm so that its wrist is, each joint rolled the way it really hinges. */
import type { Movement } from './movement.ts';
import { below, copied, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import type { PersonRig, Side } from './person.ts';
import { laid, spanOf } from './person.ts';
import type { V } from './turns.ts';
import {
  across,
  back,
  clamp,
  cross,
  dot,
  joined,
  long,
  minus,
  plus,
  times,
  unit,
} from './turns.ts';

/** A leg is never quite straight, and an arm less so: past these shares of it a knee or an elbow locks. */
const LEG = 0.998;
export const ARM = 0.975;
/** And as near as an ankle comes to its hip and a wrist to its shoulder, as shares of the same: nearer, there is flesh between. */
const LEG_SHUT = 0.25;
export const ARM_SHUT = 0.32;

/** Two bones from `from` toward `to`, bent toward `pole`: where the joint between them comes, and the end. */
export function bentAt(
  from: V,
  to: V,
  a: number,
  b: number,
  pole: V,
  least: number,
  most: number,
): [V, V, V] {
  const way = minus(to, from);
  const d = clamp(long(way), least, (a + b) * most);
  const along = unit(way);
  const side = unit(across(pole, along));
  const x = (a * a - b * b + d * d) / (2 * d);
  const mid = plus(plus(from, along, x), side, Math.sqrt(Math.max(a * a - x * x, 0)));
  return [mid, plus(from, along, d), along];
}

/** Every ankle of a side at its goal, the knee pointed along `knee`, a direction a frame. Feet keep their own turn. */
export function reachLeg(
  m: Movement,
  side: Side,
  goal: (f: number) => V,
  knee: (f: number) => V,
): Movement {
  const { rig } = m;
  const { part } = rig;
  const out = copied(m);
  const p = placesOf(m);
  const [a, b] = [
    spanOf(rig, `thigh.${side}`, `shin.${side}`),
    spanOf(rig, `shin.${side}`, `foot.${side}`),
  ];
  for (let f = 0; f < m.frames; f += 1) {
    const hip = placeOf(p, m, f, part[`thigh.${side}`]);
    const pole = knee(f);
    const [bend, end, along] = bentAt(hip, goal(f), a, b, pole, (a + b) * LEG_SHUT, LEG);
    const sideways = unit(across(pole, along));
    const left = unit(cross(sideways, along));
    const bones = cross(minus(bend, hip), minus(end, bend));
    const hinge = long(bones) < 1e-6 ? left : times(bones, Math.sign(dot(bones, left)) || 1);
    setTurn(out, f, part[`thigh.${side}`], laid(rig, `thigh.${side}`, minus(hip, bend), hinge));
    setTurn(out, f, part[`shin.${side}`], laid(rig, `shin.${side}`, minus(bend, end), hinge));
  }
  return out;
}

const hands = new WeakMap<PersonRig, Readonly<Record<Side, readonly number[]>>>();
/** A hand and everything in it, which goes along with its forearm. */
export function handOf(rig: PersonRig, side: Side): readonly number[] {
  let known = hands.get(rig);
  if (known === undefined) {
    known = { L: below(rig, rig.part['forearm.L']), R: below(rig, rig.part['forearm.R']) };
    hands.set(rig, known);
  }
  return known[side];
}

/** Every wrist of a side at its goal, the elbow toward `pole`. The hand goes along with its forearm. */
export function reachArm(
  m: Movement,
  side: Side,
  goal: (f: number) => V,
  pole: (f: number) => V,
): Movement {
  const { rig } = m;
  const { part } = rig;
  const out = copied(m);
  const p = placesOf(m);
  const upper = spanOf(rig, `upperArm.${side}`, `forearm.${side}`);
  const fore = spanOf(rig, `forearm.${side}`, `hand.${side}`);
  for (let f = 0; f < m.frames; f += 1) {
    const from = placeOf(p, m, f, part[`upperArm.${side}`]);
    const [elbow, end] = bentAt(
      from,
      goal(f),
      upper,
      fore,
      pole(f),
      (upper + fore) * ARM_SHUT,
      ARM,
    );
    const hinge = cross(minus(elbow, from), minus(end, elbow));
    setTurn(
      out,
      f,
      part[`upperArm.${side}`],
      laid(rig, `upperArm.${side}`, minus(from, elbow), hinge),
    );
    const now = laid(rig, `forearm.${side}`, minus(elbow, end), hinge);
    const by = joined(now, back(turnAt(m, f, part[`forearm.${side}`])));
    setTurn(out, f, part[`forearm.${side}`], now);
    for (const j of handOf(rig, side)) setTurn(out, f, j, joined(by, turnAt(m, f, j)));
  }
  return out;
}
