/**
 * Which way a leg faces, and where it stops.
 *
 * A knee points where its hip has turned it and a foot goes along with it, so when an ankle is put somewhere else the leg is
 * swung there and keeps its own roll. Asking for the old knee's direction in a new place does not work: a leg that has swung far
 * enough has that direction running down the middle of it, and turns back to front.
 */
import { soften, widest } from './evened.ts';
import type { Movement } from './movement.ts';
import { copied, ownTurns, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import type { PersonRig, Side } from './person.ts';
import { SIDES, spanOf } from './person.ts';
import { reachLeg } from './reach.ts';
import type { Q, V } from './turns.ts';
import {
  DEG,
  RAD,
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
  quat,
  smooth,
  times,
  turned,
  twistOf,
  unit,
  unwound,
  vec,
} from './turns.ts';

/** Degrees a hip turns a straight leg round itself, and an ankle a foot, before somebody is hurt. */
const HIP = 48;
const ANKLE = 38;
/** And this far round a hip is not strained but wrong: a knee that went by way of behind them, or a marker that was lost. The foot
 * was wrong with it, so it is not a foot that stands and is to be left as it is. */
const LOST = HIP + 40;
/** How bent a knee still is when a kick is all the way out, and the least a standing one is. Measured on real kicks: half of
 * them are under 7 degrees and nine in ten under 24. */
const OUT = 9;
const STANDS = 14;
/** How many frames a leg takes to go out from folded: a knee opens by some 25 degrees in a sixtieth of a second, and no more. */
const OPENS = 6;

const ankleOf = (m: Movement, side: Side): number => m.rig.part[`foot.${side}`];
/** Which way the front of a thigh faces. */
const aheadOf = (m: Movement, f: number, side: Side): V => {
  const j = m.rig.part[`thigh.${side}`];
  return turned(joined(turnAt(m, f, j), m.rig.axes[j] as Q), [0, 0, 1]);
};

/** A foot's part in a landing on each frame, 0 to 1, and how it was asked to be. */
export interface Lands {
  readonly asked: Movement;
  readonly much: Float64Array;
}

/**
 * Where the knee points once `now`'s leg has been swung to put its ankle at `goal`, going by how `real` held that leg. As a
 * kick lands the hip turns over toward how it was asked to be, 44 degrees at the farthest: that is what makes it a round kick
 * and not a push.
 */
export function kneeOf(
  real: Movement,
  now: Movement,
  side: Side,
  goal: (f: number) => V,
  lands?: Lands,
): (f: number) => V {
  const { rig, frames } = now;
  const thigh = rig.part[`thigh.${side}`];
  const p = placesOf(real);
  const q = placesOf(now);
  const ways: V[] = [];
  const along: V[] = [];
  for (let f = 0; f < frames; f += 1) {
    const hips = joined(turnAt(now, f, rig.part.hips), back(turnAt(real, f, rig.part.hips)));
    const was = turned(
      hips,
      unit(minus(placeOf(p, real, f, ankleOf(real, side)), placeOf(p, real, f, thigh))),
    );
    const to = unit(minus(goal(f), placeOf(q, now, f, thigh)));
    ways.push(turned(onto(was, to), turned(hips, aheadOf(real, f, side))));
    along.push(to);
  }
  if (lands === undefined || Math.max(...lands.much) < 0.01) return (f) => ways[f] as V;
  const flats = ways.map((way, f) => unit(across(way, along[f] as V)));
  const by = Float64Array.from({ length: frames }, (_, f) => {
    const [to, a] = [along[f] as V, flats[f] as V];
    const b = unit(across(aheadOf(lands.asked, f, side), to));
    const turn = Math.atan2(dot(cross(a, b), to), dot(a, b));
    /* One that was asked for back to front is not asked for at all. */
    const asked = Math.abs(turn) < 130 * RAD ? clamp(turn, -44 * RAD, 44 * RAD) : 0;
    /* And where somebody real turned over farther than that, they know better. */
    return asked * (lands.much[f] as number) * clamp((a[1] - b[1] + 0.02) / 0.1, 0, 1);
  });
  const even = soften(by, 1.2);
  return (f) => turned(about(along[f] as V, even[f] as number), flats[f] as V);
}

/**
 * How far the hips have to give for a kick to land on a leg that is straight. The foot goes where the movement says, so with
 * the hips too near there is nothing for the knee to do but fold. There as it lands, held while it is out, and home again after.
 */
export function roomFor(
  m: Movement,
  side: Side,
  goal: (f: number) => V,
  at: number,
  stands: boolean,
  most = 0.3,
): Float64Array {
  const { rig, frames } = m;
  const other = side === 'L' ? 'R' : 'L';
  const reach = (s: Side, bent: number): number => {
    const [a, b] = [spanOf(rig, `thigh.${s}`, `shin.${s}`), spanOf(rig, `shin.${s}`, `foot.${s}`)];
    return Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(bent * RAD));
  };
  const [far, held] = [reach(side, OUT), reach(other, STANDS)];
  const p = placesOf(m);
  const f = Math.min(frames - 1, at + 1);
  const [hip, its, foot] = [
    placeOf(p, m, f, rig.part[`thigh.${side}`]),
    placeOf(p, m, f, rig.part[`thigh.${other}`]),
    placeOf(p, m, f, ankleOf(m, other)),
  ];
  let give: V = [0, 0, 0];
  for (let go = 0; go < 60; go += 1) {
    const leg = minus(minus(goal(f), hip), give);
    const short = far - long(leg);
    if (short > 0) give = plus(give, unit(leg), -short);
    /* A standing leg only goes so far, and nobody goes down through the floor for a kick. */
    if (stands) {
      const over = minus(plus(its, give), foot);
      if (long(over) > held) give = minus(plus(foot, unit(over), held), its);
    }
    give[1] = clamp(give[1], -0.1, 0.06);
    if (long(give) > most) give = times(unit(give), most);
  }
  const out = new Float64Array(frames * 3);
  for (let g = 0; g < frames; g += 1)
    out.set(times(give, smooth((g - at + 7) / 7) * (1 - smooth((g - at - 4) / 14))), g * 3);
  return out;
}

