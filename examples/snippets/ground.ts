/**
 * Where a world is drawn as ground and holds nobody up.
 *
 * A snippet, typechecked with the examples and quoted by the manual's characters chapter.
 */
import type { MeshData } from '@driftengine/core';
import { unheldGround } from '@driftengine/physics';
import type { PhysicsWorld } from '@driftengine/physics';

// #region unheld
/** For a test: throws where the terrain that is drawn goes on past what is solid, and says where. */
export function expectSolidGround(world: PhysicsWorld, terrain: MeshData): void {
  const { area, places } = unheldGround(world, terrain, { every: 2, within: 0.5 });
  if (area === 0) return;
  const where = places.map((place) => place.map(Math.round).join(', ')).join('; ');
  throw new Error(`${Math.round(area)} square metres are drawn and not solid, at ${where}`);
}
// #endregion
