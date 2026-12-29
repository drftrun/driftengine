/**
 * What floats in a lake, and what it does to whoever falls in.
 *
 * **A loose body floats on the waves and is carried by the water, by its own physics.** It is held up by how deep it is
 * under the surface where the waves have it, and the water drags it towards the speed the water itself is going, round its
 * orbit as a crest passes: so it rises and falls, sways and comes back, and is still only on still water. What it gives up:
 * the waves do not turn it, and it feels no current but theirs.
 */
import { createWavePoint, wavePointAt } from '@driftengine/core';
import type { Play } from './play.ts';
import { liquidOf } from './liquids.ts';
import { seaGain, seaSeconds, seaWind } from './sea.ts';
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
  return swimIn(play, x, z)?.y ?? null;
}

/** The water a thing at a place would be in, or undefined where there is none it can be in. */
function swimIn(play: Play, x: number, z: number): Thing | undefined {
  for (const lake of play.having('water')) {
    if (!lake.shown || !lake.on('water', 'swim')) continue;
    const half = lake.number('water', 'size') / 2;
    if (half === 0 || (Math.abs(x - lake.x) <= half && Math.abs(z - lake.z) <= half)) return lake;
  }
  return undefined;
}

const wind: [number, number] = [0, 0];
const water = createWavePoint();

export function stepWater(play: Play, dt: number): void {
  if (play.having('water').length === 0) return;
  const b = play.solids.world.bodies;
  const gravity = Number(play.world['gravity']);
  seaWind(play.world, wind);
  const soaked = (thing: Thing): void => {
    const lake = swimIn(play, thing.x, thing.z);
    if (lake === undefined) return;
    /* The water over it as the waves have it: how high, and how fast it is going. */
    wavePointAt(
      thing.x,
      thing.z,
      seaSeconds(play, lake),
      wind[0],
      wind[1],
      seaGain(play, lake),
      water,
    );
    const level = lake.y + water.height;
    /* What runs thick holds on to what is in it. */
    const thick = liquidOf(lake)?.thickness ?? 0;
    const walker = thing.memory.get('walker') as Walker | undefined;
    /* A boat that is rowed floats by standing on the water (`waterToRowOn`), not by swimming in it. */
    if (walker !== undefined && thing.components.has('boat')) return;
    if (walker !== undefined) {
      const { controller } = walker;
      const under = level - (controller.y - controller.halfHeight);
      if (under <= 0) return;
      /* Held up to the neck, slowed, and a jump climbs out. */
      const deep = Math.min(1, under / (controller.halfHeight * 2 + controller.radius));
      controller.velY += deep * gravity * 1.15 * dt;
      controller.velY *= Math.max(0, 1 - (3 + 14 * thick) * deep * dt);
      if (thick > 0) {
        const held = Math.max(0, 1 - 16 * thick * deep * dt);
        controller.velX *= held;
        controller.velZ *= held;
      }
      if (walker.wish.jump) controller.velY = Math.max(controller.velY, 4.5 * deep);
      return;
    }
    if (!play.solids.isLoose(thing)) return;
    const half = play.solids.outline(thing)?.half[1] ?? 0.5;
    const deep = Math.max(0, Math.min(1, (level - (thing.y - half)) / (2 * half)));
    if (deep === 0) return;
    const i = thing.body;
    /* Half as heavy as the water it moves aside, so it floats half out; and dragged to go as the water goes. */
    const lifted = (b.velY[i] as number) + deep * 2 * gravity * dt;
    b.velY[i] = lifted + (water.velY - lifted) * 1.6 * deep * dt;
    b.velX[i] = (b.velX[i] as number) + (water.velX - (b.velX[i] as number)) * 2.5 * deep * dt;
    b.velZ[i] = (b.velZ[i] as number) + (water.velZ - (b.velZ[i] as number)) * 2.5 * deep * dt;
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
