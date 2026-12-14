/**
 * What somebody holds, for the editor: which of it is under the pointer, and how it is turned.
 *
 * The run has a held thing where its holder stands, and the picture has it in a hand. A click is on the picture.
 */
import type { Thing, Play } from '@driftengine/game';

export type Turn = [number, number, number, number];

/** The held thing a ray from one point towards another meets first, and how far along that is, from 0 to 1. */
export function heldAlong(
  play: Play,
  from: ArrayLike<number>,
  to: ArrayLike<number>,
): { readonly thing: Thing; readonly at: number } | null {
  let best: { thing: Thing; at: number } | null = null;
  const all: Thing[] = [...play.having('held')];
  for (let i = 0; i < all.length; i += 1) {
    const thing = all[i] as Thing;
    all.push(...thing.children);
    const outline = thing.carried === null ? undefined : play.solids.outline(thing);
    if (outline === undefined || !thing.shown) continue;
    const at = boxAlong(thing.drawn, outline.half, outline.offset, from, to);
    if (at !== null && (best === null || at < best.at)) best = { thing, at };
  }
  return best;
}

/** How far along a line a box is met, its halves in metres along the ways of a matrix, or null. */
export function boxAlong(
  m: ArrayLike<number>,
  half: readonly number[],
  offset: readonly number[],
  from: ArrayLike<number>,
  to: ArrayLike<number>,
): number | null {
  let [enter, leave] = [0, 1];
  for (let axis = 0; axis < 3; axis += 1) {
    const c = axis * 4;
    const way = [m[c] as number, m[c + 1] as number, m[c + 2] as number];
    const long = Math.hypot(...way) || 1;
    let [start, step] = [-(offset[axis] as number), 0];
    for (let k = 0; k < 3; k += 1) {
      const one = (way[k] as number) / long;
      start += ((from[k] as number) - (m[12 + k] as number)) * one;
      step += ((to[k] as number) - (from[k] as number)) * one;
    }
    /* Thinner than a finger is hard to hit, so nothing is. */
    const reach = Math.max(0.03, half[axis] as number);
    if (Math.abs(step) < 1e-9) {
      if (Math.abs(start) > reach) return null;
      continue;
    }
    const [a, b] = [(-reach - start) / step, (reach - start) / step];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (enter > leave) return null;
  }
  return enter;
}

/** How a matrix whose ways are at right angles is turned, however long they are. */
export function turnOf(m: ArrayLike<number>): Turn {
  const col = (c: number): [number, number, number] => {
    const [x, y, z] = [m[c] as number, m[c + 1] as number, m[c + 2] as number];
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const [x, y, z] = [col(0), col(4), col(8)];
  const w = Math.sqrt(Math.max(0, 1 + x[0] + y[1] + z[2])) / 2;
  const signed = (value: number, sign: number): number =>
    Math.sign(sign || 1) * (Math.sqrt(Math.max(0, value)) / 2);
  return [
    signed(1 + x[0] - y[1] - z[2], y[2] - z[1]),
    signed(1 - x[0] + y[1] - z[2], z[0] - x[2]),
    signed(1 - x[0] - y[1] + z[2], x[1] - y[0]),
    w,
  ];
}
