/**
 * Locks that go after others: a few hundred of a head are worked out, and each of the thousands beside them goes where the three it lies nearest to go.
 *
 * What a lock costs is the same however thin it is, so a head combed into four thousand wisps took eight milliseconds of the processor a picture, for
 * wisps that lie a millimetre from one another and never part. The ones that are worked out are spread over the cut as it lies, whole locks beside whole
 * locks and not roots beside roots, so what falls to one side of a parting goes after what falls there.
 *
 * **Three and not one**: with one each, a head opens along the lines where its guides' neighbours meet, and swings in bundles.
 *
 * **Added up where they are drawn.** `Hair` sends how far the guides have gone, eighty kilobytes for two heads where every place of every lock was
 * three megabytes and six milliseconds, and the card does what `follow` does (`shaders/follow.ts`, held to it by `scripts/hair-parity.mjs`).
 *
 * What it gives up is a wisp that goes its own way, and one of them kept out of what its guides pass by: it goes through a shoulder by as much as it lies
 * beside them. What would make it wrong is so few guides that two of them hang to two sides of one arm.
 */
import type { HairLocks } from './locks.ts';

/** How many each goes after. */
const AFTER = 3;
/** The places along a lock that say where it lies, as shares of its length, and how far apart two are whose tips are free and stiff, in metres. */
const LIES = [0.25, 0.5, 0.75, 1] as const;
const FREER = 0.1;
/** What is this many times as far as the nearest has no say. */
const FAR = 3;
/** Rounds in which each guide goes to the middle of those that go after it: a second changed nothing that was measured. */
const ROUNDS = 1;
const TOLD = LIES.length * 3 + 1;

export class Followers {
  /** The locks that are worked out, in order. */
  readonly guides: Uint32Array;
  /** The others, and for each of them its guides, as places in `guides`, and how much of a say each has. */
  private readonly rest: Uint32Array;
  private readonly after: Uint32Array;
  private readonly say: Float32Array;
  /** How far each guide's places are from where they were modelled, and which way is out of the head there less which way was. */
  private readonly gone: Float32Array;
  private readonly turned: Float32Array;
  /** Two corners for each place of each guide, round all that goes after it as it was modelled; those round what goes nowhere come first. */
  private readonly modelled: Float32Array;
  private readonly corners: Float32Array;

  constructor(
    private readonly locks: HairLocks,
    swings: Uint32Array,
    free: Float32Array,
    many: number,
  ) {
    const { steps } = locks;
    const lies = new Float32Array(swings.length * TOLD);
    swings.forEach((k, i) => {
      LIES.forEach((share, j) => {
        const o = (k * steps + Math.round(share * (steps - 1))) * 3;
        lies.set(locks.line.subarray(o, o + 3), i * TOLD + j * 3);
      });
      lies[(i + 1) * TOLD - 1] = (free[(k + 1) * steps - 1] as number) * FREER;
    });
    const chosen = spread(lies, swings.length, many);
    const isGuide = new Set(chosen);
    this.guides = Uint32Array.from(chosen, (i) => swings[i] as number);
    const others = Uint32Array.from({ length: swings.length }, (_, i) => i).filter(
      (i) => !isGuide.has(i),
    );
    this.rest = others.map((i) => swings[i] as number);
    this.after = new Uint32Array(others.length * AFTER);
    this.say = new Float32Array(others.length * AFTER);
    others.forEach((i, f) => this.tie(lies, chosen, i, f));
    this.gone = new Float32Array(this.guides.length * steps * 3);
    this.turned = new Float32Array(this.guides.length * steps * 3);
    this.modelled = this.boxesAsModelled(swings);
    this.corners = this.modelled.slice();
  }

  /** The nearest of them to one, and how much of a say each has: by how near, and none where another is far nearer. */
  private tie(lies: Float32Array, chosen: Uint32Array, i: number, f: number): void {
    const near = new Float64Array(AFTER).fill(Infinity);
    const who = new Uint32Array(AFTER);
    for (let g = 0; g < chosen.length; g += 1) {
      const d = between(lies, i, chosen[g] as number, near[AFTER - 1] as number);
      let at = AFTER;
      while (at > 0 && d < (near[at - 1] as number)) at -= 1;
      if (at === AFTER) continue;
      near.copyWithin(at + 1, at, AFTER - 1);
      who.copyWithin(at + 1, at, AFTER - 1);
      near[at] = d;
      who[at] = g;
    }
    const first = Math.sqrt(near[0] as number) + 1e-6;
    let whole = 0;
    for (let a = 0; a < AFTER; a += 1) {
      const far = Math.sqrt(near[a] as number) / first;
      /* Down to nothing where it is so far that it has none, so that no wisp and the next differ by a guide at once. */
      const much = far < FAR ? (1 / Math.max(1, far) - 1 / FAR) ** 2 : 0;
      this.after[f * AFTER + a] = who[a] as number;
      this.say[f * AFTER + a] = much;
      whole += much;
    }
    for (let a = 0; a < AFTER; a += 1)
      this.say[f * AFTER + a] = (this.say[f * AFTER + a] as number) / whole;
  }

