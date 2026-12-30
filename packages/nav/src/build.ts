/** Triangles in, ground to walk on out, for somebody of a size: the four steps of a navigation mesh in one, with what fits a grown person where nothing is said. */
import { buildContours } from './contour.ts';
import { type PolyMesh, buildPolyMesh } from './polymesh.ts';
import { buildRegions } from './regions.ts';
import { type NavGeometry, voxeliseWalkable } from './voxelise.ts';

/** Who is to walk on it, in metres and degrees. */
export interface NavWalker {
  /** 1.8 unless said. */
  readonly height?: number;
  /** Half of how wide they are: 0.3. */
  readonly radius?: number;
  /** The highest step they take: 0.35. */
  readonly step?: number;
  /** The steepest ground they stand on: 45. */
  readonly slope?: number;
  /** How fine it is worked out: a third of `radius`, which leaves an edge no more than that off. A level of a square kilometre wants it coarser. */
  readonly cell?: number;
  /** Ground smaller than this many square metres is left out, such as the top of a crate: 1. */
  readonly least?: number;
}

/** Ground to walk on out of triangles, for somebody of a size. */
export function navMeshFor(geometry: NavGeometry, walker: NavWalker = {}): PolyMesh {
  const { height = 1.8, radius = 0.3, step = 0.35, slope = 45, least = 1 } = walker;
  const cellSize = walker.cell ?? Math.max(0.05, radius / 3);
  /* As fine as a step has to be told from a wall. */
  const cellHeight = Math.max(0.02, step / 4);
  const maxStep = Math.max(1, Math.floor(step / cellHeight + 1e-6));
  const field = voxeliseWalkable(geometry, {
    cellSize,
    cellHeight,
    maxSlope: slope,
    agentHeight: height,
    agentRadius: radius,
    maxStep,
  });
  const regions = buildRegions(field, {
    minRegionSpans: Math.max(1, Math.ceil(least / (cellSize * cellSize))),
    maxStep,
  });
  return buildPolyMesh(buildContours(field, regions, 1.3), 6, field);
}
