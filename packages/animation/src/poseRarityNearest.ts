/**
 * The nearest of some thousands of ways a few joints are turned, for `PoseRarity`.
 *
 * How far two of them are apart is the chord between the turns of each joint, times what that joint counts, all of them together. For turns that are near each other, which the nearest one is, that is half the angle between them and so what is measured in their
 * tangent space, and unlike a place in one fixed tangent space it has no seam: an arm turned over by half a turn one way is where one is that was turned over the other way.
 *
 * It is found without looking at most of them. How far each is from a few that lie far out is known, and one that differs in any of that by more than the nearest so far is no nearer. They are kept in the order of the first of those, so what is farther along than
 * that is not even asked. And it begins with what was nearest the last time, since who asks about one picture asks about the next: that is mostly near already, and it changes how soon an answer is there and never what it is.
 *
 * What it gives up is room, a copy of its own for each set of joints. What would make it wrong is a hundred thousand of them, which want a tree.
 */

/** Less than what single numbers round off. */
const ROUNDS = 1e-4;
/** From how many of them that lie far out the rest are measured. */
const OUTER = 6;

/** Ways that so many joints are turned, four numbers a joint, each from a clip and a second of it. */
export class NearestTurns {
  /** All of them in the order of how far they are from the first of the outer ones, the joints of each in the order of how much they tell. */
  private readonly turns: Float32Array;
  private readonly clips: Int32Array;
  private readonly seconds: Float32Array;
  /** How far each is from the first of the outer ones, going up; and from every other of those, the numbers of one beside each other. */
  private readonly far: Float32Array;
  private readonly rest: Float32Array;
  private readonly outer: Float32Array;
  private readonly wide: number;
  private readonly count: number;
  /** What was asked, with its joints in that order, and how far it is from each of the outer ones. */
  private readonly asked: Float32Array;
  private readonly own = new Float64Array(OUTER);
  /** What `look` found: how far the nearest is, `Infinity` where there is none. A number that is given back from a call is made anew each time, and one that is written here is not. */
  readonly found = new Float64Array(1);
  private last = 0;
  /** Which joint is where in the order they are kept in, and what each counts there, squared. */
  private readonly joints: Int32Array;
  private readonly counts: Float64Array;

  /** `counts` is what each joint counts, squared. */
  constructor(
    counts: ArrayLike<number>,
    turns: Float32Array,
    clips: Int32Array,
    seconds: Float32Array,
  ) {
    const wide = counts.length * 4;
    const count = clips.length;
    [this.wide, this.count] = [wide, count];
    this.asked = new Float32Array(wide);

    /* What differs most from one to another is looked at first, so that most are done with after a joint or two. */
    const tells = Array.from(counts, (one, j) => {
      const first = turns.subarray(j * 4, j * 4 + 4);
      let sum = 0;
      for (let i = 0; i < count; i += 1) sum += one * chord(first, 0, turns, i * wide + j * 4);
      return sum;
    });
    this.joints = Int32Array.from(tells.keys()).sort(
      (a, b) => (tells[b] as number) - (tells[a] as number),
    );
    this.counts = Float64Array.from(this.joints, (j) => counts[j] as number);
    const kept = new Float32Array(turns.length);
    for (let i = 0; i < count; i += 1) this.ordered(turns, i * wide, kept, i * wide);

    /* Each of the outer ones is as far as any from those before it. */
    this.outer = new Float32Array(OUTER * wide);
    const nearest = new Float64Array(count).fill(Infinity);
    const all = Array.from({ length: OUTER }, () => new Float32Array(count));
    let next = 0;
    for (let i = 0; i < count; i += 1)
      if (
        this.between(kept, 0, kept, i * wide, Infinity) >
        this.between(kept, 0, kept, next * wide, Infinity)
      )
        next = i;
    all.forEach((far, k) => {
      this.outer.set(kept.subarray(next * wide, (next + 1) * wide), k * wide);
      for (let i = 0; i < count; i += 1) {
        const is = Math.sqrt(this.between(this.outer, k * wide, kept, i * wide, Infinity));
        far[i] = is;
        nearest[i] = Math.min(nearest[i] as number, is);
      }
      nearest.forEach((is, i) => {
        if (is > (nearest[next] as number)) next = i;
      });
    });
    const [first] = all as [Float32Array];
    const order = Int32Array.from(first.keys()).sort(
      (a, b) => (first[a] as number) - (first[b] as number),
    );
    this.turns = new Float32Array(turns.length);
    this.rest = new Float32Array(count * (OUTER - 1));
    order.forEach((i, k) => {
      this.turns.set(kept.subarray(i * wide, (i + 1) * wide), k * wide);
      for (let o = 1; o < OUTER; o += 1)
        this.rest[k * (OUTER - 1) + o - 1] = (all[o] as Float32Array)[i] as number;
    });
    this.far = first.slice().sort();
    this.clips = Int32Array.from(order, (i) => clips[i] as number);
    this.seconds = Float32Array.from(order, (i) => seconds[i] as number);
  }

