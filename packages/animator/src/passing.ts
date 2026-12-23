/** One leg going by the other, round it and not through. */
import type { Landing } from './embody.ts';
import { ofLeg } from './embody.ts';
import { soften, widest } from './evened.ts';
import { flatten, kneeOf } from './legs.ts';
import type { Movement } from './movement.ts';
import { below, carry, placeOf, placesOf, turnAt } from './movement.ts';
import type { PersonRig, Side } from './person.ts';
import { SIDES, spanOf } from './person.ts';
import { bentAt, reachLeg } from './reach.ts';
import type { Leg, Meeting } from './rods.ts';
import { aside, deepest, laidOut, legOf, legsMeet, meets, otherOf } from './rods.ts';
import { GIVES, LEG } from './shape.ts';
import type { V } from './turns.ts';
import {
  RAD,
  STILL,
  about,
  across,
  back,
  between,
  clamp,
  cross,
  dot,
  joined,
  long,
  minus,
  onto,
  plus,
  times,
  turned,
  twistOf,
  unit,
  vec,
} from './turns.ts';

/** The farthest a foot is moved for it, for legs of 0.8 metres, and how much of that it is picked up as well, or it would be dragged. */
const FARTHEST = 0.34;
const LIFTED = 0.3;

/** How far to a side of the other a leg has to be to be on that side of it. */
const NEAR = 0.09;
/** And how many frames before and after they meet that is looked at. */
const BESIDE = 6;

/** What two legs may still share after that before all of the leg is asked, and not only its foot. */
const ENOUGH = 0.042;

const UP: V = [0, 1, 0];

// ---------------------------------------------------------------- one passing

/** A stretch of frames where one leg is in the other, the leg that goes round, and how far it has to on each of them. */
interface Passing {
  readonly from: number;
  readonly side: Side;
  readonly way: V;
  readonly sizes: Float64Array;
}

/**
 * Which way one leg goes by the other over these frames: out of it, and not along the way it is `went` anyway. One that comes from
 * one side of the other and goes to the same side goes by on that one, however much nearer the way out on the far side is: `sides` is
 * where it is from the other before and after. By depth alone, somebody who runs crosses their legs at every stride.
 */
function roundWay(
  { deep, way }: Meeting,
  from: number,
  to: number,
  went: V,
  sides: readonly [V, V],
  k: number,
): V {
  let lean: V = [0, 0, 0];
  for (let i = from; i < to; i += 1)
    lean = plus(lean, way[i] as V, Math.max((deep[i] as number) - GIVES * k, 0.002 * k));
  lean[1] *= 0.15;
  const along = unit(plus(went, [1e-9, 1e-9, 1e-9]));
  const out = long(went) > 0.15 * k ? across(lean, along) : lean;
  const round = unit(long(out) < 1e-3 * k * k ? cross(along, [0, 1, 0]) : out);
  const [before, after] = sides.map((one) => dot(one, round)) as [number, number];
  return before < -NEAR * k && after < -NEAR * k ? times(round, -1) : round;
}

/** How far a foot has to go that way on one frame, its shin along with it and its knee left out of it. */
function byFoot(move: Leg, stands: Leg, way: V, rig: PersonRig): number {
  const k = rig.leg / LEG;
  laidOut(move, stands, rig.girth);
  let [low, high] = [0, FARTHEST * k];
  for (let half = 0; half < 9; half += 1) {
    const mid = (low + high) / 2;
    if (deepest(way[0] * mid, way[1] * mid, way[2] * mid, aside) > GIVES * k * 0.5) low = mid;
    else high = mid;
  }
  return high;
}

/** As near to its hip as an ankle comes without its knee being folded farther than it is, or than it folds. */
function nearest([hip, , foot]: Leg, rig: PersonRig, side: Side): number {
  const [a, b] = [
    spanOf(rig, `thigh.${side}`, `shin.${side}`),
    spanOf(rig, `shin.${side}`, `foot.${side}`),
  ];
  const shut = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(rig.girth.folds[0] * RAD));
  return Math.min(long(minus(foot, hip)), shut);
}
/** An ankle where it was asked for, or as near to it as its hip lets it come. */
function kept(goal: V, leg: Leg, least: number): V {
  const off = minus(goal, leg[0]);
  const far = long(off);
  return far >= least ? goal : plus(leg[0], times(off, 1 / Math.max(far, 1e-9)), least);
}

