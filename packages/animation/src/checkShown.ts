/**
 * A movement as it is shown, picture by picture, on a screen whose pictures are not all as long as each other: how suddenly a joint turns another way, how far a joint is off the way it was going, and what stands still in one picture and goes twice as far in the next.
 *
 * **A clip that is right can be shown wrong.** Rules go in steps of their own and a picture is drawn between two of them, a limb is bent onto something, a progress is counted in whole steps. Sampled sixty times a second, evenly, all of that looks right: a value that is counted in steps falls on every picture. At forty-five,
 * at fifty-seven and at a hundred and forty-four it does not, and somebody's hips go forward in jolts. So the movement is played as a game plays it, once at each of several rates, and what comes out is measured.
 *
 * Of somebody who holds still it asks far more, where it is told from when on they do: `still`.
 *
 * It answers with what is past what is let by, for `refuseClips`: a number that is bad stops a build, and is not only printed. What it gives up is taste, as `FigureWatch` does, which also knows feet and ground. What would make it wrong is a blow or a fall, whose joints are thrown: let more by for those.
 */
import type { Joint } from '@driftengine/drft';

import { centre, inWorld, spot, standAt } from './alive/bodyPlace.ts';
import type { JointRef } from './alive/standing.ts';
import { jointOf, places as standing, standIn } from './alive/standing.ts';
import { PlaceWatch, allowed } from './alive/watchPlaces.ts';
import { TurnWatch } from './alive/watchTurns.ts';
import type { Pose } from './pose.ts';

/** Somebody in one picture. */
export interface ShownNow {
  readonly pose: Pose;
  /** Where they are in the world, as sixteen numbers. Where they were made unless said. */
  readonly at?: ArrayLike<number>;
  /** They were put somewhere else, and nothing is asked of how they came here. */
  readonly isCut?: boolean;
}
/** A movement as a game plays it, from its beginning. */
export interface ShownPlay {
  /** One step of the rules, where there are any. */
  step?(): void;
  /** The picture `alpha` of the way from the last step to the next, so long after the last picture and `seconds` after the beginning. */
  show(alpha: number, dtSec: number, seconds: number): ShownNow;
}
/** How often a second pictures come, and whether they are as uneven as on a screen that has something else to do as well. */
export interface ShownRate {
  readonly hz: number;
  readonly isUneven: boolean;
}
/** For how long a movement is played, at which rates, and what is let by. */
export interface ShownChecking {
  readonly seconds: number;
  readonly rates?: readonly ShownRate[];
  /** How often a second the rules go on. 60 where absent. */
  readonly stepHz?: number;
  /** How many degrees a joint may turn otherwise than a picture ago: 32 where absent, which the hardest movements stay under. Somebody who was recorded stays under 6 at a run. */
  readonly degrees?: number;
  /**
   * How many millimetres a joint may be off the way it was going: 160 where absent. A foot at a run is off by seventy and a hand in a jump by a hundred and fifty; a limb that is thrown by three hundred, and is let by with a number of its own. What a hand does that is bent onto something is nearer to sixty.
   */
  readonly millimetres?: number;
  /**
   * From when on they hold still, standing or on a knee, in seconds after the beginning, and by how many millimetres a joint may go farther in a sixtieth of a second than it did in the one before: 1.5 where absent. Whoever breathes and shifts their weight stays under one.
   *
   * **What is let by of somebody who moves hides all that is wrong with somebody who does not**: a correction that is left off under two millimetres comes and goes with every breath, and a knee that twitches by four is nowhere near a hundred and sixty. Let them come to where they stand by themselves, and begin a second after that: what shakes was mostly put there by the way they came.
   */
  readonly still?: { readonly from: number; readonly millimetres?: number };
  /** Joints that nothing is asked of, each with what hangs from it: cloth, hair. */
  readonly leaves?: readonly JointRef[];
}
/** One joint that is shown wrong, where it is worst over all the rates. */
export interface ShownFault {
  readonly movement: string;
  readonly kind: 'turns' | 'goes' | 'stands still' | 'stirs';
  readonly joint: number;
  readonly name: string;
  readonly rate: ShownRate;
  readonly seconds: number;
  /** In degrees, in millimetres, or in pictures. */
  readonly much: number;
  /** How far past what is let by. */
  readonly past: number;
  readonly says: string;
}

