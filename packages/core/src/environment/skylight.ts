/**
 * The light of a day from the air itself: what the sun still is once it has come through, what the sky gives,
 * and the colours the rest of a scene is drawn with, all from the sky `drawSky` draws and so always in step.
 *
 * It answers the question `resolveDaylight` answers from a palette somebody wrote, in the same names, and a
 * scene takes one or the other: this where the hours should look as they do, a palette where they should look
 * as somebody wants. **What it gives up** is that freedom, and it says nothing of what is a decision: how much
 * fog there is, when lamps come on, or what the eye settles on.
 */
import type { Vec3 } from '../math/color.ts';
import {
  AIR_ABOVE,
  AIR_AROUND,
  AIR_BELOW,
  AIR_SUNS,
  AIR_UPS,
  cleanLobe,
  hazeLobe,
  sunRow,
  type AirTable,
} from './airTable.ts';
import { sunThrough } from './airModel.ts';

/** A sky of real air, for `SkyColors.air`: the air, and the lights outside it. */
export interface SkyAir {
  readonly table: AirTable;
  /** The sun before the air has taken any of it, in the units of `directionalColor`. */
  sunlight: Vec3;
  /** The moon, the same. It scatters as the sun does, so a moonlit sky is blue too. Omitted, none. */
  moonlight?: Vec3;
  /**
   * What the sky gives with neither up, the same all over: stars past counting, and the air's own faint glow. In
   * the units of `ambient`. Omitted, a night with no moon is black, which is nearer the truth than a game wants.
   */
  starlight?: Vec3;
}

/** One moment of the day, written in place by `resolveSkylight`. The names are `DaylightState`'s. */
export interface Skylight {
  /** The sun as it reaches the ground, which is the directional light while it is up. Black once it has set. */
  sunColor: Vec3;
  /** The moon, the same. */
  moonColor: Vec3;
  /** What the sky lays on a surface facing up. */
  ambient: Vec3;
  /** What the ground lays on one facing down: its own colour, under the sun and the sky. */
  ambientGround: Vec3;
  /** The sky's colour overhead, at the horizon all round, and the ground's seen from here. */
  skyTop: Vec3;
  skyHorizon: Vec3;
  skyDeep: Vec3;
  /** What far things fade to: the horizon's colour away from the sun. */
  fogColor: Vec3;
  /** How much brighter it is toward the sun, for `fogSunGlow`. */
  fogGlow: Vec3;
  /** The sun and the moon as they reach a cloud three kilometres up, where they set later than below. */
  cloudSun: Vec3;
  cloudMoon: Vec3;
  /** How much light there is on level ground, as an eye weighs it: what an exposure follows. */
  level: number;
}

/** A `Skylight` for `resolveSkylight` to write, black until it has. */
export function createSkylight(): Skylight {
  return {
    sunColor: [0, 0, 0],
    moonColor: [0, 0, 0],
    ambient: [0, 0, 0],
    ambientGround: [0, 0, 0],
    skyTop: [0, 0, 0],
    skyHorizon: [0, 0, 0],
    skyDeep: [0, 0, 0],
    fogColor: [0, 0, 0],
    fogGlow: [0, 0, 0],
    cloudSun: [0, 0, 0],
    cloudMoon: [0, 0, 0],
    level: 0,
  };
}

const SUN = new Float64Array(3);
const CLOUD_HEIGHT = 3;
/** Of the light on a cloud, what it sends on to an eye: the sun's share and the sky's. */
const CLOUD_SUN = 0.6;
export const CLOUD_SKY = 0.8;

const FALLEN = new Float64Array(3);
/** How bright each colour is to an eye, Rec. 709's weights. */
const EYE = [0.2126, 0.7152, 0.0722] as const;

/** What the whole sky lays on level ground under a sun of one, `height` radians up. */
function skyFall(table: AirTable, height: number, out: Float64Array): void {
  const row = sunRow(height);
  const low = Math.min(Math.floor(row), AIR_SUNS - 2);
  for (let c = 0; c < 3; c++) {
    const before = (table.fallen[low * 3 + c] as number) * (1 - (row - low));
    out[c] = fourth(before + (table.fallen[low * 3 + 3 + c] as number) * (row - low));
  }
}