const restWay = (rig: PersonRig, a: number, b: number): V =>
  unit(minus(vec(rig.at, b * 3), vec(rig.at, a * 3)));

/** How a foot is bent on its shin, with no more turn round the shin than an ankle has. */
export function anklesOf(m: Movement, side: Side, most = ANKLE * 0.6): (f: number) => Q {
  const { rig } = m;
  const [shin, foot] = [rig.part[`shin.${side}`], ankleOf(m, side)];
  const axis = restWay(rig, shin, foot);
  return (f) => {
    const q = joined(back(turnAt(m, f, shin)), turnAt(m, f, foot));
    const a = twistOf(q, axis);
    return joined(q, about(axis, clamp(a, -most * RAD, most * RAD) - a));
  };
}

/** A joint's turn round its own bone on each frame, in degrees, always the short way. */
function twists(m: Movement, j: number, axis: V): Float64Array {
  const own = ownTurns(m);
  const n = m.rig.joints.length;
  return Float64Array.from(
    { length: m.frames },
    (_, f) => DEG * twistOf(quat(own, (f * n + j) * 4), axis),
  );
}

/** How far round a hip is to be on each frame, in radians, and the frames where how it was is wrong and not only too far. */
function hipGoes(
  m: Movement,
  side: Side,
  hips: Float64Array,
  ankle: Float64Array,
  believed: Float64Array,
): { readonly goes: Float64Array; readonly lost: ReadonlySet<number> } {
  const { rig, frames } = m;
  const [parent, hip] = [rig.part.hips, rig.part[`thigh.${side}`]];
  const thighWay = restWay(rig, hip, rig.part[`shin.${side}`]);
  const lost = new Set<number>();
  const goes = Float64Array.from({ length: frames }, (_, f) => {
    const [a, h] = [ankle[f] as number, hips[f] as number];
    const over = (a - clamp(a, -ANKLE, ANKLE)) * (believed[f] as number);
    /* Folded right up against the chest, a thigh has no round to measure. */
    const q = joined(back(turnAt(m, f, parent)), turnAt(m, f, hip));
    const folded =
      2 * DEG * Math.acos(clamp(Math.hypot(dot([q[0], q[1], q[2]], thighWay), q[3]), 0, 1));
    const told = clamp((135 - folded) / 25, 0, 1);
    if (told > 0 && Math.abs(h) > LOST) lost.add(f);
    return (h + (clamp(h + over, -HIP, HIP) - h) * told) * RAD;
  });
  return { goes, lost };
}

