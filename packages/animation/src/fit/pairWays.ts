/**
 * The way two people go out of each other over the whole of a movement. One responsibility: how far and which way each of them is moved in every picture.
 *
 * **Which way out there is differs from throw to throw and within one**: beside each other it is apart, over a shoulder it is up, and with one of them bent round the other it is past them.
 * Drawn apart along the line between their middles, as two who stand are (`KeptApart`), some were forty centimetres off and deeper in each other than before. So at some twenty moments a
 * second every way is tried, each so far, and asked what it costs: trunks in each other, a knee in a belly, a hand that no longer gets to whom it holds, and the way itself. Then of all
 * paths through all moments the one that costs least is taken, at once for all of it, since what is best in a moment may be a leap from the one before.
 *
 * What it gives up is time, a second or two for a pair. What would make it wrong is a movement in which they are meant to go through each other.
 */
import type { PairLegs } from './pairLegs.ts';
import type { BodyTouch } from '../touch/bodyTouch.ts';

/** One of the two, posed for a picture by whoever asks. */
export interface Going {
  readonly touch: BodyTouch;
  readonly at: Float32Array;
  readonly skeleton: { readonly world: Float32Array; readonly joints: readonly unknown[] };
  readonly weight?: number;
}
/** What an arm that holds needs: how far it goes, and from its shoulder to whom it holds as they are posed now; null while it holds nobody. */
export interface Holding {
  readonly by: 0 | 1;
  readonly arm: number;
  /** Whether nobody leans after it: a blow lands or it does not. */
  readonly isExact?: boolean;
  toward(seconds: number): readonly [number, number, number] | null;
}

/** So many moments a second are asked. */
const MOMENTS = 30;
/** How far each way is tried, in metres, and then nearer round the best. */
const FARS = [0.03, 0.07, 0.12, 0.18, 0.25, 0.33];
const NEARER = [0.02, 0.01];
/** Trunks press into each other by so much and a knee that lands by so much, in metres. */
export const PRESS = 0.035;
const LANDS = 0.012;
/** And the thighs of two of whom one holds the other by this much, in metres. */
const THIGHS = 0.027;
/** Whoever has a joint lower than this over the ground is on it, and is not lifted. */
const ON_GROUND = 0.12;
/** What a metre of each costs: of a trunk in the other, and more the deeper it is; of a leg, and of a leg no more than so much of it; of an arm that is too short; of the way; and of the way from one moment to the next, by the square of it. */
const COSTS = {
  trunk: 2,
  deeper: 12,
  leg: 0.5,
  legMost: 0.12,
  limb: 0.5,
  short: 3,
  lands: 2.4,
  way: 0.1,
  goes: 2.2,
};

/** An arm goes no straighter than this share of its length, and what is missing the trunk leans after it, by so much of that: **into whom it was just drawn out of**, so it counts as if it were there already. */
const STRAIGHT = 0.98;
const LEANS = 0.7;
/** Or they are drawn apart by so much more than they need, in metres, and lean into that. */
const SPARE = 0.05;

/** Legs that are out of each other for no longer than this were never apart, in seconds. */
const TOGETHER = 0.15;

/** Eight ways along the ground, the same eight up and down by as much, and straight up and down. How the second goes from the first. */
const WAYS: readonly (readonly [number, number, number])[] = [
  ...Array.from({ length: 24 }, (_, i) => {
    const turn = ((i % 8) * Math.PI) / 4;
    const up = Math.floor(i / 8) - 1;
    const long = Math.hypot(1, up);
    return [Math.cos(turn) / long, up / long, Math.sin(turn) / long] as const;
  }),
  [0, 1, 0],
  [0, -1, 0],
];
type Way = readonly [number, number, number];
const TRIED: readonly Way[] = [
  [0, 0, 0],
  ...FARS.flatMap((far) => WAYS.map((way) => way.map((x) => x * far) as unknown as Way)),
];
const ROUND: readonly Way[] = Array.from({ length: 27 }, (_, i) => [
  (i % 3) - 1,
  (Math.floor(i / 3) % 3) - 1,
  Math.floor(i / 9) - 1,
]);

/** What it costs that a trunk is so deep in the other. */
const pressed = (deep: number): number => {
  const more = Math.max(0, deep - PRESS);
  return COSTS.trunk * more * (1 + COSTS.deeper * more);
};

