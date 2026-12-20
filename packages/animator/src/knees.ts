/**
 * How far a knee folds, and a sole that comes down level: the two things about one leg that its own bones decide.
 *
 * A knee opens by its shin and the thigh stays where it was sent, so what gives way is where the foot is. For a foot in the air
 * that is the right thing to give; one that stands is never folded past what it can bear, and the limit says so.
 */
import type { Landing } from './embody.ts';
import { soften, widest } from './evened.ts';
import { flatten, kneeOf } from './legs.ts';
import type { Movement } from './movement.ts';
import { below, carry, copied, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import type { Side } from './person.ts';
import { SIDES } from './person.ts';
import { reachLeg } from './reach.ts';
import { LEG } from './shape.ts';
import type { Q, V } from './turns.ts';
import {
  DEG,
  RAD,
  about,
  clamp,
  cross,
  dot,
  long,
  minus,
  plus,
  turned,
  unit,
  vec,
} from './turns.ts';

/** How far a knee is folded on each frame, in degrees: 0 is a straight leg. */
export function foldsOf(m: Movement, side: Side, p = placesOf(m)): Float64Array {
  const { part } = m.rig;
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const [hip, knee, ankle] = (['thigh', 'shin', 'foot'] as const).map((one) =>
      placeOf(p, m, f, part[`${one}.${side}`]),
    ) as [V, V, V];
    return DEG * Math.acos(clamp(dot(unit(minus(knee, hip)), unit(minus(ankle, knee))), -1, 1));
  });
}

/** How far a knee may fold on each frame: farther with its foot on the floor and the body over it, and farthest lying down. */
export function foldable(m: Movement, side: Side, lies: boolean, p = placesOf(m)): Float64Array {
  const { rig } = m;
  const [free, borne] = rig.girth.folds;
  const toe = rig.part[`toe.${side}`];
  const k = rig.leg / LEG;
  const sole = rig.at[toe * 3 + 1] as number;
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const down = clamp((sole + 0.06 * k - placeOf(p, m, f, toe)[1]) / (0.03 * k), 0, 1);
    return free + (borne - free) * (lies ? 1 : down);
  });
}

/** A knee that is folded too far is opened by its shin alone: the thigh stays where it was sent. */
export function kneesOpened(m: Movement, lies = false): Movement {
  let now = m;
  for (const side of SIDES) {
    const p = placesOf(now);
    const folded = foldsOf(now, side, p);
    const limit = foldable(now, side, lies, p);
    const over = folded.map((x, f) => Math.max(x - (limit[f] as number), 0));
    if (Math.max(...over) < 0.5) continue;
    const even = soften(widest(over, 1), 1.2);
    const { part } = now.rig;
    const shin = part[`shin.${side}`];
    const whole = [shin, ...below(now.rig, shin)];
    const at = (f: number, one: 'thigh' | 'shin' | 'foot'): V =>
      placeOf(p, now, f, part[`${one}.${side}`]);
    const out = copied(now);
    for (let f = 0; f < now.frames; f += 1) {
      /* One that is open anyway is not opened any more. */
      const share = clamp(((folded[f] as number) - (limit[f] as number) + 25) / 25, 0, 1);
      const by = Math.max(even[f] as number, over[f] as number) * share;
      if (by === 0) continue;
      const [thigh, low] = [
        unit(minus(at(f, 'shin'), at(f, 'thigh'))),
        unit(minus(at(f, 'foot'), at(f, 'shin'))),
      ];
      carry(out, f, whole, about(unit(plus(cross(low, thigh), [1e-9, 1e-9, 1e-9])), by * RAD));
    }
    now = out;
  }
  return now;
}

/**
 * A stamp: the sole meets the floor all at once, from a frame before it lands, and stays level on it for a moment. One with
 * its heel up comes level round its ball, which is what is down already, and its ankle goes where that takes it; one that comes
 * heel first does round its ankle.
 */
export function soleHeld(m: Movement, { side, frame }: Landing, stays = 12): Movement {
  const { rig, frames } = m;
  const [foot, toe] = [rig.part[`foot.${side}`], rig.part[`toe.${side}`]];
  const rest = minus(vec(rig.at, toe * 3), vec(rig.at, foot * 3));
  const size = long(rest);
  const want = Math.asin(clamp(rest[1] / size, -1, 1));
  const p = placesOf(m);
  const level: Q[] = [];
  const goals = flatten(frames, (f) => {
    const [ankle, ball] = [placeOf(p, m, f, foot), placeOf(p, m, f, toe)];
    const way = minus(ball, ankle);
    const share = clamp((f - frame + 4) / 3, 0, 1) * clamp((frame + stays + 5 - f) / 5, 0, 1);
    const ahead = unit([way[0] + 1e-9, 0, way[2] + 1e-9]);
    const by = (want - Math.asin(clamp(way[1] / size, -1, 1))) * share;
    const turn = about(cross(ahead, [0, 1, 0]), by);
    level.push(turn);
    return by > 0 ? minus(ball, turned(turn, way)) : ankle;
  });
  const goal = (f: number): V => vec(goals, f * 3);
  const bent = reachLeg(m, side, goal, kneeOf(m, m, side, goal));
  const out = copied(m);
  for (const [f, turn] of level.entries()) {
    if (turn[3] === 1) continue;
    for (const one of ['thigh', 'shin'] as const) {
      const j = rig.part[`${one}.${side}`];
      setTurn(out, f, j, turnAt(bent, f, j));
    }
    carry(out, f, [foot, ...below(rig, foot)], turn);
  }
  return out;
}
