/**
 * One movement out of a recording, as a game plays it: cut out, looking ahead, going round without a seam, begun on the foot it is asked
 * to, on the spot, and with **how far it goes at every moment and when its feet come down written beside it**.
 *
 * The last is what the others are for. A walk that is played by the second slides wherever whoever walks goes at another pace than whoever
 * was recorded; played by how far they have gone (`secondsAt`), each foot is over the same stone from when it comes down to when it leaves,
 * whatever the pace, and a start, a stop and a turn are no more trouble than the middle of the walk.
 *
 * It is done on the body the clip is for, after `retargetPersonClip`: how far a step carries is as long as the legs are.
 *
 * What it gives up is a second look at what was recorded: a stumble stays one. What would make it wrong is a movement on a slope or stairs,
 * whose feet have no one floor: `travel: 'kept'` leaves those as they were.
 */
import type { AnimationClip, Joint } from '@driftengine/drft';
import { jointOf, trunkOf } from '../alive/standing.ts';
import type { PersonJoints } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { Footfall, Side } from './footfalls.ts';
import { footfallsOf, onGround, overFloor } from './footfalls.ts';
import { clipOf, framesOf, picked, placesIn } from './frames.ts';
import { planted } from './planted.ts';
import { after, even, move, shift, turnAll, undo, unswayed } from './way.ts';
import type { Way } from './way.ts';
import { closed, roundIn, seamOf } from './goesRound.ts';

/** Which part of a recording, whether it goes round, and on which foot it begins. */
export interface TakeOptions {
  /** What of it, in seconds. All of it where left out. */
  readonly from?: number;
  readonly to?: number;
  /** Its end goes over into its beginning. `'find'` looks for the two moments between `from` and `to` that do so best, `atLeast` so many seconds apart. */
  readonly loops?: boolean | 'find';
  readonly atLeast?: number;
  readonly reversed?: boolean;
  /** 2 is twice as fast. */
  readonly speed?: number;
  /** Which foot comes down as it begins, for one that goes round. */
  readonly begins?: Side;
  /** Whether it goes over the ground in the clip itself, or stays on the spot and is moved by the game. `'out'` unless said. */
  readonly travel?: 'kept' | 'out';
  /** The same for a body that turns as it goes. `'kept'` unless said. */
  readonly turns?: 'kept' | 'out';
  /** Its floor is made level, and is where the body stands as it was built, unless it is stairs. True unless said. */
  readonly level?: boolean;
  /** Each foot stays where it stands: see `planted.ts`. True unless said. */
  readonly plants?: boolean;
  /** So many degrees to the left of straight ahead, or as it was recorded. */
  readonly facing?: number | 'as recorded';
  /** Pictures a second. 60 unless said: at half of that a foot that comes down is a corner in the line it goes. */
  readonly rate?: number;
}

/** What is known of a clip beside its joints. It is all numbers and names, so it goes into a file as it is: `JSON.stringify` it into a `DATA` block. */
export interface TakeNotes {
  readonly name: string;
  readonly seconds: number;
  readonly loops: boolean;
  /** How far apart the joint that was farthest off was at the end and at the beginning, in millimetres, before it was made to go round. */
  readonly seam?: number;
  /** How far whoever does it comes, in metres, and on the whole how fast. */
  readonly metres: number;
  readonly speed: number;
  /** Pictures a second of `travelled` and `path`. */
  readonly rate: number;
  /** How far they have come at each picture. It never goes back. */
  readonly travelled: readonly number[];
  /** Where that is and how they are turned there, three numbers a picture: to the left, ahead, and to the left again in radians. What a clip that was put on the spot was moved by. */
  readonly path: readonly number[];
  readonly footfalls: readonly (Footfall & { readonly metres: number })[];
}
/** One movement cut out of a recording, with what a game wants to know of it. */
export interface Take {
  readonly clip: AnimationClip;
  readonly notes: TakeNotes;
}

const TAU = Math.PI * 2;
const near = (a: number): number => a - TAU * Math.round(a / TAU);
const round = (x: number, by = 10_000): number => Math.round(x * by) / by;