/** What an ankle cannot turn its hip does, as far as a hip goes; what is left over the foot gives up. */
export function sharedLegs(m: Movement): Movement {
  return SIDES.reduce(shared, m);
}
function shared(m: Movement, side: Side): Movement {
  const { rig, frames } = m;
  const [hip, knee, foot, toe] = (['thigh', 'shin', 'foot', 'toe'] as const).map(
    (one) => rig.part[`${one}.${side}`],
  ) as [number, number, number, number];
  const [thighWay, shinWay] = [restWay(rig, hip, knee), restWay(rig, knee, foot)];
  const ankle = twists(m, foot, shinWay);
  const hips = twists(m, hip, thighWay);
  const size = (x: Float64Array): number => x.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
  if (size(ankle) < ANKLE && size(hips) < HIP) return m;
  /* Past a right angle it is not a leg that has been left behind: the foot is on back to front, and it is the foot that gives. */
  const believed = ankle.map((a) => clamp((115 - Math.abs(a)) / 25, 0, 1));
  const { goes, lost } = hipGoes(m, side, hips, ankle, believed);
  /*
   * How the hip was and how it is to be, each followed the short way, and what is between them made even. A limb that goes right
   * round in a sweep or a somersault is a whole turn farther in the one and not in the other, which nobody sees. To take one count
   * of turns off all of it held such a leg at its limit for as long as it was on the other side of that turn; and to even out what is
   * between them told the short way has it halfway to back to front where the two sides meet.
   */
  const was = unwound(hips.map((x) => x * RAD));
  const by = soften(
    unwound(goes).map((x, f) => x - (was[f] as number)),
    1.2,
  );
  const along = soften(
    Float64Array.from({ length: frames }, (_, f) => (lost.has(f) ? 1 : 0)),
    0.6,
  );
  const p = placesOf(m);
  const out = copied(m);
  for (let f = 0; f < frames; f += 1) {
    const roll = about(unit(minus(placeOf(p, m, f, foot), placeOf(p, m, f, hip))), by[f] as number);
    for (const j of [hip, knee]) setTurn(out, f, j, joined(roll, turnAt(m, f, j)));
    /* A foot stays as it stands while its leg is put right over it, but one that went round with a leg comes back with it. */
    if ((along[f] as number) > 0.001)
      for (const j of [foot, toe]) {
        const stood = turnAt(m, f, j);
        setTurn(out, f, j, between(stood, joined(roll, stood), along[f] as number));
      }
  }
  const left = twists(out, foot, shinWay);
  const hung = anklesOf(out, side, ANKLE);
  const floor = rig.at[toe * 3 + 1] as number;
  for (let f = 0; f < frames; f += 1) {
    /* A sole that is on the floor stays flat on it and turns there; in the air the foot turns on its shin. */
    const down =
      clamp((floor + 0.028 - placeOf(p, m, f, toe)[1]) / 0.03, 0, 1) * (believed[f] as number);
    const over = (left[f] as number) - clamp(left[f] as number, -ANKLE, ANKLE);
    const flat = joined(about([0, 1, 0], over * RAD), turnAt(out, f, foot));
    const toes = joined(back(turnAt(out, f, foot)), turnAt(out, f, toe));
    const now = between(joined(turnAt(out, f, knee), hung(f)), flat, down);
    setTurn(out, f, foot, now);
    setTurn(out, f, toe, joined(now, toes));
  }
  return out;
}

/**
 * A kick goes out over several frames, the thigh first and the shin after it, fastest just before it lands. Left to two poses a
 * couple of frames apart it opens all at once, and looks like something on a spring. `at`: the frame it lands on.
 */
