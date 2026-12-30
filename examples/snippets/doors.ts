/**
 * A lift that takes people along and goes back when somebody is under it.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about characters.
 */
import { BODY_KINEMATIC, DrivenPart, PhysicsWorld, boxShape } from '@driftengine/core';
import type { CharacterController } from '@driftengine/core';

declare const world: PhysicsWorld;
declare const player: CharacterController;
declare const warn: () => void;

// #region lift
const platform = world.addBody({ type: BODY_KINEMATIC, shape: boxShape(1, 0.1, 1), y: 0.1 });
const lift = new DrivenPart(world, {
  body: platform,
  from: { x: 0, y: 0.1, z: 0 },
  to: { x: 0, y: 4.1, z: 0 },
  seconds: 3,
  whenBlocked: 'back',
  onSqueezed: warn,
});

export const callLift = (isUp: boolean) => lift.go(isUp ? 1 : 0);

/** Each step: the lift first, then whoever is on it or in its way, then themselves, then the world. */
export function step(dt: number): void {
  lift.step(dt);
  lift.carry(player);
  world.step(dt);
}
// #endregion
