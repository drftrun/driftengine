/**
 * A thing photographed from all round it, for where it is far away: a sheet of small pictures, its colour in one and the way its surface looks in another, so that one card stands for thousands of triangles and is lit by the sun as they
 * would be. `FarAway` of `@driftengine/core` shows the picture of the side that is looked at.
 *
 * Drawn here and by no card: straight on, as from far away, four samples to a texel, the nearest kept. What it gives up is glass and what glows; what would make it wrong is a thing that bends, whose pictures are of one pose.
 */
import type { MeshData } from '@driftengine/drft';
import { spreadColour } from '../pictureAnswer.ts';

/** A part of what is photographed: its triangles, and the picture on them. */
export interface SidedPart {
  readonly mesh: MeshData;
  /** Its picture, as a screen has it, where it wears one. */
  readonly picture?: {
    readonly rgba: Uint8Array;
    readonly width: number;
    readonly height: number;
  } | null;
}
/** How many pictures, from how high, and how large. */
export interface SidesOptions {
  /** How many pictures round it: 8 where absent. */
  readonly round?: number;
  /** And from how high, in degrees, a row for each: 8 and 40 where absent. */
  readonly heights?: readonly number[];
  /** Texels a side of one: 128 where absent. */
  readonly cell?: number;
}
/** The pictures of a thing from all round it, and what `FarAway` has to know of them. */
export interface Sides {
  readonly width: number;
  readonly height: number;
  readonly color: Uint8Array;
  readonly normal: Uint8Array;
  readonly round: number;
  readonly heights: readonly number[];
  /** The middle of it, and how far it reaches from there: a picture is twice that wide. */
  readonly middle: readonly [number, number, number];
  readonly reach: number;
}
const light = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const shown = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Photograph these parts, together, from every side asked for. */
export function sidesOf(
  parts: readonly SidedPart[],
  { round = 8, heights = [8, 40], cell = 128 }: SidesOptions = {},
): Sides {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ] as [number[], number[]];
  for (const { mesh } of parts)
    mesh.positions.forEach((x, i) => {
      low[i % 3] = Math.min(low[i % 3] as number, x);
      high[i % 3] = Math.max(high[i % 3] as number, x);
    });
  const middle = low.map((x, c) => (x + (high[c] as number)) / 2) as [number, number, number];
  let reach = 0;
  for (const {
    mesh: { positions: p },
  } of parts)
    for (let i = 0; i < p.length; i += 3)
      reach = Math.max(
        reach,
        Math.hypot(
          (p[i] as number) - middle[0],
          (p[i + 1] as number) - middle[1],
          (p[i + 2] as number) - middle[2],
        ),
      );
  reach = Math.max(reach, 1e-6) * 1.02;
  const [width, height] = [round * cell, heights.length * cell];
  const color = new Uint8Array(width * height * 4);
  const normal = new Uint8Array(width * height * 4);
  heights.forEach((up, row) => {
    for (let column = 0; column < round; column += 1) {
      const one = photographed(
        parts,
        (column / round) * Math.PI * 2,
        (up * Math.PI) / 180,
        middle,
        reach,
        cell,
      );
      for (let y = 0; y < cell; y += 1) {
        const to = ((row * cell + y) * width + column * cell) * 4;
        color.set(one.color.subarray(y * cell * 4, (y + 1) * cell * 4), to);
        normal.set(one.normal.subarray(y * cell * 4, (y + 1) * cell * 4), to);
      }
    }
  });
  return { width, height, color, normal, round, heights, middle, reach };
}

