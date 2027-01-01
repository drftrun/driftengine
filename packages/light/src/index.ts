/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/light` — the light of a level, baked: laid out, traced and made into the pages `createLightmap` takes, in Node or in a
 * page, with no other program. A tool for whoever makes a game, and nothing a game ships.
 */
export { bakeLight } from './bake.ts';
export type { BakeOptions, BakedLight } from './bake.ts';
export type { LightBefore } from './again.ts';
export { grade, gradeSamples, heldBy } from './grade.ts';
export type { Grade, LightParts } from './grade.ts';
export { layOut } from './layout.ts';
export { unfold } from './charts.ts';
export type { Chart, Unfolded } from './charts.ts';
export type { LaidMesh, Layout, LayoutOptions } from './layout.ts';
export { levelOf, litLevel, withCorners } from './levelFile.ts';
export { takeCorners } from './corners.ts';
export { switchedLight, without } from './switched.ts';
export type { SwitchedLight } from './switched.ts';
export type { CornerLight, CornersOn } from './corners.ts';
export type { LevelToBake, LightPlan, Pictures } from './levelFile.ts';
export type { BakeBlocker } from './blockers.ts';
export { packBefore, packParts, unpackBefore, unpackParts } from './partsFile.ts';
export { placesOver } from './places.ts';
export { checkPlan } from './planWords.ts';
export type { GridOptions } from './places.ts';
export type {
  BakeLamp,
  BakeMaterial,
  BakeMesh,
  BakeOf,
  BakeOpening,
  BakePanel,
  BakePicture,
  BakeScene,
  BakeSky,
  BakeSun,
  Colour,
} from './scene.ts';
/* Lines of sight through millions of triangles, on every machine: what the baker traces with. */
export { buildTree, createRays, type Tree } from './wide.ts';
export type { Rays } from './bvh.ts';
export { finerMesh, weathered } from './weathered.ts';
export type { WeatherOptions } from './weathered.ts';
