/**
 * A head that looks at something: the neck and the head go round to it as far as a neck does without the body, and the head
 * comes up straight about the way it looks, as a head does.
 */
import { soften } from './evened.ts';
import type { Movement } from './movement.ts';
import { below, copied, placeFrame, setTurn, turnAt } from './movement.ts';
import type { PersonRig } from './person.ts';
import type { V } from './turns.ts';
import {
  about,
  across,
  axisOf,
  cross,
  dot,
  joined,
  long,
  minus,
  onto,
  plus,
  times,
  turnOf,
  turned,
  unit,
  vec,
} from './turns.ts';

/** As far round as a neck goes from where the chest faces. */
const NECK = (62 * Math.PI) / 180;
/** From the joint of a head to between its eyes, as shares of the neck's length over the chest: ahead of it and above. */
const EYES = { up: 0.36, ahead: 0.54 };
/** The neck's share of what the head is turned by. */
export const SHARE = 0.42;

/** The turn that takes one direction to another, and no farther than so many radians. */
export function toward(from: V, to: V, most: number): ReturnType<typeof turnOf> {
  const way = axisOf(onto(from, to));
  const far = long(way);
  return turnOf(far > most ? times(way, most / far) : way);
}

/** Where the eyes are from the joint of the head, in a body as it was built. */
export const eyesOf = (rig: PersonRig): V => {
  const size = Math.abs(minus(vec(rig.at, rig.part.neck * 3), vec(rig.at, rig.part.chest * 3))[1]);
  return [0, size * EYES.up, size * EYES.ahead];
};

/**
 * `at`: what is looked at, a place a frame. `attention`: how much, 0 to 1 a frame. `level`: how much of the head's own tilt is
 * taken out.
 */
export function watch(
  m: Movement,
  at: (f: number) => V,
  attention: ArrayLike<number>,
  level = 0.55,
): Movement {
  const { rig, frames } = m;
  const { head, neck, chest } = rig.part;
  const out = copied(m);
  const inHead = [head, ...below(rig, head)];
  const eye = eyesOf(rig);
  const places = new Float64Array(rig.joints.length * 3);
  for (let go = 0; go < 2; go += 1) {
    const by = new Float64Array(frames * 3);
    for (let f = 0; f < frames; f += 1) {
      placeFrame(out, f, places, 0);
      const h = turnAt(out, f, head);
      const eyes = plus(vec(places, head * 3), turned(h, eye));
      const front = turned(turnAt(out, f, chest), [0, 0, 1]);
      const want = turned(toward(front, unit(minus(at(f), eyes)), NECK), front);
      const w = attention[f] as number;
      const way = times(axisOf(onto(turned(h, [0, 0, 1]), want)), w);
      const plumb = unit(across([0, 1, 0], want));
      const flat = unit(across(turned(h, [0, 1, 0]), want));
      const roll = Math.atan2(dot(cross(flat, plumb), want), dot(flat, plumb));
      by.set(plus(way, want, roll * level * w), f * 3);
    }
    const even = soften(by, 1.6, 3);
    for (let f = 0; f < frames; f += 1) {
      const v = vec(even, f * 3);
      setTurn(out, f, neck, joined(turnOf(times(v, SHARE)), turnAt(out, f, neck)));
      const all = turnOf(v);
      for (const j of inHead) setTurn(out, f, j, joined(all, turnAt(out, f, j)));
    }
  }
  return out;
}
export { about };