/** From `turn` about the upright, nought looking along minus z from in front of it, and so far up. */
function photographed(
  parts: readonly SidedPart[],
  turn: number,
  up: number,
  middle: readonly number[],
  reach: number,
  cell: number,
): { readonly color: Uint8Array; readonly normal: Uint8Array } {
  const n = cell * 2;
  const front = [
    Math.sin(turn) * Math.cos(up),
    Math.sin(up),
    Math.cos(turn) * Math.cos(up),
  ] as const;
  const right = [Math.cos(turn), 0, -Math.sin(turn)] as const;
  const above = [
    front[1] * right[2] - front[2] * right[1],
    front[2] * right[0] - front[0] * right[2],
    front[0] * right[1] - front[1] * right[0],
  ] as const;
  const depth = new Float32Array(n * n).fill(-Infinity);
  /* Colour as light, and which way it looks, on the card. */
  const seen = new Float32Array(n * n * 6);
  const on = (way: readonly number[], x: number, y: number, z: number): number =>
    (way[0] as number) * x + (way[1] as number) * y + (way[2] as number) * z;
  for (const { mesh, picture } of parts) {
    const { positions: p, normals: q, colors: c, uvs, indices } = mesh;
    const at = new Float64Array((p.length / 3) * 3);
    for (let v = 0; v < p.length / 3; v += 1) {
      const [x, y, z] = [0, 1, 2].map((k) => (p[v * 3 + k] as number) - (middle[k] as number)) as [
        number,
        number,
        number,
      ];
      at[v * 3] = ((on(right, x, y, z) / reach + 1) / 2) * n;
      at[v * 3 + 1] = ((1 - on(above, x, y, z) / reach) / 2) * n;
      at[v * 3 + 2] = on(front, x, y, z);
    }
    for (let t = 0; t < indices.length; t += 3) {
      const [i, j, k] = [indices[t], indices[t + 1], indices[t + 2]] as [number, number, number];
      const [ax, ay, bx, by, dx, dy] = [
        at[i * 3],
        at[i * 3 + 1],
        at[j * 3],
        at[j * 3 + 1],
        at[k * 3],
        at[k * 3 + 1],
      ] as [number, number, number, number, number, number];
      const area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (Math.abs(area) < 1e-12) continue;
      const [x0, x1] = [
        Math.max(0, Math.floor(Math.min(ax, bx, dx))),
        Math.min(n - 1, Math.ceil(Math.max(ax, bx, dx))),
      ];
      const [y0, y1] = [
        Math.max(0, Math.floor(Math.min(ay, by, dy))),
        Math.min(n - 1, Math.ceil(Math.max(ay, by, dy))),
      ];
      for (let y = y0; y <= y1; y += 1)
        for (let x = x0; x <= x1; x += 1) {
          const [px, py] = [x + 0.5, y + 0.5];
          const wj = ((px - ax) * (dy - ay) - (py - ay) * (dx - ax)) / area;
          const wk = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area;
          const wi = 1 - wj - wk;
          if (wi < -1e-9 || wj < -1e-9 || wk < -1e-9) continue;
          const mixed = (list: ArrayLike<number>, each: number, m: number): number =>
            (list[i * each + m] as number) * wi +
            (list[j * each + m] as number) * wj +
            (list[k * each + m] as number) * wk;
          const z = mixed(at, 3, 2);
          const o = y * n + x;
          if (z <= (depth[o] as number)) continue;
          let [r, g, b] = [mixed(c, 3, 0), mixed(c, 3, 1), mixed(c, 3, 2)];
          if (picture !== undefined && picture !== null && uvs !== undefined) {
            const [u, v] = [mixed(uvs, 2, 0), mixed(uvs, 2, 1)];
            const texel =
              (Math.floor((v - Math.floor(v)) * picture.height) * picture.width +
                Math.floor((u - Math.floor(u)) * picture.width)) *
              4;
            /* A hole in its picture is a hole in it. */
            if ((picture.rgba[texel + 3] as number) < 128) continue;
            r *= light((picture.rgba[texel] as number) / 255);
            g *= light((picture.rgba[texel + 1] as number) / 255);
            b *= light((picture.rgba[texel + 2] as number) / 255);
          }
          depth[o] = z;
          const [nx, ny, nz] = [mixed(q, 3, 0), mixed(q, 3, 1), mixed(q, 3, 2)];
          /* Seen from behind it is lit as its front, as a leaf is. */
          const s = on(front, nx, ny, nz) < 0 ? -1 : 1;
          seen.set(
            [
              r,
              g,
              b,
              on(right, nx, ny, nz) * s,
              on(above, nx, ny, nz) * s,
              on(front, nx, ny, nz) * s,
            ],
            o * 6,
          );
        }
    }
  }
  const color = new Uint8Array(cell * cell * 4);
  const normal = new Uint8Array(cell * cell * 4);
  for (let y = 0; y < cell; y += 1)
    for (let x = 0; x < cell; x += 1) {
      const sum = [0, 0, 0, 0, 0, 0];
      let many = 0;
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const) {
        const o = (y * 2 + dy) * n + x * 2 + dx;
        if (depth[o] === -Infinity) continue;
        many += 1;
        for (let m = 0; m < 6; m += 1) sum[m] = (sum[m] as number) + (seen[o * 6 + m] as number);
      }
      const o = (y * cell + x) * 4;
      if (many === 0) {
        normal.set([128, 128, 255, 255], o);
        continue;
      }
      color.set(
        [
          ...[0, 1, 2].map((m) => Math.round(255 * Math.min(1, shown((sum[m] as number) / many)))),
          Math.round((255 * many) / 4),
        ],
        o,
      );
      const l = Math.hypot(sum[3] as number, sum[4] as number, sum[5] as number) || 1;
      /* A map's second number grows down the picture. */
      normal.set(
        [
          ((sum[3] as number) / l) * 127.5 + 127.5,
          (-(sum[4] as number) / l) * 127.5 + 127.5,
          ((sum[5] as number) / l) * 127.5 + 127.5,
          255,
        ],
        o,
      );
    }
  spreadColour(color, cell, cell);
  return { color, normal };
}
