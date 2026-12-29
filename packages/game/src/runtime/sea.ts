/**
 * The sea of a game's water, as the run knows it: the wind that builds it, the clock it runs on, and how steep its waves
 * are on one body of water. The view draws the surface from the same three, so what floats rides the crests in the picture.
 *
 * **The wind here has no gusts in it.** The air a view draws wanders about this bearing, and a sea that followed every gust
 * would be a sea the run could not know a step ahead; so the sea is built by the world's steady wind and nothing else.
 */
import {
  createWavePoint,
  liquidHeight,
  liquidPace,
  seaStateForWind,
  waterParticleAt,
} from '@driftengine/core';
import { liquidOf } from './liquids.ts';
import type { Play } from './play.ts';
import { STEP } from './play.ts';
import type { Thing } from './thing.ts';

/** The way the wind blows when nothing turns it, as x and z. The view's wind wanders about it; the sea follows it. */
export const WIND_BEARING: readonly [number, number] = [1, 0.35];

/** How hard the wind blows, in metres a second, for the world as it is: what its sea is built up by. */
export function windSpeed(world: Readonly<Record<string, unknown>>): number {
  return Number(world['wind']) * 5 * (world['weather'] === 'storm' ? 2 : 1);
}

/** The wind the sea is drawn and ridden by, into `out`: the world's own, along `WIND_BEARING`, with no gust in it. */
export function seaWind(
  world: Readonly<Record<string, unknown>>,
  out: [number, number],
): [number, number] {
  const speed = windSpeed(world);
  const [bx, bz] = WIND_BEARING;
  const length = Math.sqrt(bx * bx + bz * bz);
  out[0] = (bx / length) * speed;
  out[1] = (bz / length) * speed;
  return out;
}

/** The clock of one body of it: the run's own, so a replay rides the same crests, and slower the thicker what is in it runs. */
export const seaSeconds = (play: Play, lake: Thing): number =>
  play.tick * STEP * liquidPace(liquidOf(lake));

/** How steep the waves of one body of water are: what its wind builds, times the body's own wave scale. */
export function seaGain(play: Play, lake: Thing): number {
  return (
    seaStateForWind(windSpeed(play.world)).steepness *
    lake.number('water', 'waves') *
    liquidHeight(liquidOf(lake))
  );
}

const wind: [number, number] = [0, 0];
const particle = createWavePoint();

/**
 * How far the waves carry a hull resting at (x, z), heading (ux, uz), `length` by `beam`, into `out`: as all the water under
 * it is carried, on the whole, its middle, its two ends at 0.4 of its length and its two sides at 0.45 of its beam taken
 * together. A hull longer than a wave is not swung round by it as a cork would be, because what the wave carries one way at its
 * bow it carries the other at its stern. What riding moves a floating thing by, and where a rowed hull is tested.
 */
export function carryOf(
  play: Play,
  lake: Thing,
  x: number,
  z: number,
  ux: number,
  uz: number,
  length: number,
  beam: number,
  out: Float64Array,
): Float64Array {
  seaWind(play.world, wind);
  const seconds = seaSeconds(play, lake);
  const gain = seaGain(play, lake);
  out[0] = 0;
  out[1] = 0;
  for (let i = 0; i < 5; i += 1) {
    const along = i === 1 ? 0.4 : i === 2 ? -0.4 : 0;
    const across = i === 3 ? 0.45 : i === 4 ? -0.45 : 0;
    const px = x + ux * along * length + uz * across * beam;
    const pz = z + uz * along * length - ux * across * beam;
    waterParticleAt(px, pz, seconds, wind[0], wind[1], gain, particle);
    out[0] = (out[0] as number) + particle.sideX / 5;
    out[1] = (out[1] as number) + particle.sideZ / 5;
  }
  return out;
}
