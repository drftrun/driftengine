/**
 * BVH, which is what most free recordings of people come in: a skeleton as it hangs with nothing turned, and for every picture of the
 * recording how far each joint is turned about each axis, in the order the file says.
 *
 * What comes out is a skeleton and one movement, as of any other file with bones and no skin. **The format says no unit**: files are in
 * centimetres, in inches and in numbers of nobody's. A skeleton that stands taller than three is taken to be of somebody 1.7 metres tall,
 * which whoever puts the movement on another body measures again by the legs anyway.
 */
import type { AnimationClip, DrftSkin, Joint, JointTrack } from '@driftengine/drft';
import { DrftError } from '@driftengine/drft';

type Channel = 'Xposition' | 'Yposition' | 'Zposition' | 'Xrotation' | 'Yrotation' | 'Zrotation';
interface Read {
  readonly name: string;
  readonly parent: number;
  readonly offset: [number, number, number];
  channels: Channel[];
}

/** A recording as a skeleton and one movement, in metres. */
export interface BvhMotion {
  readonly skin: DrftSkin;
  readonly clip: AnimationClip;
  /** What the file's numbers were multiplied by to be metres. */
  readonly scale: number;
  readonly framesPerSec: number;
}

const TALL = 1.7;

/** Whether a text is a BVH, by its first word. */
export function isBvh(text: string): boolean {
  return /^\s*HIERARCHY\b/.test(text);
}

/** Read a BVH, which most free recordings of people come in. */
export function readBvh(text: string, name = 'motion'): BvhMotion {
  const words = text.split(/\s+/).filter(Boolean);
  let at = 0;
  const next = (): string => {
    const word = words[at++];
    if (word === undefined) throw new DrftError('this BVH ends in the middle of its skeleton');
    return word;
  };
  const number = (): number => {
    const word = next();
    const value = Number(word);
    if (!Number.isFinite(value))
      throw new DrftError(`this BVH has "${word}" where a number should be`);
    return value;
  };
  if (next() !== 'HIERARCHY')
    throw new DrftError('this is no BVH: it does not begin with HIERARCHY');
  const all: Read[] = [];
  const stack: number[] = [];
  let isEnd = false;
  const tips: [number, number, number][] = [];
  for (;;) {
    const word = next();
    if (word === 'MOTION') break;
    if (word === 'ROOT' || word === 'JOINT') {
      /* A name may have spaces in it: everything up to the bracket. */
      let called = next();
      while (words[at] !== '{' && at < words.length) called += ` ${next()}`;
      all.push({ name: called, parent: stack.at(-1) ?? -1, offset: [0, 0, 0], channels: [] });
      isEnd = false;
    } else if (word === 'End') {
      next();
      isEnd = true;
    } else if (word === '{') stack.push(isEnd ? -2 : all.length - 1);
    else if (word === '}') {
      stack.pop();
      isEnd = false;
    } else if (word === 'OFFSET') {
      const offset: [number, number, number] = [number(), number(), number()];
      if (isEnd) tips.push(offset);
      else (all.at(-1) as { offset: [number, number, number] }).offset = offset;
    } else if (word === 'CHANNELS') {
      const count = number();
      (all.at(-1) as Read).channels = Array.from({ length: count }, () => next() as Channel);
    } else
      throw new DrftError(`this BVH has "${word}" in its skeleton, which is none of its words`);
  }
  if (all.length === 0) throw new DrftError('this BVH has no joints');
  if (next() !== 'Frames:') throw new DrftError('this BVH says no number of frames');
  const frames = number();
  if (next() !== 'Frame' || next() !== 'Time:')
    throw new DrftError('this BVH says no time between frames');
  const each = number();
  const width = all.reduce((sum, { channels }) => sum + channels.length, 0);
  if (frames < 1 || words.length - at < frames * width)
    throw new DrftError(
      `this BVH says ${frames} frames of ${width} numbers, and has ${words.length - at} numbers`,
    );

  const world: [number, number, number][] = [];
  for (const { parent, offset } of all) {
    const up = parent < 0 ? [0, 0, 0] : (world[parent] as number[]);
    world.push([
      offset[0] + (up[0] as number),
      offset[1] + (up[1] as number),
      offset[2] + (up[2] as number),
    ]);
  }
  const heights = world.map(([, y]) => y);
  const tall = Math.max(...heights) - Math.min(...heights);
  /* As it hangs with nothing turned, its hips are where the numbers begin and its feet far under the floor the recording walks on. */
  const under = Math.min(...heights);
  const scale = tall > 3 ? TALL / (tall * 1.1) : 1;

  const joints: Joint[] = all.map(({ name: called, parent }) => ({ name: called, parent }));
  const inverseBind = new Float32Array(all.length * 16);
  world.forEach(([x, y, z], j) =>
    inverseBind.set(
      [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x * scale, (under - y) * scale, -z * scale, 1],
      j * 16,
    ),
  );
  const times = Float32Array.from({ length: frames }, (_, f) => f * each);
  const turns = all.map(() => new Float32Array(frames * 4));
  const moves = all.map(({ channels }) =>
    channels.some((one) => one.endsWith('position')) ? new Float32Array(frames * 3) : null,
  );
  for (let f = 0; f < frames; f++)
    all.forEach(({ channels, offset }, j) => {
      let q: [number, number, number, number] = [0, 0, 0, 1];
      const move = [...offset] as [number, number, number];
      for (const channel of channels) {
        const value = number();
        const axis = 'XYZ'.indexOf(channel[0] as string);
        if (channel.endsWith('position')) move[axis] = value;
        else {
          const half = (value * Math.PI) / 360;
          const by: [number, number, number, number] = [0, 0, 0, Math.cos(half)];
          by[axis] = Math.sin(half);
          const [ax, ay, az, aw] = q;
          const [bx, by_, bz, bw] = by;
          q = [
            aw * bx + ax * bw + ay * bz - az * by_,
            aw * by_ - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by_ - ay * bx + az * bw,
            aw * bw - ax * bx - ay * by_ - az * bz,
          ];
        }
      }
      /* The short way from the last, or what is between two pictures goes all the way round. */
      const held = turns[j] as Float32Array;
      if (f > 0 && q.reduce((sum, x, c) => sum + x * (held[(f - 1) * 4 + c] as number), 0) < 0)
        q = q.map((x) => -x) as typeof q;
      held.set(q, f * 4);
      moves[j]?.set(
        move.map((x) => x * scale),
        f * 3,
      );
    });
  const tracks: JointTrack[] = all.flatMap((_, joint) => [
    { joint, path: 'rotation' as const, times, values: turns[joint] as Float32Array },
    ...(moves[joint] === null || moves[joint] === undefined
      ? []
      : [{ joint, path: 'translation' as const, times, values: moves[joint] as Float32Array }]),
  ]);
  return {
    skin: { joints, inverseBind },
    clip: { name, durationSec: (frames - 1) * each, tracks },
    scale,
    framesPerSec: each > 0 ? 1 / each : 0,
  };
}
