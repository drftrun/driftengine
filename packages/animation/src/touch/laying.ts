/**
 * Where a hand that rests lies, kept from one frame to the next: nine numbers off the pose it was animated in, bettered a little every frame, and
 * what is shown of them.
 *
 * **It goes on from where it lies.** Looked for anew in every frame, the best place for a hand is another one for a hair's difference in the pose,
 * and a hand on a hip leapt 5 to 24 cm about on it, sixty times a second, on somebody who only breathed. So there is one list of what is wrong
 * with how it lies: each place of the palm that is in the air, each of the arm that is in them, how far it is from how it was animated. Only what
 * makes the whole of that less is taken.
 *
 * **All nine at once**, as a least-squares fit (Levenberg and Marquardt's): a palm that turns has to move as well, and an elbow has to go round for
 * both. Tried one after another each of them stuck where only two together would have helped.
 *
 * What it gives up is the best place there is, for the best that is near: a hand that has come to lie well enough stays, though there may be a
 * better place on the other side of the hip.
 */

/** A shoulder, an elbow and a wrist, each turned about three ways, in radians. */
export const OFF = 9;
/** As much of each of them as is tried to see what it does. */
const TRIED = 0.012;
/** And as much as is taken in one go at the most: what was seen of it holds for no more. */
const MOST = 0.45;
/**
 * By how much less wrong it has to be to be taken once it lies, and a share of what is wrong on top for one that lies badly: anything at all is a hand
 * that never comes to rest. A palm that is off by a millimetre is wrong by as much.
 */
const BY_FAR = 0.004;
const SHARE = 0.02;
/** And so many times that, once it has lain for a while. */
const SETTLED = 6;
/** How long it takes to come to lie, in seconds. */
const COMES = 0.4;
/** So much worse than it was, whoever has it has moved, and it comes to lie anew. */
const WORSE = 1.5;
/**
 * How long what is shown takes to come to where it lies, in seconds: while it comes down, and once it has lain. One that is on them and finds a better
 * place slides there in its own time, since whoever sees it go sees nothing that would have sent it.
 */
const FOLLOWS = 0.09;
const SLIDES = 0.36;
/** How careful the first step is. */
const BOLD = 0.01;
/** How much shorter each try is than the last: a hand that lies against somebody has only a little way to go before it is in them, and has to slide. */
const SHORTER = 0.35;
/** How many things may be wrong with it. */
export const WRONGS = 256;

export interface Laying {
  /** Whether it lay on something in the frame before, and how long it has. */
  isKnown: boolean;
  seconds: number;
  /** The same, and not begun anew where it comes to lie anew. */
  lain: number;
  /** Where it lies, and how wrong that is. */
  readonly at: Float64Array;
  wrong: number;
  /** And how wrong it was as nothing better was found. */
  least: number;
  /** How careful the next step is: more after one that did not help. */
  careful: number;
  /** What is shown, and how fast it goes. */
  readonly shown: Float64Array;
  readonly speed: Float64Array;
}

export const createLaying = (): Laying => ({
  isKnown: false,
  seconds: 0,
  lain: 0,
  at: new Float64Array(OFF),
  wrong: Infinity,
  least: 0,
  careful: BOLD,
  shown: new Float64Array(OFF),
  speed: new Float64Array(OFF),
});

/** Whoever knows what is wrong with a hand that lies somewhere: each thing into `out`, 0 where it is right, always as many. How many. */
export type Wrong = (at: Float64Array, out: Float64Array) => number;

/** Begin again from where it was animated. */
export function forget(one: Laying): void {
  one.isKnown = false;
  one.seconds = one.lain = 0;
  one.least = 0;
  one.careful = BOLD;
  one.at.fill(0);
  one.speed.fill(0);
}

/**
 * How wrong it lies where it lay, now: asked at the beginning of every frame, since what it lies on has moved. Whether it is to be bettered: one
 * that has come to lie, and lies as well as when nothing better was found, is left alone.
 */
export function again(one: Laying, wrong: Wrong): boolean {
  const now = sum(HERE, wrong(one.at, HERE));
  if (now > one.wrong * WORSE + 0.1) one.seconds = 0;
  one.wrong = now;
  if (one.seconds < COMES || now > one.least + slack(one)) return true;
  one.least = Math.min(one.least, now);
  return false;
}
/** Nothing was found that is better: this is how it lies, until it lies worse. */
export function rests(one: Laying): void {
  one.least = one.wrong;
}

