/**
 * What a road is made of: its surface with the lines painted on it, what is beside it, and the triangles it is driven on.
 *
 * The lines are in the surface and not over it, so they never flicker at a distance. What that costs is a strip of
 * triangles for each edge of each line.
 */
import type { MeshData } from '@driftengine/core';
import type { ComponentData } from '../project/types.ts';
import { linearColor } from '../runtime/math.ts';
import type { RoadLine } from './line.ts';

type Color = readonly [number, number, number];
const WHITE: Color = [0.82, 0.82, 0.78];
const GREY: Color = [0.25, 0.25, 0.245];
const STEEL: Color = [0.3, 0.31, 0.33];

class Strips {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  private readonly uvs: number[] = [];
  private readonly indices: number[] = [];

  /** Four corners: left and near, left and far, right and far, right and near, as somebody driving along sees them from above. */
  quad(
    a: Color,
    b: Color,
    c: Color,
    d: Color,
    color: Color,
    uv: readonly [number, number, number, number],
  ): void {
    const n = this.positions.length / 3;
    this.positions.push(...a, ...d, ...c, ...b);
    for (let k = 0; k < 4; k += 1) this.colors.push(...color);
    const [u0, v0, u1, v1] = uv;
    this.uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  get empty(): boolean {
    return this.indices.length === 0;
  }

  triangles(): { readonly positions: Float32Array; readonly indices: Uint32Array } {
    return { positions: new Float32Array(this.positions), indices: new Uint32Array(this.indices) };
  }

  build(roughness: number): MeshData {
    const positions = new Float32Array(this.positions);
    const normals = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 12) {
      const p = (k: number, c: number): number => positions[i + k * 3 + c] as number;
      const [ux, uy, uz] = [p(2, 0) - p(0, 0), p(2, 1) - p(0, 1), p(2, 2) - p(0, 2)];
      const [vx, vy, vz] = [p(3, 0) - p(1, 0), p(3, 1) - p(1, 1), p(3, 2) - p(1, 2)];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      for (let k = 0; k < 4; k += 1)
        normals.set([nx / length, ny / length, nz / length], i + k * 3);
    }
    const count = positions.length / 3;
    return {
      positions,
      normals,
      colors: new Float32Array(this.colors),
      uvs: new Float32Array(this.uvs),
      emissive: new Float32Array(count),
      roughness: new Float32Array(count).fill(roughness),
      indices: new Uint32Array(this.indices),
    };
  }
}

interface Band {
  readonly from: number;
  readonly to: number;
  readonly line: 'none' | 'full' | 'dashes' | 'lanes';
}

/** What is across a road, from its left edge to its right. */
function bands(width: number, marks: string): Band[] {
  const half = width / 2;
  const cuts: Band[] = [];
  let at = half;
  const line = (middle: number, wide: number, kind: Band['line']): void => {
    if (middle + wide / 2 < at) cuts.push({ from: at, to: middle + wide / 2, line: 'none' });
    cuts.push({ from: middle + wide / 2, to: middle - wide / 2, line: kind });
    at = middle - wide / 2;
  };
  if (marks !== 'none' && width > 3) {
    line(half - 0.22, 0.14, 'full');
    const lanes = marks === 'lanes' ? Math.max(2, Math.round(width / 3.5)) : 2;
    for (let i = 1; i < lanes; i += 1)
      line(half - (width * i) / lanes, 0.13, marks === 'middle' ? 'full' : 'dashes');
    line(-half + 0.22, 0.14, 'full');
  }
  cuts.push({ from: at, to: -half, line: 'none' });
  return cuts;
}

const points = (
  line: RoadLine,
): { readonly parts: number; readonly on: (i: number, left: number, up: number) => Color } => {
  const { count, loop, at, way, lean } = line;
  return {
    parts: loop ? count : count - 1,
    on: (i, left, up) => {
      const k = i % count;
      const [wx, wz] = [way[k * 2] as number, way[k * 2 + 1] as number];
      return [
        (at[k * 3] as number) + wz * left,
        (at[k * 3 + 1] as number) - left * (lean[k] as number) + up,
        (at[k * 3 + 2] as number) - wx * left,
      ];
    },
  };
};

