/** Where things are drawn: between two steps of the game, in a hand, or coming into the picture. */
import type { Thing } from '../runtime/thing.ts';

/** A world matrix between two steps. Close enough to a true turn for a sixtieth of a second of one. */
export function between(thing: Thing, alpha: number, out: Float32Array, at: number): void {
  if (thing.carried !== null) {
    out.set(thing.carried.at, at);
    return;
  }
  const now = thing.node.worldMatrix;
  const { before } = thing;
  for (let i = 0; i < 16; i += 1)
    out[at + i] = (before[i] as number) + ((now[i] as number) - (before[i] as number)) * alpha;
}

const HERE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/**
 * Where something is drawn whose mesh was built in the world's own metres: a road, a street, a hill. That is where it is,
 * but while it comes into the picture. Its thing is taken not to be turned, as none of those can be.
 */
export function worldly(thing: Thing): Float32Array {
  if (thing.carried === null) return HERE;
  const { at } = thing.carried;
  const there = (thing.carried.world ??= new Float32Array(16));
  there.set(at);
  for (let r = 0; r < 3; r += 1)
    there[12 + r] =
      (at[12 + r] as number) -
      (at[r] as number) * thing.x -
      (at[4 + r] as number) * thing.y -
      (at[8 + r] as number) * thing.z;
  return there;
}

export const moved = (thing: Thing): boolean => {
  if (thing.carried !== null) return true;
  const now = thing.node.worldMatrix;
  const { before } = thing;
  for (let i = 0; i < 15; i += 1) if (now[i] !== before[i]) return true;
  return false;
};
