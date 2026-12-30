/**
 * The arm of a camera kept out of a `PhysicsWorld`: ready to hand to `ThirdPersonCamera`.
 *
 *     new ThirdPersonCamera(new ColliderSet([]), options, null, boomInWorld(world, { mask: SOLID }))
 *
 * A ball as large as the camera needs is sent along the arm, and not a line: a line goes through a crack in a rock that an eye behind it
 * looks into the inside of. With a level's own drawn triangles for its body (`levelSolids` of `@driftengine/assets`), what it keeps out of
 * is what is seen, every overhang of it, and not a box somebody drew round it.
 *
 * What it gives up is a camera that waits: a post between the eye and whoever it follows brings it in, as thin as it is. Leave what is thin
 * out by its layer.
 */
import { createRayHit, sphereShape } from '@driftengine/physics';
import type { ConvexShape, PhysicsWorld, QueryFilter, ShapePose } from '@driftengine/physics';
import type { BoomObstruction } from './thirdPersonCamera.ts';

/** How far from a wall it stays beside its own size, so that the near plane never cuts into it. */
const CLEAR = 0.02;

/** Keep the arm of a third person camera out of the walls of a physics world. */
export function boomInWorld(world: PhysicsWorld, filter?: QueryFilter): BoomObstruction {
  const hit = createRayHit();
  const pose: ShapePose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 } as ShapePose;
  let ball: ConvexShape | null = null;
  let size = -1;
  return {
    distance(fromX, fromY, fromZ, alongX, alongY, alongZ, radius) {
      const long = Math.sqrt(alongX * alongX + alongY * alongY + alongZ * alongZ);
      if (long === 0) return null;
      if (ball === null || size !== radius) {
        size = radius;
        ball = sphereShape(Math.max(0.01, radius));
      }
      pose.x = fromX;
      pose.y = fromY;
      pose.z = fromZ;
      if (!world.shapecast(ball, pose, alongX, alongY, alongZ, hit, filter)) return null;
      return Math.max(0, hit.fraction * long - CLEAR);
    },
  };
}
