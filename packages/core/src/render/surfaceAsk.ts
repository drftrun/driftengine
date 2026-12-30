/** The one thing small things ask of a world: what a straight line meets first. A `PhysicsWorld` answers it (`asksWorld`), and so does whatever a game has instead: a terrain, boxes, a plane. */
import { createRayHit } from '@driftengine/physics';
import type { PhysicsWorld, QueryFilter } from '@driftengine/physics';

/** What a way ran into. */
export interface Met {
  /** How far along, in metres. */
  far: number;
  /** Straight out of what was met, of length one. */
  nx: number;
  ny: number;
  nz: number;
}
/** From a place, a way of length one, no further than `most`. Whether anything was met, written into `out`. */
export type SurfaceAsk = (
  x: number,
  y: number,
  z: number,
  wx: number,
  wy: number,
  wz: number,
  most: number,
  out: Met,
) => boolean;

/** Ask a physics world, for `Debris` and `Swarm`. */
export function asksWorld(world: Pick<PhysicsWorld, 'raycast'>, filter?: QueryFilter): SurfaceAsk {
  const hit = createRayHit();
  return (x, y, z, wx, wy, wz, most, out) => {
    if (!world.raycast(x, y, z, wx, wy, wz, most, hit, filter)) return false;
    out.far = hit.fraction * most;
    out.nx = hit.nx;
    out.ny = hit.ny;
    out.nz = hit.nz;
    return true;
  };
}
export const createMet = (): Met => ({ far: 0, nx: 0, ny: 1, nz: 0 });
