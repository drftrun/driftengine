/**
 * Somebody real doing what was posed, put to its purpose: the feet where they stand, what lands exactly where and when it
 * lands, the hands and the trunk as far as they were meant to go.
 *
 * Recorded people have done everything but never quite this, so left to themselves they stand everybody up straight and bring
 * their hands home. How far the trunk goes and where the hands are is the pose's to say; how a shoulder, an elbow and a knee
 * get there is theirs.
 */
import { lineAt, soften } from './evened.ts';
import type { Landing } from './embody.ts';
import { ofLeg } from './embody.ts';
import type { Lands } from './legs.ts';
import { anklesOf, flatten, kneeOf, roomFor } from './legs.ts';
import type { Movement } from './movement.ts';
import {
  below,
  blendJoint,
  copied,
  fingersOf,
  placeOf,
  placesOf,
  setTurn,
  turnAt,
} from './movement.ts';
import type { Paired, PersonRig, Side } from './person.ts';
import { SIDES } from './person.ts';
import { handOf, reachArm, reachLeg } from './reach.ts';
import type { V } from './turns.ts';
import {
  RAD,
  about,
  across,
  back,
  between,
  clamp,
  joined,
  minus,
  plus,
  times,
  turned,
  unit,
  unwound,
  vec,
  wrapped,
} from './turns.ts';

/** How much of a movement is as it was posed and how much as somebody real did it, each from 0, theirs, to 1, the pose's. */
export interface Meant {
  /** How far the trunk is as it was posed, 0 to 1, and not as somebody real had it. */
  readonly trunk?: number;
  /** The same of the hands, which keep the elbows somebody real had. */
  readonly hands?: number;
  /** And of a foot off the floor. One on the floor is where it was posed. */
  readonly air?: number;
  /** And of the way the head looks. */
  readonly watching?: number;
}

/** Which way an elbow or a knee points from the line between its ends. */
function bendOf(
  m: Movement,
  p: Float64Array,
  parts: readonly [Paired, Paired, Paired],
  side: Side,
): Float64Array {
  const [a, b, c] = parts.map((one) => m.rig.part[`${one}.${side}`]) as [number, number, number];
  return soften(
    flatten(m.frames, (f) => {
      const ends = times(plus(placeOf(p, m, f, a), placeOf(p, m, f, c)), 0.5);
      return unit(minus(placeOf(p, m, f, b), ends));
    }),
    1.5,
    3,
  );
}
const ARM = ['upperArm', 'forearm', 'hand'] as const;

/** Which way over the floor a foot points. */
const towardOf = (m: Movement, side: Side): Float64Array => {
  const { rig } = m;
  const [foot, toe] = [rig.part[`foot.${side}`], rig.part[`toe.${side}`]];
  const ahead = unit(across(minus(vec(rig.at, toe * 3), vec(rig.at, foot * 3)), [0, 1, 0]));
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const way = turned(turnAt(m, f, foot), ahead);
    return Math.atan2(way[0], way[2]);
  });
};

/** One turn for as long as a foot stands: it does not swivel under its owner. */
function steady(by: Float64Array, stands: Float64Array): Float64Array {
  const most = 38 * RAD;
  unwound(by);
  const [at, turns]: [number[], number[]] = [[], []];
  for (let f = 0; f < by.length; f += 1) {
    if ((stands[f] as number) <= 0.5) continue;
    let end = f;
    while (end + 1 < by.length && (stands[end + 1] as number) > 0.5) end += 1;
    const span = [...by.subarray(f, end + 1)].sort((a, b) => a - b);
    const half = span.length >> 1;
    const middle = wrapped(
      span.length % 2
        ? (span[half] as number)
        : ((span[half - 1] as number) + (span[half] as number)) / 2,
    );
    /* Unless it was asked to stand back to front: then it is the leg that knows. */
    const turn = Math.abs(middle) < Math.PI / 2 ? clamp(middle, -most, most) : middle;
    at.push(f, end);
    turns.push(turn, turn);
    f = end;
  }
  return at.length === 0 ? by.map(() => 0) : by.map((_, f) => lineAt(at, turns, f));
}

/** How far the trunk goes and where the hands are, as it was posed; how an arm gets there, as somebody real did it. */
function meant(asked: Movement, real: Movement, trunk: number, hands: number): Movement {
  const { rig, frames } = real;
  const { part } = rig;
  let out = copied(real);
  blendJoint(out, part.hips, real, asked, trunk);
  for (const j of [...rig.spine.map(([one]) => one), part.chest])
    blendJoint(out, j, real, asked, trunk, part.hips);
  const above = below(rig, part.chest);
  for (let f = 0; f < frames; f += 1) {
    const went = joined(turnAt(out, f, part.chest), back(turnAt(real, f, part.chest)));
    for (const j of above) setTurn(out, f, j, joined(went, turnAt(real, f, j)));
  }
  const want = placesOf(asked);
  for (const side of SIDES) {
    const collar = part[`clavicle.${side}`];
    const before = copied(out);
    blendJoint(out, collar, before, asked, trunk * 0.5, part.chest);
    const p = placesOf(out);
    const wrist = part[`hand.${side}`];
    const [mine, theirs] = [bendOf(out, p, ARM, side), bendOf(asked, want, ARM, side)];
    const now = out;
    out = reachArm(
      now,
      side,
      (f) =>
        plus(times(placeOf(p, now, f, wrist), 1 - hands), placeOf(want, asked, f, wrist), hands),
      (f) =>
        unit(
          plus(
            times(unit(vec(mine, f * 3)), 1 - hands * 0.5),
            unit(vec(theirs, f * 3)),
            hands * 0.5,
          ),
        ),
    );
    if (hands > 0.8) {
      const reached = copied(out);
      const on = fingersOf(rig);
      for (const j of handOf(rig, side)) blendJoint(out, j, reached, asked, hands, on[j]);
    }
  }
  return out;
}

