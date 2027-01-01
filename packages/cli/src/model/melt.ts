/**
 * Closed shapes that touch or go into each other as one skin. One responsibility: which small cubes are inside of any of them, how soft that is
 * told, and the surface over it.
 *
 * `unite` cuts shapes along each other to the last digit and leaves the crease where they met. A shoe out of a ball, a box and a post is to have none: **so what is inside is
 * told cube by cube and spread a little**, and the surface goes where half of what is round it is inside, which rounds a crease and an edge
 * by the same measure and takes a little of them away.
 *
 * What it gives up is what is thinner than a cube, and everything painted on them: the skin has no places on a picture, for `wrap` to give it. What would make it wrong is
 * a shape with a hole in it, which has no inside.
 */
import type { MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';

export interface MeltOptions {
  /** How large a cube is, in metres. */
  readonly grid: number;
  /** How far what is inside is spread, in metres: about the radius of a crease. */
  readonly soft: number;
}
/** More cubes than this are too many for anybody's memory. */
const MOST = 60e6;

export function meltedMesh(meshes: readonly MeshData[], { grid, soft }: MeltOptions): MeshData {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const { positions } of meshes)
    positions.forEach((v, i) => {
      low[i % 3] = Math.min(low[i % 3]!, v);
      high[i % 3] = Math.max(high[i % 3]!, v);
    });
  const spread = Math.round(soft / grid);
  const rim = spread * 3 + 2;
  /* Its lowest side between two middles: on one, half a cube more was inside than is. */
  const from = low.map((v) => v - rim * grid) as [number, number, number];
  const size = high.map((v, c) => Math.ceil((v - from[c]!) / grid) + rim + 1) as [
    number,
    number,
    number,
  ];
  if (size[0] * size[1] * size[2] > MOST)
    throw new Refusal(
      `A grid of ${grid} m has ${Math.round((size[0] * size[1] * size[2]) / 1e6)} million cubes here`,
      {
        fix: 'Give it a larger "grid": a hundredth of how large it is, to begin with',
      },
    );
  let field: Float32Array = new Float32Array(size[0] * size[1] * size[2]);
  for (const mesh of meshes) fill(mesh, field, from, size, grid);
  /* Three times the mean of what is beside it is as good as a bell. */
  for (let k = 0; k < (spread > 0 ? 3 : 0); k++)
    for (const axis of [0, 1, 2] as const) field = blurred(field, size, axis, spread);
  return surfaceOver(field, from, size, grid);
}

type Three = readonly [number, number, number];
/** Every cube whose middle is inside: along each line of them, between where it goes in and where it comes out. */
function fill(
  { positions: p, indices }: MeshData,
  field: Float32Array,
  from: Three,
  [w, h, d]: Three,
  grid: number,
): void {
  const crossed = new Map<number, number[]>();
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const o = indices[t + k]! * 3;
      return [0, 1, 2].map((i) => (p[o + i]! - from[i]!) / grid);
    }) as [number[], number[], number[]];
    const whole = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!);
    if (Math.abs(whole) < 1e-12) continue;
    const [x0, x1] = [Math.min(a[0]!, b[0]!, c[0]!), Math.max(a[0]!, b[0]!, c[0]!)].map(
      Math.floor,
    ) as [number, number];
    const [y0, y1] = [Math.min(a[1]!, b[1]!, c[1]!), Math.max(a[1]!, b[1]!, c[1]!)].map(
      Math.floor,
    ) as [number, number];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        /* A hair off the middle, or a line through a corner goes in by two sides and comes out by none. */
        const [px, py] = [x + 0.5 + 1.3e-5, y + 0.5 + 2.7e-5];
        const v = ((px - a[0]!) * (c[1]! - a[1]!) - (py - a[1]!) * (c[0]! - a[0]!)) / whole;
        const u = ((b[0]! - a[0]!) * (py - a[1]!) - (b[1]! - a[1]!) * (px - a[0]!)) / whole;
        if (v < 0 || u < 0 || u + v > 1) continue;
        const z = a[2]! + v * (b[2]! - a[2]!) + u * (c[2]! - a[2]!);
        const key = y * w + x;
        const list = crossed.get(key);
        if (list === undefined) crossed.set(key, [z]);
        else list.push(z);
      }
  }
  let odd = 0;
  for (const [key, list] of crossed) {
    if (list.length % 2 === 1) {
      odd += 1;
      continue;
    }
    list.sort((a, b) => a - b);
    for (let k = 0; k < list.length; k += 2)
      for (let z = Math.max(0, Math.ceil(list[k]! - 0.5)); z + 0.5 < list[k + 1]! && z < d; z++)
        field[z * w * h + key] = 1;
  }
  if (odd > crossed.size / 200)
    throw new Refusal('One of them is open: a shape with a hole in it has no inside', {
      fix: 'Close it first, or leave it out',
    });
}

