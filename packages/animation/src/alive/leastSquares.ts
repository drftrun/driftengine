/**
 * The numbers for which some others are least, all of those squared and added up: how a hand is turned for what it is asked, where not all of it can be had at once.
 *
 * By steps that are long where it is easy and short where it is not (Levenberg and Marquardt), with each slope found by trying a little to both sides. For a handful of numbers, and it goes to where it is least from where it
 * begins, so begin near. Everything it needs is made once, and `solve` makes nothing.
 */
export class LeastSquares {
  private readonly now: Float64Array;
  private readonly low: Float64Array;
  private readonly high: Float64Array;
  private readonly slopes: Float64Array;
  private readonly square: Float64Array;
  private readonly tried: Float64Array;
  private readonly down: Float64Array;
  private readonly by: Float64Array;
  private readonly was: Float64Array;

  /** `counts` numbers are looked for, and `asks` others are to be least. `steps` is how far to each side a slope is tried. */
  constructor(
    private readonly counts: number,
    private readonly asks: number,
    private readonly ask: (at: Float64Array, out: Float64Array) => void,
    private readonly steps: ArrayLike<number>,
    /** Less than this is gained by a step, as a share of what is left, and it is there. */
    private readonly enough = 1e-10,
  ) {
    this.now = new Float64Array(asks);
    this.low = new Float64Array(asks);
    this.high = new Float64Array(asks);
    this.slopes = new Float64Array(asks * counts);
    this.square = new Float64Array(counts * counts);
    this.tried = new Float64Array(counts * counts);
    this.down = new Float64Array(counts);
    this.by = new Float64Array(counts);
    this.was = new Float64Array(counts);
  }

  /** From where `at` is, in place, in so many rounds at most. Answers what is left, squared and added up. */
  solve(at: Float64Array, rounds: number): number {
    const { counts, asks, now, low, high, slopes, square, down, by, was, steps } = this;
    this.ask(at, now);
    let left = sum(now);
    let firm = 1e-2;
    for (let round = 0; round < rounds; round += 1) {
      for (let k = 0; k < counts; k += 1) {
        const step = steps[k] as number;
        const here = at[k] as number;
        at[k] = here + step;
        this.ask(at, high);
        at[k] = here - step;
        this.ask(at, low);
        at[k] = here;
        for (let i = 0; i < asks; i += 1)
          slopes[i * counts + k] = ((high[i] as number) - (low[i] as number)) / (2 * step);
      }
      for (let a = 0; a < counts; a += 1) {
        let g = 0;
        for (let i = 0; i < asks; i += 1)
          g += (slopes[i * counts + a] as number) * (now[i] as number);
        down[a] = g;
        for (let b = a; b < counts; b += 1) {
          let s = 0;
          for (let i = 0; i < asks; i += 1)
            s += (slopes[i * counts + a] as number) * (slopes[i * counts + b] as number);
          square[a * counts + b] = square[b * counts + a] = s;
        }
      }
      was.set(at);
      let isBetter = false;
      for (let tries = 0; tries < 8 && !isBetter; tries += 1) {
        if (this.step(firm)) {
          for (let k = 0; k < counts; k += 1) at[k] = (was[k] as number) - (by[k] as number);
          this.ask(at, high);
          const is = sum(high);
          if (is < left) {
            const gained = left - is;
            left = is;
            now.set(high);
            firm = Math.max(1e-9, firm * 0.3);
            isBetter = true;
            if (gained < this.enough * (1 + left)) return left;
          }
        }
        if (!isBetter) firm *= 5;
      }
      if (!isBetter) {
        at.set(was);
        return left;
      }
    }
    return left;
  }

  /** The step that is down from here, into `by`, held back by `firm`. Whether there is one. */
  private step(firm: number): boolean {
    const { counts: n, square, tried, down, by } = this;
    tried.set(square);
    for (let k = 0; k < n; k += 1)
      tried[k * n + k] = (square[k * n + k] as number) * (1 + firm) + 1e-12;
    /* Into a triangle and its mirror image, and through both. */
    for (let a = 0; a < n; a += 1)
      for (let b = 0; b <= a; b += 1) {
        let s = tried[a * n + b] as number;
        for (let k = 0; k < b; k += 1)
          s -= (tried[a * n + k] as number) * (tried[b * n + k] as number);
        if (a === b) {
          if (!(s > 0)) return false;
          tried[a * n + a] = Math.sqrt(s);
        } else tried[a * n + b] = s / (tried[b * n + b] as number);
      }
    for (let a = 0; a < n; a += 1) {
      let s = down[a] as number;
      for (let k = 0; k < a; k += 1) s -= (tried[a * n + k] as number) * (by[k] as number);
      by[a] = s / (tried[a * n + a] as number);
    }
    for (let a = n - 1; a >= 0; a -= 1) {
      let s = by[a] as number;
      for (let k = a + 1; k < n; k += 1) s -= (tried[k * n + a] as number) * (by[k] as number);
      by[a] = s / (tried[a * n + a] as number);
    }
    return true;
  }
}

function sum(of: Float64Array): number {
  let s = 0;
  for (let i = 0; i < of.length; i += 1) s += (of[i] as number) ** 2;
  return s;
}
