/**
 * The few turns and angles the runtime needs, over plain arrays and allocating nothing.
 *
 * Through the engine's exact functions, because a browser's own `sin` may differ from another's in its last bit,
 * and a game played twice from one recording has to come out the same on every machine.
 */
import { exactAcos, exactCos, exactSin } from '@driftengine/core';
import type { HexColor, Triple } from '../project/types.ts';

export const RADIANS = Math.PI / 180;

/** The angle of a direction, from the arc cosine the engine keeps the same everywhere. */
export function exactAtan2(y: number, x: number): number {
  const length = Math.sqrt(x * x + y * y);
  if (length === 0) return 0;
  const angle = exactAcos(Math.max(-1, Math.min(1, x / length)));
  return y < 0 ? -angle : angle;
}

const exactAsin = (x: number): number => Math.PI / 2 - exactAcos(x);

/** Degrees about y, then x, then z, into a quaternion at `out`. The order `EntityData.rotation` promises. */
export function quaternionFrom(degrees: ArrayLike<number>, out: Float32Array): Float32Array {
  const hx = ((degrees[0] ?? 0) * RADIANS) / 2;
  const hy = ((degrees[1] ?? 0) * RADIANS) / 2;
  const hz = ((degrees[2] ?? 0) * RADIANS) / 2;
  const sx = exactSin(hx);
  const cx = exactCos(hx);
  const sy = exactSin(hy);
  const cy = exactCos(hy);
  const sz = exactSin(hz);
  const cz = exactCos(hz);
  out[0] = cy * sx * cz + sy * cx * sz;
  out[1] = sy * cx * cz - cy * sx * sz;
  out[2] = cy * cx * sz - sy * sx * cz;
  out[3] = cy * cx * cz + sy * sx * sz;
  return out;
}

/** A quaternion back into degrees about y, then x, then z. */
export function degreesFrom(q: ArrayLike<number>): Triple {
  const x = q[0] ?? 0;
  const y = q[1] ?? 0;
  const z = q[2] ?? 0;
  const w = q[3] ?? 1;
  const sinX = Math.max(-1, Math.min(1, 2 * (w * x - y * z)));
  const about = exactAsin(sinX);
  if (Math.abs(sinX) > 0.99999) {
    /* Looking straight up or down, where y and z turn about the same line: all of it is given to y. */
    return [about / RADIANS, (2 * exactAtan2(y, w)) / RADIANS, 0];
  }
  return [
    about / RADIANS,
    exactAtan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) / RADIANS,
    exactAtan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)) / RADIANS,
  ];
}

/** Turn a vector by a quaternion, into `out`. */
export function turned(
  q: ArrayLike<number>,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): Float64Array {
  const qx = q[0] ?? 0;
  const qy = q[1] ?? 0;
  const qz = q[2] ?? 0;
  const qw = q[3] ?? 1;
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty;
  out[1] = y + qw * ty + qz * tx - qx * tz;
  out[2] = z + qw * tz + qx * ty - qy * tx;
  return out;
}

/** The turn about y, in radians, that faces along a direction over the ground. Zero faces +z. */
export const headingOf = (x: number, z: number): number => exactAtan2(x, z);

/** The heading a quaternion faces. */
export function headingFrom(q: ArrayLike<number>): number {
  const x = q[0] ?? 0;
  const y = q[1] ?? 0;
  const z = q[2] ?? 0;
  const w = q[3] ?? 1;
  return exactAtan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
}

/** The short way round from one angle to another. */
export function angleTo(from: number, to: number): number {
  let turn = (to - from) % (Math.PI * 2);
  if (turn > Math.PI) turn -= Math.PI * 2;
  if (turn < -Math.PI) turn += Math.PI * 2;
  return turn;
}

/** `#rrggbb` as the light it reflects, which is what the renderer works in. */
export function linearColor(
  hex: HexColor | null | undefined,
  out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const value = /^#([0-9a-f]{6})$/i.exec(hex ?? '')?.[1];
  const packed = value === undefined ? 0xffffff : Number.parseInt(value, 16);
  for (let i = 0; i < 3; i += 1) {
    const c = ((packed >> (16 - i * 8)) & 255) / 255;
    out[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }
  return out;
}
