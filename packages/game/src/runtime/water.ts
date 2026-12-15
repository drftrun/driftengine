/** What floats in a lake, and what it does to whoever falls in. */
import type { Play } from './play.ts';
import type { Walker } from './character.ts';
import type { Thing } from './thing.ts';

/** The water over a place, whether or not anything swims in it, and how high it stands. Null where there is none. */
export function surfaceAt(
  play: Play,
  x: number,
  z: number,
): { readonly lake: Thing; readonly y: number } | null {
  for (const lake of play.having('water')) {
    if (!lake.shown) continue;
    const half = lake.number('water', 'size') / 2;
    if (half === 0 || (Math.abs(x - lake.x) <= half && Math.abs(z - lake.z) <= half))
      return { lake, y: lake.y };
  }
  return null;
}

/** The height of the water over a place, or null where there is none. */
export function waterAt(play: Play, x: number, z: number): number | null {
  for (const lake of play.having('water')) {
    if (!lake.shown || !lake.on('water', 'swim')) continue;
    const half = lake.number('water', 'size') / 2;
    if (half === 0 || (Math.abs(x - lake.x) <= half && Math.abs(z - lake.z) <= half)) return lake.y;
  }
  return null;
}

export function stepWater(play: Play, dt: number): void {
  if (play.having('water').length === 0) return;
  const b = play.solids.world.bodies;
  const gravity = Number(play.world['gravity']);
  const soaked = (thing: Thing): void => {
    const level = waterAt(play, thing.x, thing.z);
    if (level === null) return;
    const walker = thing.memory.get('walker') as Walker | undefined;
    if (walker !== undefined) {
      const { controller } = walker;
      const under = level - (controller.y - controller.halfHeight);
      if (under <= 0) return;
      /* Held up to the neck, slowed, and a jump climbs out. */
      const deep = Math.min(1, under / (controller.halfHeight * 2 + controller.radius));
      controller.velY += deep * gravity * 1.15 * dt;
      controller.velY *= 1 - 3 * deep * dt;
      if (walker.wish.jump) controller.velY = Math.max(controller.velY, 4.5 * deep);
      return;
    }
    if (!play.solids.isLoose(thing)) return;
    const half = play.solids.outline(thing)?.half[1] ?? 0.5;
    const deep = Math.max(0, Math.min(1, (level - (thing.y - half)) / (2 * half)));
    if (deep === 0) return;
    const i = thing.body;
    /* Half as heavy as the water it moves aside, so it floats half out. */
    b.velY[i] = ((b.velY[i] as number) + deep * 2 * gravity * dt) * (1 - 1.6 * deep * dt);
    b.velX[i] = (b.velX[i] as number) * (1 - 1.1 * deep * dt);
    b.velZ[i] = (b.velZ[i] as number) * (1 - 1.1 * deep * dt);
    b.angX[i] = (b.angX[i] as number) * (1 - 1.5 * deep * dt);
    b.angY[i] = (b.angY[i] as number) * (1 - 1.5 * deep * dt);
    b.angZ[i] = (b.angZ[i] as number) * (1 - 1.5 * deep * dt);
    play.solids.world.wakeIsland(i);
  };
  for (const thing of play.having('character')) if (thing.shown) soaked(thing);
  for (const thing of play.having('mind'))
    if (thing.shown && !thing.components.has('character')) soaked(thing);
  for (const thing of play.having('body')) if (thing.shown) soaked(thing);
  for (const thing of play.having('vehicle')) if (thing.shown) soaked(thing);
}