export interface RoadMeshes {
  readonly surface: MeshData;
  /** Kerbs, pavements and whatever keeps a car on the road, where there is any. */
  readonly beside: MeshData | null;
}

const BARRIER = 0.85;
const PAVEMENT = 2.4;

/** How far from its middle the last thing beside a road stands. */
export const reachOf = (line: RoadLine, data: Readonly<ComponentData>): number =>
  line.width / 2 + (data['edge'] === 'pavement' ? PAVEMENT : data['edge'] === 'kerbs' ? 0.9 : 0.5);

export function roadMeshes(line: RoadLine, data: Readonly<ComponentData>): RoadMeshes {
  const { parts, on } = points(line);
  const color = linearColor(String(data['color'] ?? '#4a4b50'));
  const marks = String(data['marks'] ?? 'dashes');
  const surface = new Strips();
  const beside = new Strips();
  const { step, width, bend, count } = line;
  const half = width / 2;
  const across = bands(width, marks);
  const start = data['start'] === true ? Math.max(1, Math.round(1.6 / step)) : 0;
  for (let i = 0; i < parts; i += 1) {
    const [v0, v1] = [i * step, (i + 1) * step];
    if (i < start) {
      /* The line a race starts at, in squares. */
      const squares = Math.max(4, Math.round(width / 0.8));
      for (let row = 0; row < 2; row += 1)
        for (let k = 0; k < squares; k += 1) {
          const [a, b] = [half - (width * k) / squares, half - (width * (k + 1)) / squares];
          const mid = (from: number, t: number): Color => {
            const [p, q] = [on(i, from, 0), on(i + 1, from, 0)];
            return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
          };
          surface.quad(
            mid(a, row / 2),
            mid(a, (row + 1) / 2),
            mid(b, (row + 1) / 2),
            mid(b, row / 2),
            (k + row) % 2 === 0 ? WHITE : [0.02, 0.02, 0.025],
            [a, v0, b, v1],
          );
        }
      continue;
    }
    for (const band of across) {
      const painted =
        band.line === 'full' ||
        (band.line === 'dashes' && i % 4 < 2) ||
        (band.line === 'lanes' && i % 4 < 2);
      surface.quad(
        on(i, band.from, 0),
        on(i + 1, band.from, 0),
        on(i + 1, band.to, 0),
        on(i, band.to, 0),
        painted ? WHITE : color,
        [band.from, v0, band.to, v1],
      );
    }
  }

  const edge = String(data['edge'] ?? 'kerbs');
  const side = (
    sign: number,
    i: number,
    from: number,
    to: number,
    up0: number,
    up1: number,
    tone: Color,
  ): void => {
    const [v0, v1] = [i * step, (i + 1) * step];
    const [a, b, c, d] = [
      on(i, sign * from, up0),
      on(i + 1, sign * from, up0),
      on(i + 1, sign * to, up1),
      on(i, sign * to, up1),
    ];
    /* Going out to the left is the other way round from going out to the right. */
    if (sign > 0) beside.quad(d, c, b, a, tone, [to, v0, from, v1]);
    else beside.quad(a, b, c, d, tone, [from, v0, to, v1]);
  };
  const kerb = linearColor(String(data['kerbColor'] ?? '#c8343a'));
  const keeps = String(data['barriers'] ?? 'none');
  const out = reachOf(line, data);
  for (let i = 0; i < parts; i += 1) {
    const k = i % count;
    for (const sign of [1, -1]) {
      if (edge === 'pavement') {
        side(sign, i, half, half + 0.001, 0, 0.14, GREY);
        side(sign, i, half + 0.001, half + PAVEMENT, 0.14, 0.14, GREY);
        side(sign, i, half + PAVEMENT, half + PAVEMENT + 0.3, 0.14, -0.6, GREY);
      } else {
        const bends = edge === 'kerbs' && Math.abs(bend[k] as number) > 0.008;
        if (bends) {
          side(sign, i, half, half + 0.5, 0.005, 0.07, i % 2 === 0 ? kerb : WHITE);
          side(sign, i, half + 0.5, half + 0.9, 0.07, -0.5, GREY);
        } else
          side(sign, i, half, half + 1.1, 0, -0.5, [
            color[0] * 1.3,
            color[1] * 1.2,
            color[2] * 1.05,
          ]);
      }
      if (keeps === 'walls') {
        side(sign, i, out, out + 0.08, 0, BARRIER, GREY);
        side(sign, i, out + 0.08, out + 0.3, BARRIER, BARRIER, GREY);
        side(sign, i, out + 0.3, out + 0.4, BARRIER, -0.5, GREY);
      } else if (keeps === 'rails') {
        side(sign, i, out, out + 0.05, 0.42, 0.56, STEEL);
        side(sign, i, out + 0.05, out, 0.56, 0.74, STEEL);
        side(sign, i, out, out + 0.12, 0.74, 0.74, STEEL);
        side(sign, i, out + 0.12, out + 0.13, 0.74, 0.42, STEEL);
        if (i % 2 === 0) {
          const [a, b] = [on(i, sign * (out + 0.06), -0.4), on(i, sign * (out + 0.18), -0.4)];
          const [wx, wz] = [
            (line.way[k * 2] as number) * 0.12,
            (line.way[k * 2 + 1] as number) * 0.12,
          ];
          const high = 1.1;
          const corner = (p: Color, dx: number, dz: number, up: number): Color => [
            p[0] + dx,
            p[1] + up,
            p[2] + dz,
          ];
          const ring = [
            corner(a, 0, 0, 0),
            corner(a, wx, wz, 0),
            corner(b, wx, wz, 0),
            corner(b, 0, 0, 0),
          ];
          for (let q = 0; q < 4; q += 1) {
            const [p, r] =
              sign > 0
                ? [ring[(q + 1) % 4] as Color, ring[q] as Color]
                : [ring[q] as Color, ring[(q + 1) % 4] as Color];
            beside.quad(p, r, corner(r, 0, 0, high), corner(p, 0, 0, high), STEEL, [
              0,
              0,
              0.12,
              high,
            ]);
          }
        }
      }
    }
  }
  return { surface: surface.build(0.95), beside: beside.empty ? null : beside.build(0.85) };
}