/** What a thin cloud sends on of a light `height` radians up and of the sky it makes, added to `out`. */
export function addCloud(
  table: AirTable,
  height: number,
  light: Readonly<Vec3>,
  out: Vec3 | Float32Array,
): void {
  sunThrough(table.light, table.light.air.radius + CLOUD_HEIGHT, Math.sin(height), SUN);
  skyFall(table, height, FALLEN);
  for (let c = 0; c < 3; c++) {
    const sent = (SUN[c] as number) * CLOUD_SUN + (FALLEN[c] as number) * CLOUD_SKY;
    out[c] = (out[c] as number) + sent * (light[c] as number);
  }
}

const clear = (out: Vec3): void => {
  out[0] = 0;
  out[1] = 0;
  out[2] = 0;
};

/**
 * What the sky is along `up` (the sine of how high) and `bearing` (the cosine of how far round from the sun)
 * for a light `height` radians up, times `light`, added to `out`. The shader reads the table the same way.
 */
function addSky(
  table: AirTable,
  height: number,
  up: number,
  bearing: number,
  light: Readonly<Vec3>,
  out: Vec3,
): void {
  const sunUp = Math.sin(height);
  const turn = Math.sqrt(Math.max(0, 1 - up * up)) * Math.cos(height) * bearing + up * sunUp;
  const clean = cleanLobe(turn);
  const haze = hazeLobe(turn, table.light.air.hazeForward);
  const angle = Math.asin(Math.min(Math.max(up, -1), 1));
  const quarter = Math.PI / 2;
  const above = (angle + table.dip) / (quarter + table.dip);
  const below = (-table.dip - angle) / (quarter - table.dip);
  const column =
    above >= 0
      ? AIR_BELOW + Math.sqrt(Math.min(above, 1)) * (AIR_ABOVE - 1)
      : (1 - Math.sqrt(Math.min(below, 1))) * (AIR_BELOW - 1);
  const around = (Math.min(Math.max(bearing, -1), 1) * 0.5 + 0.5) * (AIR_AROUND - 1);
  const row = sunRow(height);
  const c0 = Math.min(Math.floor(column), AIR_UPS - 2);
  const a0 = Math.min(Math.floor(around), AIR_AROUND - 2);
  const s0 = Math.min(Math.floor(row), AIR_SUNS - 2);
  MIXED.fill(0);
  for (let corner = 0; corner < 8; corner++) {
    const i = corner & 1;
    const j = (corner >> 1) & 1;
    const k = corner >> 2;
    const share =
      (i === 1 ? column - c0 : 1 - column + c0) *
      (j === 1 ? around - a0 : 1 - around + a0) *
      (k === 1 ? row - s0 : 1 - row + s0);
    if (share === 0) continue;
    const at = (((s0 + k) * AIR_AROUND + a0 + j) * AIR_UPS + c0 + i) * 4;
    for (let c = 0; c < 3; c++) {
      MIXED[c] = (MIXED[c] as number) + (table.clean[at + c] as number) * share;
      MIXED[c + 3] = (MIXED[c + 3] as number) + (table.haze[at + c] as number) * share;
    }
  }
  /* Outside the air the sun lays pi times its colour on what faces it, and the table is for a sun of one. */
  for (let c = 0; c < 3; c++) {
    const seen = fourth(MIXED[c] as number) * clean + fourth(MIXED[c + 3] as number) * haze;
    out[c] = (out[c] as number) + seen * (light[c] as number) * Math.PI;
  }
}

const MIXED = new Float64Array(6);
const fourth = (value: number): number => value * value * (value * value);

/** How high a direction looks, in radians; straight down where it is none, as a world with no sun says it. */
export const heightOf = (direction: ArrayLike<number>): number => {
  const up = direction[1] ?? 0;
  const length = Math.hypot(direction[0] ?? 0, up, direction[2] ?? 0);
  return length === 0 ? -Math.PI / 2 : Math.asin(Math.min(Math.max(up / length, -1), 1));
};

/**
 * The sky's colour along `direction`, into `out`: what `drawSky` draws there, but for the disc, the stars and the
 * clouds. `moonDir` is null where there is no moon.
 */
export function skyRadiance(
  air: SkyAir,
  direction: ArrayLike<number>,
  sunDir: ArrayLike<number>,
  moonDir: ArrayLike<number> | null,
  out: Vec3,
): Vec3 {
  clear(out);
  addBody(air.table, direction, sunDir, air.sunlight, out);
  if (moonDir !== null && air.moonlight !== undefined) {
    addBody(air.table, direction, moonDir, air.moonlight, out);
  }
  if (air.starlight !== undefined) {
    const up = direction[1] ?? 0;
    const length = Math.hypot(direction[0] ?? 0, up, direction[2] ?? 0) || 1;
    const { ground } = air.table.light.air;
    const below = Math.asin(Math.min(Math.max(up / length, -1), 1)) < -air.table.dip;
    for (let c = 0; c < 3; c++) {
      const share = below ? (ground[c] as number) : 1;
      out[c] = (out[c] as number) + (air.starlight[c] as number) * share;
    }
  }
  return out;
}

