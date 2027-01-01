/**
 * Light at a mesh's corners, read off the page it was traced on. One responsibility: what each corner has, out of what its faces say of it.
 *
 * It is traced on a page as everything is, since what is beside each other there is cleaned of its grain together, and the page is
 * thrown away. **A corner is often where a thing goes into another one**, and black there while its face is lit; drawn out straight
 * from corner to corner, one such darkens a whole plank. So each face is asked for its corners, and one that is much darker than the face just
 * beside it is told what is there instead. Only where it is much darker: a real corner of a room is dim, and went flat where less was enough.
 */
import type { DrftLightPage } from '@driftengine/drft';
import { unpackRgb9e5 } from '@driftengine/core';
import type { LightParts } from './grade.ts';
import type { LaidMesh, Layout } from './layout.ts';
import type { MeshData } from '@driftengine/drft';

/** Where the corners of a mesh are on the page its light was traced on. */
export interface CornersOn {
  readonly mesh: number;
  readonly copy: number;
  readonly page: number;
  /** Two numbers for each corner of each triangle, in texels of that page. */
  readonly at: Float32Array;
  /** Texels a metre. */
  readonly density: number;
}
/** What each point of a mesh has: three numbers. */
export interface CornerLight {
  readonly mesh: number;
  readonly copy: number;
  readonly light: Float32Array;
}

/** How far into its face a corner looks for a place that can be seen, in metres, and never farther than this much of the way to its middle. */
const INTO = [0.02, 0.05, 0.1, 0.2, 0.35, 0.5];
const WAY = 0.7;
/** A corner with less than this share of what is beside it is inside of something; and what stands in for it has this share at least. */
const HIDDEN = 0.15;
const SEEN = 0.6;

/** Where every mesh that is to have its light at its corners lies on the pages. */
export function cornersOn({ meshes, pages }: Layout): CornersOn[] {
  return meshes.flatMap((laid, mesh) => {
    if (laid === null || !laid.isCorners) return [];
    const { width, height } = pages[laid.page]!;
    return regionsOf(laid).map(([sx, sy, x, y], copy) => ({
      mesh,
      copy,
      page: laid.page,
      density: laid.density,
      at: Float32Array.from({ length: laid.mesh.indices.length * 2 }, (_, i) => {
        const uv = laid.mesh.lightmapUvs![laid.mesh.indices[i >> 1]! * 2 + (i & 1)]!;
        return (i & 1) === 0 ? (uv * sx! + x!) * width - 0.5 : (uv * sy! + y!) * height - 0.5;
      }),
    }));
  });
}
const regionsOf = ({ region, copies }: LaidMesh): readonly (readonly number[])[] =>
  copies === undefined
    ? [region]
    : Array.from({ length: copies.length / 4 }, (_, i) => [...copies.subarray(i * 4, i * 4 + 4)]);

/** The light of every such mesh, and the pages without those that were there for it alone. They are the last. */
export function takeCorners(
  { corners = [], cells }: Pick<LightParts, 'corners' | 'cells'>,
  pages: readonly DrftLightPage[],
  meshes: readonly Pick<MeshData, 'positions' | 'indices'>[],
): { readonly pages: DrftLightPage[]; readonly corners: CornerLight[] } {
  const own = new Set(corners.map(({ page }) => page));
  const plain = new Map([...own].map((page) => [page, plainOf(page, pages[page]!, cells)]));
  return {
    pages: pages.filter((_, i) => !own.has(i)),
    corners: corners.map((one) => ({
      mesh: one.mesh,
      copy: one.copy,
      light: atCorners(one, pages[one.page]!, plain.get(one.page)!, meshes[one.mesh]!),
    })),
  };
}

/** What falls on the surface at each texel of a page: its brightness times what its direction says of the way the surface faces. */
function plainOf(
  page: number,
  { width, height, irradiance, direction }: DrftLightPage,
  cells: LightParts['cells'],
): Float32Array {
  const out = new Float32Array(width * height * 3).fill(NaN);
  const rgb = [0, 0, 0];
  cells.at.forEach((texel, i) => {
    if (cells.page[i] !== page) return;
    unpackRgb9e5(irradiance[texel]!, rgb);
    const said =
      direction === undefined
        ? 1
        : [0, 1, 2].reduce(
            (sum, c) => sum + (direction[texel * 4 + c]! / 127.5 - 1) * cells.normals[i * 3 + c]!,
            direction[texel * 4 + 3]! / 127.5 - 1,
          );
    for (let c = 0; c < 3; c++) out[texel * 3 + c] = rgb[c]! * said;
  });
  return out;
}

type Light = readonly [number, number, number];
const NONE: Light = [0, 0, 0];
const bright = ([r, g, b]: Light): number => r + g + b;

function atCorners(
  { at, density }: CornersOn,
  { width, height }: DrftLightPage,
  plain: Float32Array,
  { positions, indices }: Pick<MeshData, 'positions' | 'indices'>,
): Float32Array {
  const sum = new Float32Array(positions.length);
  const votes = new Float32Array(positions.length / 3);
  /** Out of the four texels a place lies between; one with no surface on it has no say. */
  const read = (x: number, y: number): Light => {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const out = [0, 0, 0] as [number, number, number];
    let share = 0;
    for (let k = 0; k < 4; k++) {
      const [u, v] = [left + (k & 1), top + (k >> 1)];
      const by = (k & 1 ? x - left : left + 1 - x) * (k >> 1 ? y - top : top + 1 - y);
      const o = (v * width + u) * 3;
      if (by <= 0 || u < 0 || v < 0 || u >= width || v >= height || Number.isNaN(plain[o]))
        continue;
      share += by;
      for (let c = 0; c < 3; c++) out[c] = out[c]! + by * plain[o + c]!;
    }
    return share > 0 ? [out[0] / share, out[1] / share, out[2] / share] : NONE;
  };
  for (let t = 0; t < indices.length; t += 3) {
    const [mx, my] = [0, 1].map(
      (c) => (at[t * 2 + c]! + at[t * 2 + 2 + c]! + at[t * 2 + 4 + c]!) / 3,
    );
    for (let k = 0; k < 3; k++) {
      const [x, y] = [at[(t + k) * 2]!, at[(t + k) * 2 + 1]!];
      const far = Math.hypot(mx! - x, my! - y) / density;
      let here = read(x, y);
      const beside = INTO.filter((into) => into <= far * WAY).map((into) =>
        read(x + ((mx! - x) * into) / far, y + ((my! - y) * into) / far),
      );
      const most = Math.max(0, ...beside.map(bright));
      if (bright(here) < HIDDEN * most)
        here = beside.find((one) => bright(one) >= SEEN * most) ?? here;
      /* A face nobody can see says nothing of a corner it has in common with one that is seen. */
      if (bright(here) <= 0) continue;
      const v = indices[t + k]!;
      votes[v] = votes[v]! + 1;
      for (let c = 0; c < 3; c++) sum[v * 3 + c] = sum[v * 3 + c]! + here[c]!;
    }
  }
  return sum.map((x, i) => x / Math.max(1, votes[Math.floor(i / 3)]!));
}
