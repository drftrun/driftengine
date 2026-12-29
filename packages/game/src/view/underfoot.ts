/**
 * What is under somebody's feet as they are drawn: stairs, a slope, the edge of a roof. `UnevenGround` asks, some twenty times a foot, so nothing is made for it.
 *
 * **Of what stands still alone.** A lift is drawn between two ticks and asked of at one of them, and feet that were laid on it would shake by the difference: on whatever moves the ground is flat, as the
 * body's own rules have it. So it is where somebody stands on nothing solid at all, a picture of a floor with no body to it.
 */
import type { GroundAt } from '@driftengine/animation';
import { BODY_STATIC, createRayHit } from '@driftengine/physics';

import { SOLID } from '../runtime/solids.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

/** How far from their own place the ground under the middle of them may be for them to stand on it, in metres, and how far down a foot is looked under. */
const NEAR = 0.12;
const DEEP = 1.4;

const hit = createRayHit();
const filter = { mask: SOLID, ignore: -1 };
let world: Play['solids']['world'] | null = null;

const under: GroundAt = (x, z, y) => {
  if (world === null || !world.raycast(x, y, z, 0, -1, 0, DEEP, hit, filter)) return Number.NaN;
  return y - DEEP * hit.fraction;
};

/** How high the ground is about somebody who stands at a place, for the next who asks and until then, or null where it is flat for all that anybody can say. */
export function underfoot(play: Play, thing: Thing, at: ArrayLike<number>): GroundAt | null {
  world = play.solids.world;
  filter.ignore = thing.body;
  const y = at[13] as number;
  if (!world.raycast(at[12] as number, y + 0.4, at[14] as number, 0, -1, 0, DEEP, hit, filter))
    return null;
  if (world.bodies.type[hit.body] !== BODY_STATIC) return null;
  return Math.abs(0.4 - DEEP * hit.fraction) > NEAR ? null : under;
}
