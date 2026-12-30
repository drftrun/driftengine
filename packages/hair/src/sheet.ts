/**
 * Long hair that is loose, hung as one sheet: a few strings from temple to temple round the back of the head, and every lock between two of them.
 *
 * Six hundred locks to the shoulder blades that each swing alone cross one another, part over a shoulder one by one and are a millisecond and more. What anybody sees of such hair is the sheet: it lags
 * behind a head that turns, swings out and comes back, and slides off a shoulder. Seven strings of five places do that and cost next to nothing.
 *
 * What it gives up is a lock that goes its own way within the sheet. What would make it wrong is hair in two halves, before one shoulder and behind the other, modelled as neighbours: they are one sheet here.
 */
import type { HairLocks } from './locks.ts';
import { countLocks } from './locks.ts';

/** How a cut's loose hair is hung as a sheet: `HairMotionOptions.sheet`. */
export interface HairSheetOptions {
  /** How many strings carry it, side by side. Seven where left out. */
  readonly strings?: number;
  /** How many places of each of them move. Five where left out. */
  readonly places?: number;
  /** How much of the way to where the strings beside it are each is drawn, in a step of a hundred and twentieth of a second. */
  readonly together?: number;
}

/** From how freely a place swings on it hangs, and is not the head's. */
const HANGS = 0.12;
/** How long what hangs has to be for a lock to be a part of the sheet, in metres, and how much of that downward. */
const LONG = 0.1;
const DOWN = 0.55;

/** What the strings are, and where among them each place of each lock is. */
export interface HairSheet {
  /** The strings as locks, for a `HairMotion` of their own: their first place is a little above where they begin to hang, since a lock's first two are the head's. */
  readonly strings: HairLocks;
  /** Whether each lock is a part of it. */
  readonly has: Uint8Array;
  /** Two numbers a place: which string, with how far on to the next, and how far down it. Down it is under one for what the head holds. */
  readonly where: Float32Array;
  /** How long the strings are, in the middle. */
  readonly long: number;
}

/** The sheet of a cut, or null where nothing of it hangs so. `free` is how freely each place swings, and `leaves` says which locks are something else's. */
export function sheetOf(
  locks: HairLocks,
  free: Float32Array,
  options: HairSheetOptions = {},
  leaves?: Uint8Array,
): HairSheet | null {
  const { strings = 7, places = 5 } = options;
  if (!(Number.isInteger(strings) && strings >= 2 && Number.isInteger(places) && places >= 2))
    throw new Error(
      `hair: a sheet is of two strings of two places at the least, and ${strings} of ${places} were asked for`,
    );
  const { steps, line } = locks;
  const count = countLocks(locks);
  const has = new Uint8Array(count);
  const starts = new Int32Array(count);
  const longs = new Float32Array(count);
  const apart = (i: number): number =>
    Math.hypot(
      at(line, i, 0) - at(line, i - 1, 0),
      at(line, i, 1) - at(line, i - 1, 1),
      at(line, i, 2) - at(line, i - 1, 2),
    );
  let [mx, mz, many] = [0, 0, 0];
  for (let k = 0; k < count; k += 1) {
    if (leaves?.[k]) continue;
    let s = 1;
    while (s < steps - 1 && (free[k * steps + s] as number) < HANGS) s += 1;
    let long = 0;
    for (let q = s + 1; q < steps; q += 1) long += apart(k * steps + q);
    const [from, tip] = [k * steps + s, (k + 1) * steps - 1];
    if (long < LONG || at(line, from, 1) - at(line, tip, 1) < long * DOWN) continue;
    has[k] = 1;
    starts[k] = s;
    longs[k] = long;
    mx += at(line, from, 0);
    mz += at(line, from, 2);
    many += 1;
  }
  if (many < strings) return null;
  mx /= many;
  mz /= many;
  /* Where round the head each hangs. The widest gap between any two is the face, and the ring goes from one side of it to the other. */
  const round = new Float32Array(count);
  const all: number[] = [];
  for (let k = 0; k < count; k += 1) {
    if (has[k] === 0) continue;
    const i = k * steps + Math.min(steps - 1, (starts[k] as number) + 1);
    round[k] = Math.atan2(at(line, i, 0) - mx, at(line, i, 2) - mz);
    all.push(round[k] as number);
  }
  all.sort((a, b) => a - b);
  let [begin, gap] = [all[0] as number, (all[0] as number) + 2 * Math.PI - (all.at(-1) as number)];
  for (let q = 1; q < all.length; q += 1) {
    const wide = (all[q] as number) - (all[q - 1] as number);
    if (wide > gap) [begin, gap] = [all[q] as number, wide];
  }
  const span = Math.max(2 * Math.PI - gap, 1e-3);
  const along = (k: number): number => {
    let a = (round[k] as number) - begin;
    if (a < -1e-6) a += 2 * Math.PI;
    return Math.min(strings - 1, Math.max(0, (a / span) * (strings - 1)));
  };

  /* Each string is the middle of the locks about it, place by place. */
  const S = places + 1;
  const made = {
    line: new Float32Array(strings * (S + 1) * 3),
    wide: new Float32Array(strings * 2).fill(0.02),
    out: new Float32Array(strings * (S + 1) * 3),
  };
  const weigh = new Float32Array(strings);
  const reach = new Float32Array(strings);
  const spot = [0, 0, 0];
  const add = (n: number, k: number, w: number): void => {
    weigh[n] = (weigh[n] as number) + w;
    reach[n] = (reach[n] as number) + w * (longs[k] as number);
    for (let p = 0; p <= places; p += 1) {
      placeOn(
        line,
        k * steps + (starts[k] as number),
        (k + 1) * steps - 1,
        ((longs[k] as number) * p) / places,
        spot,
      );
      for (let c = 0; c < 3; c += 1)
        made.line[(n * (S + 1) + p + 1) * 3 + c] =
          (made.line[(n * (S + 1) + p + 1) * 3 + c] as number) + w * (spot[c] as number);
    }
  };
  for (let k = 0; k < count; k += 1) {
    if (has[k] === 0) continue;
    const u = along(k);
    const n = Math.min(strings - 2, Math.floor(u));
    add(n, k, 1 - (u - n));
    add(n + 1, k, u - n);
  }
  for (let n = 0; n < strings; n += 1) {
    /* Nobody near: the lock that is nearest is the string. */
    if ((weigh[n] as number) < 1e-3) {
      let [nearest, off] = [-1, Infinity];
      for (let k = 0; k < count; k += 1)
        if (has[k] === 1 && Math.abs(along(k) - n) < off)
          [nearest, off] = [k, Math.abs(along(k) - n)];
      made.line.fill(0, n * (S + 1) * 3, (n + 1) * (S + 1) * 3);
      weigh[n] = 0;
      reach[n] = 0;
      add(n, nearest, 1);
    }
    const w = 1 / (weigh[n] as number);
    reach[n] = (reach[n] as number) * w;
    const o = n * (S + 1) * 3;
    for (let q = o + 3; q < o + (S + 1) * 3; q += 1) made.line[q] = (made.line[q] as number) * w;
    /* And one place more, two centimetres over the first, as straight up as the string goes down from it. */
    const [dx, dy, dz] = [0, 1, 2].map(
      (c) => (made.line[o + 3 + c] as number) - (made.line[o + 6 + c] as number),
    ) as [number, number, number];
    const l = 0.02 / (Math.hypot(dx, dy, dz) || 1);
    made.line.set(
      [
        (made.line[o + 3] as number) + dx * l,
        (made.line[o + 4] as number) + dy * l,
        (made.line[o + 5] as number) + dz * l,
      ],
      o,
    );
    for (let p = 0; p <= S; p += 1) {
      const [x, z] = [
        (made.line[o + p * 3] as number) - mx,
        (made.line[o + p * 3 + 2] as number) - mz,
      ];
      const far = Math.hypot(x, z) || 1;
      made.out.set([x / far, 0, z / far], o + p * 3);
    }
  }

  const where = new Float32Array(count * steps * 2);
  for (let k = 0; k < count; k += 1) {
    if (has[k] === 0) continue;
    const u = along(k);
    const n = Math.min(strings - 2, Math.floor(u));
    const long = (reach[n] as number) * (1 - (u - n)) + (reach[n + 1] as number) * (u - n);
    let far = 0;
    for (let s = 0; s < steps; s += 1) {
      const i = k * steps + s;
      if (s > (starts[k] as number)) far += apart(i);
      where[i * 2] = u;
      where[i * 2 + 1] = s <= (starts[k] as number) ? 0 : Math.min(S, 1 + (far / long) * places);
    }
  }
  const freely = new Float32Array(strings * (S + 1));
  for (let i = 0; i < freely.length; i += 1) freely[i] = i % (S + 1) < 2 ? 0 : 1;
  return {
    strings: { steps: S + 1, line: made.line, out: made.out, wide: made.wide, free: freely },
    has,
    where,
    long: reach.reduce((sum, one) => sum + one, 0) / strings,
  };
}

