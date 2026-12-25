/**
 * Time dealt out evenly: the same poses in the same order, and when each of them comes is another.
 *
 * A movement is told by its poses, and what is between two of them is as fast as they are far apart. So a near pose with a lot of time and a far one
 * with little make somebody hang there and be off all at once, with nothing that would have pushed them. No pose is wrong then, and none of them
 * is touched: how fast it goes is made to gather and to die away.
 *
 * Only what stops somebody may stop them, which is what lands and the floor: there it may change at once, and that is when it was. Whatever else
 * has to be when it is, is `pinned`. What it gives up is a stop that was meant, as of somebody who freezes: pin the frames round it.
 */
import type { Checking, Finding } from './check.ts';
import { checkMovement } from './check.ts';
import { soften, through } from './evened.ts';
import type { Movement } from './movement.ts';
import { fromOwn, ownTurns, placesOf } from './movement.ts';
import { bodyPace, meetsFloor } from './pace.ts';
import { between, lerp, quat, vec } from './turns.ts';

/** What is known of a movement whose time is made even. */
export interface EveningTime extends Checking {
  /** Frames that stay when they are, beside what lands, the first and the last. */
  readonly pinned?: readonly number[];
  /** Frames in which something stops them or sends them off at once, beside what lands and the floor: a blow that is taken, a wall. */
  readonly stops?: readonly number[];
}
/** A movement in even time. */
export interface EvenTime {
  /** It, or the very same where its time was even already or could not be made so. */
  readonly movement: Movement;
  /** Which moment of what it was each frame shows, in frames: for what else is told by time, as a sound of a step. */
  readonly shows: Float64Array;
}

/** By how much the pace may change from a frame to the next, in degrees. */
const SUDDEN = 3;
/** How many frames a pose may come sooner or later than it was told. */
const MOVES = 9;
/** The least there is of it in a frame: whoever is still is still for as long as they were told to be. */
const LEAST = 0.6;
/** A stretch of fewer frames than this has no time to deal out. */
const SHORT = 8;
/** What is found wrong with it may be worse by this much, for the frames are others. */
const AS_GOOD = 1.1;

/** The same poses in even time. Never longer or shorter, and never with anything wrong that was not. */
export function evenTime(m: Movement, how: EveningTime = {}): EvenTime {
  const { landing, loop = false, pinned = [], stops: told = [] } = how;
  const last = m.frames - 1;
  const asIs = (): EvenTime => ({
    movement: m,
    shows: Float64Array.from({ length: m.frames }, (_, f) => f),
  });
  if (last < SHORT) return asIs();
  const places = placesOf(m);
  const pace = bodyPace(m, places);
  const floor = meetsFloor(m, places);
  const inside = (f: number): boolean => f > 0 && f < last;
  const stops = [landing?.frame ?? -1, floor, ...told].map(Math.round).filter(inside);
  const pins = pinned.map(Math.round).filter(inside);
  /* A loop is dealt out with a round before it and one after, so that it goes through its own beginning at the pace it has. */
  const rounds = loop ? 3 : 1;
  const all = Float64Array.from({ length: last * rounds }, (_, i) => pace[i % last] as number);
  const each = (frames: readonly number[]): number[] =>
    Array.from({ length: rounds }, (_, k) => frames.map((f) => f + k * last)).flat();
  /* Where nothing of it has to be when it is, that beginning is as good as any other moment, and where it has come to is where it is begun. */
  const isFree = loop && stops.length + pins.length === 0;
  const ends = loop && !isFree ? [last, last * 2] : [];
  /* And only that round of it counts: the outer ends of the other two are nobody's. */
  const counts = loop ? ([last, last * 2] as const) : ([0, last] as const);
  const dealt = dealtOut(all, each(stops), [...each(pins), ...ends], counts);
  const from = !loop ? 0 : isFree ? whenAt(dealt, last) : last;
  const wants = Float64Array.from({ length: m.frames }, (_, f) =>
    f === last ? last : at(dealt, from + f) - (loop ? last : 0),
  );
  if (wants.every((x, f) => Math.abs(x - f) < 0.25)) return asIs();
  /* As much of it as there can be without anything being wrong with it for it. */
  const was = checkMovement(m, how);
  for (const share of [1, 0.8, 0.6, 0.4, 0.2]) {
    const shows = wants.map((x, f) => f + (x - f) * share);
    const movement = shownAt(m, shows);
    if (isAsGood(checkMovement(movement, how), was)) return { movement, shows };
  }
  return asIs();
}

const isAsGood = (now: readonly Finding[], was: readonly Finding[]): boolean =>
  now.every(({ wrong, part, much }) =>
    was.some((one) => one.wrong === wrong && one.part === part && much <= one.much * AS_GOOD),
  );

