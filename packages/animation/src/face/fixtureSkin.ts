/**
 * The surface of the head made in code: where its skin is at an angle and a height, the edges of its lids, the line of its lips, its colours and what its
 * shapes do to it. `fixture` lays the points and triangles on it.
 */
import type { Place } from './head.ts';

export type Three = [number, number, number];
const { PI, abs, cos, exp, hypot, max, min, sin, sqrt } = Math;
export const share = (t: number): number => max(0, min(1, t));
export const smooth = (t: number): number => share(t) ** 2 * (3 - 2 * share(t));
export const bell = (x: number, wide: number): number => exp(-0.5 * (x / wide) ** 2);

/** How large its eyes really are, and where their middles are. */
export const BALL = 0.012;
export const EYES: readonly [Place, Place] = [
  [0.0315, 0, 0.0655],
  [-0.0315, 0, 0.0655],
];
/** From the top down: how high, how far to a side, ahead and behind. */
const ROWS: readonly (readonly [number, number, number, number])[] = [
  [0.116, 0.001, 0.001, 0.02],
  [0.112, 0.026, 0.03, 0.05],
  [0.098, 0.05, 0.057, 0.08],
  [0.075, 0.067, 0.076, 0.098],
  [0.045, 0.075, 0.086, 0.106],
  [0.02, 0.076, 0.088, 0.106],
  [0, 0.0745, 0.085, 0.101],
  [-0.03, 0.071, 0.087, 0.09],
  [-0.06, 0.066, 0.0875, 0.077],
  [-0.09, 0.057, 0.0865, 0.068],
  [-0.106, 0.05, 0.084, 0.064],
  [-0.114, 0.049, 0.074, 0.063],
  [-0.12, 0.05, 0.054, 0.063],
  [-0.13, 0.051, 0.04, 0.064],
  [-0.15, 0.052, 0.036, 0.066],
  [-0.185, 0.056, 0.036, 0.07],
];

export function rowAt(y: number, which: 1 | 2 | 3): number {
  let k = 0;
  while (k < ROWS.length - 2 && (ROWS[k + 1]?.[0] as number) > y) k += 1;
  const at = (i: number): readonly number[] =>
    ROWS[max(0, min(ROWS.length - 1, i))] as readonly number[];
  const [a, b] = [at(k), at(k + 1)];
  const t = share(((a[0] as number) - y) / ((a[0] as number) - (b[0] as number)));
  const slope = (i: number): number =>
    ((at(i + 1)[which] as number) - (at(i - 1)[which] as number)) /
    ((at(i + 1)[0] as number) - (at(i - 1)[0] as number));
  const long = (b[0] as number) - (a[0] as number);
  const [p, q] = [a[which] as number, b[which] as number];
  const [m, n] = [slope(k) * long, slope(k + 1) * long];
  return (
    p * (1 + 2 * t) * (1 - t) ** 2 +
    m * t * (1 - t) ** 2 +
    q * t * t * (3 - 2 * t) +
    n * t * t * (t - 1)
  );
}

/** The skin at an angle round the head, nought in front, and at a height: without lids. */
export function skinAt(turn: number, y: number): Three {
  const [wide, front, back] = [rowAt(y, 1), rowAt(y, 2), rowAt(y, 3)];
  const x = wide * sin(turn);
  let z = cos(turn) > 0 ? front * cos(turn) ** 0.86 : back * cos(turn);
  const side = abs(x);
  const ahead = smooth(cos(turn) * 3);
  /* A nose from between the eyes down to its tip, wings beside that, and the lip begins under it. */
  const down = share((0.004 - y) / 0.045);
  const nose =
    (0.005 + 0.021 * down ** 1.25) *
    bell(x, 0.0052 + 0.004 * down) *
    smooth((0.016 - y) / 0.016) *
    smooth((y + 0.0525) / 0.0085);
  const wing =
    0.0105 * bell(side - 0.0125, 0.0045) * bell(y + 0.041, 0.0055) * smooth((y + 0.0525) / 0.006);
  const brow = 0.0055 * bell(side - 0.027, 0.018) * bell(y - 0.021, 0.0075);
  const socket = -0.0075 * bell(side - 0.029, 0.016) * bell(y + 0.001, 0.011);
  const cheek = 0.0055 * bell(side - 0.045, 0.014) * bell(y + 0.03, 0.013);
  const chin = 0.007 * bell(x, 0.016) * bell(y + 0.1, 0.011);
  const muzzle = 0.004 * bell(x, 0.021) * bell(y + 0.069, 0.016);
  z += ahead * (nose + wing + brow + socket + cheek + chin + muzzle);
  /* Ears, on the side and a little behind it. */
  const ear = 0.017 * bell(z + 0.012, 0.0085) * bell(y + 0.012, 0.017) * smooth(side / 0.05);
  const jaw = 0.004 * bell(z - 0.02, 0.018) * bell(y + 0.078, 0.014) * smooth(side / 0.04);
  return [x + Math.sign(x) * (ear + jaw), y, z];
}

