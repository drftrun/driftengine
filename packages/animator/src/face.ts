/**
 * A face kept clear of its own shoulder. Whoever turns side on to somebody and goes on looking at them brings the chin round
 * over the shoulder, and a neck alone would let it go in. So the head comes up and away from it, as little as it takes, before it
 * gets there.
 */
import { soften, widest } from './evened.ts';
import { SHARE } from './gaze.ts';
import type { Movement } from './movement.ts';
import { below, copied, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import { SIDES } from './person.ts';
import { LEG } from './shape.ts';
import type { V } from './turns.ts';
import {
  RAD,
  clamp,
  cross,
  dot,
  joined,
  long,
  minus,
  plus,
  times,
  turnOf,
  turned,
  vec,
} from './turns.ts';

/** Places on a face, beside the head's joint: the point of the chin, the mouth, and the jaw to either side. */
const FACE: readonly V[] = [
  [0, -0.041, 0.092],
  [0, 0.004, 0.108],
  [0.045, -0.028, 0.045],
  [-0.045, -0.028, 0.045],
];
/** How near any of them may come to the middle of a shoulder: the shoulder itself, a coat, and some air. */
const CLEAR = 0.098;
/** As far as a head is ever turned for it, in all. */
const MOST = 40 * RAD;

const fromBar = (p: V, a: V, b: V): V => {
  const d = minus(b, a);
  return minus(p, plus(a, d, clamp(dot(minus(p, a), d) / dot(d, d), 0, 1)));
};

export function faceCleared(m: Movement): Movement {
  const { rig, frames } = m;
  const { part } = rig;
  const k = rig.leg / LEG;
  const out = copied(m);
  const inHead = [part.head, ...below(rig, part.head)];
  let spent = new Float64Array(frames * 3);
  for (let go = 0; go < 7; go += 1) {
    const p = placesOf(out);
    const need = new Float64Array(frames);
    const ways: V[] = [];
    const spots: V[] = [];
    for (let f = 0; f < frames; f += 1) {
      const at = (j: number): V => placeOf(p, out, f, j);
      let [best, way, spot]: [number, V, V] = [-9, [0, 0, 0], at(part.head)];
      for (const s of SIDES) {
        const [a, b, c] = [
          at(part[`clavicle.${s}`]),
          at(part[`upperArm.${s}`]),
          at(part[`forearm.${s}`]),
        ];
        for (const one of FACE) {
          const q = plus(at(part.head), turned(turnAt(out, f, part.head), times(one, k)));
          for (const v of [
            fromBar(q, plus(a, minus(b, a), 0.35), b),
            fromBar(q, b, times(plus(b, c), 0.5)),
          ]) {
            const far = long(v);
            if (CLEAR * k - far <= best) continue;
            [best, way, spot] = [CLEAR * k - far, times(v, 1 / Math.max(far, 1e-6)), q];
          }
        }
      }
      need[f] = Math.max(best, 0);
      ways.push(way);
      spots.push(spot);
    }
    if (Math.max(...need) < 0.001) break;
    /* Begun before it is needed and let go after, so that a head never twitches. */
    const wide = widest(need, 2);
    let by = new Float64Array(frames * 3);
    for (let f = 0; f < frames; f += 1) {
      const [head, neck] = [placeOf(p, out, f, part.head), placeOf(p, out, f, part.neck)];
      const arm = plus(minus(spots[f] as V, head), minus(head, neck), SHARE);
      const round = cross(arm, ways[f] as V);
      by.set(times(round, (wide[f] as number) / Math.max(dot(round, round), 0.0025)), f * 3);
    }
    if (frames > 6) by = soften(by, 1.8, 3) as Float64Array<ArrayBuffer>;
    const all = new Float64Array(frames * 3);
    for (let f = 0; f < frames; f += 1) {
      const sum = plus(vec(spent, f * 3), vec(by, f * 3));
      const size = long(sum);
      all.set(size > MOST ? times(sum, MOST / size) : sum, f * 3);
      const v = minus(vec(all, f * 3), vec(spent, f * 3));
      setTurn(out, f, part.neck, joined(turnOf(times(v, SHARE)), turnAt(out, f, part.neck)));
      const whole = turnOf(v);
      for (const j of inHead) setTurn(out, f, j, joined(whole, turnAt(out, f, j)));
    }
    spent = all;
  }
  return out;
}