/**
 * What a road is to whatever drives on it: its surface, as wide as its kerbs, and a wall each side where it has one.
 *
 * Coarser than what is seen, and with no step at the painted lines. A wall is upright on the side of the road and goes
 * well into the ground, so nothing gets under it.
 */
export function roadSolid(
  line: RoadLine,
  data: Readonly<ComponentData>,
): { readonly positions: Float32Array; readonly indices: Uint32Array } {
  const { parts, on } = points(line);
  const strips = new Strips();
  const out = reachOf(line, data);
  const half = line.width / 2;
  const up = data['edge'] === 'pavement' ? 0.14 : 0;
  const keeps = data['barriers'] === 'walls' || data['barriers'] === 'rails';
  const uv = [0, 0, 1, 1] as const;
  for (let i = 0; i < parts; i += 1) {
    const flat = (from: number, to: number, a: number, b: number): void =>
      strips.quad(on(i, from, a), on(i + 1, from, a), on(i + 1, to, b), on(i, to, b), WHITE, uv);
    flat(half, 0, 0, 0);
    flat(0, -half, 0, 0);
    flat(out + 0.4, half + 0.12, up, up);
    flat(-half - 0.12, -out - 0.4, up, up);
    if (up > 0) {
      flat(half + 0.12, half, up, 0);
      flat(-half, -half - 0.12, 0, up);
    } else {
      flat(half + 0.12, half, 0, 0);
      flat(-half, -half - 0.12, 0, 0);
    }
    if (!keeps) continue;
    for (const sign of [1, -1]) {
      const [a, b, c, d] = [
        on(i, sign * out, -0.5),
        on(i + 1, sign * out, -0.5),
        on(i + 1, sign * out, 1.6),
        on(i, sign * out, 1.6),
      ];
      if (sign > 0) strips.quad(d, c, b, a, WHITE, uv);
      else strips.quad(a, b, c, d, WHITE, uv);
    }
  }
  return strips.triangles();
}
