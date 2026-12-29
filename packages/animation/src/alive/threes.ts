/** Three numbers at a time: what is done with places and directions of a pose that was read by `standIn`, and nothing made for it but by `inFrame`. */
import { sizeOf } from '../ikMath.ts';
import type { Numbers } from './standing.ts';
import { places, turnInto, turns } from './standing.ts';

/** Where a joint of the pose that was read last is. */
export const placed = (j: number, into: Numbers): void => {
  for (let c = 0; c < 3; c += 1) into[c] = places[j * 3 + c] as number;
};
export const dot = (a: Float64Array, b: Float64Array): number =>
  (a[0] as number) * (b[0] as number) +
  (a[1] as number) * (b[1] as number) +
  (a[2] as number) * (b[2] as number);
/** Into a third one, which is neither. */
export function cross(a: Float64Array, b: Float64Array, into: Float64Array): void {
  into[0] = (a[1] as number) * (b[2] as number) - (a[2] as number) * (b[1] as number);
  into[1] = (a[2] as number) * (b[0] as number) - (a[0] as number) * (b[2] as number);
  into[2] = (a[0] as number) * (b[1] as number) - (a[1] as number) * (b[0] as number);
}
/** Made one long, and how long it was. */
export function unit(v: Float64Array): number {
  const long = sizeOf(v[0] as number, v[1] as number, v[2] as number);
  if (long > 1e-12) for (let c = 0; c < 3; c += 1) v[c] = (v[c] as number) / long;
  return long;
}
/** How far apart two joints of the pose that was read last are. */
export const between = (a: number, b: number): number =>
  sizeOf(
    (places[a * 3] as number) - (places[b * 3] as number),
    (places[a * 3 + 1] as number) - (places[b * 3 + 1] as number),
    (places[a * 3 + 2] as number) - (places[b * 3 + 2] as number),
  );
/** A direction of the pose that was read last as a joint has it, and one that a joint has as it is now. */
export function inFrame(j: number, x: number, y: number, z: number): Float64Array {
  for (let c = 0; c < 3; c += 1) back[c] = -(turns[j * 4 + c] as number);
  back[3] = turns[j * 4 + 3] as number;
  const told = new Float64Array(3);
  turnInto(told, 0, back, 0, x, y, z);
  return told;
}
export const inModel = (j: number, v: Float64Array, into: Float64Array): void =>
  turnInto(into, 0, turns, j * 4, v[0] as number, v[1] as number, v[2] as number);
const back = new Float64Array(4);
