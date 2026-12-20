/**
 * A body kept out of itself. Whatever a movement was made from, it is done by somebody with other legs, another chest and other
 * clothes on. So no knee folds farther than theirs does, no leg goes through the other one and no forearm through the trunk. All
 * of it begins before it is needed and is let go of after.
 */
import { ALONG, bendArm, insideTrunk, roundOf } from './elbow.ts';
import type { Landing } from './embody.ts';
import { ofLeg } from './embody.ts';
import { soften, widest } from './evened.ts';
import { kneesOpened } from './knees.ts';
import { flatten } from './legs.ts';
import type { Movement } from './movement.ts';
import { below, carry, copied, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import { legsCleared } from './passing.ts';
import type { Side } from './person.ts';
import { SIDES } from './person.ts';
import { GIVES, LEG } from './shape.ts';
import type { V } from './turns.ts';
import {
  RAD,
  across,
  back,
  between,
  clamp,
  cross,
  dot,
  joined,
  long,
  minus,
  plus,
  times,
  turnOf,
  unit,
  vec,
} from './turns.ts';

/** How far a hand is bent back at its wrist to come out of the trunk, in all. */
const WRIST = 50 * RAD;

/** A hand on one frame: how deep its wrist or its knuckles are in the trunk, and the way out of it. */
function handInside(m: Movement, p: Float64Array, f: number, side: Side): readonly [number, V] {
  const { part, girth } = m.rig;
  const body = roundOf(m, p, f);
  return insideTrunk(body, girth, placeOf(p, m, f, part[`knuckle.${side}`]), girth.hand[1]);
}

/** How deep the arm on one side is in the trunk on each frame, in metres, from just over its elbow to its knuckles. */
export function armInside(m: Movement, side: Side, p = placesOf(m)): Float64Array {
  const { part, girth } = m.rig;
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const body = roundOf(m, p, f);
    const [a, b, c] = (['upperArm', 'forearm', 'hand'] as const).map((one) =>
      placeOf(p, m, f, part[`${one}.${side}`]),
    ) as [V, V, V];
    const inside = (q: V, thick: number): number => insideTrunk(body, girth, q, thick)[0];
    let deep = Math.max(inside(c, girth.hand[0]), handInside(m, p, f, side)[0]);
    for (const [t, thick] of ALONG) {
      if (t < 0.9) continue;
      const q = t <= 1 ? plus(times(a, 1 - t), b, t) : plus(times(b, 2 - t), c, t - 1);
      deep = Math.max(deep, inside(q, thick));
    }
    return deep;
  });
}

/** Whether what lands is on this arm, and on each frame how much of it may be moved: none of it as it does. */
const free = (landing: Landing | undefined, side: Side, f: number): number =>
  landing !== undefined && !ofLeg(landing) && landing.side === side
    ? clamp((Math.abs(f - landing.frame) - 2) / 3, 0, 1)
    : 1;

/** An arm that is in the trunk is bent again from where its wrist is, with its elbow the way it was as far as that goes. */
export function forearmsCleared(m: Movement, landing?: Landing): Movement {
  const { rig, frames } = m;
  const { part } = rig;
  const seen = GIVES * (rig.leg / LEG);
  let now = m;
  for (const side of SIDES) {
    const p = placesOf(now);
    const deep = armInside(now, side, p).map((x, f) => x * free(landing, side, f));
    if (Math.max(...deep) < seen || frames < 6) continue;
    const [upper, fore, hand] = (['upperArm', 'forearm', 'hand'] as const).map(
      (one) => part[`${one}.${side}`],
    ) as [number, number, number];
    const [wrist, pole] = [new Float64Array(frames * 3), new Float64Array(frames * 3)];
    for (let f = 0; f < frames; f += 1) {
      const [a, b, c] = [upper, fore, hand].map((j) => placeOf(p, now, f, j)) as [V, V, V];
      wrist.set(c, f * 3);
      const out = across(minus(b, a), unit(minus(c, a)));
      pole.set(unit(plus(out, [1e-6, 1e-6, 1e-6])), f * 3);
    }
    const sure = new Float64Array(frames).fill(0.35);
    const { movement: again } = bendArm(now, side, wrist, pole, sure, rig.girth);
    const much = soften(
      widest(
        deep.map((x) => clamp(x / seen, 0, 1)),
        7,
      ),
      3,
    );
    const out = copied(now);
    const held = below(rig, fore);
    for (let f = 0; f < frames; f += 1) {
      const share = clamp((much[f] as number) * 1.15, 0, 1);
      for (const j of [upper, fore])
        setTurn(out, f, j, between(turnAt(now, f, j), turnAt(again, f, j), share));
      carry(out, f, held, joined(turnAt(out, f, fore), back(turnAt(now, f, fore))));
    }
    now = out;
  }
  return now;
}

/** And a hand whose wrist is clear and whose knuckles are not is bent back at the wrist, begun before and let go of after. */
function handsCleared(m: Movement, landing?: Landing): Movement {
  const { rig, frames } = m;
  const seen = GIVES * (rig.leg / LEG);
  if (frames < 6) return m;
  let now = m;
  for (const side of SIDES) {
    const hand = rig.part[`hand.${side}`];
    const whole = [hand, ...below(rig, hand)];
    let spent = new Float64Array(frames * 3);
    for (let go = 0; go < 4; go += 1) {
      const p = placesOf(now);
      const found = Array.from({ length: frames }, (_, f) => handInside(now, p, f, side));
      const need = Float64Array.from(found, ([deep], f) => deep * free(landing, side, f));
      if (Math.max(...need) < seen) break;
      const wide = widest(need, 2);
      const by = soften(
        flatten(frames, (f) => {
          const along = minus(
            placeOf(p, now, f, rig.part[`knuckle.${side}`]),
            placeOf(p, now, f, hand),
          );
          const round = cross(along, (found[f] as readonly [number, V])[1]);
          return times(
            round,
            (wide[f] as number) / Math.max(dot(round, round), dot(along, along) / 4),
          );
        }),
        1.8,
        3,
      );
      const out = copied(now);
      const all = new Float64Array(frames * 3);
      for (let f = 0; f < frames; f += 1) {
        const sum = plus(vec(spent, f * 3), vec(by, f * 3));
        const size = long(sum);
        all.set(size > WRIST ? times(sum, WRIST / size) : sum, f * 3);
        carry(out, f, whole, turnOf(minus(vec(all, f * 3), vec(spent, f * 3))));
      }
      spent = all;
      now = out;
    }
  }
  return now;
}

export const armsCleared = (m: Movement, landing?: Landing): Movement =>
  handsCleared(forearmsCleared(m, landing), landing);

/** Knees, then legs, then arms: a knee that opens takes a foot with it, and a trunk is nobody's to move. */
export function cleared(m: Movement, landing?: Landing, lies = false): Movement {
  return armsCleared(legsCleared(kneesOpened(m, lies), landing), landing);
}