  /** How many of the locks go anywhere: the guides, and those that go after them. */
  get count(): number {
    return this.guides.length + this.rest.length;
  }

  /**
   * For the device: each lock that goes anywhere, the guides among them after themselves, as four whole numbers, itself and
   * its three guides, and four that are how much of a say each has and nothing.
   */
  ties(): ArrayBuffer {
    const { guides, rest, after, say } = this;
    const bytes = new ArrayBuffer(this.count * 32);
    const whole = new Uint32Array(bytes);
    const part = new Float32Array(bytes);
    guides.forEach((k, g) => {
      whole.set([k, g, g, g], g * 8);
      part[g * 8 + 4] = 1;
    });
    rest.forEach((k, f) => {
      const o = (guides.length + f) * 8;
      whole[o] = k;
      whole.set(after.subarray(f * AFTER, (f + 1) * AFTER), o + 1);
      part.set(say.subarray(f * AFTER, (f + 1) * AFTER), o + 4);
    });
    return bytes;
  }

  /** How far each guide has gone from where it was modelled and turned from how it lay, two rows of four a place, into `into`. */
  send(line: Float32Array, out: Float32Array, into: Float32Array): void {
    const { steps, line: was, out: faced } = this.locks;
    let to = 0;
    for (let g = 0; g < this.guides.length; g += 1) {
      const from = (this.guides[g] as number) * steps * 3;
      for (let i = from; i < from + steps * 3; i += 3, to += 8) {
        into[to] = (line[i] as number) - (was[i] as number);
        into[to + 1] = (line[i + 1] as number) - (was[i + 1] as number);
        into[to + 2] = (line[i + 2] as number) - (was[i + 2] as number);
        into[to + 4] = (out[i] as number) - (faced[i] as number);
        into[to + 5] = (out[i + 1] as number) - (faced[i + 1] as number);
        into[to + 6] = (out[i + 2] as number) - (faced[i + 2] as number);
      }
    }
  }

  /**
   * Corners round every lock where it is now, a fraction as many as they have places. What goes after a guide is a middle of where its three would each
   * have taken it, so it is in the boxes of the three, each gone as far as its guide.
   */
  boxes({ guideLine: line }: { readonly guideLine: Float32Array }): Float32Array {
    const { modelled, corners } = this;
    const { steps, line: was } = this.locks;
    let to = 6;
    for (let g = 0; g < this.guides.length; g += 1) {
      const from = (this.guides[g] as number) * steps * 3;
      for (let i = from; i < from + steps * 3; i += 3, to += 6)
        for (let c = 0; c < 3; c += 1) {
          const far = (line[i + c] as number) - (was[i + c] as number);
          corners[to + c] = (modelled[to + c] as number) + far;
          corners[to + 3 + c] = (modelled[to + 3 + c] as number) + far;
        }
    }
    return corners;
  }

  private boxesAsModelled(swings: Uint32Array): Float32Array {
    const { steps, line } = this.locks;
    const boxes = new Float32Array((1 + this.guides.length * steps) * 6);
    for (let b = 0; b < boxes.length; b += 6) {
      boxes.fill(Infinity, b, b + 3);
      boxes.fill(-Infinity, b + 3, b + 6);
    }
    const take = (box: number, i: number): void => {
      for (let c = 0; c < 3; c += 1) {
        const v = line[i + c] as number;
        boxes[box * 6 + c] = Math.min(boxes[box * 6 + c] as number, v);
        boxes[box * 6 + 3 + c] = Math.max(boxes[box * 6 + 3 + c] as number, v);
      }
    };
    const goes = new Set(swings);
    for (let i = 0; i < line.length; i += 3) if (!goes.has(Math.floor(i / 3 / steps))) take(0, i);
    /* With none that stays, the first box is where the first guide begins: a corner that is no corner would be a head without end. */
    if ((boxes[0] as number) > (boxes[3] as number))
      take(0, (this.guides[0] as number) * steps * 3);
    const under = (lock: number, g: number): void => {
      for (let s = 0; s < steps; s += 1) take(1 + g * steps + s, (lock * steps + s) * 3);
    };
    this.guides.forEach((k, g) => under(k, g));
    this.rest.forEach((k, f) => {
      for (let a = 0; a < AFTER; a += 1)
        if ((this.say[f * AFTER + a] as number) > 0) under(k, this.after[f * AFTER + a] as number);
    });
    return boxes;
  }