function addBody(
  table: AirTable,
  direction: ArrayLike<number>,
  body: ArrayLike<number>,
  light: Readonly<Vec3>,
  out: Vec3,
): void {
  const x = direction[0] ?? 0;
  const z = direction[2] ?? 0;
  const bx = body[0] ?? 0;
  const bz = body[2] ?? 0;
  const across = Math.hypot(x, z) * Math.hypot(bx, bz);
  /* Straight up there is no bearing, and every one gives the same. */
  const bearing = across < 1e-9 ? 1 : (x * bx + z * bz) / across;
  const up = (direction[1] ?? 0) / (Math.hypot(x, direction[1] ?? 0, z) || 1);
  addSky(table, heightOf(body), up, bearing, light, out);
}

/** The light of the moment `sunDir` and `moonDir` say, surface to body, into `out`. Allocates nothing. */
export function resolveSkylight(
  air: SkyAir,
  sunDir: ArrayLike<number>,
  moonDir: ArrayLike<number> | null,
  out: Skylight,
): Skylight {
  const { table } = air;
  const { air: model } = table.light;
  clear(out.sunColor);
  clear(out.moonColor);
  clear(out.ambient);
  clear(out.skyTop);
  clear(out.skyHorizon);
  clear(out.skyDeep);
  clear(out.fogColor);
  clear(out.fogGlow);
  clear(out.cloudSun);
  clear(out.cloudMoon);
  clear(out.ambientGround);
  out.level = 0;
  for (let body = 0; body < 2; body++) {
    const direction = body === 0 ? sunDir : moonDir;
    const light = body === 0 ? air.sunlight : air.moonlight;
    if (direction === null || light === undefined) continue;
    const height = heightOf(direction);
    const up = Math.sin(height);
    const reaches = body === 0 ? out.sunColor : out.moonColor;
    const above = body === 0 ? out.cloudSun : out.cloudMoon;
    sunThrough(table.light, model.radius + CLOUD_HEIGHT, up, SUN);
    for (let c = 0; c < 3; c++) above[c] = (SUN[c] as number) * (light[c] as number);
    skyFall(table, height, FALLEN);
    sunThrough(table.light, model.radius + model.altitude, up, SUN);
    for (let c = 0; c < 3; c++) {
      const shone = (SUN[c] as number) * (light[c] as number);
      const fallen = (FALLEN[c] as number) * (light[c] as number);
      reaches[c] = shone;
      out.ambient[c] = (out.ambient[c] as number) + fallen;
      out.level += (shone * Math.max(up, 0) + fallen) * (EYE[c] as number);
      out.ambientGround[c] =
        (out.ambientGround[c] as number) +
        (model.ground[c] as number) * (shone * Math.max(up, 0) + fallen);
    }
    addSky(table, height, 1, 1, light, out.skyTop);
    addSky(table, height, -1, 1, light, out.skyDeep);
    /* Two degrees up, as a ridge stands: level itself is the thickest line there is. */
    addSky(table, height, 0.035, -0.5, light, out.fogColor);
    addSky(table, height, 0.035, 1, light, out.fogGlow);
    addSky(table, height, 0.035, 0, light, out.skyHorizon);
  }
  for (let c = 0; c < 3; c++) {
    out.fogGlow[c] = Math.max((out.fogGlow[c] as number) - (out.fogColor[c] as number), 0);
    const stars = air.starlight?.[c] ?? 0;
    if (stars === 0) continue;
    out.ambient[c] = (out.ambient[c] as number) + stars;
    out.skyTop[c] = (out.skyTop[c] as number) + stars;
    out.skyHorizon[c] = (out.skyHorizon[c] as number) + stars;
    out.fogColor[c] = (out.fogColor[c] as number) + stars;
    out.ambientGround[c] = (out.ambientGround[c] as number) + stars * (model.ground[c] as number);
    out.skyDeep[c] = (out.skyDeep[c] as number) + stars * (model.ground[c] as number);
    out.level += stars * (EYE[c] as number);
  }
  return out;
}