export class PairWays {
  /** How deep their trunks were in each other at most before anything was done. */
  before = 0;
  /** How much of what an arm is short of is counted as leant already. */
  private leaning = 0;
  /** How much room is left between them for it. */
  private spare = 0;
  private readonly step: number;
  private readonly moments: number;
  /** For every moment and way tried what trunks and legs cost there, which no reach of an arm changes. */
  private readonly known: Float32Array;
  /** And how deep their trunks are in each other there. */
  private readonly depths: Float32Array;
  /** What legs in legs cost there, asked for only where a knee that goes round does not do. */
  private limbs: Float32Array | null = null;
  private stuck: Uint8Array | null = null;
  private isHeld = new Uint8Array(0);
  /** The way that was chosen for trunks, for each moment. What is asked for a leg after that goes no nearer for an arm than this did. */
  private forTrunks: readonly Way[] | null = null;
  private readonly mayLift: Uint8Array;

  constructor(
    private readonly both: readonly [Going, Going],
    private readonly count: number,
    private readonly rate: number,
    private readonly legs: PairLegs,
    private readonly pose: (picture: number) => void,
  ) {
    this.step = Math.max(1, Math.round(rate / MOMENTS));
    this.moments = Math.ceil((count - 1) / this.step) + 1;
    this.known = new Float32Array(this.moments * TRIED.length);
    this.depths = new Float32Array(this.moments * TRIED.length);
    this.mayLift = new Uint8Array(this.moments * 2);
    for (let f = 0; f < count; f += 1) {
      pose(f);
      this.before = Math.max(this.before, this.deep());
    }
    for (let m = 0; m < this.moments; m += 1) {
      this.at(m);
      both.forEach(({ skeleton: { world, joints }, at }, i) => {
        let low = Infinity;
        for (let j = 0; j < joints.length; j += 1)
          low = Math.min(low, (world[j * 16 + 13] as number) + (at[13] as number));
        this.mayLift[m * 2 + i] = low > ON_GROUND ? 1 : 0;
      });
      const [from, to] = [m * TRIED.length, (m + 1) * TRIED.length];
      this.costs(m, TRIED, this.known.subarray(from, to), this.depths.subarray(from, to));
    }
  }

  /** How far each of the two goes in every picture, three numbers each; with arms that may be `lean` metres too short, and whether what they lean after that is counted. Neither is right for every two: in some the lean is what there is room for. */
  choose(
    holds: readonly Holding[],
    lean: number,
    counts: 'nothing' | 'lean' | 'room' = 'nothing',
    stuck: ((picture: number) => boolean) | null = null,
  ): readonly [Float64Array, Float64Array] {
    this.asksLimbs(stuck, holds);
    this.leaning = counts === 'lean' ? LEANS : 0;
    this.spare = counts === 'room' ? SPARE : 0;
    const { moments, count, step } = this;
    let path: Way[] = this.cheapest(
      Array.from({ length: moments }, () => TRIED),
      Array.from({ length: moments }, (_, m) =>
        this.short(
          m,
          TRIED,
          holds,
          lean,
          this.withLimbs(m, this.known.slice(m * TRIED.length, (m + 1) * TRIED.length)),
          this.depths.subarray(m * TRIED.length, (m + 1) * TRIED.length),
        ),
      ),
    );
    for (const by of NEARER) {
      const near = path.map((at) =>
        ROUND.map((one) => at.map((x, c) => x + (one[c] as number) * by) as unknown as Way),
      );
      path = this.cheapest(
        near,
        near.map((ways, m) => {
          this.at(m);
          const depths = new Float32Array(ways.length);
          const costs = this.costs(m, ways, new Float32Array(ways.length), depths);
          if (this.stuck !== null) {
            const limbs = this.limbsOf(m, ways, new Float32Array(ways.length));
            const from = this.excused(m);
            limbs.forEach((x, i) => (costs[i] = (costs[i] as number) + Math.max(0, x - from)));
          }
          return this.short(m, ways, holds, lean, costs, depths);
        }),
      );
    }
    const way = new Float64Array(count * 3);
    for (let f = 0; f < count; f += 1) {
      const m = Math.min(moments - 1, Math.floor(f / step));
      const t = (f - m * step) / step;
      const [from, to] = [path[m] as Way, path[Math.min(moments - 1, m + 1)] as Way];
      for (let c = 0; c < 3; c += 1)
        way[f * 3 + c] = (from[c] as number) + ((to[c] as number) - (from[c] as number)) * t;
    }
    if (stuck === null) this.forTrunks = path;
    const even = evened(evened(way, step), step);
    const [mine, theirs] = this.shares();
    const out = [new Float64Array(count * 3), new Float64Array(count * 3)] as const;
    for (let f = 0; f < count; f += 1) {
      const o = f * 3;
      for (const c of [0, 2]) {
        out[0][o + c] = -(even[o + c] as number) * mine;
        out[1][o + c] = (even[o + c] as number) * theirs;
      }
      /* Nobody is put into the ground: the one goes up or the other. */
      const up = even[o + 1] as number;
      if (up > 0) out[1][o + 1] = up;
      else out[0][o + 1] = -up;
    }
    return out;
  }

