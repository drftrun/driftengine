/**
 * How many lamps a frame is handed: what the fixed arm of the lit shader shades, or with clustered lights every lamp of
 * the world, which the froxel table takes up to `MAX_CLUSTERED_LIGHTS`.
 *
 * **In powers of two**, so a lamp switched on or carried into reach does not make the buffer again; what that gives up
 * is up to half the buffer unused. Until 2026-12-21 the game handed `shadedLights` whatever the profile said, so a world of
 * forty street lamps with clustering on lit the sixteen nearest, and clustering only moved the same sixteen into froxels.
 */
import { MAX_CLUSTERED_LIGHTS } from '@driftengine/core';

export function lampsHanded(clustered: boolean, shaded: number, lamps: number): number {
  if (!clustered) return shaded;
  let size = Math.max(1, shaded);
  while (size < lamps && size < MAX_CLUSTERED_LIGHTS) size *= 2;
  return Math.min(size, MAX_CLUSTERED_LIGHTS);
}