/** `asked` is the movement as it was posed and `real` the same done by somebody. */
export function purposed(
  asked: Movement,
  real: Movement,
  landing?: Landing,
  { trunk = 0.85, hands = 0.6, air = 0.35, watching = 1 }: Meant = {},
): Movement {
  const { rig, frames } = real;
  const { part } = rig;
  const want = placesOf(asked);
  const floor = rig.at[part['toe.L'] * 3 + 1] as number;
  const at = landing?.frame ?? 0;
  let now = meant(asked, real, trunk, hands);
  const person = copied(real);
  if (landing?.limb === 'foot') {
    const { side } = landing;
    const other = side === 'L' ? 'R' : 'L';
    const least = (rig.at[part[`foot.${side}`] * 3 + 1] as number) + 0.022;
    const goal = (f: number): V => {
      const [x, y, z] = placeOf(want, asked, f, part[`foot.${side}`]);
      return [x, Math.max(y, least), z];
    };
    const f = Math.min(frames - 1, at + 1);
    const stands = placeOf(want, asked, f, part[`toe.${other}`])[1] < floor + 0.028;
    const give = roomFor(now, side, goal, at, stands);
    for (const m of [now, person])
      for (let i = 0; i < give.length; i += 1)
        m.hips[i] = (m.hips[i] as number) + (give[i] as number);
  }
  const was = placesOf(person);
  /* Recorded people look where they like. Ours look where they were told to. */
  const looked = copied(now);
  blendJoint(now, part.neck, looked, asked, 0.6 * watching);
  for (const j of [part.head, ...below(rig, part.head)])
    blendJoint(now, j, looked, asked, watching);
  for (const side of SIDES) {
    const [shin, foot, toe] = (['shin', 'foot', 'toe'] as const).map(
      (one) => part[`${one}.${side}`],
    ) as [number, number, number];
    const stands = soften(
      Float64Array.from({ length: frames }, (_, f) =>
        clamp((floor + 0.038 - placeOf(want, asked, f, toe)[1]) / 0.03, 0, 1),
      ),
      1.5,
    );
    const lands: Lands = {
      asked,
      much: Float64Array.from({ length: frames }, (_, f) =>
        landing !== undefined && ofLeg(landing) && landing.side === side
          ? Math.exp(-0.5 * ((f - at - 1) / 3.5) ** 2)
          : 0,
      ),
    };
    const lies = (rig.at[foot * 3 + 1] as number) - 0.01;
    const goal = flatten(frames, (f) => {
      const w = Math.max(stands[f] as number, lands.much[f] as number, air);
      const place = plus(
        times(placeOf(was, person, f, foot), 1 - w),
        placeOf(want, asked, f, foot),
        w,
      );
      /* One that goes along the floor to sweep is on its side, and that is thicker than a sole. */
      place[1] = Math.max(place[1], lies + 0.032 * (lands.much[f] as number));
      return place;
    });
    const to = (f: number): V => vec(goal, f * 3);
    now = reachLeg(now, side, to, kneeOf(person, now, side, to, lands));
    const bent = anklesOf(asked, side);
    const free = copied(now);
    for (let f = 0; f < frames; f += 1) {
      /* In the air a foot hangs off its leg, wherever the leg has gone. The one that lands is bent as it was asked to be. */
      const hung = joined(
        turnAt(now, f, shin),
        joined(back(turnAt(person, f, shin)), turnAt(person, f, foot)),
      );
      const told = joined(turnAt(now, f, shin), bent(f));
      setTurn(free, f, foot, between(hung, told, Math.max(lands.much[f] as number, air)));
    }
    /* Standing, its sole is as flat as it was asked to be, but it points where this leg points it. */
    const [mine, theirs] = [towardOf(free, side), towardOf(asked, side)];
    const by = steady(
      mine.map((x, f) => x - (theirs[f] as number)),
      stands,
    );
    for (let f = 0; f < frames; f += 1) {
      const flat = joined(about([0, 1, 0], by[f] as number), turnAt(asked, f, foot));
      const sole = between(turnAt(free, f, foot), flat, stands[f] as number);
      setTurn(now, f, foot, sole);
      setTurn(
        now,
        f,
        toe,
        joined(sole, joined(back(turnAt(asked, f, foot)), turnAt(asked, f, toe))),
      );
    }
  }
  if (landing?.limb === 'hand') {
    const { side } = landing;
    const wrist = part[`hand.${side}`];
    const before = now;
    const p = placesOf(before);
    const elbow = bendOf(before, p, ARM, side);
    now = reachArm(
      before,
      side,
      (f) => {
        const w = Math.exp(-0.5 * ((f - at - 1) / 3) ** 2);
        return plus(times(placeOf(p, before, f, wrist), 1 - w), placeOf(want, asked, f, wrist), w);
      },
      (f) => unit(vec(elbow, f * 3)),
    );
  }
  return now;
}
export type { PersonRig };
