/**
 * A movement told as what is otherwise in it than in another one. One responsibility: to write that down small and to put it back.
 *
 * A movement that was fitted to somebody else is the recorded one with a few joints turned a little otherwise for a while. Of thirty people, each with each, that is hundreds of movements, all of them nearly the same thirty.
 * So what is kept of one is which joints, and how far each is turned or moved from where the recorded one has it, at as few moments as it takes: **a list of whole numbers of two bytes**, which a `.drft` keeps under a name
 * (`data`) as it is.
 *
 * What it gives up is what is smaller than was asked to be kept, half a degree and a millimetre unless said. What would make it wrong is another recorded movement than the one it was told from: it is put on whatever is given.
 */
import type { AnimationClip } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { clipOf, framesOf } from '../take/frames.ts';

/** How near `clipChanges` keeps a movement to what it was. */
export interface ClipChangeOptions {
  /** How far a joint may be from where it is to be, in degrees and in millimetres. */
  readonly degrees?: number;
  readonly millimetres?: number;
  /** Pictures a second: 60 unless said. */
  readonly rate?: number;
}

/** A turn is counted in so many steps to a radian and a way in so many to a metre: a hundredth of a degree and an eighth of a millimetre. */
const PER_RADIAN = 8192;
const PER_METRE = 8000;
const TURN = 0;
const MOVE = 1;
const HEAD = 3;
/** One moment is kept of so many pictures, the first of these that is near enough. */
const EVERY = [12, 8, 6, 4, 3, 2, 1];

/** What is otherwise in `other` than in `given`, both of one skeleton and as long as each other. Nothing but three numbers where nothing is. */
export function clipChanges(
  given: AnimationClip,
  other: AnimationClip,
  rest: Pose,
  { degrees = 0.5, millimetres = 1, rate = 60 }: ClipChangeOptions = {},
): Int16Array {
  const [was, is] = [framesOf(given, rest, { rate }), framesOf(other, rest, { rate })];
  if (was.count !== is.count)
    throw new Error(
      `clipChanges: "${given.name}" has ${was.count} pictures and "${other.name}" ${is.count}`,
    );
  const { count, joints } = was;
  const out: number[] = [rate, count, 0];
  const near = [(degrees * Math.PI) / 180, millimetres / 1000] as const;
  for (let joint = 0; joint < joints; joint += 1)
    for (const kind of [TURN, MOVE] as const) {
      const line = new Float64Array(count * 3);
      for (let f = 0; f < count; f += 1) {
        const at = f * joints + joint;
        if (kind === TURN) between(was.turns, is.turns, at * 4, line, f * 3);
        else
          for (let c = 0; c < 3; c += 1)
            line[f * 3 + c] = (is.moves[at * 3 + c] as number) - (was.moves[at * 3 + c] as number);
      }
      const most = near[kind];
      if (farthest(line, null) <= most) continue;
      const steps = kind === TURN ? PER_RADIAN : PER_METRE;
      for (const every of EVERY) {
        const keys = keysOf(line, every, steps);
        if (every > 1 && farthest(line, linedUp(keys, every, count, steps)) > most) continue;
        out.push(joint, kind, every, ...keys);
        out[2] = (out[2] as number) + 1;
        break;
      }
    }
  return Int16Array.from(out);
}

/** The movement those changes were told of: `given` with them in it. */
export function clipWithChanges(
  given: AnimationClip,
  changes: ArrayLike<number>,
  rest: Pose,
  name = given.name,
): AnimationClip {
  const [rate, count, many] = [changes[0], changes[1], changes[2]] as [number, number, number];
  const frames = framesOf(given, rest, { rate });
  if (frames.count !== count)
    throw new Error(
      `clipWithChanges: "${given.name}" has ${frames.count} pictures, and these are changes to one of ${count}`,
    );
  const { joints } = frames;
  let at = HEAD;
  for (let i = 0; i < many; i += 1) {
    const [joint, kind, every] = [changes[at], changes[at + 1], changes[at + 2]] as [
      number,
      number,
      number,
    ];
    if (!(joint < joints) || !(every > 0))
      throw new Error('clipWithChanges: these are no changes, or those of another skeleton');
    at += 3;
    const long = momentsOf(count, every) * 3;
    const keys = Array.from({ length: long }, (_, k) => changes[at + k] as number);
    at += long;
    const line = linedUp(keys, every, count, kind === TURN ? PER_RADIAN : PER_METRE);
    for (let f = 0; f < count; f += 1) {
      const o = f * joints + joint;
      if (kind === TURN) turned(frames.turns, o * 4, line, f * 3);
      else
        for (let c = 0; c < 3; c += 1)
          frames.moves[o * 3 + c] =
            (frames.moves[o * 3 + c] as number) + (line[f * 3 + c] as number);
    }
  }
  return clipOf(frames, name, rest);
}