/** An even sixty, where nothing shows, and three where it does. */
export const SHOWN_RATES: readonly ShownRate[] = [
  { hz: 60, isUneven: false },
  { hz: 45, isUneven: true },
  { hz: 57, isUneven: true },
  { hz: 144, isUneven: false },
];

/**
 * How long each picture lasts on a real screen, in seconds, the same every time it is asked: a quarter shorter or longer than they should, and one in fourteen nearly twice as long.
 */
export function unevenPictures(hz: number, seed = 7): () => number {
  let state = Math.max(1, Math.floor(seed));
  return () => {
    state = (state * 16807) % 2147483647;
    const r = state / 2147483647;
    return (0.75 + 0.5 * r + (r > 0.93 ? 0.9 : 0)) / hz;
  };
}

/** What moves less than this in a picture stands still, and what moves more moves, in millimetres and in degrees. */
const [STILL_MM, MOVES_MM] = [0.02, 0.6];
/** So many pictures of a joint's that stand still between two that move are a pattern and no chance: a share of those in which it moves, and at the least. */
const [SHARE, LEAST] = [0.12, 6];
/** How much farther a joint of somebody who holds still goes in a sixtieth of a second than in the one before, in millimetres. */
const STIRS = 1.5;
/** What stands still for so many pictures in a row rests. */
const RESTS = 5;

/** One body that several movements are played on, one after another. */
export interface ShownBody {
  /** Another of them begins with the next picture, on whatever is left of the one before. */
  plays(name: string): void;
  step?(): void;
  /** As `ShownPlay.show`, `seconds` after this one began. */
  show(alpha: number, dtSec: number, seconds: number): ShownNow;
}
/** A movement among several, and how long it is played. */
export interface ShownMove {
  readonly name: string;
  readonly seconds: number;
}

/**
 * The same of several movements that are played one after another on one body, which does not begin anew between them, and then once more in another order. A fault says in which order it was found.
 *
 * **What somebody did before changes how the next one comes out**: a foot that is still on its way, a spring that has a speed, a side an elbow was on. A slide that was right three times of three by itself was past what is let by after a climb, every time. So each has another one before it the second time, and one that is alone is played twice. What it gives up is all the other orders there are; name those that matter in `orders`.
 */
export function checkShownMoves(
  moves: readonly ShownMove[],
  joints: readonly Joint[],
  begin: () => ShownBody,
  {
    orders,
    ...checking
  }: Omit<ShownChecking, 'seconds' | 'still'> & {
    /** Which orders, by their names. As they are told and the other way round unless said. */
    readonly orders?: readonly (readonly string[])[];
  } = {},
): ShownFault[] {
  if (moves.length === 0) throw new Error('checkShownMoves: no movement was told');
  const names = moves.map(({ name }) => name);
  const lasts = new Map(moves.map(({ name, seconds }) => [name, seconds]));
  const all = orders ?? [names, names.length === 1 ? [...names, ...names] : [...names].reverse()];
  const worst = new Map<string, ShownFault>();
  for (const order of all) {
    const ends: number[] = [];
    for (const name of order) {
      const seconds = lasts.get(name);
      if (seconds === undefined)
        throw new Error(
          `checkShownMoves: an order has "${name}", and the movements are ${names.join(', ')}`,
        );
      ends.push((ends.at(-1) ?? 0) + seconds);
    }
    const at = (seconds: number): number => {
      const i = ends.findIndex((end) => seconds < end);
      return i < 0 ? order.length - 1 : i;
    };
    const found = checkShown(
      (seconds) => {
        const i = at(seconds);
        const before = i > 0 ? `after ${order[i - 1]}, ` : '';
        return `${order[i]} (${before}in the order ${order.join(', ')})`;
      },
      joints,
      () => {
        const body = begin();
        let now = -1;
        return {
          step: () => body.step?.(),
          show(alpha, dtSec, seconds) {
            for (const i = at(seconds); now < i;) body.plays(order[(now += 1)] as string);
            return body.show(alpha, dtSec, seconds - (ends[now - 1] ?? 0));
          },
        };
      },
      { ...checking, seconds: ends.at(-1) as number },
    );
    /* Each once for each movement, in the order it is worst in. */
    for (const fault of found) {
      const key = `${fault.kind} ${fault.joint} ${fault.movement.split(' (')[0]}`;
      if ((worst.get(key)?.past ?? 0) < fault.past) worst.set(key, fault);
    }
  }
  return [...worst.values()].sort((a, b) => b.past - a.past);
}

