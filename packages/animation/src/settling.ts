/**
 * How anything that is put right comes to where it is to be: slowly off, slowly there, and never past it.
 *
 * **A correction starts from rest.** A share of what is left of the way in every picture is quickest in the first one, so a hand that only grazes what it is kept out of jumps by several millimetres as it touches it, and lets go with as much of a start. A spring that is damped as much as it takes keeps how fast it goes, so nothing has another speed from one picture to the next, whatever the goal does. It is worked out and not stepped, so thirty pictures a second and a hundred and forty-four come to the same.
 *
 * What it gives up is time: it is within a hundredth of a new goal after 6.6 divided by its haste, where a share of the way is after 4.6. What would make it wrong is something that has to be there in this picture, as the end of a limb that holds on: put that there, and let what led to it settle.
 */

/**
 * How much of `by` is over nought, without a corner where that begins: nothing up to `wide` before it, all of it from `wide` after it on, and half of `wide` there halved again.
 *
 * **Nothing is left as it is for being off by only a little.** What is off by less than two millimetres and is let by comes to two millimetres and is put right all at once, and as whoever it is breathes it comes and goes with every breath; a leg that is nearly straight makes ten times as much of that at its knee. So a correction begins before it is needed, by next to nothing. What it gives up is that next to nothing: a quarter of `wide` where it is only just needed.
 */
export function overBy(by: number, wide: number): number {
  if (by >= wide) return by;
  return by <= -wide ? 0 : ((by + wide) * (by + wide)) / (4 * wide);
}

/**
 * One number of `is`, the one at `i`, on by `dt` seconds to `to`, and how fast it goes, in `goes`, with it. `haste` is how quickly, by the second. `runs` is how fast the goal itself goes, whose place at the end of `dt` is `to`: what follows something is behind it for good where that is not said.
 */
export function settle(
  is: Float64Array | Float32Array,
  goes: Float64Array | Float32Array,
  i: number,
  to: number,
  haste: number,
  dt: number,
  runs = 0,
): void {
  const off = (is[i] as number) - to + runs * dt;
  const fast = (goes[i] as number) - runs;
  const by = (fast + haste * off) * dt;
  const left = Math.exp(-haste * dt);
  goes[i] = runs + (fast - haste * by) * left;
  is[i] = to + (off + by) * left;
}

/** So many numbers that settle together: a place, a turn as a line, how much of something there is. */
export class Settling {
  /** Where each is, and how fast it goes, by the second. */
  readonly is: Float64Array;
  readonly goes: Float64Array;

  constructor(size = 1) {
    this.is = new Float64Array(size);
    this.goes = new Float64Array(size);
  }

  /** Where the first of them is, for what is a single number. */
  get one(): number {
    return this.is[0] as number;
  }

  /** They are there, and stand still: for what begins, or was put somewhere else. */
  put(to: ArrayLike<number> | number): void {
    for (let i = 0; i < this.is.length; i += 1)
      this.is[i] = typeof to === 'number' ? to : (to[i] as number);
    this.goes.fill(0);
  }

  /** On by `dt` seconds. See `settle`. */
  comes(to: ArrayLike<number> | number, haste: number, dt: number): void {
    for (let i = 0; i < this.is.length; i += 1)
      settle(this.is, this.goes, i, typeof to === 'number' ? to : (to[i] as number), haste, dt);
  }

  /** Whether each is within `near` of there and would be a second from now as well: only then may it be left alone. */
  isAt(to: ArrayLike<number> | number, near: number): boolean {
    for (let i = 0; i < this.is.length; i += 1)
      if (
        Math.abs((this.is[i] as number) - (typeof to === 'number' ? to : (to[i] as number))) >
          near ||
        Math.abs(this.goes[i] as number) > near
      )
        return false;
    return true;
  }
}
