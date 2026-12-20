/**
 * What was posed, done by real people: for as long as it fits, one person's own movement from frame to frame, and then the
 * next one's where the two are most alike.
 *
 * Every other frame of the movement asks who was nearest to it, in where everything is and in how it goes. Of those the one
 * way through is taken that stays nearest to what was asked: going on with what somebody was doing is free, at up to three times
 * their speed, and leaving them for somebody else costs.
 */
import type { Crowd } from './crowd.ts';
import { MARKS, PACE, POSE, askedOf, headingOf, mirroredAsk, mirroredWeights } from './crowd.ts';
import { soften } from './evened.ts';
import type { Movement } from './movement.ts';
import { below, copied, placeFrame, setTurn, still, turnAt } from './movement.ts';
import type { Side } from './person.ts';
import { SIDES } from './person.ts';
import { RECORDED } from './recordings.ts';
import type { Q, V } from './turns.ts';
import { about, back, joined, quat, tidy } from './turns.ts';

/** How much each mark counts. Elbows and knees hardly do: they are what is wanted from somebody real. */
const COUNTS: Partial<Record<(typeof MARKS)[number], number>> = {
  'forearm.L': 0.3,
  'forearm.R': 0.3,
  'shin.L': 0.35,
  'shin.R': 0.35,
  'foot.L': 1.5,
  'foot.R': 1.5,
  head: 1.2,
  'upperArm.L': 1.1,
  'upperArm.R': 1.1,
};
const HIPS_UP = 1.4;
const HIPS_PACE = 1.5;
/** How much a frame's pace counts beside its place: a tenth of a second of it, and a little over half. */
const AHEAD = 0.1 * 30 * 0.55;
/** How many are looked at on each frame beside whoever was good on the frames about it. */
const NEAR = 40;
/** What it costs to leave somebody for somebody else. */
const LEAVE = 0.004;
/** Frames of theirs that two people both go on for where one takes over from the other. */
const OVER = 3;

/** What lands, as a blow or a step does, and on which frame. */
export interface Landing {
  /** A knee or an elbow lands with its limb folded, so nothing about that limb is made to go out. */
  readonly limb: 'hand' | 'foot' | 'knee' | 'elbow';
  readonly side: Side;
  readonly frame: number;
  /** A foot that comes down on its sole and stays there, as a stamp does, and not one that goes out on a straight leg. */
  readonly stamps?: boolean;
}

/** Whether it is a leg that lands, with whichever end of it. */
export const ofLeg = ({ limb }: Landing): boolean => limb === 'foot' || limb === 'knee';