/** Everything of a movement that is shown wrong, the worst first, each joint once for each kind. `begin` is asked once for each rate, and begins anew. `movement` is what it is called, or what it is called at a second of it. */
export function checkShown(
  movement: string | ((seconds: number) => string),
  joints: readonly Joint[],
  begin: () => ShownPlay,
  {
    seconds,
    rates = SHOWN_RATES,
    stepHz = 60,
    degrees = 32,
    millimetres = 160,
    still: holds,
    leaves = [],
  }: ShownChecking,
): ShownFault[] {
  const isLeft = new Uint8Array(joints.length);
  for (const ref of leaves) isLeft[jointOf(joints, ref)] = 1;
  joints.forEach(({ parent }, j) => {
    if (parent >= 0 && isLeft[parent] === 1) isLeft[j] = 1;
  });
  const called = (at: number): string => (typeof movement === 'string' ? movement : movement(at));
  const worst = new Map<string, ShownFault>();
  const tell = (
    kind: ShownFault['kind'],
    joint: number,
    rate: ShownRate,
    at: number,
    much: number,
    past: number,
  ): void => {
    const move = called(at);
    const key = `${kind} ${joint} ${move}`;
    if ((worst.get(key)?.past ?? 0) >= past) return;
    const name = joints[joint]?.name ?? `joint ${joint}`;
    const how = {
      turns: `turns ${much.toFixed(0)} degrees otherwise than a picture before`,
      goes: `is ${much.toFixed(0)} mm off the way it was going`,
      stirs: `goes ${much.toFixed(1)} mm farther in a sixtieth of a second than in the one before, while they hold still`,
      'stands still': `stands still in ${much.toFixed(0)} pictures between two in which it moves, as what is counted in whole steps does`,
    }[kind];
    const says = `${move}: "${name}" ${how}, at ${at.toFixed(2)} s, with ${rate.hz} pictures a second${rate.isUneven ? ' of uneven length' : ''}`;
    worst.set(key, { movement: move, kind, joint, name, rate, seconds: at, much, past, says });
  };
  const now = new Float64Array(joints.length * 3);
  const twitch = holds === undefined ? null : new StirWatch(joints.length);
  let pictures = 0;
  let stillPictures = 0;
  for (const rate of rates) {
    const play = begin();
    const [turns, goes] = [new TurnWatch(joints.length), new PlaceWatch(joints.length)];
    const still = new StillWatch(joints.length);
    twitch?.clear();
    const next = rate.isUneven ? unevenPictures(rate.hz) : () => 1 / rate.hz;
    let [at, owed, last] = [0, 0, 1 / rate.hz];
    for (let dt = 0; at <= seconds; dt = next()) {
      at += dt;
      owed += dt;
      while (play.step !== undefined && owed >= 1 / stepHz) {
        play.step();
        owed -= 1 / stepHz;
      }
      const { pose, at: where = HERE, isCut = false } = play.show(owed * stepHz, dt, at);
      if (isCut) {
        turns.clear();
        goes.clear();
        still.clear();
        twitch?.clear();
      }
      pictures += 1;
      standAt(where);
      standIn(joints, pose);
      for (let j = 0; j < joints.length; j += 1) {
        inWorld(
          standing[j * 3] as number,
          standing[j * 3 + 1] as number,
          standing[j * 3 + 2] as number,
        );
        for (let c = 0; c < 3; c += 1) now[j * 3 + c] = spot[c] as number;
      }
      const whole = now.every(Number.isFinite) && Number.isFinite(centre[0] as number);
      if (!whole)
        throw new Error(
          `${called(at)}: something of what is shown is no number, at ${at.toFixed(2)} s with ${rate.hz} pictures a second`,
        );
      turns.see(pose.rotation, dt);
      goes.see(now, dt, Infinity);
      still.see(now);
      /* By time: what speeds up is as far off its way as the square of how long that was. */
      const lasts = allowed(dt, last);
      last = dt;
      for (let j = 0; j < joints.length; j += 1) {
        if (isLeft[j] === 1) continue;
        const turned = (turns.jumps[j] as number) / lasts;
        if (turned > degrees) tell('turns', j, rate, at, turned, turned - degrees);
        const off = (goes.off[j] as number) / lasts;
        if (off > millimetres) tell('goes', j, rate, at, off, off - millimetres);
      }
      if (twitch === null || holds === undefined) continue;
      twitch.see(now, dt);
      if (at < holds.from) continue;
      stillPictures += 1;
      const { millimetres: most = STIRS } = holds;
      for (let j = 0; j < joints.length; j += 1) {
        const by = twitch.by[j] as number;
        if (isLeft[j] === 0 && by > most) tell('stirs', j, rate, at, by, by - most);
      }
    }
    for (let j = 0; j < joints.length; j += 1) {
      const many = still.count[j] as number;
      if (isLeft[j] === 0 && many >= LEAST && many > (still.moved[j] as number) * SHARE)
        tell('stands still', j, rate, at, many, many);
    }
  }
  if (pictures <= rates.length)
    throw new Error(`${called(0)}: nothing was shown of it, so nothing is known of it`);
  if (holds !== undefined && stillPictures <= rates.length)
    throw new Error(
      `${called(0)}: they are to hold still from ${holds.from} s on, and it is played for ${seconds} s`,
    );
  return [...worst.values()].sort((a, b) => b.past - a.past);
}