function blurred(
  field: Float32Array,
  [w, h, d]: Three,
  axis: 0 | 1 | 2,
  wide: number,
): Float32Array {
  const out = new Float32Array(field.length);
  const step = [1, w, w * h][axis]!;
  const long = [w, h, d][axis]!;
  const share = 1 / (wide * 2 + 1);
  for (let i = 0; i < field.length; i++) {
    if (Math.floor(i / step) % long !== 0) continue;
    let sum = 0;
    for (let k = -wide; k < long; k++) {
      if (k + wide < long) sum += field[i + (k + wide) * step]!;
      if (k - wide - 1 >= 0) sum -= field[i + (k - wide - 1) * step]!;
      if (k >= 0) out[i + k * step] = sum * share;
    }
  }
  return out;
}

/** The surface where the field is a half: a corner in each cube of eight middles that is part in and part out, at the mean of where its edges are crossed. */
function surfaceOver(field: Float32Array, from: Three, [w, h, d]: Three, grid: number): MeshData {
  const at = (x: number, y: number, z: number): number => field[(z * h + y) * w + x]!;
  const known = new Map<number, number>();
  const positions: number[] = [];
  const normals: number[] = [];
  const corner = (x: number, y: number, z: number): number => {
    const key = (z * h + y) * w + x;
    const was = known.get(key);
    if (was !== undefined) return was;
    const sum = [0, 0, 0];
    let many = 0;
    for (let a = 0; a < 8; a++)
      for (const [c, bit] of [
        [0, 1],
        [1, 2],
        [2, 4],
      ] as const) {
        if (a & bit) continue;
        const e = [a & 1, (a >> 1) & 1, (a >> 2) & 1] as const;
        const v = at(x + e[0], y + e[1], z + e[2]);
        const u = at(
          x + e[0] + (c === 0 ? 1 : 0),
          y + e[1] + (c === 1 ? 1 : 0),
          z + e[2] + (c === 2 ? 1 : 0),
        );
        if (v >= 0.5 === u >= 0.5) continue;
        const t = (0.5 - v) / (u - v);
        for (let k = 0; k < 3; k++) sum[k] = sum[k]! + e[k as 0 | 1 | 2]! + (k === c ? t : 0);
        many += 1;
      }
    /* Out is where there is less of it. */
    const n = [0, 1, 2].map((c) => {
      let slope = 0;
      for (let a = 0; a < 8; a++)
        slope += ((a >> c) & 1 ? -1 : 1) * at(x + (a & 1), y + ((a >> 1) & 1), z + ((a >> 2) & 1));
      return slope;
    });
    const long = Math.hypot(...n) || 1;
    const index = positions.length / 3;
    [x, y, z].forEach((v, k) =>
      positions.push(from[k as 0 | 1 | 2]! + (v + 0.5 + sum[k]! / many) * grid),
    );
    normals.push(...n.map((v) => v / long));
    known.set(key, index);
    return index;
  };
  const indices: number[] = [];
  for (let z = 1; z < d - 1; z++)
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const isIn = at(x, y, z) >= 0.5;
        for (const [dx, dy, dz] of [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ] as const) {
          if (at(x + dx, y + dy, z + dz) >= 0.5 === isIn) continue;
          /* The four cubes round an edge that goes through the surface. */
          const q = (
            dx
              ? [
                  [0, -1, -1],
                  [0, 0, -1],
                  [0, 0, 0],
                  [0, -1, 0],
                ]
              : dy
                ? [
                    [-1, 0, -1],
                    [-1, 0, 0],
                    [0, 0, 0],
                    [0, 0, -1],
                  ]
                : [
                    [-1, -1, 0],
                    [0, -1, 0],
                    [0, 0, 0],
                    [-1, 0, 0],
                  ]
          ).map(([a, b, c]) => corner(x + a!, y + b!, z + c!)) as [number, number, number, number];
          const [a, b, c, e] = isIn ? q : [q[3], q[2], q[1], q[0]];
          indices.push(a, b, c, a, c, e);
        }
      }
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    specular: new Float32Array(count),
    indices: new Uint32Array(indices),
  } as MeshData;
}