/** The movement somebody who was recorded came nearest to doing, put together out of as few people as it takes. It keeps where the hips are and which way they face, and nothing else is as it was asked: `makeMovement` puts it to its purpose again. */
export function embodied(m: Movement, crowd: Crowd, landing?: Landing): Movement {
  const { rig, frames } = m;
  const asked = askedOf(m, 2);
  /* A frame of theirs is two of ours. */
  const pace = asked.pace.map((x) => x * 2);
  const weights = new Float64Array(frames * POSE);
  for (let f = 0; f < frames; f += 1) {
    const row = weights.subarray(f * POSE, (f + 1) * POSE);
    MARKS.forEach((name, k) => row.fill(COUNTS[name] ?? 1, k * 3, k * 3 + 3));
    row[POSE - 1] = HIPS_UP;
    if (landing !== undefined) {
      const lands = Math.exp(-0.5 * ((f - landing.frame) / 4.5) ** 2);
      const leg = ofLeg(landing);
      const what = `${leg ? 'foot' : 'hand'}.${landing.side}` as const;
      const add = (name: (typeof MARKS)[number], by: (x: number) => number): void => {
        const k = MARKS.indexOf(name) * 3;
        for (let c = k; c < k + 3; c += 1) row[c] = by(row[c] as number);
      };
      add(what, (x) => x + 3 * lands);
      /* What the free arms do is theirs to say. */
      for (const s of SIDES)
        if (`hand.${s}` !== what) add(`hand.${s}`, (x) => x * (leg ? 0.45 : 0.7));
    }
    const mean = row.reduce((a, b) => a + b, 0) / POSE;
    for (let c = 0; c < POSE; c += 1) row[c] = (row[c] as number) / mean;
  }
  const n = Math.ceil(frames / 2);
  const half = (row: Float64Array, each: number): Float64Array => {
    const out = new Float64Array(n * each);
    for (let i = 0; i < n; i += 1)
      out.set(row.subarray(i * 2 * each, (i * 2 + 1) * each), i * each);
    return out;
  };
  const way = wayThrough(crowd, half(asked.pose, POSE), half(pace, PACE), half(weights, POSE), n);
  const told = follow(crowd, way, frames);

  /* Their heading is not ours: each pose is told from its own hips and turned to where ours face. */
  const out = copied(m);
  const one = still(rig, 1);
  const places = new Float64Array(rig.joints.length * 3);
  const parts = new Set<number>([...Object.values(rig.part), ...rig.spine.map(([j]) => j)]);
  const fingers = SIDES.flatMap((s) =>
    below(rig, rig.part[`hand.${s}`]).map((j) => [j, rig.part[`hand.${s}`]] as const),
  );
  const loose = rig.joints.flatMap((_, j) => (parts.has(j) ? [] : [j]));
  const each = RECORDED.length * 4;
  for (let f = 0; f < frames; f += 1) {
    crowd.turnsInto((k) => quat(told, f * each + k * 4), one, 0);
    placeFrame(one, 0, places, 0);
    const turn = about([0, 1, 0], (asked.heading[f] as number) - headingOf(places, 0, rig));
    for (let j = 0; j < rig.joints.length; j += 1)
      setTurn(out, f, j, joined(turn, turnAt(one, 0, j)));
    /* What nobody recorded is as it was posed, in whatever it hangs from: fingers in a hand, eyes in a head. */
    for (const [j, from] of [
      ...fingers,
      ...loose.map((j) => [j, rig.carrier[j] as number] as const),
    ])
      setTurn(
        out,
        f,
        j,
        joined(turnAt(out, f, from), joined(back(turnAt(m, f, from)), turnAt(m, f, j))),
      );
  }
  return out;
}

/** The forty nearest to one frame asked for, of everybody and of their mirror images. */
function nearest(
  crowd: Crowd,
  pose: Float64Array,
  pace: Float64Array,
  weigh: Float64Array,
  weighPace: Float64Array,
  first: number,
  into: number[],
  costs: number[],
): void {
  const { frames } = crowd;
  const [a, b] = [crowd.pose, crowd.pace];
  const [poses, paces] = [pose.length, pace.length];
  for (let i = 0; i < frames; i += 1) {
    const most = costs.length < NEAR ? Infinity : (costs[NEAR - 1] as number);
    let sum = 0;
    let o = i * poses;
    for (let c = 0; c < poses; c += 1) {
      const d = (a[o + c] as number) - (pose[c] as number);
      sum += d * d * (weigh[c] as number);
    }
    if (sum >= most) continue;
    o = i * paces;
    for (let c = 0; c < paces && sum < most; c += 1) {
      const d = (b[o + c] as number) - (pace[c] as number);
      sum += d * d * (weighPace[c] as number);
    }
    if (sum >= most) continue;
    let k = Math.min(costs.length, NEAR - 1);
    while (k > 0 && (costs[k - 1] as number) > sum) {
      costs[k] = costs[k - 1] as number;
      into[k] = into[k - 1] as number;
      k -= 1;
    }
    costs[k] = sum;
    into[k] = first + i;
  }
}

interface Row {
  readonly here: Float64Array;
  readonly go: Float64Array;
  /** Where its marks will be a frame on. */
  readonly next: Float64Array;
}

/** How far somebody's next moment is from another's pose, given up on once it is more than `most`. */
function leap(here: Float64Array, next: Float64Array, most: number): number {
  let sum = 0;
  const enough = (most * here.length) / 2.5;
  for (let c = 0; c < here.length; c += 1) {
    const d = (here[c] as number) - (next[c] as number);
    sum += d * d;
    if (sum > enough) return Infinity;
  }
  return (sum / here.length) * 2.5;
}

