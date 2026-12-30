/**
 * Somebody whose feet stop before a wall, a way to walk for somebody of a size, and a movement for the other side.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapters on people, navigation and animation.
 */
import type { mat4 } from 'gl-matrix';
import { createRayHit } from '@driftengine/core';
import type { MeshData, PhysicsWorld } from '@driftengine/core';
import { mirrorClip } from '@driftengine/animation';
import type { AnimationClip, GroundAt, PersonBody, WallAt } from '@driftengine/animation';
import type { Joint } from '@driftengine/drft';
import { NavMeshQuery, navMeshFor } from '@driftengine/nav';

declare const world: PhysicsWorld;
declare const person: PersonBody;
declare const model: mat4;
declare const ground: GroundAt;
declare const SOLID: number;
declare const town: MeshData;
declare const joints: readonly Joint[];
declare const inverseBind: Float32Array;
declare const leap: AnimationClip;

const hit = createRayHit();
// #region wall
const wall: WallAt = (x, y, z, dx, dz, far, looks) => {
  if (!world.raycast(x, y, z, dx, 0, dz, far, hit, { mask: SOLID })) return Infinity;
  looks[0] = hit.nx;
  looks[1] = hit.nz;
  return far * hit.fraction;
};
export const stop = (dt: number) => person.show(model, dt, { stands: true, ground, wall });
// #endregion

// #region ways
/** The ground of a level for somebody of a size, in metres, and the ways over it. */
const ways = navMeshFor(town, { height: 1.8, radius: 0.3, step: 0.35 });
export const query = new NavMeshQuery(ways);
// #endregion

// #region mirror
/** One leap was recorded, off the left foot. This is the one off the right. */
export const leapRight = mirrorClip(leap, joints, inverseBind);
// #endregion