  /** Has every way asked what it does to legs in legs, once, and keeps where a knee was not enough. */
  private asksLimbs(stuck: ((picture: number) => boolean) | null, holds: readonly Holding[]): void {
    if (stuck === null) {
      this.stuck = null;
      return;
    }
    const { moments, step, count } = this;
    if (this.limbs === null) {
      this.isHeld = Uint8Array.from({ length: moments }, (_, m) => {
        this.at(m);
        const now = Math.min(count - 1, m * step) / this.rate;
        return holds.some((one) => one.isExact !== true && one.toward(now) !== null) ? 1 : 0;
      });
      this.limbs = new Float32Array(moments * TRIED.length);
      for (let m = 0; m < moments; m += 1) {
        this.at(m);
        this.limbsOf(m, TRIED, this.limbs.subarray(m * TRIED.length, (m + 1) * TRIED.length));
      }
    }
    const { limbs } = this;
    const isIn = Array.from({ length: moments }, (_, m) => (limbs[m * TRIED.length] as number) > 0);
    this.stuck = new Uint8Array(moments);
    /* All of the time their legs are in each other at a stretch, or they go apart for one half of it and together for the other. */
    const near = Math.max(1, Math.round((TOGETHER * this.rate) / step));
    for (let m = 0; m < moments; m += 1) {
      if (!isIn[m]) continue;
      let [to, isStuck] = [m, false];
      for (let k = m; k < moments && k - to <= near; k += 1) if (isIn[k]) to = k;
      for (let f = m * step; f < Math.min(count, (to + 1) * step); f += 1)
        if (stuck(f)) isStuck = true;
      if (isStuck) this.stuck.fill(1, m, to + 1);
      m = to;
    }
  }
  /** What of it is no reason to go anywhere: where a knee does, what was there before; more than that is one everywhere. */
  private excused(moment: number): number {
    if (this.stuck?.[moment] === 1) return 0;
    return this.limbs?.[moment * TRIED.length] ?? 0;
  }
  private withLimbs(moment: number, costs: Float32Array): Float32Array {
    if (this.stuck === null || this.limbs === null) return costs;
    const from = this.excused(moment);
    const own = moment * TRIED.length;
    for (let i = 0; i < costs.length; i += 1)
      costs[i] = (costs[i] as number) + Math.max(0, (this.limbs[own + i] as number) - from);
    return costs;
  }
  /** What legs that are in the other one's cost for each of `ways`, both posed for that moment. */
  private limbsOf(moment: number, ways: readonly Way[], out: Float32Array): Float32Array {
    const free = this.isHeld[moment] === 1 ? THIGHS : LANDS;
    const { at } = this.both[1];
    const from = [at[12], at[13], at[14]] as [number, number, number];
    const own = this.legs.legs.map((leg) => this.legs.deepInLeg(leg));
    ways.forEach(([x, y, z], i) => {
      at[12] = from[0] + x;
      at[13] = from[1] + y;
      at[14] = from[2] + z;
      const long = Math.hypot(x, y, z);
      let sum = 0;
      this.legs.legs.forEach((leg, k) => {
        if ((own[k] as number) + long > free)
          sum += Math.min(COSTS.legMost, Math.max(0, this.legs.deepInLeg(leg) - free));
      });
      out[i] = COSTS.limb * sum;
    });
    [at[12], at[13], at[14]] = from;
    return out;
  }

  /** Whoever is twice as heavy goes half as far, and who weighs nothing here is not moved. */
  private shares(): readonly [number, number] {
    const [mine, theirs] = this.both.map(({ weight = 1 }) => weight) as [number, number];
    if (mine <= 0 && theirs <= 0) return [0, 0];
    const goes = mine > 0 ? (theirs > 0 ? theirs / (mine + theirs) : 1) : 0;
    return [goes, 1 - goes];
  }

  private at(moment: number): void {
    this.pose(Math.min(this.count - 1, moment * this.step));
    this.legs.follow();
  }
  private deep(): number {
    const [a, b] = this.both;
    return a.touch.overlaps({ touch: b.touch, model: b.at, mine: a.at });
  }

  /** What trunks, legs and the way cost for each of `ways`, both posed for that moment. */
  private costs(
    moment: number,
    ways: readonly Way[],
    out: Float32Array,
    depths: Float32Array,
  ): Float32Array {
    const { at } = this.both[1];
    const from = [at[12], at[13], at[14]] as [number, number, number];
    const [goes, other] = this.shares();
    /* A leg that is so far off them is no nearer than that by as much as they go. */
    const leg = this.legs.inTrunk();
    ways.forEach(([x, y, z], i) => {
      const long = Math.hypot(x, y, z);
      const isLifted = Math.abs(y) > 1e-6;
      if (
        (isLifted && this.mayLift[moment * 2 + (y > 0 ? 1 : 0)] === 0) ||
        (long > 0 && goes + other === 0)
      ) {
        out[i] = Infinity;
        return;
      }
      at[12] = from[0] + x;
      at[13] = from[1] + y;
      at[14] = from[2] + z;
      const trunk = this.deep();
      depths[i] = trunk;
      const knee =
        leg + long > LANDS ? Math.min(COSTS.legMost, Math.max(0, this.legs.inTrunk() - LANDS)) : 0;
      out[i] = pressed(trunk) + COSTS.leg * knee + COSTS.way * long;
    });
    [at[12], at[13], at[14]] = from;
    return out;
  }