export function unfolded(m: Movement, side: Side, at: number): Movement {
  const { rig, frames } = m;
  const [a, b] = [Math.max(1, at - OPENS), at + 1];
  if (b >= frames) return m;
  const [thigh, shin, foot, toe] = (['thigh', 'shin', 'foot', 'toe'] as const).map(
    (one) => rig.part[`${one}.${side}`],
  ) as [number, number, number, number];
  const [up, low] = [
    spanOf(rig, `thigh.${side}`, `shin.${side}`),
    spanOf(rig, `shin.${side}`, `foot.${side}`),
  ];
  const p = placesOf(m);
  const leg = (f: number): V => minus(placeOf(p, m, f, foot), placeOf(p, m, f, thigh));
  const bends = (d: number): number =>
    180 - DEG * Math.acos(clamp((up * up + low * low - d * d) / (2 * up * low), -1, 1));
  const reach = (q: number): number =>
    Math.sqrt(up * up + low * low + 2 * up * low * Math.cos(q * RAD));
  const from = bends(long(leg(a)));
  const to = Math.min(OUT, bends(long(leg(b))));
  /* The way it goes is its own, only begun sooner: a leg that comes round with a turn goes on coming round with it. */
  const ways = soften(
    flatten(frames, (f) => unit(leg(f))),
    1.7,
    3,
  );
  const goal = flatten(frames, (f) => placeOf(p, m, f, foot));
  for (let f = Math.max(1, a - 2); f < b; f += 1) {
    const t = clamp((f - a) / (b - a), 0, 1);
    const out = 0.45 * t + 0.55 * t * t;
    const begun = clamp((f - a + 3) / 4, 0, 1);
    const last = clamp((f - at + 2) / 3, 0, 1);
    const way = unit(plus(times(vec(ways, f * 3), 1 - last), unit(leg(f)), last));
    const asked = plus(
      placeOf(p, m, f, thigh),
      way,
      f > a ? reach(from + (to - from) * out) : long(leg(f)),
    );
    goal.set(plus(times(placeOf(p, m, f, foot), 1 - begun), asked, begun), f * 3);
  }
  const want = (f: number): V => vec(goal, f * 3);
  const now = reachLeg(m, side, want, kneeOf(m, m, side, want));
  /* The foot goes along with its shin. */
  for (let f = Math.max(0, a - 2); f < b; f += 1)
    for (const j of [foot, toe])
      setTurn(
        now,
        f,
        j,
        joined(turnAt(now, f, shin), joined(back(turnAt(m, f, shin)), turnAt(m, f, j))),
      );
  return now;
}
export const flatten = (n: number, of: (f: number) => V): Float64Array => {
  const out = new Float64Array(n * 3);
  for (let f = 0; f < n; f += 1) out.set(of(f), f * 3);
  return out;
};

/**
 * The feet, after a body has been turned toward the way it stands. Turning only the joints carries a foot along with the hips,
 * so one that was standing still slides: it is put back where it was, or as much of the way to where it will stand as the rest
 * of the body has gone, `share` a frame.
 */
export function planted(
  m: Movement,
  was: (f: number, j: number) => V,
  stood: (f: number, j: number) => V,
  share: ArrayLike<number>,
): Movement {
  return SIDES.reduce((now, side) => {
    const { part } = now.rig;
    const foot = part[`foot.${side}`];
    const p = placesOf(now);
    const goal = (f: number): V => {
      const w = share[f] as number;
      return w > 0 ? plus(times(was(f, foot), 1 - w), stood(f, foot), w) : placeOf(p, now, f, foot);
    };
    const next = reachLeg(now, side, goal, kneeOf(now, now, side, goal));
    const out = copied(now);
    for (let f = 0; f < now.frames; f += 1)
      if ((share[f] as number) > 0)
        for (const j of [part[`thigh.${side}`], part[`shin.${side}`]])
          setTurn(out, f, j, turnAt(next, f, j));
    return out;
  }, m);
}

export interface Grounding {
  /** A foot that goes along the floor because that is what it is for, and when it lands. */
  readonly sweeps?: { readonly side: Side; readonly frame: number } | undefined;
  readonly loop?: boolean;
  /** Whoever lies on the floor drags their feet over it. */
  readonly lies?: boolean;
}

