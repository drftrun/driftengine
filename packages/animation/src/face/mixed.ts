/**
 * How much of each of some ways makes up another, as nearly as they can: the weights for which what is left over, squared and added up, is least.
 *
 * Every weight costs a little as well (`stiff`), so ways that are nearly alike share what they have in common and none runs off against the other.
 */

/** Those equations as they are filled: `count` weights, and as many answers as are asked for at once. */
export class Mixed {
  private readonly left: Float64Array;
  private readonly right: Float64Array;

  constructor(
    private readonly count: number,
    private readonly answers = 1,
  ) {
    this.left = new Float64Array(count * count);
    this.right = new Float64Array(count * answers);
  }

  /** One number that is to come out: what each way gives to it, what it should be in each answer, and how much it counts. */
  take(gives: ArrayLike<number>, wants: ArrayLike<number>, counts = 1): void {
    const { count, answers, left, right } = this;
    for (let a = 0; a < count; a += 1) {
      const by = (gives[a] as number) * counts;
      if (by === 0) continue;
      for (let b = 0; b <= a; b += 1)
        left[a * count + b] = (left[a * count + b] as number) + by * (gives[b] as number);
      for (let k = 0; k < answers; k += 1)
        right[a * answers + k] = (right[a * answers + k] as number) + by * (wants[k] as number);
    }
  }

  /** The weights, `count` rows of as many as there are answers. `stiff` is what a weight costs, for all or for each. */
  solve(stiff: number | ArrayLike<number>): Float64Array {
    const { count, answers } = this;
    const L = Float64Array.from(this.left);
    const x = Float64Array.from(this.right);
    for (let a = 0; a < count; a += 1) {
      L[a * count + a] =
        (L[a * count + a] as number) + (typeof stiff === 'number' ? stiff : (stiff[a] as number));
      for (let b = 0; b <= a; b += 1) {
        let sum = L[a * count + b] as number;
        for (let k = 0; k < b; k += 1)
          sum -= (L[a * count + k] as number) * (L[b * count + k] as number);
        if (a === b) L[a * count + a] = Math.sqrt(Math.max(sum, 1e-300));
        else L[a * count + b] = sum / (L[b * count + b] as number);
      }
    }
    for (let k = 0; k < answers; k += 1) {
      for (let a = 0; a < count; a += 1) {
        let sum = x[a * answers + k] as number;
        for (let b = 0; b < a; b += 1)
          sum -= (L[a * count + b] as number) * (x[b * answers + k] as number);
        x[a * answers + k] = sum / (L[a * count + a] as number);
      }
      for (let a = count - 1; a >= 0; a -= 1) {
        let sum = x[a * answers + k] as number;
        for (let b = a + 1; b < count; b += 1)
          sum -= (L[b * count + a] as number) * (x[b * answers + k] as number);
        x[a * answers + k] = sum / (L[a * count + a] as number);
      }
    }
    return x;
  }
}