const momentsOf = (count: number, every: number): number => Math.ceil((count - 1) / every) + 1;

function keysOf(line: Float64Array, every: number, steps: number): number[] {
  const count = line.length / 3;
  return Array.from({ length: momentsOf(count, every) * 3 }, (_, i) => {
    const f = Math.min(count - 1, Math.floor(i / 3) * every);
    const told = Math.round((line[f * 3 + (i % 3)] as number) * steps);
    return Math.max(-32_768, Math.min(32_767, told));
  });
}

/** Every picture again from the moments that were kept, on a curve through them. */
function linedUp(
  keys: readonly number[],
  every: number,
  count: number,
  steps: number,
): Float64Array {
  const last = keys.length / 3 - 1;
  const line = new Float64Array(count * 3);
  const key = (k: number, c: number): number =>
    (keys[Math.max(0, Math.min(last, k)) * 3 + c] as number) / steps;
  for (let f = 0; f < count; f += 1) {
    const k = Math.min(last, Math.floor(f / every));
    /* The last stretch may be a shorter one: its end is the last picture. */
    const long = Math.min(every, count - 1 - k * every) || 1;
    const t = Math.min(1, (f - k * every) / long);
    for (let c = 0; c < 3; c += 1) {
      const [a, b, d, e] = [key(k - 1, c), key(k, c), key(k + 1, c), key(k + 2, c)];
      line[f * 3 + c] =
        b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
    }
  }
  return line;
}

/** How far the farthest picture of one is from the same of another, or from nought. */
function farthest(line: Float64Array, other: Float64Array | null): number {
  let most = 0;
  for (let i = 0; i < line.length; i += 3) {
    let sum = 0;
    for (let c = 0; c < 3; c += 1)
      sum += ((line[i + c] as number) - (other === null ? 0 : (other[i + c] as number))) ** 2;
    most = Math.max(most, sum);
  }
  return Math.sqrt(most);
}

/** The turn that brings one to the other, told in the joint itself as an axis as long as it goes round. */
function between(a: Float32Array, b: Float32Array, o: number, out: Float64Array, to: number): void {
  const [ax, ay, az, aw] = [-a[o]!, -a[o + 1]!, -a[o + 2]!, a[o + 3]!];
  const [bx, by, bz, bw] = [b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!];
  let [x, y, z, w] = [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
  if (w < 0) [x, y, z, w] = [-x, -y, -z, -w];
  const s = Math.hypot(x, y, z);
  const by_ = s < 1e-9 ? 2 : (2 * Math.atan2(s, w)) / s;
  out[to] = x * by_;
  out[to + 1] = y * by_;
  out[to + 2] = z * by_;
}
function turned(q: Float32Array, o: number, line: Float64Array, from: number): void {
  const [vx, vy, vz] = [line[from]!, line[from + 1]!, line[from + 2]!];
  const goes = Math.hypot(vx, vy, vz);
  const s = goes < 1e-9 ? 0.5 : Math.sin(goes / 2) / goes;
  const [bx, by, bz, bw] = [vx * s, vy * s, vz * s, Math.cos(goes / 2)];
  const [ax, ay, az, aw] = [q[o]!, q[o + 1]!, q[o + 2]!, q[o + 3]!];
  q[o] = aw * bx + ax * bw + ay * bz - az * by;
  q[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  q[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  q[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
