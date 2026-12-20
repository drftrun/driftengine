/**
 * The last few seconds as they were drawn: one picture of chosen numbers for each moment, written over the
 * oldest, and any moment between two of them read back, forwards, backwards or slowly.
 *
 * **What was drawn, and not a simulation run again.** A replay from inputs needs a game that gives the same
 * run twice, its state from before, and everything that was only ever drawn, where a blend had got to and
 * which way a head had turned, worked out a second time. Numbers that were on the screen need none of that,
 * and give back exactly what was seen. What that gives up is length: a body of a hundred joints is 4 KB a
 * picture, a quarter of a megabyte a second, so this is for seconds and `GhostRecorder`'s log of inputs is for
 * a whole race. What hangs off what is shown, hair and cloth and dust, is not in it: it goes on being
 * simulated from a body that moves so, and is where it should be when the replay stops.
 *
 * **Nothing is made while it records.** Every track's numbers are claimed when the track is, and a picture is
 * a copy into them.
 */

/**
 * What a track's numbers are, which is how the moment between two pictures is found: a `value` goes straight
 * from one to the other; a `turn` is four numbers, a quaternion, and goes the shorter way round; an `angle` is
 * in radians and does the same; a `step` is one or the other and nothing between.
 */
export type ReelKind = 'value' | 'turn' | 'angle' | 'step';

/** So many of one kind, one after another: `count` is of quaternions for a `turn` and of numbers for the rest. */
export interface ReelLane {
  readonly kind: ReelKind;
  readonly count: number;
}

/** How long a reel is, and how close its pictures may come. */
export interface ReelOptions {
  /** How many pictures are kept. At one a step, sixty are a second. */
  readonly pictures: number;
  /**
   * The least between one picture and the next, in whatever `begin` is given. A little under one step keeps one
   * a step however often the screen is drawn, which is as much as anybody will see. 0 if absent.
   */
  readonly apart?: number;
}

/** One thing's numbers in every picture it was in. */
export interface ReelTrack {
  /** How many numbers it has in a picture. */
  readonly width: number;
  /** Its numbers for the picture `begin` just opened. `jumped`: it did not travel here from the picture before. */
  put(values: ArrayLike<number>, jumped?: boolean): void;
  /** Its numbers at the moment `seek` found. False, and nothing written, where it was in neither picture. */
  read(out: Float32Array): boolean;
}

const VALUE = 0;
const TURN = 1;
const ANGLE = 2;
const STEP = 3;
const KINDS: Readonly<Record<ReelKind, number>> = {
  value: VALUE,
  turn: TURN,
  angle: ANGLE,
  step: STEP,
};

const widthOf = (lanes: readonly ReelLane[]): number =>
  lanes.reduce((sum, { kind, count }) => sum + count * (kind === 'turn' ? 4 : 1), 0);

class Track implements ReelTrack {
  readonly width: number;
  private readonly kinds: Uint8Array;
  private readonly counts: Uint32Array;
  /** Which picture each place holds it in, 0 for none, and whether it jumped there. */
  private readonly inPicture: Float64Array;
  private readonly jumped: Uint8Array;

  constructor(
    private readonly reel: Reel,
    lanes: readonly ReelLane[],
    pictures: number,
    /** Room somebody else had, or none. */
    readonly numbers = new Float32Array(widthOf(lanes) * pictures),
  ) {
    this.kinds = Uint8Array.from(lanes, ({ kind }) => KINDS[kind]);
    this.counts = Uint32Array.from(lanes, ({ count }) => count);
    this.width = widthOf(lanes);
    this.inPicture = new Float64Array(pictures);
    this.jumped = new Uint8Array(pictures);
  }

  put(values: ArrayLike<number>, jumped = false): void {
    const { slot, serial } = this.reel.now;
    if (slot < 0) return;
    const at = slot * this.width;
    for (let i = 0; i < this.width; i++) this.numbers[at + i] = values[i] as number;
    this.inPicture[slot] = serial;
    this.jumped[slot] = jumped ? 1 : 0;
  }

  read(out: Float32Array): boolean {
    const { a, b, serialA, serialB, share } = this.reel.found;
    if (a < 0) return false;
    const inA = this.inPicture[a] === serialA;
    const inB = this.inPicture[b] === serialB;
    const { width, numbers } = this;
    if (!inA || !inB || a === b || this.jumped[b] === 1) {
      /* In one of the two, or not on the way between them: the nearer picture, and only if it is in that one. */
      const near = share < 0.5 ? a : b;
      if (!(near === a ? inA : inB)) return false;
      for (let i = 0; i < width; i++) out[i] = numbers[near * width + i] as number;
      return true;
    }
    let from = a * width;
    let to = b * width;
    let into = 0;
    for (let lane = 0; lane < this.kinds.length; lane++) {
      const kind = this.kinds[lane];
      const count = this.counts[lane] as number;
      if (kind === TURN) {
        for (let i = 0; i < count; i++, from += 4, to += 4, into += 4) {
          turnBetween(numbers, from, to, share, out, into);
        }
        continue;
      }
      for (let i = 0; i < count; i++, from++, to++, into++) {
        const x = numbers[from] as number;
        const y = numbers[to] as number;
        if (kind === VALUE) out[into] = x + (y - x) * share;
        else if (kind === STEP) out[into] = share < 0.5 ? x : y;
        else {
          const round = Math.PI * 2;
          const by = y - x - Math.round((y - x) / round) * round;
          out[into] = x + by * share;
        }
      }
    }
    return true;
  }
}