  /** The same with what an arm costs that no longer gets there. */
  private short(
    moment: number,
    ways: readonly Way[],
    holds: readonly Holding[],
    lean: number,
    out: Float32Array,
    depths: Float32Array,
  ): Float32Array {
    /* How far whoever reaches leans in, by the arm of theirs that is the shortest for it. */
    const leans = new Float32Array(ways.length);
    const f = Math.min(this.count - 1, moment * this.step);
    const went = this.stuck === null ? null : (this.forTrunks?.[moment] ?? null);
    this.pose(f);
    for (const { by, arm, toward, isExact = false } of holds) {
      const to = toward(f / this.rate);
      if (to === null) continue;
      /* The second goes: whom the first holds goes with them, and the second's own shoulder. */
      const sign = by === 0 ? 1 : -1;
      const farBy = (way: Way): number =>
        Math.hypot(...to.map((x, c) => x + sign * (way[c] as number)));
      /* One that was too short as it was recorded is held to that and to no more; and for a leg, to how short it was for their trunks. */
      const is = Math.max(Math.hypot(...to), went === null || isExact ? 0 : farBy(went));
      ways.forEach((way, i) => {
        const far = farBy(way);
        const most = Math.max(arm + (isExact ? 0 : lean), is);
        out[i] =
          (out[i] as number) + (isExact ? COSTS.lands : COSTS.short) * Math.max(0, far - most);
        if (isExact) return;
        leans[i] = Math.max(leans[i] as number, (far - arm * STRAIGHT) * this.leaning, this.spare);
      });
    }
    leans.forEach((by, i) => {
      const trunk = depths[i] as number;
      if (by > 0 && trunk > -by) out[i] = (out[i] as number) + pressed(trunk + by) - pressed(trunk);
    });
    return out;
  }

  /** Of all paths the one that costs least, a way for each moment. */
  private cheapest(ways: readonly (readonly Way[])[], costs: readonly Float32Array[]): Way[] {
    /* The same way in half the time costs twice as much. */
    const goes = (COSTS.goes * this.rate) / (this.step * 20);
    let sums = Float64Array.from(costs[0] as Float32Array);
    const from: Int32Array[] = [];
    for (let m = 1; m < ways.length; m += 1) {
      const [was, now, cost] = [ways[m - 1], ways[m], costs[m]] as [
        readonly Way[],
        readonly Way[],
        Float32Array,
      ];
      const next = new Float64Array(now.length).fill(Infinity);
      const best = new Int32Array(now.length);
      now.forEach((to, i) => {
        if (cost[i] === Infinity) return;
        for (let k = 0; k < was.length; k += 1) {
          const sum = sums[k] as number;
          if (sum >= (next[i] as number)) continue;
          const way = was[k] as Way;
          const [x, y, z] = [to[0] - way[0], to[1] - way[1], to[2] - way[2]];
          const total = sum + goes * (x * x + y * y + z * z);
          if (total < (next[i] as number)) {
            next[i] = total;
            best[i] = k;
          }
        }
        next[i] = (next[i] as number) + (cost[i] as number);
      });
      from.push(best);
      sums = next;
    }
    let at = 0;
    for (let i = 1; i < sums.length; i += 1) if ((sums[i] as number) < (sums[at] as number)) at = i;
    const path = [at];
    for (let m = from.length - 1; m >= 0; m -= 1)
      path.push((at = (from[m] as Int32Array)[at] as number));
    return path.reverse().map((i, m) => (ways[m] as readonly Way[])[i] as Way);
  }
}

/** The mean of each number with those so many pictures to either side. */
function evened(line: Float64Array, wide: number): Float64Array {
  const count = line.length / 3;
  const half = wide / 2;
  return line.map((_, i) => {
    const [f, c] = [Math.floor(i / 3), i % 3];
    let [sum, all] = [0, 0];
    for (let k = -Math.ceil(half); k <= Math.ceil(half); k += 1) {
      const weight = Math.max(0, half + 1 - Math.abs(k));
      sum += weight * (line[Math.max(0, Math.min(count - 1, f + k)) * 3 + c] as number);
      all += weight;
    }
    return sum / all;
  });
}