/** Cut one movement out of a recording and make it fit to be played: looking ahead, on the spot, round without a seam. */
export function takeClip(
  clip: AnimationClip,
  {
    joints,
    rest,
    person,
  }: { readonly joints: readonly Joint[]; readonly rest: Pose; readonly person: PersonJoints },
  options: TakeOptions = {},
): Take {
  const {
    from = 0,
    to = clip.durationSec,
    loops = false,
    atLeast = 0.5,
    reversed = false,
    speed = 1,
    begins,
    travel = 'out',
    turns = 'kept',
    facing = 0,
    level = true,
    plants = true,
    rate = 60,
  } = options;
  if (!(to > from) || from < 0 || to > clip.durationSec + 1e-3)
    throw new Error(
      `"${clip.name}" is ${clip.durationSec.toFixed(2)} s long, and was asked for from ${from} to ${to}`,
    );
  if (begins !== undefined && loops === false)
    throw new Error(
      `"${clip.name}" begins on its ${begins} foot only where it goes round: say so with \`loops\``,
    );
  const { hips } = trunkOf(joints, person);
  const legs = [jointOf(joints, person.left.thigh), jointOf(joints, person.right.thigh)] as const;
  let frames = framesOf(clip, rest, { from, to, rate, speed });
  if (reversed)
    frames = picked(
      frames,
      Array.from({ length: frames.count }, (_, f) => frames.count - 1 - f),
    );
  const placed = (): Float32Array => placesIn(frames, joints, rest);
  let at = placed();
  /** Which way they look, to the left of ahead: square to the line between their legs. */
  const looks = (places: Float32Array, f: number): number => {
    const [x, z] = [0, 2].map(
      (c) =>
        (places[(f * joints.length + legs[0]) * 3 + c] as number) -
        (places[(f * joints.length + legs[1]) * 3 + c] as number),
    ) as [number, number];
    return Math.atan2(-z, x);
  };

  /* On a belt it is the floor that goes: they went the other way over it. */
  const { floor } = onGround(frames, at, joints, person);
  const slack = Math.hypot(...floor) * 0.5;
  if (floor[0] !== 0 || floor[1] !== 0) {
    move(frames, hips, (f) => ({
      x: (-floor[0] * f) / rate,
      z: (-floor[1] * f) / rate,
      yaw: 0,
    }));
    at = placed();
  }

  if (level) {
    const over = overFloor(
      frames,
      at,
      onGround(frames, at, joints, person, slack),
      joints,
      person,
      placesIn(
        {
          ...frames,
          count: 1,
          turns: Float32Array.from(rest.rotation),
          moves: Float32Array.from(rest.translation),
        },
        joints,
        rest,
      ),
    );
    if (over !== null) {
      over.forEach((by, f) => {
        const y = (f * joints.length + hips) * 3 + 1;
        frames.moves[y] = (frames.moves[y] as number) - by;
      });
      at = placed();
    }
  }

  if (loops === 'find') {
    const [a, b] = roundIn(frames, at, hips, (f) => looks(at, f), Math.round(atLeast * rate));
    frames = picked(
      frames,
      Array.from({ length: b - a + 1 }, (_, i) => a + i),
    );
    at = placed();
  }

  /* Ahead is where they look on the whole, or as they begin where they turn; and exactly where they go, where that is nearly the same. */
  const hipsAt = (f: number, c: 0 | 2): number => at[(f * joints.length + hips) * 3 + c] as number;
  const last = (): number => frames.count - 1;
  if (facing !== 'as recorded') {
    const first = looks(at, 0);
    let [turned, mean] = [0, 0];
    for (let f = 1; f < frames.count; f += 1) {
      turned += near(looks(at, f) - looks(at, f - 1));
      mean += turned;
    }
    let yaw = first + (Math.abs(turned) > Math.PI / 4 ? 0 : mean / frames.count);
    const [x, z] = [hipsAt(last(), 0) - hipsAt(0, 0), hipsAt(last(), 2) - hipsAt(0, 2)];
    const goes = Math.atan2(x, z);
    if (
      Math.abs(turned) <= Math.PI / 4 &&
      Math.hypot(x, z) > 0.4 &&
      Math.abs(near(goes - yaw)) < 0.35
    )
      yaw = goes;
    turnAll(frames, hips, (facing * Math.PI) / 180 - yaw);
    at = placed();
  }

  /* The way they go: straight and even for what goes round, and their hips without the sway of each step for what does not. */
  const goesRound = loops !== false;
  const heads: number[] = [];
  for (let f = 0; f < frames.count; f += 1)
    heads.push(
      f === 0 ? looks(at, 0) : (heads[f - 1] as number) + near(looks(at, f) - looks(at, f - 1)),
    );
  const lines = [
    Array.from({ length: frames.count }, (_, f) => hipsAt(f, 0)),
    Array.from({ length: frames.count }, (_, f) => hipsAt(f, 2)),
    heads,
  ] as const;
  const [xs, zs, yaws] = lines.map((line) =>
    goesRound ? even(line) : unswayed(line, rate * 0.3),
  ) as unknown as readonly [number[], number[], number[]];
  const turnsOut =
    turns === 'out' ||
    (goesRound && Math.abs((heads.at(-1) as number) - (heads[0] as number)) > 0.12);
  const [x0, z0] = [xs[0] as number, zs[0] as number];
  const wayOf = (f: number) => ({
    x: (xs[f] as number) - x0,
    z: (zs[f] as number) - z0,
    yaw: turnsOut ? (yaws[f] as number) - (yaws[0] as number) : 0,
  });

  /* Onto the spot, whatever is asked for: what goes round is made to there. Where it begins is under the hips. */
  shift(frames, hips, -x0, -z0);
  undo(frames, hips, wayOf);
  let seam: number | undefined;
  if (goesRound) {
    seam = seamOf(frames, placesIn(frames, joints, rest));
    closed(frames);
  }
  let way = Array.from({ length: frames.count }, (_, f) => wayOf(f));

  /** Over the ground, one round before and one after what goes round, so that a step over its seam is a step like any other. */
  const overGround = () => {
    const n = frames.count - 1;
    const rounds = goesRound ? 3 : 1;
    const all = goesRound
      ? picked(
          frames,
          Array.from({ length: n * rounds + 1 }, (_, f) => (f === n * rounds ? n : f % n)),
        )
      : { ...frames, turns: frames.turns.slice(), moves: frames.moves.slice() };
    const end = way.at(-1) as Way;
    const begins: Way[] = [{ x: 0, z: 0, yaw: 0 }];
    for (let k = 1; k <= rounds; k += 1) begins.push(after(begins[k - 1] as Way, end));
    move(all, hips, (f) =>
      after(
        begins[Math.min(rounds - 1, Math.floor(f / n))] as Way,
        way[f - n * Math.min(rounds - 1, Math.floor(f / n))] as Way,
      ),
    );
    const at = placesIn(all, joints, rest);
    return {
      all,
      at,
      ground: onGround(all, at, joints, person, slack),
      first: goesRound ? n : 0,
      start: begins[goesRound ? 1 : 0] as Way,
    };
  };

  if (begins !== undefined) {
    const { all, at: places, ground, first } = overGround();
    const n = frames.count - 1;
    const falls = footfallsOf(all, places, ground, joints, person).filter(
      (one) =>
        one.side === begins && one.at * rate > first - 0.5 && one.at * rate < first + n - 0.5,
    );
    const [fall] = falls;
    if (fall !== undefined) {
      const start = Math.round(fall.at * rate) - first;
      const spot = frames;
      frames = picked(
        spot,
        Array.from({ length: spot.count }, (_, f) => (start + f) % n),
      );
      way = Array.from({ length: frames.count }, (_, f) => wayOf(f));
    }
  }

  if (plants) {
    const { all, at: places, ground, first } = overGround();
    planted(all, places, ground, joints, person, rest);
    /* What a leg is turned from its hips is the same on the spot. */
    for (const side of [person.left, person.right])
      for (const ref of [side.thigh, side.shin, side.foot, side.toe]) {
        const j = jointOf(joints, ref);
        for (let f = 0; f < frames.count; f += 1) {
          const from = ((first + f) * joints.length + j) * 4;
          frames.turns.set(all.turns.subarray(from, from + 4), (f * joints.length + j) * 4);
        }
      }
  }
  const { all, at: places, ground, first, start } = overGround();
  const over = goesRound
    ? { ...frames, turns: frames.turns.slice(), moves: frames.moves.slice() }
    : all;
  if (goesRound) move(over, hips, (f) => way[f] as Way);
  const last_ = first + frames.count - 1;
  const falls = footfallsOf(all, places, ground, joints, person)
    .filter((one) => !goesRound || (one.at * rate > first - 0.5 && one.at * rate < last_ - 0.5))
    .map((one) => {
      const [c, s] = [Math.cos(start.yaw), Math.sin(start.yaw)];
      const [x, z] = [one.x - start.x, one.z - start.z];
      return {
        ...one,
        at: Math.max(0, one.at - first / rate),
        until: one.until - first / rate,
        x: c * x - s * z,
        z: c * z + s * x,
      };
    });
  const travelled = [0];
  for (let f = 1; f < way.length; f += 1) {
    const [a, b] = [way[f - 1] as Way, way[f] as Way];
    travelled.push((travelled[f - 1] as number) + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const seconds = (frames.count - 1) / rate;
  const metres = travelled.at(-1) as number;
  const notes: TakeNotes = {
    name: clip.name,
    seconds: round(seconds),
    loops: goesRound,
    ...(seam === undefined ? {} : { seam: round(seam * 1000, 10) }),
    metres: round(metres),
    speed: round(metres / seconds),
    rate,
    travelled: travelled.map((x) => round(x)),
    path: way.flatMap(({ x, z, yaw }) => [round(x), round(z), round(yaw)]),
    footfalls: falls.map((one) => ({
      ...one,
      at: round(one.at),
      until: round(one.until),
      x: round(one.x),
      z: round(one.z),
      metres: round(travelled[Math.min(travelled.length - 1, Math.round(one.at * rate))] as number),
    })),
  };
  return { clip: clipOf(travel === 'kept' ? over : frames, clip.name, rest), notes };
}