/**
 * The same with all of the leg, its knee where it bends to as the foot goes there: the first place along the way where the two are
 * apart, or else the one where they are least in each other.
 */
function byLeg(move: Leg, stands: Leg, way: V, rig: PersonRig, side: Side): number {
  const k = rig.leg / LEG;
  const [a, b] = [
    spanOf(rig, `thigh.${side}`, `shin.${side}`),
    spanOf(rig, `shin.${side}`, `foot.${side}`),
  ];
  const [hip, knee, foot, toe] = move;
  const was = unit(minus(foot, hip));
  const least = nearest(move, rig, side);
  let [best, deep] = [0, Infinity];
  for (let i = 0; i <= 17; i += 1) {
    const size = (FARTHEST * k * i) / 17;
    const goal = kept(plus(plus(foot, way, size), [0, LIFTED * size, 0]), move, least);
    const pole = turned(onto(was, unit(minus(goal, hip))), minus(knee, hip));
    const [bent, end] = bentAt(hip, goal, a, b, pole, 0, 1);
    const now: Leg = [hip, i === 0 ? knee : bent, end, plus(toe, minus(end, foot))];
    laidOut(now, stands, rig.girth);
    const mine = deepest(0, 0, 0, aside);
    laidOut(stands, now, rig.girth);
    const both = Math.max(mine, deepest(0, 0, 0, aside));
    if (both < deep - 0.001 * k) [best, deep] = [size, both];
    if (both < GIVES * k) break;
  }
  return best;
}

/** Every passing there is, with who goes round and how. `careful` asks all of the leg and not only its foot. */
function passings(
  m: Movement,
  deep: Float64Array,
  pair: Readonly<Record<Side, Meeting>>,
  p: Float64Array,
  lands: Landing | undefined,
  careful: boolean,
): Passing[] {
  const { rig, frames } = m;
  const k = rig.leg / LEG;
  const at = (f: number, one: 'shin' | 'foot', side: Side): V =>
    placeOf(p, m, f, rig.part[`${one}.${side}`]);
  const fast = (f: number, side: Side): number => {
    const [a, b] = [Math.max(0, f - 1), Math.min(frames - 1, f + 1)];
    return long(minus(at(b, 'foot', side), at(a, 'foot', side))) / Math.max(b - a, 1);
  };
  const found: Passing[] = [];
  for (let f = 0; f < frames; f += 1) {
    if ((deep[f] as number) <= 0) continue;
    const from = f;
    while (f < frames && [0, 1, 2].some((i) => (deep[f + i] ?? 0) > 0)) f += 1;
    const to = f;
    /* Whoever is higher or quicker goes round. */
    const score = (side: Side): number => {
      let sum = 0;
      for (let i = from; i < to; i += 1) sum += at(i, 'foot', side)[1] + 5 * fast(i, side);
      return sum;
    };
    let side: Side = score('L') >= score('R') ? 'L' : 'R';
    if (lands?.side === side && Math.abs((from + to) / 2 - lands.frame) < 4) side = otherOf(side);
    const other = otherOf(side);
    const [a, b] = [Math.max(0, from - 2), Math.min(frames - 1, to + 1)];
    /** Where one's foot is from the other's knee. */
    const off = (g: number): V => minus(at(g, 'foot', side), at(g, 'shin', other));
    /* Its side is looked for a little before and after, where it is not yet beside the other. */
    const sides = [
      off(Math.max(0, from - BESIDE)),
      off(Math.min(frames - 1, to + BESIDE)),
    ] as const;
    const way = roundWay(pair[side], from, to, minus(off(b), off(a)), sides, k);
    const sizes = Float64Array.from({ length: to - from }, (_, i) => {
      const [one, two] = [legOf(m, p, from + i, side), legOf(m, p, from + i, other)];
      return careful ? byLeg(one, two, way, rig, side) : byFoot(one, two, way, rig);
    });
    found.push({ from, side, way, sizes });
  }
  return found;
}