/** A line of numbers at a moment between two frames, and the moment at which one that only grows comes to a number. */
function at(line: Float64Array, moment: number): number {
  const i = Math.max(0, Math.min(Math.floor(moment), line.length - 2));
  return (line[i] as number) + ((line[i + 1] as number) - (line[i] as number)) * (moment - i);
}
function whenAt(line: Float64Array, x: number): number {
  let i = 0;
  while (i < line.length - 2 && (line[i + 1] as number) <= x) i += 1;
  const [a, b] = [line[i] as number, line[i + 1] as number];
  return i + (x - a) / (b - a);
}

/** A movement at other moments of itself. */
function shownAt(m: Movement, shows: Float64Array): Movement {
  const own = ownTurns(m);
  const n = m.rig.joints.length;
  const turns = new Float64Array(own.length);
  const hips = new Float64Array(m.hips.length);
  shows.forEach((moment, f) => {
    const i = Math.max(0, Math.min(Math.floor(moment), m.frames - 2));
    const t = moment - i;
    for (let j = 0; j < n; j += 1)
      turns.set(
        between(quat(own, (i * n + j) * 4), quat(own, ((i + 1) * n + j) * 4), t),
        (f * n + j) * 4,
      );
    hips.set(lerp(vec(m.hips, i * 3), vec(m.hips, (i + 1) * 3), t), f * 3);
  });
  return fromOwn(m.rig, turns, hips);
}

/**
 * For each frame which one of those there were it shows: `pace` from each to the next, `stops` where that may change at once, `pins` that stay, and
 * from where to where it `counts`.
 */
function dealtOut(
  pace: Float64Array,
  stops: readonly number[],
  pins: readonly number[],
  counts: readonly [from: number, to: number],
): Float64Array {
  const n = pace.length + 1;
  const gone = new Float64Array(n);
  for (let f = 1; f < n; f += 1)
    gone[f] = (gone[f - 1] as number) + Math.max(pace[f - 1] as number, LEAST);
  const out = gone.slice();
  const edges = [...new Set([0, n - 1, ...stops])].sort((a, b) => a - b);
  edges.slice(1).forEach((b, i) => {
    const a = edges[i] as number;
    if (b - a >= SHORT)
      out.set(
        evened(
          gone.slice(a, b + 1),
          pins.filter((p) => p > a && p < b).map((p) => p - a),
          [counts[0] - a, counts[1] - a],
        ),
        a,
      );
  });
  return momentsOf(gone, out);
}

/** When each of `out` was reached in `gone`, which only grows. */
function momentsOf(gone: Float64Array, out: Float64Array): Float64Array {
  let i = 0;
  return out.map((x) => {
    while (i < gone.length - 2 && (gone[i + 1] as number) <= x) i += 1;
    const [a, b] = [gone[i] as number, gone[i + 1] as number];
    return Math.max(0, Math.min(gone.length - 1, i + (x - a) / (b - a)));
  });
}

/**
 * One stretch between two stops, evened more and more until nothing of it is sudden, or a pose would come too far from when it was told: how fast it
 * goes at a frame becomes how fast it goes about that frame, under a bell that gets wider. That is never less than nothing, so time never goes back.
 * What it comes too early or too late to at a pin is taken off again over all of the way from the one before it.
 */
function evened(
  gone: Float64Array,
  pins: readonly number[],
  counts: readonly [from: number, to: number],
): Float64Array {
  const isCounted = (f: number): boolean => f >= counts[0] && f <= counts[1];
  let best = gone;
  let least = suddenIn(gone, isCounted);
  const last = gone.length - 1;
  const pace = Float64Array.from(
    { length: last },
    (_, f) => (gone[f + 1] as number) - (gone[f] as number),
  );
  const kept = [...new Set([0, ...pins, last])].sort((one, other) => one - other);
  for (let wide = 0.6; wide < last / 3 && least > SUDDEN; wide *= 1.2) {
    const now = new Float64Array(last + 1);
    soften(pace, wide).forEach((x, f) => (now[f + 1] = (now[f] as number) + x));
    const off = through(
      kept,
      kept.map((f) => (now[f] as number) - ((gone[f] as number) - (gone[0] as number))),
    );
    for (let f = 0; f <= last; f += 1) now[f] = (now[f] as number) - off(f) + (gone[0] as number);
    if (now.some((x, f) => f > 0 && x <= (now[f - 1] as number))) break;
    if (momentsOf(gone, now).some((x, f) => isCounted(f) && Math.abs(x - f) > MOVES)) break;
    const sudden = suddenIn(now, isCounted);
    if (sudden < least - 1e-6) [best, least] = [now, sudden];
  }
  return best;
}
/** The most that the pace of it changes from a frame to the next. */
function suddenIn(gone: Float64Array, isCounted: (f: number) => boolean): number {
  let most = 0;
  for (let f = 1; f + 1 < gone.length; f += 1)
    if (isCounted(f))
      most = Math.max(
        most,
        Math.abs((gone[f + 1] as number) - 2 * (gone[f] as number) + (gone[f - 1] as number)),
      );
  return most;
}