function wayThrough(
  crowd: Crowd,
  pose: Float64Array,
  pace: Float64Array,
  weigh: Float64Array,
  n: number,
): Int32Array {
  const all = crowd.frames;
  const weighPace = new Float64Array(n * PACE);
  for (let f = 0; f < n; f += 1) {
    const at = f * PACE;
    for (let c = 0; c < 3; c += 1) weighPace[at + c] = HIPS_PACE * AHEAD * AHEAD;
    for (let c = 0; c < POSE - 1; c += 1)
      weighPace[at + 3 + c] = (weigh[f * POSE + c] as number) * AHEAD * AHEAD;
  }
  const swapped = {
    pose: mirroredAsk(pose, false),
    pace: mirroredAsk(pace, true),
    weigh: mirroredWeights(weigh, POSE),
    weighPace: shifted(weighPace),
  };
  const row = (x: Float64Array, f: number, each: number): Float64Array =>
    x.subarray(f * each, (f + 1) * each);
  const tops = Array.from({ length: n }, (_, f) => {
    const [into, costs]: [number[], number[]] = [[], []];
    nearest(
      crowd,
      row(pose, f, POSE),
      row(pace, f, PACE),
      row(weigh, f, POSE),
      row(weighPace, f, PACE),
      0,
      into,
      costs,
    );
    nearest(
      crowd,
      row(swapped.pose, f, POSE),
      row(swapped.pace, f, PACE),
      row(swapped.weigh, f, POSE),
      row(swapped.weighPace, f, PACE),
      all,
      into,
      costs,
    );
    return into;
  });
  const runOf = (i: number): number => (crowd.run[i % all] as number) + (i < all ? 0 : 1e6);
  const going = (i: number, by: number): number | null => {
    const to = i + by;
    return to >= 0 && to < all * 2 && runOf(to) === runOf(i) ? to : null;
  };
  const nodes = tops.map((top, f) => {
    const found = new Set(top);
    const add = (from: readonly number[] | undefined, ...bys: number[]): void => {
      for (const i of from ?? [])
        for (const by of bys) {
          const to = going(i, by);
          if (to !== null) found.add(to);
        }
    };
    for (const by of [1, 2, 3]) {
      add(tops[f - by], by, 2 * by);
      add(tops[f + by], -by, -2 * by);
    }
    return Int32Array.from([...found].sort((a, b) => a - b));
  });
  /* Each node's own pose and where it is going, its mirror image made here where it is one. */
  const seen = (i: number, row_: Float32Array, each: number, hipsFirst: boolean): Float64Array => {
    const at = (i % all) * each;
    const own = Float64Array.from(row_.subarray(at, at + each));
    return i < all ? own : mirroredAsk(own, hipsFirst);
  };
  const rows = nodes.map((list) =>
    Array.from(list, (i) => {
      const here = seen(i, crowd.pose, POSE, false);
      const go = seen(i, crowd.pace, PACE, true);
      const next = here.slice();
      for (let c = 0; c < POSE - 1; c += 1) next[c] = (next[c] as number) + (go[3 + c] as number);
      return { here, go, next };
    }),
  );
  const cost = (f: number, k: number): number => {
    const { here, go } = (rows[f] as (typeof rows)[number])[k] as Row;
    let sum = 0;
    for (let c = 0; c < POSE; c += 1)
      sum +=
        ((here[c] as number) - (pose[f * POSE + c] as number)) ** 2 *
        (weigh[f * POSE + c] as number);
    for (let c = 0; c < PACE; c += 1)
      sum +=
        ((go[c] as number) - (pace[f * PACE + c] as number)) ** 2 *
        (weighPace[f * PACE + c] as number);
    return sum / POSE;
  };
  let best = Float64Array.from(nodes[0] as Int32Array, (_, k) => cost(0, k));
  const came: Int32Array[] = [new Int32Array(0)];
  const STEP = [0.5, 0, 0.1, 0.35];
  for (let f = 1; f < n; f += 1) {
    const [a, b] = [nodes[f - 1] as Int32Array, nodes[f] as Int32Array];
    const [ra, rb] = [rows[f - 1] as (typeof rows)[number], rows[f] as (typeof rows)[number]];
    const [next, from] = [new Float64Array(b.length), new Int32Array(b.length)];
    /* The best of them first: once what it took to get to one is more than the best way found, so it is for the rest. */
    const order = Array.from(a, (_, i) => i).sort(
      (i, j) => (best[i] as number) - (best[j] as number),
    );
    for (let k = 0; k < b.length; k += 1) {
      const to = b[k] as number;
      const { here } = rb[k] as Row;
      let least = Infinity;
      for (const i of order) {
        const was = best[i] as number;
        if (was >= least) break;
        const on = to - (a[i] as number);
        let step = 0;
        if (on >= 0 && on <= 3 && runOf(to) === runOf(a[i] as number))
          step = (STEP[on] as number) * LEAVE;
        else step = LEAVE + leap(here, (ra[i] as Row).next, least - was - LEAVE);
        if (was + step < least) {
          least = was + step;
          from[k] = i;
        }
      }
      next[k] = least + cost(f, k);
    }
    best = next;
    came.push(from);
  }
  let at = best.indexOf(Math.min(...best));
  const way = new Int32Array(n);
  for (let f = n - 1; f >= 0; f -= 1) {
    way[f] = (nodes[f] as Int32Array)[at] as number;
    if (f > 0) at = (came[f] as Int32Array)[at] as number;
  }
  return way;
}
const shifted = (row: Float64Array): Float64Array => {
  /* The hips come first in a pace and are nobody's side. */
  const out = row.slice();
  for (let f = 0; f < row.length; f += PACE)
    out.set(mirroredWeights(row.slice(f + 3, f + PACE), PACE - 3), f + 3);
  return out;
};