  /**
   * How far `turned` is from the nearest, into `found`. What is of `clip` and nearer than `apart` to `second` in it is left out: a picture and the one after it are always near.
   */
  look(turned: Float32Array, clip: number, second: number, apart: number): void {
    const { far, rest, clips, seconds, turns, wide, count, own, asked } = this;
    this.ordered(turned, 0, asked, 0);
    for (let k = 0; k < OUTER; k += 1)
      own[k] = Math.sqrt(this.between(asked, 0, this.outer, k * wide, Infinity));
    const along = own[0] as number;
    /* Not a number is near nothing. */
    this.found[0] = Infinity;
    if (!(along >= 0)) return;
    let up = firstOver(far, along);
    let down = up - 1;
    let best = Infinity;
    let squared = Infinity;
    let i = this.last;
    for (;;) {
      let near = true;
      for (let k = 0; k < OUTER - 1 && near; k += 1)
        near =
          Math.abs((rest[i * (OUTER - 1) + k] as number) - (own[k + 1] as number)) - ROUNDS < best;
      if (
        near &&
        !(clips[i] === clip && Math.abs((seconds[i] as number) - second) < apart - ROUNDS)
      ) {
        const is = this.between(asked, 0, turns, i * wide, squared);
        if (is < squared) {
          squared = is;
          best = Math.sqrt(is);
          this.last = i;
        }
      }
      const above = up < count ? (far[up] as number) - along : Infinity;
      const below = down >= 0 ? along - (far[down] as number) : Infinity;
      if ((up >= count && down < 0) || Math.min(above, below) - ROUNDS >= best) {
        this.found[0] = best;
        return;
      }
      if (above < below) {
        i = up;
        up += 1;
      } else {
        i = down;
        down -= 1;
      }
    }
  }

  /** One way of being turned with its joints in the order they are kept in. */
  private ordered(from: Float32Array, i: number, out: Float32Array, o: number): void {
    const { joints } = this;
    for (let k = 0; k < joints.length; k += 1)
      for (let c = 0; c < 4; c += 1)
        out[o + k * 4 + c] = from[i + (joints[k] as number) * 4 + c] as number;
  }

  /** How far one is from another, squared; `most` or more where it is that far, and then not all of it. */
  private between(a: Float32Array, i: number, b: Float32Array, k: number, most: number): number {
    const { counts } = this;
    let sum = 0;
    for (let j = 0; j < counts.length && !(sum >= most); j += 1)
      sum += chord(a, i + j * 4, b, k + j * 4) * (counts[j] as number);
    return sum;
  }
}

/** The chord between two turns, squared. Four numbers and their opposites are one turn. */
function chord(a: Float32Array, i: number, b: Float32Array, k: number): number {
  const dot =
    (a[i] as number) * (b[k] as number) +
    (a[i + 1] as number) * (b[k + 1] as number) +
    (a[i + 2] as number) * (b[k + 2] as number) +
    (a[i + 3] as number) * (b[k + 3] as number);
  const is = 2 - 2 * Math.abs(dot);
  return is < 0 ? 0 : is;
}

/** The first place in numbers that go up at which they are no less than `x`. */
export function firstOver(all: ArrayLike<number>, x: number): number {
  let low = 0;
  let high = all.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((all[middle] as number) < x) low = middle + 1;
    else high = middle;
  }
  return low;
}
