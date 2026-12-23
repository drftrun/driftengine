/**
 * Three numbers as a place or a way, for set-ups made once: a new array each time, so for nothing that runs in a step.
 */
import { lengthOf } from './lengthOf.ts';

export type V = readonly [number, number, number];

export const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const half = (a: V): V => [a[0] / 2, a[1] / 2, a[2] / 2];
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: V): V => {
  const long = lengthOf(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Where a joint is on the body as it was modelled, which is what its inverse bind undoes: a turn and a place, and no other shape. */
export function placeOf(inverseBind: Float32Array, joint: number): V {
  const m = (c: number, r: number): number => inverseBind[joint * 16 + c * 4 + r] as number;
  const back = (r: number): number => -(m(r, 0) * m(3, 0) + m(r, 1) * m(3, 1) + m(r, 2) * m(3, 2));
  return [back(0), back(1), back(2)];
}
