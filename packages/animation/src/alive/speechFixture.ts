/**
 * The lower half of a face for a test: skin that goes round, two lips that touch along a slit, and the three shapes many heads have, a jaw that
 * drops, corners that smile and lips that are pressed. In metres, looking along +z, and the lips' two edges are points of their own in one place.
 */
import type { MeshData } from '@driftengine/drft';

/** Half as wide as its mouth is, how far its jaw takes the lower lip, and where the middle of its lips is. */
export const HALF = 0.025;
export const DROPS = 0.028;
export const MIDDLE = [0.004, 1.6, 0.12] as const;
export const HEAD_SHAPES = ['jaw', 'smile', 'press'] as const;

const [ACROSS, ALONG] = [57, 25];
const [WIDE, HIGH] = [0.07, 0.06];
/** Points to a side of the slit. */
export const SHEET = ACROSS * ALONG;
/** A point's number: `row` nought is the edge of its lip, and `column` 28 the middle. */
export const pointOf = (isUpper: boolean, row: number, column: number): number =>
  (isUpper ? 0 : SHEET) + row * ACROSS + column;

const bell = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2));
const eased = (x: number): number => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

/** Where a point of the skin is, from the middle of the lips. */
const skin = (x: number, y: number): readonly number[] => {
  const lips =
    0.006 * bell(Math.abs(y) - 0.005, 0.004) * Math.sqrt(Math.max(0, 1 - (x / (HALF * 1.1)) ** 2));
  return [x, y, -7 * x * x + lips];
};
const jaw = (x: number, y: number, isUpper: boolean): readonly number[] => {
  if (isUpper) return [0, 0, 0];
  const edge = Math.sqrt(Math.max(0, 1 - (x / HALF) ** 2));
  const chin = Math.exp(-((x / 0.06) ** 4));
  const much = DROPS * (edge + (chin - edge) * eased(-y / 0.02));
  return [0, -much, -0.2 * much];
};
const smile = (x: number, y: number): readonly number[] => {
  const corner = bell(Math.abs(x) - HALF, 0.015) * bell(y, 0.018) * Math.min(1, Math.abs(x) / 0.01);
  const cheek = bell(Math.abs(x) - 0.045, 0.014) * bell(y - 0.028, 0.014);
  return [
    Math.sign(x) * (0.006 * corner + 0.007 * cheek),
    0.003 * corner + 0.005 * cheek,
    -0.003 * corner + 0.004 * cheek,
  ];
};
const press = (x: number, y: number): readonly number[] => {
  const lips = Math.exp(-((x / HALF) ** 4));
  const chin = 0.0012 * bell(y + 0.035, 0.015) * bell(x, 0.03);
  return [0, -0.45 * y * bell(y, 0.01) * lips + chin, -0.0035 * bell(y, 0.008) * lips];
};

/** The head, `size` times as large, its shapes in the order of `HEAD_SHAPES`. */
export function talkingHead(size = 1): MeshData {
  const at: number[] = [];
  const goes: number[] = [];
  const indices: number[] = [];
  for (const isUpper of [true, false])
    for (let row = 0; row < ALONG; row += 1)
      for (let column = 0; column < ACROSS; column += 1) {
        const x = (column / (ACROSS - 1)) * 2 * WIDE - WIDE;
        const y = (isUpper ? 1 : -1) * (row / (ALONG - 1)) * HIGH;
        at.push(...skin(x, y).map((each, c) => (each + (MIDDLE[c] as number)) * size));
        for (const one of [jaw(x, y, isUpper), smile(x, y), press(x, y)])
          goes.push(...one.map((each) => each * size));
        if (row === 0 || column === 0) continue;
        const d = pointOf(isUpper, row, column);
        const [a, b, c] = [d - ACROSS - 1, d - ACROSS, d - 1];
        indices.push(...(isUpper ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
      }
  const count = at.length / 3;
  return {
    positions: new Float32Array(at),
    normals: normalsOf(at, indices),
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
    morphTargets: new Float32Array(goes),
    morphTargetCount: HEAD_SHAPES.length,
    morphNames: [...HEAD_SHAPES],
  };
}

/** Which way the skin looks at each point, by the triangles round it. */
export function normalsOf(at: ArrayLike<number>, indices: ArrayLike<number>): Float32Array {
  const out = new Float32Array(at.length);
  const side = (i: number, j: number): number[] =>
    [0, 1, 2].map((c) => (at[j * 3 + c] as number) - (at[i * 3 + c] as number));
  for (let t = 0; t < indices.length; t += 3) {
    const [i, j, k] = [0, 1, 2].map((c) => indices[t + c] as number) as [number, number, number];
    const [ux, uy, uz] = side(i, j) as [number, number, number];
    const [vx, vy, vz] = side(i, k) as [number, number, number];
    const cross = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const v of [i, j, k])
      cross.forEach((each, c) => {
        out[v * 3 + c] = (out[v * 3 + c] as number) + each;
      });
  }
  for (let v = 0; v < out.length; v += 3) {
    const long = Math.hypot(...out.subarray(v, v + 3)) || 1;
    for (let c = 0; c < 3; c += 1) out[v + c] = (out[v + c] as number) / long;
  }
  return out;
}
