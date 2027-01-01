/**
 * The stars of a game's world: as many, as bright and as restless as it says, gone as far round as its clock. One responsibility: from the world's settings to what the sky is told.
 *
 * What it gives up is the year: a sky at midnight is the same in June and in December. What would make it wrong is a game whose days are not turns of its world.
 */
import type { SkyStars } from '@driftengine/core';
import type { FieldValue } from '../project/types.ts';

const RADIANS = Math.PI / 180;

/** Into `out`. `latitude` is where the game is, in degrees, by which its sun goes as well, and `seconds` how long it has been looked at. */
export function starsOf(
  world: Readonly<Record<string, FieldValue | undefined>>,
  latitude: number,
  seconds: number,
  out: SkyStars & { pole: [number, number, number] },
): void {
  out.amount = Number(world['stars'] ?? 1);
  out.brightness = Number(world['starLight'] ?? 1);
  out.twinkle = Number(world['starTwinkle'] ?? 0.5);
  out.milkyWay = Number(world['milkyWay'] ?? 0);
  out.clock = seconds;
  /* The sun comes up towards +x and is at its highest towards +z, and all of the sky goes that way with it. */
  out.turn = (-Number(world['hour'] ?? 0) * Math.PI) / 12;
  const north = Number(world['north'] ?? 0) * RADIANS;
  const along = Math.cos(latitude * RADIANS);
  out.pole[0] = Math.sin(north) * along;
  out.pole[1] = Math.sin(latitude * RADIANS);
  out.pole[2] = -Math.cos(north) * along;
}