/** The longer it has lain, the more it takes to move it: of two arms that are crossed each would go after the other for as long as they are. */
const slack = ({ wrong, seconds }: Laying): number =>
  (BY_FAR + SHARE * wrong) * Math.min(SETTLED, 1 + 4 * Math.max(0, seconds - COMES));

/** Take a place that somebody proposes, where it is better. */
export function offer(one: Laying, at: Float64Array, wrong: Wrong): boolean {
  const count = wrong(at, THERE);
  const now = sum(THERE, count);
  if (!(now < one.wrong - (one.seconds < COMES ? 1e-6 : slack(one)))) return false;
  one.at.set(at);
  one.wrong = now;
  HERE.set(THERE);
  return true;
}

/**
 * Whoever knows what a little of each of the nine does to each thing that is wrong, by the radian, into `out`: `WRONGS` of them for the first, and then
 * the next. Asked right after how wrong it is there.
 */
export type Does = (at: Float64Array, out: Float64Array) => void;

/**
 * Better it, once: see what a little of each of the nine does to all that is wrong, and take the step that should have it all right, no joint farther
 * than `most`. What each does is tried where nobody says it, which is asking nine times.
 */
export function better(one: Laying, wrong: Wrong, most = MOST, does?: Does): boolean {
  const count = wrong(one.at, HERE);
  does?.(one.at, DOES);
  for (let k = 0; does === undefined && k < OFF; k += 1) {
    TRY.set(one.at);
    TRY[k] = (one.at[k] as number) + TRIED;
    wrong(TRY, THERE);
    for (let i = 0; i < count; i += 1)
      DOES[k * WRONGS + i] = ((THERE[i] as number) - (HERE[i] as number)) / TRIED;
  }
  for (let j = 0; j < OFF; j += 1) {
    let to = 0;
    for (let i = 0; i < count; i += 1) to -= (DOES[j * WRONGS + i] as number) * (HERE[i] as number);
    WISH[j] = to;
    for (let k = 0; k <= j; k += 1) {
      let both = 0;
      for (let i = 0; i < count; i += 1)
        both += (DOES[j * WRONGS + i] as number) * (DOES[k * WRONGS + i] as number);
      ALL[j * OFF + k] = ALL[k * OFF + j] = both;
    }
  }
  for (let tries = 0; tries < 3; tries += 1) {
    if (solved(one.careful)) {
      /* All of it shorter, and not each joint by itself: they go together, and one that is held back sends the others somewhere else. */
      let farthest = 0;
      for (let k = 0; k < OFF; k += 1) farthest = Math.max(farthest, Math.abs(STEP[k] as number));
      const share = Math.min(1, (most * SHORTER ** tries) / Math.max(1e-9, farthest));
      for (let k = 0; k < OFF; k += 1) TRY[k] = (one.at[k] as number) + (STEP[k] as number) * share;
      if (offer(one, TRY, wrong)) {
        one.careful = Math.max(1e-4, one.careful * 0.3);
        return true;
      }
    }
    one.careful *= 6;
  }
  /* Nothing near is better now. What it lies on moves, and the next time it is looked for as boldly as at first. */
  one.careful = BOLD;
  return false;
}

/** The step, by elimination; the more careful, the shorter and the straighter down. Whether there is one. */
function solved(careful: number): boolean {
  for (let j = 0; j < OFF; j += 1) {
    for (let k = 0; k < OFF; k += 1) LEFT[j * OFF + k] = ALL[j * OFF + k] as number;
    LEFT[j * OFF + j] = (ALL[j * OFF + j] as number) * (1 + careful) + 1e-9;
    STEP[j] = WISH[j] as number;
  }
  for (let j = 0; j < OFF; j += 1) {
    const by = LEFT[j * OFF + j] as number;
    if (!(by > 1e-12)) return false;
    for (let i = j + 1; i < OFF; i += 1) {
      const share = (LEFT[i * OFF + j] as number) / by;
      if (share === 0) continue;
      for (let k = j; k < OFF; k += 1)
        LEFT[i * OFF + k] = (LEFT[i * OFF + k] as number) - share * (LEFT[j * OFF + k] as number);
      STEP[i] = (STEP[i] as number) - share * (STEP[j] as number);
    }
  }
  for (let j = OFF - 1; j >= 0; j -= 1) {
    let left = STEP[j] as number;
    for (let k = j + 1; k < OFF; k += 1)
      left -= (LEFT[j * OFF + k] as number) * (STEP[k] as number);
    STEP[j] = left / (LEFT[j * OFF + j] as number);
  }
  return true;
}

