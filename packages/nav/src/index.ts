/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/nav` — a navigation mesh.
 *
 * **This reverses a refusal, and the refused module named its own trigger.**
 * `core/src/nav/navGraph.ts` says it is a graph rather than a mesh, that this is a decision rather
 * than a first step, and that *"if a world's walkable space genuinely is a region, this is the
 * wrong structure and a mesh is the row that is still open."* A streamed open world is that world.
 *
 * **The graph is not replaced.** It stays right for the case it was built for — roads, corridors,
 * rails, docking lanes — which is what consumers kept arriving with, and a mesh would have asked
 * them to throw that away. Two structures, two shapes of world, and each its own search: `NavSearch` for a graph, whose places are
 * points, and here one over what can be seen through a doorway, because a region has no points to go by and the middle of a door
 * is not where a path crosses it.
 *
 * **Steering is still refused.** §6.5 reverses the refusal of a navigation *mesh*, which is a
 * function from geometry to a graph. What an agent does with a path stays a game's decision, and
 * `ai/src/entities/context.ts`'s refusal is upheld on exactly that line.
 */
export { columnAt, spanCount, spanFloor, spanWalkable, voxeliseWalkable } from './voxelise.ts';
export type { NavGeometry, VoxelField, VoxeliseSettings } from './voxelise.ts';
export { buildRegions, regionOfSpan, regionsLinked, spanIndexAt } from './regions.ts';
export type { RegionField, RegionSettings } from './regions.ts';
export { buildContours, contourSelfIntersects, maxDeviationOf } from './contour.ts';
export type { Contour } from './contour.ts';
export {
  NO_NEIGHBOUR,
  buildPolyMesh,
  polyArea,
  polyIsConvex,
  polyNeighbour,
  polyVertexCount,
} from './polymesh.ts';
export type { NavPlacement, PolyMesh } from './polymesh.ts';
export { NavMeshQuery, nearestPoly } from './query.ts';
export { navMeshFor } from './build.ts';
export type { NavWalker } from './build.ts';
/* The doorways of a mesh, and a graph over their middles for whoever searches one with `NavSearch`. A query does without it. */
export { attachGoal, attachStart, buildPortalGraph, dropPortalsPassed } from './portalGraph.ts';
export type { PortalGraph } from './portalGraph.ts';