/** No foot under the floor, and none that is dragged over it: one that goes somewhere is picked up for it. */
export function grounded(
  m: Movement,
  { sweeps, loop = false, lies = false }: Grounding = {},
): Movement {
  return SIDES.reduce(
    (now, side) => lifted(now, side, sweeps?.side === side ? sweeps.frame : null, loop, lies),
    m,
  );
}
function lifted(
  m: Movement,
  side: Side,
  sweeps: number | null,
  loop: boolean,
  lies: boolean,
): Movement {
  const { rig, frames } = m;
  const [shin, foot, toe] = (['shin', 'foot', 'toe'] as const).map(
    (one) => rig.part[`${one}.${side}`],
  ) as [number, number, number];
  const [sole, heel] = [rig.at[toe * 3 + 1] as number, rig.at[foot * 3 + 1] as number];
  const p = placesOf(m);
  const low = Float64Array.from({ length: frames }, (_, f) =>
    Math.min(placeOf(p, m, f, toe)[1] - sole, placeOf(p, m, f, foot)[1] - heel * 0.8),
  );
  const need = low.map((x) => Math.max(0, 0.002 - x));
  if (!lies)
    for (let f = 0; f < frames; f += 1) {
      const [a, b] = [Math.max(0, f - 1), Math.min(frames - 1, f + 1)];
      const went = minus(placeOf(p, m, b, toe), placeOf(p, m, a, toe));
      let lift = clamp(
        (Math.hypot(went[0], went[2]) / Math.max(b - a, 1) - 0.022) * 0.75,
        0,
        0.075,
      );
      /* Whatever begins or ends standing does it with both feet down. */
      if (!loop) lift *= clamp(Math.min(f, frames - 1 - f) / 2, 0, 1);
      if (sweeps !== null) lift *= clamp((Math.abs(f - sweeps) - 7) / 5, 0, 1);
      need[f] = Math.max(need[f] as number, lift - (low[f] as number));
    }
  if (Math.max(...need) < 0.002) return m;
  /* Up before it is needed and down after, so that it is a step and not a jolt. */
  let rise = soften(widest(need, 1), lies ? 2.2 : 1.1);
  /* What evening it out took off the top, put back as softly. */
  for (let go = 0; go < 3; go += 1) {
    const more = soften(
      widest(
        need.map((x, f) => Math.max(x - (rise[f] as number), 0)),
        1,
      ),
      1.1,
    );
    rise = rise.map((x, f) => x + (more[f] as number));
  }
  rise = rise.map((x, f) => Math.max(x, (low[f] as number) < 0 ? (need[f] as number) - 0.006 : 0));
  const goal = (f: number): V => plus(placeOf(p, m, f, foot), [0, rise[f] as number, 0]);
  const out = reachLeg(m, side, goal, kneeOf(m, m, side, goal));
  for (let f = 0; f < frames; f += 1) {
    /* Picked up a little it keeps its sole the way it was. Farther, it goes along with its shin. */
    const far = lies ? 1 : clamp(((rise[f] as number) - 0.025) / 0.045, 0, 1);
    const along = joined(turnAt(out, f, shin), back(turnAt(m, f, shin)));
    for (const j of [foot, toe])
      setTurn(out, f, j, between(turnAt(m, f, j), joined(along, turnAt(m, f, j)), far));
  }
  return tipped(out, foot, toe, sole);
}
/** Somebody on their knees cannot lift an ankle any more. The foot lies down on its top. */
function tipped(m: Movement, foot: number, toe: number, sole: number): Movement {
  const p = placesOf(m);
  const ways = Array.from({ length: m.frames }, (_, f) =>
    minus(placeOf(p, m, f, toe), placeOf(p, m, f, foot)),
  );
  const size = long(ways[0] as V);
  const want = Float64Array.from(ways, (way, f) => {
    const ankle = placeOf(p, m, f, foot)[1];
    const least = Math.max(placeOf(p, m, f, toe)[1], sole);
    return Math.asin(clamp((least - ankle) / size, -1, 1)) - Math.asin(clamp(way[1] / size, -1, 1));
  });
  if (Math.max(...want) <= 0.02) return m;
  const even = soften(widest(want, 1), 1.2);
  ways.forEach((way, f) => {
    const by = Math.max(want[f] as number, even[f] as number);
    const level = about(unit(cross(unit([way[0] + 1e-9, 1e-9, way[2] + 1e-9]), [0, 1, 0])), by);
    for (const j of [foot, toe]) setTurn(m, f, j, joined(level, turnAt(m, f, j)));
  });
  return m;
}
