/**
 * How suddenly each joint is somewhere else: how far it is from where it would be had it gone on as it was going, in millimetres.
 *
 * Of what is drawn, and of the pose somebody was given at the same place, where that is told. **A fast hand is a hundred millimetres off its way in a picture and nothing is wrong with it**, so what the movement does of its own is taken off what is drawn: as much as it did a moment ago as well, for a limb has weight and comes a
 * picture or two late.
 *
 * What it gives up is a leap that falls into the middle of a blow and is no larger than that. What would make it wrong is a movement that is another one from one picture to the next: that is no movement of anybody's, so what is farther than any goes is not taken for one.
 */
import { sizeOf } from '../ikMath.ts';

/** Farther than this off its way in a sixtieth of a second, in millimetres, no movement goes: a foot at a sprint does 112. */
const MOVES = 160;
/** How soon what a movement did is forgotten, a second. */
const FORGETS = 12;

export class PlaceWatch {
  /** Of every joint, for the picture last seen: how far off its way it is, in millimetres, and how fast it went, in metres a second. Nought until there were enough. */
  readonly off: Float64Array;
  readonly fast: Float64Array;
  /** How much of that is a movement's own: what it was off by now or a moment ago, as far as movements are. */
  readonly own: Float64Array;
  /** How often in a row each was off its way against how it was off it a picture ago. */
  readonly flips: Uint8Array;
  private readonly was: Float64Array;
  private readonly went: Float64Array;
  private readonly there: Float64Array;
  private seen = 0;
  private last = 0;

  constructor(count: number) {
    this.off = new Float64Array(count);
    this.fast = new Float64Array(count);
    this.own = new Float64Array(count);
    this.flips = new Uint8Array(count);
    this.was = new Float64Array(count * 3);
    this.went = new Float64Array(count * 3);
    this.there = new Float64Array(count * 3);
  }

  /** Where every joint is now, three numbers each, so long after the last picture; and how far off its way it may be and not have shaken, in millimetres. */
  see(now: Float64Array, dtSec: number, still: number): void {
    const { off, fast, own, flips, was, went, there, seen } = this;
    const on = this.last > 0 ? dtSec / this.last : 0;
    const most = MOVES * Math.max(1, (dtSec * 60) ** 2);
    const left = Math.exp(-FORGETS * dtSec);
    for (let j = 0; j < off.length; j += 1) {
      const o = j * 3;
      const x = (now[o] as number) - (was[o] as number);
      const y = (now[o + 1] as number) - (was[o + 1] as number);
      const z = (now[o + 2] as number) - (was[o + 2] as number);
      fast[j] = seen > 0 && dtSec > 0 ? sizeOf(x, y, z) / dtSec : 0;
      off[j] = 0;
      if (seen > 1) {
        const px = x - (went[o] as number) * on;
        const py = y - (went[o + 1] as number) * on;
        const pz = z - (went[o + 2] as number) * on;
        const size = sizeOf(px, py, pz);
        const [tx, ty, tz] = [there[o] as number, there[o + 1] as number, there[o + 2] as number];
        const long = sizeOf(tx, ty, tz);
        off[j] = size * 1000;
        /* Off its way against how it was off it a picture ago, over and over: no movement does that, and a shake does nothing else. */
        const isBack =
          size * 1000 > still &&
          long * 1000 > still &&
          px * tx + py * ty + pz * tz < -0.5 * size * long;
        flips[j] = isBack ? Math.min(255, (flips[j] as number) + 1) : 0;
        there[o] = px;
        there[o + 1] = py;
        there[o + 2] = pz;
      }
      const is = off[j] as number;
      own[j] = Math.max((own[j] as number) * left, is <= most ? is : 0);
      went[o] = x;
      went[o + 1] = y;
      went[o + 2] = z;
      for (let c = 0; c < 3; c += 1) was[o + c] = now[o + c] as number;
    }
    this.seen = Math.min(2, seen + 1);
    this.last = dtSec;
  }

  /** Nothing is asked of how they came to where they are next. */
  clear(): void {
    this.seen = 0;
    for (const one of [this.off, this.fast, this.own, this.flips, this.there]) one.fill(0);
  }
}