/**
 * Where the strings have a place of a lock: how far they have gone there from where they were modelled, into `out`. Between two strings by halves, and down them by a quadratic B-spline, so that a lock
 * bends evenly where five places have corners.
 */
export function carriedBy(sheet: HairSheet, now: Float32Array, i: number, out: Float32Array): void {
  const { strings, where } = sheet;
  const { steps, line } = strings;
  const u = where[i * 2] as number;
  const v = where[i * 2 + 1] as number;
  out[0] = 0;
  out[1] = 0;
  out[2] = 0;
  if (v < 1) return;
  const many = line.length / (steps * 3);
  const n = Math.min(many - 2, Math.floor(u));
  const middle = Math.min(steps - 1, Math.round(v));
  const d = v - middle;
  for (let side = 0; side < 2; side += 1) {
    const share = side === 0 ? 1 - (u - n) : u - n;
    for (let p = -1; p <= 1; p += 1) {
      const w = share * (p === 0 ? 0.75 - d * d : 0.5 * (0.5 + p * d) ** 2);
      const o = ((n + side) * steps + Math.min(steps - 1, Math.max(0, middle + p))) * 3;
      for (let c = 0; c < 3; c += 1)
        out[c] = (out[c] as number) + w * ((now[o + c] as number) - (line[o + c] as number));
    }
  }
}

const at = (from: Float32Array, i: number, c: number): number => from[i * 3 + c] as number;

/** The spot so far along a lock from one of its places on. */
function placeOn(line: Float32Array, from: number, to: number, far: number, out: number[]): void {
  let left = far;
  for (let i = from + 1; i <= to; i += 1) {
    const long = Math.hypot(
      at(line, i, 0) - at(line, i - 1, 0),
      at(line, i, 1) - at(line, i - 1, 1),
      at(line, i, 2) - at(line, i - 1, 2),
    );
    if (left > long && i < to) {
      left -= long;
      continue;
    }
    const t = Math.min(1, left / (long || 1));
    for (let c = 0; c < 3; c += 1) out[c] = at(line, i - 1, c) * (1 - t) + at(line, i, c) * t;
    return;
  }
  for (let c = 0; c < 3; c += 1) out[c] = at(line, from, c);
}
