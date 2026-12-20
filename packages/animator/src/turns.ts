/**
 * The sums a body is worked out with: places as three numbers and turns as four, (x, y, z, w), in plain arrays by offset.
 *
 * Everything here is in double precision. A movement is worked out once and kept, so what it costs is nothing beside a
 * foot that drifts by what single precision loses over a chain of fifteen joints.
 */

/** Three numbers, or four, at an offset into something longer. */
export type Numbers = Float64Array | Float32Array | number[];
export type V = [number, number, number];
export type Q = [number, number, number, number];

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;

export const clamp = (x: number, least: number, most: number): number =>
  x < least ? least : x > most ? most : x;
/** From 0 to 1 as `x` does, starting and ending level. */
export const smooth = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export const mixed = (a: number, b: number, t: number): number => a + (b - a) * t;

export const vec = (a: ArrayLike<number>, at = 0): V => [
  a[at] as number,
  a[at + 1] as number,
  a[at + 2] as number,
];
export const plus = (a: V, b: V, by = 1): V => [
  a[0] + b[0] * by,
  a[1] + b[1] * by,
  a[2] + b[2] * by,
];
export const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: V, by: number): V => [a[0] * by, a[1] * by, a[2] * by];
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const long = (a: V): number => Math.sqrt(dot(a, a));
/** Of length one; of nothing, nothing. */
export const unit = (a: V): V => times(a, 1 / Math.max(long(a), 1e-9));
/** What is left of `a` across `along`, which is of length one. */
export const across = (a: V, along: V): V => plus(a, along, -dot(a, along));
export const lerp = (a: V, b: V, t: number): V => [
  mixed(a[0], b[0], t),
  mixed(a[1], b[1], t),
  mixed(a[2], b[2], t),
];

export const STILL: Q = [0, 0, 0, 1];
export const quat = (a: ArrayLike<number>, at = 0): Q => [
  a[at] as number,
  a[at + 1] as number,
  a[at + 2] as number,
  a[at + 3] as number,
];
/** First `b` and then `a`. */
export const joined = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const back = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
export const turned = (q: Q, v: V): V => {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + y * tz - z * ty,
    v[1] + w * ty + z * tx - x * tz,
    v[2] + w * tz + x * ty - y * tx,
  ];
};
export const tidy = (q: Q): Q => {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** A turn by `angle` radians round an axis of length one. */
export const about = (axis: V, angle: number): Q => {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
};
/** A turn told as its axis, as long as its angle is in radians: and the same the other way, the short way round. */
export const turnOf = (v: V): Q => {
  const a = long(v);
  return a < 1e-9 ? [v[0] / 2, v[1] / 2, v[2] / 2, 1] : about(times(v, 1 / a), a);
};
export const axisOf = (q: Q): V => {
  const s = q[3] < 0 ? -1 : 1;
  const l = Math.hypot(q[0], q[1], q[2]);
  const k = l < 1e-9 ? 2 * s : (2 * Math.atan2(l, q[3] * s) * s) / l;
  return [q[0] * k, q[1] * k, q[2] * k];
};
/** Part of the way from one turn to another, the short way. */
export const between = (a: Q, b: Q, t: number): Q => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = d < 0 ? -1 : 1;
  d = Math.min(1, d * sign);
  const angle = Math.acos(d);
  const s = Math.sin(angle);
  const p = s < 1e-5 ? 1 - t : Math.sin((1 - t) * angle) / s;
  const q = (s < 1e-5 ? t : Math.sin(t * angle) / s) * sign;
  return tidy([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q]);
};
/** The shortest turn that takes one direction onto another, both of length one. */
export const onto = (a: V, b: V): Q => {
  const w = 1 + dot(a, b);
  /* Straight back has no shortest way: half a turn round anything across it. */
  if (w < 1e-9) {
    const side = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]);
    return about(unit(side), Math.PI);
  }
  const c = cross(a, b);
  return tidy([c[0], c[1], c[2], w]);
};
/** How far apart two turns are, in radians. */
export const apart = (a: Q, b: Q): number =>
  2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

/** The turn whose x, y and z axes are these three. */
export const fromAxes = (x: V, y: V, z: V): Q => {
  const t = x[0] + y[1] + z[2];
  if (t > 0) return tidy([y[2] - z[1], z[0] - x[2], x[1] - y[0], 1 + t]);
  if (x[0] > y[1] && x[0] > z[2])
    return tidy([1 + x[0] - y[1] - z[2], y[0] + x[1], z[0] + x[2], y[2] - z[1]]);
  if (y[1] > z[2]) return tidy([y[0] + x[1], 1 + y[1] - x[0] - z[2], z[1] + y[2], z[0] - x[2]]);
  return tidy([z[0] + x[2], z[1] + y[2], 1 + z[2] - x[0] - y[1], x[1] - y[0]]);
};
/** A segment's own axes: the first as near `aside` as squares with the second, which is `along`. */
export const framed = (along: V, aside: V): Q => {
  const y = unit(along);
  const x = unit(across(aside, y));
  return fromAxes(x, y, cross(x, y));
};

/** How far a turn goes round an axis of length one, in radians, from minus to plus half a turn. */
export const twistOf = (q: Q, axis: V): number => {
  const a = 2 * Math.atan2(q[0] * axis[0] + q[1] * axis[1] + q[2] * axis[2], q[3]);
  return wrapped(a);
};
export const wrapped = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** Angles that follow each other without a jump of a whole turn. Changes what it is given. */
export function unwound(angles: Float64Array): Float64Array {
  for (let i = 1; i < angles.length; i += 1)
    angles[i] =
      (angles[i - 1] as number) + wrapped((angles[i] as number) - (angles[i - 1] as number));
  return angles;
}
