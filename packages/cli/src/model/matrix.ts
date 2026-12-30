/** The few things a model's places need of a matrix: sixteen numbers, a column after a column. */
import type { DrftNode } from '@driftengine/drft';
import type { Triple } from './step.ts';

export type Matrix = readonly number[];
export type Turn = readonly [number, number, number, number];

export const SAME: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

export function times(a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return out;
}

export function turned(
  m: ArrayLike<number>,
  [x, y, z]: ArrayLike<number> & Iterable<number>,
): [number, number, number] {
  const [a, b, c] = [x as number, y as number, z as number];
  return [
    m[0]! * a + m[4]! * b + m[8]! * c,
    m[1]! * a + m[5]! * b + m[9]! * c,
    m[2]! * a + m[6]! * b + m[10]! * c,
  ];
}
export function placed(
  m: ArrayLike<number>,
  at: ArrayLike<number> & Iterable<number>,
): [number, number, number] {
  const [x, y, z] = turned(m, at);
  return [x + m[12]!, y + m[13]!, z + m[14]!];
}

/** How much larger a matrix makes a body; less than nought where it turns it inside out. */
export const grows = (m: ArrayLike<number>): number =>
  m[0]! * (m[5]! * m[10]! - m[9]! * m[6]!) -
  m[4]! * (m[1]! * m[10]! - m[9]! * m[2]!) +
  m[8]! * (m[1]! * m[6]! - m[5]! * m[2]!);

/** The way back, for a matrix that moves, turns and scales. */
export function back(m: ArrayLike<number>): number[] {
  const d = grows(m) || 1;
  const o = [
    (m[5]! * m[10]! - m[9]! * m[6]!) / d,
    (m[9]! * m[2]! - m[1]! * m[10]!) / d,
    (m[1]! * m[6]! - m[5]! * m[2]!) / d,
    0,
    (m[8]! * m[6]! - m[4]! * m[10]!) / d,
    (m[0]! * m[10]! - m[8]! * m[2]!) / d,
    (m[4]! * m[2]! - m[0]! * m[6]!) / d,
    0,
    (m[4]! * m[9]! - m[8]! * m[5]!) / d,
    (m[8]! * m[1]! - m[0]! * m[9]!) / d,
    (m[0]! * m[5]! - m[4]! * m[1]!) / d,
    0,
    0,
    0,
    0,
    1,
  ];
  const [x, y, z] = turned(o, [m[12]!, m[13]!, m[14]!]);
  o[12] = -x;
  o[13] = -y;
  o[14] = -z;
  return o;
}

/** What normals go through: the turn, and the scale the other way round, or they lean on what was stretched. */
export function forNormals(m: ArrayLike<number>): number[] {
  const b = back(m);
  return [b[0]!, b[4]!, b[8]!, 0, b[1]!, b[5]!, b[9]!, 0, b[2]!, b[6]!, b[10]!, 0, 0, 0, 0, 1];
}

/** Degrees about each axis in turn, x first, about a place. */
export function turning([x, y, z]: Triple, about: Triple = [0, 0, 0]): number[] {
  const [a, b, c] = [x, y, z].map((degrees) => (degrees * Math.PI) / 180) as [
    number,
    number,
    number,
  ];
  const rx = [
    1,
    0,
    0,
    0,
    0,
    Math.cos(a),
    Math.sin(a),
    0,
    0,
    -Math.sin(a),
    Math.cos(a),
    0,
    0,
    0,
    0,
    1,
  ];
  const ry = [
    Math.cos(b),
    0,
    -Math.sin(b),
    0,
    0,
    1,
    0,
    0,
    Math.sin(b),
    0,
    Math.cos(b),
    0,
    0,
    0,
    0,
    1,
  ];
  const rz = [
    Math.cos(c),
    Math.sin(c),
    0,
    0,
    -Math.sin(c),
    Math.cos(c),
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
  ];
  return round(times(rz, times(ry, rx)), about);
}
/** A quarter turn is exactly one: 6e-17 for nought would leave a wall that is not quite upright. */
const round = (m: number[], about: Triple): number[] =>
  aboutPlace(
    m.map((x) => (Math.abs(x - Math.round(x)) < 1e-12 ? Math.round(x) : x)),
    about,
  );