/** Everybody who was followed, one fading into the next, as each part's turn at sixty frames a second. */
function follow(crowd: Crowd, way: Int32Array, frames: number): Float64Array {
  const all = crowd.frames;
  const n = way.length;
  const { starts } = crowd.recordings;
  const cuts = [0];
  for (let f = 1; f < n; f += 1) {
    const [a, b] = [way[f - 1] as number, way[f] as number];
    const same = a < all === b < all && crowd.run[a % all] === crowd.run[b % all];
    if (!same || b < a || b > a + 3) cuts.push(f);
  }
  cuts.push(n);
  const each = RECORDED.length * 4;
  const out = new Float64Array(frames * each);
  for (let c = 0; c + 1 < cuts.length; c += 1) {
    const [a, b] = [cuts[c] as number, cuts[c + 1] as number];
    const [lo, hi] = [Math.max(0, a - OVER), Math.min(n, b + OVER)];
    const first = way[a] as number;
    const side = first < all ? 0 : all;
    const r = crowd.run[first % all] as number;
    const [least, most] = [(starts[r] as number) + side, (starts[r + 1] as number) - 1 + side];
    /* Before its first frame and after its last somebody is taken to have gone on at their own speed. */
    const who = Array.from({ length: hi - lo }, (_, k) => {
      const f = lo + k;
      const i =
        f < a ? first - (a - f) : f < b ? (way[f] as number) : (way[b - 1] as number) + (f - b + 1);
      return Math.min(most, Math.max(least, i));
    });
    for (let f = 2 * lo; f < Math.min(frames, 2 * hi); f += 1) {
      const t = Math.min(Math.max(f / 2 - lo, 0), who.length - 1);
      const j = Math.min(Math.floor(t), Math.max(who.length - 2, 0));
      const u = t - j;
      const rise = a === 0 ? 1 : Math.min(1, Math.max(0.001, (f / 2 - (a - OVER)) / (2 * OVER)));
      const fall = b === n ? 1 : Math.min(1, Math.max(0.001, (b + OVER - f / 2) / (2 * OVER)));
      const g = (rise * fall) ** 2 * (3 - 2 * rise * fall);
      for (let k = 0; k < RECORDED.length; k += 1) {
        const p = crowd.turn(who[j] as number, k);
        const q = crowd.turn(who[Math.min(j + 1, who.length - 1)] as number, k);
        const near = dot4(p, q) < 0 ? -1 : 1;
        const e = p.map((x, i) => x + ((q[i] as number) * near - x) * u) as Q;
        const o = f * each + k * 4;
        const sign = dot4(quat(out, o), e) < 0 ? -g : g;
        for (let i = 0; i < 4; i += 1)
          out[o + i] = (out[o + i] as number) + (e[i] as number) * sign;
      }
    }
  }
  for (let k = 0; k < RECORDED.length; k += 1)
    for (let f = 0; f < frames; f += 1) {
      const o = f * each + k * 4;
      const q = tidy(quat(out, o));
      const was = f > 0 ? quat(out, o - each) : q;
      out.set(dot4(q, was) < 0 ? (q.map((x) => -x) as Q) : q, o);
    }
  return soften(out, 1.2, each);
}
const dot4 = (a: Q, b: Q): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export type { V };