/** The upper and the lower edge of an eye over the line between its corners, `t` from the inner corner to the outer. */
export const LONG = 0.014;
export const upper = (t: number): number => 0.0062 * sin(PI * t ** 0.9) ** 0.85;
export const lower = (t: number): number => -0.0046 * sin(PI * t ** 1.15) ** 0.9;
export const lid = (x: number, y: number, z: number, r: number): number => {
  const d = hypot(x, y) / r;
  return z + r * (d < 0.9 ? sqrt(1 - d * d) : 0.4359 - 2.065 * (d - 0.9) + 2.2 * (d - 0.9) ** 2);
};
/** Where the lips meet. */
export const line = (x: number): number => -0.0707 + 0.0004 * cos((x / 0.025) * PI);
export const CORNER = 0.0245;

export function colourOf([x, y, z]: Three): Three {
  const side = abs(x);
  const arch = 0.0215 + 0.0035 * sin(share((side - 0.012) / 0.034) * PI * 0.8);
  const brow =
    z > 0
      ? 0.8 *
        bell(y - arch, 0.0022) *
        smooth((side - 0.01) / 0.005) *
        smooth((0.047 - side) / 0.008)
      : 0;
  const warm = z > 0 ? 0.25 * bell(side - 0.04, 0.014) * bell(y + 0.035, 0.014) : 0;
  return [0.8 - 0.55 * brow, 0.6 - 0.45 * brow - 0.1 * warm, 0.5 - 0.4 * brow - 0.1 * warm];
}
export function lipColour(p: Three, over: number, along: number, isInside: boolean): Three {
  if (isInside) return [0.35, 0.12, 0.12];
  const skin = colourOf(p);
  const red = smooth((along * (over > 0 ? 0.0078 : 0.0092) - abs(over)) / 0.0018);
  return [skin[0] - 0.08 * red, skin[1] - 0.25 * red, skin[2] - 0.17 * red];
}
/** Open: round a hinge before the ears. */
export function jawBy([, y, z]: Three, much: number): Three {
  const [dy, dz, turn] = [y + 0.012, z + 0.002, 0.24 * much];
  return [0, dy * (cos(turn) - 1) - dz * sin(turn), dy * sin(turn) + dz * (cos(turn) - 1)];
}
export function smileBy([x, y, z]: Three): Three {
  const much = bell(hypot(abs(x) - CORNER, y - line(CORNER)), 0.013) * smooth(z / 0.03);
  return [Math.sign(x) * 0.0055 * much * smooth(abs(x) / 0.012), 0.0065 * much, -0.004 * much];
}
export function frownBy([x, y, z]: Three): Three {
  const front = smooth(z / 0.03);
  const brow = bell(abs(x) - 0.012, 0.01) * bell(y - 0.021, 0.007) * front;
  const mouth = bell(hypot(abs(x) - CORNER, y - line(CORNER)), 0.012) * front;
  return [-Math.sign(x) * 0.003 * brow * smooth(abs(x) / 0.006), -0.005 * brow - 0.005 * mouth, 0];
}
/** The fronts of both rows of teeth. */
export function teethOf(): Float32Array {
  const out: number[] = [];
  for (let k = -12; k <= 12; k += 1)
    for (const y of [-0.062, -0.067, -0.0715, -0.076, -0.082])
      out.push(k * 0.0017, y, 0.0815 - (k * 0.0017) ** 2 * 26);
  return Float32Array.from(out);
}
