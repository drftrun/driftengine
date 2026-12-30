/** The way a body goes over the ground, and a movement taken off it and put on it again. */
import type { Frames } from './frames.ts';

/** Evenly from its first to its last. */
export const even = (line: readonly number[]): number[] =>
  line.map(
    (_, f) =>
      (line[0] as number) +
      (((line.at(-1) as number) - (line[0] as number)) * f) / (line.length - 1),
  );

/** Without what comes and goes within a step, and with both its ends where they were. */
export function unswayed(line: readonly number[], sigma: number): number[] {
  const n = line.length;
  const [first, last] = [line[0] as number, line[n - 1] as number];
  const read = (f: number): number =>
    f < 0
      ? 2 * first - (line[Math.min(n - 1, -f)] as number)
      : f >= n
        ? 2 * last - (line[Math.max(0, 2 * (n - 1) - f)] as number)
        : (line[f] as number);
  const wide = Math.ceil(sigma * 3);
  return line.map((_, f) => {
    let [sum, all] = [0, 0];
    for (let k = -wide; k <= wide; k += 1) {
      const w = Math.exp(-(k * k) / (2 * sigma * sigma));
      sum += w * read(f + k);
      all += w;
    }
    return sum / all;
  });
}

/** A way, and then another from where it ends. */
export const after = (a: Way, b: Way): Way => {
  const [c, s] = [Math.cos(a.yaw), Math.sin(a.yaw)];
  return { x: a.x + c * b.x + s * b.z, z: a.z + c * b.z - s * b.x, yaw: a.yaw + b.yaw };
};

export type Way = { readonly x: number; readonly z: number; readonly yaw: number };

/** The hips of picture `f`, turned to the left about where they begin and then moved. */
function placed(frames: Frames, hips: number, f: number, { x, z, yaw }: Way): void {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const m = (f * frames.joints + hips) * 3;
  const [px, pz] = [frames.moves[m] as number, frames.moves[m + 2] as number];
  frames.moves[m] = c * px + s * pz + x;
  frames.moves[m + 2] = c * pz - s * px + z;
  if (yaw === 0) return;
  const q = (f * frames.joints + hips) * 4;
  const [bx, by, bz, bw] = [0, 1, 2, 3].map((k) => frames.turns[q + k] as number) as [
    number,
    number,
    number,
    number,
  ];
  const [ay, aw] = [Math.sin(yaw / 2), Math.cos(yaw / 2)];
  frames.turns.set([aw * bx + ay * bz, aw * by + ay * bw, aw * bz - ay * bx, aw * bw - ay * by], q);
}
export const turnAll = (frames: Frames, hips: number, yaw: number): void => {
  for (let f = 0; f < frames.count; f += 1) placed(frames, hips, f, { x: 0, z: 0, yaw });
};
export const shift = (frames: Frames, hips: number, x: number, z: number): void => {
  for (let f = 0; f < frames.count; f += 1) placed(frames, hips, f, { x, z, yaw: 0 });
};
/** Off the spot, along a way. */
export function move(frames: Frames, hips: number, way: (f: number) => Way): void {
  for (let f = 0; f < frames.count; f += 1) placed(frames, hips, f, way(f));
}
/** And onto it again. */
export function undo(frames: Frames, hips: number, way: (f: number) => Way): void {
  for (let f = 0; f < frames.count; f += 1) {
    const { x, z, yaw } = way(f);
    placed(frames, hips, f, { x: -x, z: -z, yaw: 0 });
    placed(frames, hips, f, { x: 0, z: 0, yaw: -yaw });
  }
}