// ---------------------------------------------------------------- all of them

/**
 * Two legs that would go through each other, and the one that is on its way somewhere goes round. Which of them that is, and on
 * which side it goes by, is settled once for a whole passing: changing its mind halfway would be a twitch. A leg that lands
 * something is left to it for as long as it does.
 *
 * Nearly every passing is told by the foot alone, which is quick. Where that is not enough, as for somebody low down whose knee is
 * what is in the way, all of the leg is asked, and the better of the two movements is kept.
 */
export function legsCleared(m: Movement, landing?: Landing): Movement {
  const lands = landing !== undefined && ofLeg(landing) ? landing : undefined;
  const first = rounds(m, lands, false);
  const worst = (one: Movement): number => Math.max(...legsMeet(one));
  const left = worst(first);
  if (left < ENOUGH * (m.rig.leg / LEG)) return first;
  const second = rounds(m, lands, true);
  return worst(second) < left ? second : first;
}

function rounds(m: Movement, lands: Landing | undefined, careful: boolean): Movement {
  const k = m.rig.leg / LEG;
  let now = m;
  for (let go = 0; go < 4; go += 1) {
    const p = placesOf(now);
    const pair = { L: meets(now, p, 'L'), R: meets(now, p, 'R') };
    const deep = pair.L.deep.map((x, f) => Math.max(x, pair.R.deep[f] as number) - GIVES * k);
    if (Math.max(...deep) < 0.005 * k) break;
    const all = passings(now, deep, pair, p, lands, careful);
    for (const side of SIDES) {
      const move = new Float64Array(m.frames * 3);
      for (const one of all)
        if (one.side === side)
          one.sizes.forEach((size, i) => move.set(times(one.way, size), (one.from + i) * 3));
      now = moved(now, side, move, lands, careful);
    }
  }
  return now;
}

/** One foot brought over by so much a frame, its leg after it, begun before it is needed and let go of after. */
function moved(
  m: Movement,
  side: Side,
  move: Float64Array,
  lands: Landing | undefined,
  careful: boolean,
): Movement {
  const { rig, frames } = m;
  const { part } = rig;
  const k = rig.leg / LEG;
  const size = Float64Array.from({ length: frames }, (_, f) => long(vec(move, f * 3)));
  if (Math.max(...size) < 0.002 * k) return m;
  const even = soften(widest(size, 4), 2.2);
  const ways = soften(move, 3, 3);
  const p = placesOf(m);
  const [shin, foot, toe] = (['shin', 'foot', 'toe'] as const).map(
    (one) => part[`${one}.${side}`],
  ) as [number, number, number];
  const goals = flatten(frames, (f) => {
    const much = Math.max(even[f] as number, size[f] as number);
    /* It begins and ends where others do, and lands where it was said to. */
    let share = clamp(Math.min(f, frames - 1 - f) / 4, 0, 1);
    if (lands?.side === side) share *= clamp((Math.abs(f - lands.frame) - 1) / 4, 0, 1);
    const by = times(unit(plus(vec(ways, f * 3), [1e-9, 1e-9, 1e-9])), much);
    const goal = plus(placeOf(p, m, f, foot), [by[0], by[1] + LIFTED * much, by[2]], share);
    const leg = legOf(m, p, f, side);
    return careful ? kept(goal, leg, nearest(leg, rig, side)) : goal;
  });
  const goal = (f: number): V => vec(goals, f * 3);
  const out = reachLeg(m, side, goal, kneeOf(m, m, side, goal));
  const low = (rig.at[toe * 3 + 1] as number) + 0.038 * k;
  for (let f = 0; f < frames; f += 1) {
    /* In the air a foot goes along with its shin. On the floor it stays as flat as it was, and points where its leg does if that went far. */
    const air = clamp((placeOf(p, m, f, toe)[1] - low) / (0.03 * k), 0, 1);
    const along = joined(turnAt(out, f, shin), back(turnAt(m, f, shin)));
    const flat = careful ? about(UP, twistOf(along, UP)) : STILL;
    carry(out, f, [foot, ...below(rig, foot)], between(flat, along, air));
  }
  return out;
}