/**
 * One rotation between two, by the shorter way. Straight between them and back to length one where they are
 * near, which two pictures a step apart are, and along the arc where they are not.
 */
function turnBetween(
  q: Float32Array,
  a: number,
  b: number,
  share: number,
  out: Float32Array,
  at: number,
): void {
  let dot = 0;
  for (let k = 0; k < 4; k++) dot += (q[a + k] as number) * (q[b + k] as number);
  const way = dot < 0 ? -1 : 1;
  dot *= way;
  let first = 1 - share;
  let second = share;
  if (dot < 0.995) {
    const angle = Math.acos(dot);
    first = Math.sin(angle * first) / Math.sin(angle);
    second = Math.sin(angle * second) / Math.sin(angle);
  }
  second *= way;
  let long = 0;
  for (let k = 0; k < 4; k++) {
    const value = (q[a + k] as number) * first + (q[b + k] as number) * second;
    out[at + k] = value;
    long += value * value;
  }
  long = Math.sqrt(long);
  if (long < 1e-9) {
    for (let k = 0; k < 4; k++) out[at + k] = k === 3 ? 1 : 0;
    return;
  }
  for (let k = 0; k < 4; k++) out[at + k] = (out[at + k] as number) / long;
}

/** See the top of the file. `begin` and each track's `put` as a picture is drawn; `seek` and `read` to show one. */
export class Reel {
  /** Where a picture is being written, for the tracks. */
  readonly now = { slot: -1, serial: 0 };
  /** The two pictures `seek` found, for the tracks: their places and numbers, and how far between them. */
  readonly found = { a: -1, b: -1, serialA: 0, serialB: 0, share: 0 };
  private readonly moments: Float64Array;
  /** Every picture's own number, which no other one ever has: a track is in a picture where the two agree. */
  private readonly serials: Float64Array;
  private readonly apart: number;
  private readonly spare: Track[] = [];
  /** How many pictures there are, and the place of the next. */
  private count = 0;
  private next = 0;
  private serial = 0;

  constructor({ pictures, apart = 0 }: ReelOptions) {
    if (!Number.isInteger(pictures) || pictures < 2) {
      throw new Error(`a reel of ${pictures} pictures: it takes two to have anything between them`);
    }
    this.moments = new Float64Array(pictures);
    this.serials = new Float64Array(pictures);
    this.apart = apart;
  }

  /**
   * Room for one more thing's numbers, laid out as `lanes` says: claimed here, as many times four bytes as it is
   * wide and there are pictures, and not again. What `release` gave back is used before anything is claimed.
   */
  track(lanes: readonly ReelLane[]): ReelTrack {
    const width = widthOf(lanes);
    const same = this.spare.findIndex((one) => one.width === width);
    const room = same < 0 ? undefined : this.spare.splice(same, 1)[0]?.numbers;
    return new Track(this, lanes, this.moments.length, room);
  }

  /** A track whose thing will not be shown again: its room goes to the next one as wide. */
  release(track: ReelTrack): void {
    if (track instanceof Track && !this.spare.includes(track)) this.spare.push(track);
  }

  /** The moment of the first picture there is, and of the last: equal, and nought, where there is none. */
  get from(): number {
    return this.count === 0 ? 0 : (this.moments[this.place(0)] as number);
  }
  get to(): number {
    return this.count === 0 ? 0 : (this.moments[this.place(this.count - 1)] as number);
  }
  get pictures(): number {
    return this.count;
  }

  /**
   * Open a picture of the moment `at`, for every track to `put` its numbers in. False where it is too soon
   * after the last for another, and then nothing that is put is kept. A moment before the last one is time
   * gone back: what came after it has not happened.
   */
  begin(at: number): boolean {
    this.now.slot = -1;
    if (this.count > 0) {
      if (at < this.to) this.cut(at);
      if (this.count > 0 && at - this.to < this.apart) return false;
    }
    const { length } = this.moments;
    this.now.slot = this.next;
    this.now.serial = ++this.serial;
    this.serials[this.next] = this.serial;
    this.moments[this.next] = at;
    this.next = (this.next + 1) % length;
    this.count = Math.min(this.count + 1, length);
    return true;
  }

  /** Time goes on from `at`, and every picture after it is forgotten. */
  cut(at: number): void {
    const { length } = this.moments;
    while (this.count > 0 && this.to > at) {
      this.next = (this.next - 1 + length) % length;
      this.count -= 1;
    }
    this.now.slot = -1;
    this.found.a = -1;
  }

  clear(): void {
    this.count = 0;
    this.next = 0;
    this.now.slot = -1;
    this.found.a = -1;
  }

  /** Find the moment `at`, for every track to `read`. Before the first picture is the first, and after the last the last. */
  seek(at: number): boolean {
    const { found, count } = this;
    if (count === 0) {
      found.a = -1;
      return false;
    }
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((this.moments[this.place(middle)] as number) <= at) low = middle;
      else high = middle - 1;
    }
    const a = this.place(low);
    const b = this.place(Math.min(low + 1, count - 1));
    const [x, y] = [this.moments[a] as number, this.moments[b] as number];
    found.a = a;
    found.b = b;
    found.share = y > x ? Math.max(0, Math.min(1, (at - x) / (y - x))) : 0;
    found.serialA = this.serials[a] as number;
    found.serialB = this.serials[b] as number;
    return true;
  }

  private place(nth: number): number {
    const { length } = this.moments;
    return (this.next - this.count + nth + length * 2) % length;
  }
}