export const moving = ([x, y, z]: Triple): number[] => [
  1,
  0,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  1,
  0,
  x,
  y,
  z,
  1,
];
export const scaling = ([x, y, z]: Triple, about: Triple = [0, 0, 0]): number[] =>
  aboutPlace([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1], about);
const aboutPlace = (m: readonly number[], [x, y, z]: Triple): number[] =>
  times(moving([x, y, z]), times(m, moving([-x, -y, -z])));

/** How much it scales every way alike, or null where it does not or turns something inside out. */
export function evenScale(m: ArrayLike<number>): number | null {
  const lengths = [0, 4, 8].map((c) => Math.hypot(m[c]!, m[c + 1]!, m[c + 2]!));
  const leans = (a: number, b: number): number =>
    Math.abs(m[a]! * m[b]! + m[a + 1]! * m[b + 1]! + m[a + 2]! * m[b + 2]!);
  const s = lengths[0]!;
  const near = (x: number): boolean => x < 1e-6 * Math.max(1, s * s);
  return grows(m) > 0 &&
    lengths.every((l) => near(Math.abs(l - s))) &&
    near(leans(0, 4)) &&
    near(leans(0, 8)) &&
    near(leans(4, 8))
    ? s
    : null;
}

export const matrixOf = ({
  translation: [x, y, z],
  rotation: [a, b, c, w],
  scale: [sx, sy, sz],
}: Pick<DrftNode, 'translation' | 'rotation' | 'scale'>): number[] => [
  (1 - 2 * (b * b + c * c)) * sx,
  2 * (a * b + c * w) * sx,
  2 * (a * c - b * w) * sx,
  0,
  2 * (a * b - c * w) * sy,
  (1 - 2 * (a * a + c * c)) * sy,
  2 * (b * c + a * w) * sy,
  0,
  2 * (a * c + b * w) * sz,
  2 * (b * c - a * w) * sz,
  (1 - 2 * (a * a + b * b)) * sz,
  0,
  x,
  y,
  z,
  1,
];

/** The turn in a matrix with no scale left in it. */
export function turnOf(m: ArrayLike<number>): Turn {
  const [xx, yy, zz] = [m[0]!, m[5]!, m[10]!];
  const trace = xx + yy + zz;
  let q: [number, number, number, number];
  if (trace > 0) q = [m[6]! - m[9]!, m[8]! - m[2]!, m[1]! - m[4]!, 1 + trace];
  else if (xx > yy && xx > zz) q = [1 + xx - yy - zz, m[1]! + m[4]!, m[8]! + m[2]!, m[6]! - m[9]!];
  else if (yy > zz) q = [m[1]! + m[4]!, 1 + yy - xx - zz, m[6]! + m[9]!, m[8]! - m[2]!];
  else q = [m[8]! + m[2]!, m[6]! + m[9]!, 1 + zz - xx - yy, m[1]! - m[4]!];
  const long = Math.hypot(...q);
  return q.map((x) => x / long) as unknown as Turn;
}

/** A matrix as an object of a hierarchy holds it. What leans, by a stretch across a turn, it cannot hold and loses. */
export function apart(m: ArrayLike<number>): Pick<DrftNode, 'translation' | 'rotation' | 'scale'> {
  const scale = [0, 4, 8].map((c) => Math.hypot(m[c]!, m[c + 1]!, m[c + 2]!)) as [
    number,
    number,
    number,
  ];
  if (grows(m) < 0) scale[0] = -scale[0];
  const plain = Array.from({ length: 16 }, (_, i) =>
    i < 12 && i % 4 < 3 ? m[i]! / (scale[Math.floor(i / 4)] || 1) : m[i]!,
  );
  return { translation: [m[12]!, m[13]!, m[14]!], rotation: turnOf(plain), scale };
}