/** By how much farther each joint goes in a sixtieth of a second than it did in the picture before, in millimetres: how suddenly it goes at another speed, which is the same number at any rate. */
class StirWatch {
  readonly by: Float64Array;
  private readonly was: Float64Array;
  private readonly fast: Float64Array;
  private seen = 0;

  constructor(joints: number) {
    this.by = new Float64Array(joints);
    this.was = new Float64Array(joints * 3);
    this.fast = new Float64Array(joints * 3);
  }
  see(now: Float64Array, dt: number): void {
    if (!(dt > 0)) return;
    const { by, was, fast } = this;
    for (let j = 0; j < by.length; j += 1) {
      let far = 0;
      for (let c = j * 3; c < j * 3 + 3; c += 1) {
        const goes = ((now[c] as number) - (was[c] as number)) / dt;
        far += (goes - (fast[c] as number)) ** 2;
        fast[c] = goes;
        was[c] = now[c] as number;
      }
      by[j] = this.seen > 1 ? (Math.sqrt(far) * 1000) / 60 : 0;
    }
    this.seen += 1;
  }
  clear(): void {
    this.seen = 0;
  }
}

/** Of each joint in how many pictures it stood still that came between two in which it moved, and in how many it moved. */
class StillWatch {
  readonly count: Uint32Array;
  readonly moved: Uint32Array;
  private readonly was: Float64Array;
  /** For how many pictures each has stood still since it moved last, and `RESTS` for one that did not lately. */
  private readonly since: Uint8Array;
  private seen = 0;

  constructor(joints: number) {
    this.count = new Uint32Array(joints);
    this.moved = new Uint32Array(joints);
    this.was = new Float64Array(joints * 3);
    this.since = new Uint8Array(joints).fill(RESTS);
  }
  see(now: Float64Array): void {
    const { count, moved, was, since } = this;
    for (let j = 0; j < count.length; j += 1) {
      const [x, y, z] = [0, 1, 2].map(
        (c) => (now[j * 3 + c] as number) - (was[j * 3 + c] as number),
      ) as [number, number, number];
      const far = this.seen > 0 ? Math.hypot(x, y, z) * 1000 : 0;
      if (far > MOVES_MM) {
        moved[j]! += 1;
        if ((since[j] as number) < RESTS) count[j]! += since[j] as number;
        since[j] = 0;
      } else if (far < STILL_MM) since[j] = Math.min(RESTS, (since[j] as number) + 1);
      else since[j] = RESTS;
      for (let c = 0; c < 3; c += 1) was[j * 3 + c] = now[j * 3 + c] as number;
    }
    this.seen += 1;
  }
  clear(): void {
    this.seen = 0;
    this.since.fill(RESTS);
  }
}
const HERE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
