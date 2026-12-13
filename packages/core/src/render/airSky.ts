/**
 * What a sky of real air draws with, worked out once a draw for whichever backend draws it.
 *
 * The numbers of `shaders/airSky.ts`, and the table as a device takes it: one block of half floats, clean air's
 * half over haze's, so that one texture and one sampler serve both.
 */
import { AIR_AROUND, AIR_SUNS, AIR_UPS, sunRow, type AirTable } from '../environment/airTable.ts';
import { lineThrough } from '../environment/airModel.ts';
import { CLOUD_SKY, addCloud, heightOf, type SkyAir } from '../environment/skylight.ts';
import { toHalfFloats } from './halfFloat.ts';

/** The block's size: how high a line looks, its bearing twice over, and the sun's height. */
export const AIR_BLOCK = [AIR_UPS, AIR_AROUND * 2, AIR_SUNS] as const;

/** The table as `rgba16float` texels. */
export function airTexels(table: AirTable): Uint16Array {
  const layer = AIR_UPS * AIR_AROUND * 4;
  const out = new Float32Array(layer * 2 * AIR_SUNS);
  for (let sun = 0; sun < AIR_SUNS; sun++) {
    out.set(table.clean.subarray(sun * layer, (sun + 1) * layer), sun * layer * 2);
    out.set(table.haze.subarray(sun * layer, (sun + 1) * layer), (sun * 2 + 1) * layer);
  }
  return toHalfFloats(out);
}

/** One draw's numbers, named for the uniforms they go to. */
export interface AirSkyState {
  readonly airSun: Float32Array;
  readonly airMoon: Float32Array;
  readonly discLow: Float32Array;
  readonly discHigh: Float32Array;
  readonly airShape: Float32Array;
  readonly cloudColor: Float32Array;
  readonly starlight: Float32Array;
  readonly starlitGround: Float32Array;
}

export function createAirSkyState(): AirSkyState {
  return {
    airSun: new Float32Array(4),
    airMoon: new Float32Array(4),
    discLow: new Float32Array(4),
    discHigh: new Float32Array(3),
    airShape: new Float32Array(2),
    cloudColor: new Float32Array(3),
    starlight: new Float32Array(3),
    starlitGround: new Float32Array(3),
  };
}

/**
 * How much brighter the sun's disc is drawn than a white wall it lights. The real one is some fifty thousand
 * times as bright; past this nothing on a screen differs, and a bloom is asked to spread a number it can hold.
 */
const DISC = 40;
const THROUGH = new Float64Array(3);

function bodyInto(height: number, light: ArrayLike<number> | undefined, out: Float32Array): void {
  for (let c = 0; c < 3; c++) out[c] = (light?.[c] ?? 0) * Math.PI;
  out[3] = (sunRow(height) + 0.5) / AIR_SUNS;
}

/** What `air` draws under these two bodies, into `out`. Allocates nothing. */
export function resolveAirSky(
  air: SkyAir,
  sky: {
    readonly sunDir: ArrayLike<number>;
    readonly moonDir: ArrayLike<number>;
    readonly sunAngularRadius: number;
  },
  out: AirSkyState,
): AirSkyState {
  const { table } = air;
  const { air: model } = table.light;
  const sun = heightOf(sky.sunDir);
  const moon = heightOf(sky.moonDir);
  bodyInto(sun, air.sunlight, out.airSun);
  bodyInto(moon, air.moonlight, out.airMoon);
  const asked = Number.isFinite(sky.sunAngularRadius) ? sky.sunAngularRadius : 0;
  const radius = Math.min(Math.max(asked, 0.001), 0.5);
  const from = model.radius + model.altitude;
  lineThrough(table.light, from, Math.sin(sun - radius), THROUGH);
  for (let c = 0; c < 3; c++) {
    out.discLow[c] = (THROUGH[c] as number) * (air.sunlight[c] as number) * DISC;
  }
  out.discLow[3] = radius;
  lineThrough(table.light, from, Math.sin(Math.min(sun + radius, Math.PI / 2)), THROUGH);
  for (let c = 0; c < 3; c++) {
    out.discHigh[c] = (THROUGH[c] as number) * (air.sunlight[c] as number) * DISC;
  }
  out.airShape[0] = table.dip;
  out.airShape[1] = model.hazeForward;
  out.cloudColor.fill(0);
  addCloud(table, sun, air.sunlight, out.cloudColor);
  if (air.moonlight !== undefined) addCloud(table, moon, air.moonlight, out.cloudColor);
  for (let c = 0; c < 3; c++) {
    const stars = air.starlight?.[c] ?? 0;
    out.starlight[c] = stars;
    out.starlitGround[c] = stars * (model.ground[c] as number);
    out.cloudColor[c] = (out.cloudColor[c] as number) + stars * CLOUD_SKY;
  }
  return out;
}