  /** Every other lock to where its guides have gone, in the head's own space: `line` and `out` have the guides there already. */
  follow(line: Float32Array, out: Float32Array): void {
    const { guides, rest, after, say, gone, turned } = this;
    const { steps, line: was, out: faced } = this.locks;
    const each = steps * 3;
    for (let g = 0; g < guides.length; g += 1) {
      const from = (guides[g] as number) * each;
      for (let i = 0; i < each; i += 1) {
        gone[g * each + i] = (line[from + i] as number) - (was[from + i] as number);
        turned[g * each + i] = (out[from + i] as number) - (faced[from + i] as number);
      }
    }
    for (let f = 0; f < rest.length; f += 1) {
      const o = (rest[f] as number) * each;
      const a = (after[f * AFTER] as number) * each;
      const b = (after[f * AFTER + 1] as number) * each;
      const c = (after[f * AFTER + 2] as number) * each;
      const x = say[f * AFTER] as number;
      const y = say[f * AFTER + 1] as number;
      const z = say[f * AFTER + 2] as number;
      for (let i = 0; i < each; i += 1) {
        line[o + i] =
          (was[o + i] as number) +
          (gone[a + i] as number) * x +
          (gone[b + i] as number) * y +
          (gone[c + i] as number) * z;
        out[o + i] =
          (faced[o + i] as number) +
          (turned[a + i] as number) * x +
          (turned[b + i] as number) * y +
          (turned[c + i] as number) * z;
      }
    }
  }
}

/** How far one lock lies from another, squared, or no less than `most` where it is farther than that: nearly all of them are, and that is told early. */
function between(lies: Float32Array, i: number, j: number, most: number): number {
  let sum = 0;
  let a = (i + 1) * TOLD - 1;
  let b = (j + 1) * TOLD - 1;
  /* From the tip back, where two locks are farthest from each other. */
  for (let k = 0; k < TOLD && sum < most; k += 1, a -= 1, b -= 1) {
    const d = (lies[a] as number) - (lies[b] as number);
    sum += d * d;
  }
  return sum;
}

/** `many` of them spread as they lie: each the farthest from those there are, and then to the middle of what is nearest to it. */
function spread(lies: Float32Array, count: number, many: number): Uint32Array {
  const chosen = new Uint32Array(many);
  const near = new Float64Array(count).fill(Infinity);
  const whose = new Uint32Array(count);
  const measure = (g: number): void => {
    for (let i = 0; i < count; i += 1) {
      const d = between(lies, i, chosen[g] as number, near[i] as number);
      if (d >= (near[i] as number)) continue;
      near[i] = d;
      whose[i] = g;
    }
  };
  measure(0);
  for (let g = 1; g < many; g += 1) {
    let far = 0;
    for (let i = 1; i < count; i += 1) if ((near[i] as number) > (near[far] as number)) far = i;
    chosen[g] = far;
    measure(g);
  }
  const middle = new Float64Array(many * TOLD);
  const size = new Float64Array(many);
  const best = new Float64Array(many);
  for (let round = 0; round < ROUNDS; round += 1) {
    middle.fill(0);
    size.fill(0);
    best.fill(Infinity);
    for (let i = 0; i < count; i += 1) {
      const g = whose[i] as number;
      size[g] = (size[g] as number) + 1;
      for (let k = 0; k < TOLD; k += 1)
        middle[g * TOLD + k] = (middle[g * TOLD + k] as number) + (lies[i * TOLD + k] as number);
    }
    for (let i = 0; i < count; i += 1) {
      const g = whose[i] as number;
      let d = 0;
      for (let k = 0; k < TOLD; k += 1)
        d +=
          ((lies[i * TOLD + k] as number) -
            (middle[g * TOLD + k] as number) / (size[g] as number)) **
          2;
      if (d >= (best[g] as number)) continue;
      best[g] = d;
      chosen[g] = i;
    }
    near.fill(Infinity);
    for (let g = 0; g < many; g += 1) measure(g);
  }
  return chosen;
}