function sum(all: Float64Array, count: number): number {
  let out = 0;
  for (let i = 0; i < count; i += 1) out += (all[i] as number) * (all[i] as number);
  return out;
}

const HERE = new Float64Array(WRONGS);
const THERE = new Float64Array(WRONGS);
const DOES = new Float64Array(WRONGS * OFF);
const ALL = new Float64Array(OFF * OFF);
const LEFT = new Float64Array(OFF * OFF);
const WISH = new Float64Array(OFF);
const STEP = new Float64Array(OFF);
const TRY = new Float64Array(OFF);

/**
 * Where it lies is told anew, since the arm is animated somewhere else by now: what is shown is as far from it as it was before, each joint from its
 * own. A turn put on a turn and not added to it, which for a hand that is a good way behind is somewhere else altogether.
 */
export function movedTo(one: Laying, to: Float64Array): void {
  const { at, shown } = one;
  for (let k = 0; k < OFF; k += 3) {
    awayFrom(at, shown, k);
    from(to, shown, k);
  }
  at.set(to);
}

/** Bring what is shown to where it lies, as a spring does that never goes past; at once where there was nothing before. */
export function follow(one: Laying, dtSec: number): void {
  const { at, shown, speed } = one;
  one.seconds += dtSec;
  one.lain += dtSec;
  if (!one.isKnown) {
    shown.set(at);
    one.isKnown = true;
    return;
  }
  const w = 2 / (FOLLOWS + (SLIDES - FOLLOWS) * Math.min(1, Math.max(0, one.lain / COMES - 1)));
  const x = w * Math.max(0, dtSec);
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  for (let k = 0; k < OFF; k += 3) {
    awayFrom(at, shown, k);
    for (let c = 0; c < 3; c += 1) {
      const change = AWAY[c] as number;
      const by = ((speed[k + c] as number) + w * change) * dtSec;
      speed[k + c] = ((speed[k + c] as number) - w * by) * e;
      AWAY[c] = (change + by) * e;
    }
    from(at, shown, k);
  }
}

const AWAY = new Float64Array(3);
const [ONE, TWO] = [new Float64Array(4), new Float64Array(4)];
/** How far what is shown of a joint is from where it lies, as a turn after that one, into `AWAY`. */
function awayFrom(at: Float64Array, shown: Float64Array, k: number): void {
  turnOf(-(at[k] as number), -(at[k + 1] as number), -(at[k + 2] as number), ONE);
  turnOf(shown[k] as number, shown[k + 1] as number, shown[k + 2] as number, TWO);
  joined(AWAY, 0);
}
/** And what is shown from that. */
function from(at: Float64Array, shown: Float64Array, k: number): void {
  turnOf(at[k] as number, at[k + 1] as number, at[k + 2] as number, ONE);
  turnOf(AWAY[0] as number, AWAY[1] as number, AWAY[2] as number, TWO);
  joined(shown, k);
}
function turnOf(x: number, y: number, z: number, out: Float64Array): void {
  const angle = Math.sqrt(x * x + y * y + z * z);
  const s = angle > 1e-9 ? Math.sin(angle / 2) / angle : 0.5;
  out[0] = x * s;
  out[1] = y * s;
  out[2] = z * s;
  out[3] = Math.cos(angle / 2);
}
/** `ONE` and after it `TWO`, as an axis as long as its angle, the short way round. */
function joined(out: Float64Array, k: number): void {
  const ax = ONE[0] as number;
  const ay = ONE[1] as number;
  const az = ONE[2] as number;
  const aw = ONE[3] as number;
  const bx = TWO[0] as number;
  const by = TWO[1] as number;
  const bz = TWO[2] as number;
  const bw = TWO[3] as number;
  const x = aw * bx + ax * bw + ay * bz - az * by;
  const y = aw * by - ax * bz + ay * bw + az * bx;
  const z = aw * bz + ax * by - ay * bx + az * bw;
  const w = aw * bw - ax * bx - ay * by - az * bz;
  const sin = Math.sqrt(x * x + y * y + z * z);
  const turn = (w < 0 ? -1 : 1) * (sin > 1e-9 ? (2 * Math.atan2(sin, Math.abs(w))) / sin : 2);
  out[k] = x * turn;
  out[k + 1] = y * turn;
  out[k + 2] = z * turn;
}
