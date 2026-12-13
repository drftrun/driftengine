/**
 * The sky for every height of the sun, worked out once and looked up after.
 *
 * What a line of sight gathers depends on how high it looks, how far from the sun's bearing, and how high the
 * sun stands: three numbers, so the sky of a whole day and night is one small block of them, and as the sun
 * moves nothing is worked out again. Two things are kept for each: what clean air gives and what haze gives,
 * each before the lobe it scatters by, since those change quickly about the sun and a shader works them out
 * where it draws. What was scattered more than once is in the first, the lobe divided out of it.
 *
 * **What it gives up**: the place it is seen from, which is one height (`AirOptions.altitude`), so this is a
 * sky from the ground or a low flight and not a planet from space. A table for another height is another table.
 */
import {
  airDensity,
  describeAir,
  extinction,
  hazeDensity,
  lightThrough,
  pieces,
  scatteredAgain,
  sunThrough,
  toGround,
  toSphere,
  type Air,
  type AirLight,
  type AirOptions,
} from './airModel.ts';

/** The three ways the table runs: how high a line looks, how far from the sun's bearing, the sun's height. */
export const AIR_ABOVE = 36;
export const AIR_BELOW = 12;
export const AIR_UPS = AIR_ABOVE + AIR_BELOW;
export const AIR_AROUND = 6;
export const AIR_SUNS = 32;
const STEPS = 24;

/** A sky worked out: what `SkyColors.air` draws and `resolveSkylight` reads. Build one with `buildAirTable`. */
export interface AirTable {
  readonly light: AirLight;
  /** How far below level the ground's edge is, in radians. */
  readonly dip: number;
  /** Four floats an entry, `AIR_UPS` by `AIR_AROUND` by `AIR_SUNS`: clean air's light, then a spare. */
  readonly clean: Float32Array;
  /** The same, haze's. */
  readonly haze: Float32Array;
  /** What all of the sky lays on level ground, three floats for each height of the sun. */
  readonly fallen: Float32Array;
}

/** How clean air scatters by the cosine of the turn: as much back as onward, and least to the side. */
export const cleanLobe = (turn: number): number => (3 / (16 * Math.PI)) * (1 + turn * turn);

/** How haze does: mostly onward, by `forward`, in Cornette and Shanks's form. */
export function hazeLobe(turn: number, forward: number): number {
  const g = forward * forward;
  const below = Math.max(1 + g - 2 * forward * turn, 1e-4);
  return (
    ((3 / (8 * Math.PI)) * ((1 - g) * (1 + turn * turn))) / ((2 + g) * below * Math.sqrt(below))
  );
}

/**
 * What is kept is the fourth root, since the light falls a thousandfold while the sun sinks six degrees: mixed
 * as roots two rows give very nearly what lies between them, and none is too small for a half float.
 */
const root = (value: number): number => Math.sqrt(Math.sqrt(Math.max(value, 0)));

/** The lowest the sun is worked out for, where nothing of it is left that an eye can tell, and the highest. */
const LOWEST = -14;
const SPREAD = 2;
const bend = (degrees: number): number => Math.asinh(degrees / SPREAD);

/**
 * Where a sun `height` radians up is along the table, from 0 to `AIR_SUNS - 1`. Finest at the horizon, where
 * a degree is the difference between day and dusk, and coarse overhead, where ten are not.
 */
export function sunRow(height: number): number {
  const degrees = Math.min(Math.max((height * 180) / Math.PI, LOWEST), 90);
  return ((bend(degrees) - bend(LOWEST)) / (bend(90) - bend(LOWEST))) * (AIR_SUNS - 1);
}

const sunHeight = (row: number): number =>
  (SPREAD *
    Math.sinh(bend(LOWEST) + (row / (AIR_SUNS - 1)) * (bend(90) - bend(LOWEST))) *
    Math.PI) /
  180;

/**
 * How high a column of the table looks, in radians from level: by the square from the ground's edge both ways,
 * so the edge, which is sharp, falls between two columns and the sky by it is finest.
 */
function columnHeight(column: number, dip: number): number {
  if (column < AIR_BELOW) {
    const v = 1 - column / (AIR_BELOW - 1);
    return -dip - 1e-4 - v * v * (Math.PI / 2 - dip - 1e-4);
  }
  const v = (column - AIR_BELOW) / (AIR_ABOVE - 1);
  return -dip + 1e-4 + v * v * (Math.PI / 2 + dip - 1e-4);
}

/** What a line of sight gathers for a sun of one, before the lobes: `clean` and `haze`, three floats each. */
export function gather(
  light: AirLight,
  up: number,
  /** The cosine of the bearing from the sun's. */
  bearing: number,
  sunUp: number,
  cut: Float64Array,
  fallen: Float64Array,
  clean: Float64Array,
  haze: Float64Array,
): void {
  const { air } = light;
  const radius = air.radius + air.altitude;
  const [across, sunAcross] = [Math.sqrt(Math.max(0, 1 - up * up)), Math.sqrt(1 - sunUp * sunUp)];
  const turn = across * sunAcross * bearing + up * sunUp;
  const lobe = cleanLobe(turn);
  const ground = toGround(air, radius, up);
  const length = Math.min(ground, toSphere(air.top, radius, up));
  LEFT.fill(1);
  clean.fill(0);
  haze.fill(0);
  for (let k = 0; k * 2 < cut.length; k++) {
    const t = length * (cut[k * 2] as number);
    const step = length * (cut[k * 2 + 1] as number);
    const there = Math.sqrt(radius * radius + t * t + 2 * radius * t * up);
    const height = there - air.radius;
    const sunThere = (radius * sunUp + t * turn) / there;
    const cleanThere = airDensity(height);
    const dusty = hazeDensity(height);
    const hazeThere = air.hazeScatter * dusty;
    extinction(air, height, cleanThere, dusty, TAKEN);
    sunThrough(light, there, sunThere, SUN);
    scatteredAgain(light, there, sunThere, AGAIN);
    for (let c = 0; c < 3; c++) {
      const taken = TAKEN[c] as number;
      const passed = Math.exp(-taken * step);
      const held = ((LEFT[c] as number) * (1 - passed)) / taken;
      const molecules = (air.scatter[c] as number) * cleanThere;
      const again = ((molecules + hazeThere) * (AGAIN[c] as number)) / lobe;
      clean[c] = (clean[c] as number) + (molecules * (SUN[c] as number) + again) * held;
      haze[c] = (haze[c] as number) + hazeThere * (SUN[c] as number) * held;
      LEFT[c] = (LEFT[c] as number) * passed;
    }
  }
  if (ground === Infinity) return;
  const groundUp = (radius * sunUp + length * turn) / air.radius;
  sunThrough(light, air.radius, groundUp, SUN);
  for (let c = 0; c < 3; c++) {
    const lit = (SUN[c] as number) * Math.max(groundUp, 0) + (fallen[c] as number);
    clean[c] =
      (clean[c] as number) +
      ((LEFT[c] as number) * (air.ground[c] as number) * lit) / Math.PI / lobe;
  }
}

const LEFT = new Float64Array(3);
const TAKEN = new Float64Array(3);
const SUN = new Float64Array(3);
const AGAIN = new Float64Array(3);

/**
 * Work out the sky. Some hundred milliseconds of arithmetic on a desktop and several times that on a phone,
 * once for each air: while a game loads, or in a worker, whose answer is arrays to hand back.
 */
export function buildAirTable(options: AirOptions = {}): AirTable {
  const air: Air = describeAir(options);
  const light = lightThrough(air);
  const dip = Math.acos(air.radius / (air.radius + air.altitude));
  const cut = pieces(STEPS);
  const size = AIR_UPS * AIR_AROUND * AIR_SUNS * 4;
  const [cleanTable, hazeTable] = [new Float32Array(size), new Float32Array(size)];
  const fallenTable = new Float32Array(AIR_SUNS * 3);
  const [clean, haze, fallen] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
  for (let s = 0; s < AIR_SUNS; s++) {
    const sunUp = Math.sin(sunHeight(s));
    const sunAcross = Math.cos(sunHeight(s));
    fallen.fill(0);
    /* The sky first, since what it lays on the ground is part of what the ground sends back. */
    for (const below of [false, true]) {
      const [first, last] = below ? [0, AIR_BELOW] : [AIR_BELOW, AIR_UPS];
      for (let i = first; i < last; i++) {
        const angle = columnHeight(i, dip);
        const up = Math.sin(angle);
        for (let a = 0; a < AIR_AROUND; a++) {
          const bearing = (a / (AIR_AROUND - 1)) * 2 - 1;
          gather(light, up, bearing, sunUp, cut, fallen, clean, haze);
          const at = ((s * AIR_AROUND + a) * AIR_UPS + i) * 4;
          for (let c = 0; c < 3; c++) {
            cleanTable[at + c] = clean[c] as number;
            hazeTable[at + c] = haze[c] as number;
          }
        }
      }
      if (!below) fallOn(air, cleanTable, hazeTable, s, dip, sunUp, sunAcross, fallen);
    }
    for (let c = 0; c < 3; c++) fallenTable[s * 3 + c] = root(fallen[c] as number);
  }
  for (let i = 0; i < size; i++) {
    cleanTable[i] = root(cleanTable[i] as number);
    hazeTable[i] = root(hazeTable[i] as number);
  }
  return { light, dip, clean: cleanTable, haze: hazeTable, fallen: fallenTable };
}

/** How many ways round a row is looked at for what it lays on the ground: the haze's glare is narrow. */
const TURNS = 24;

/** What the sky of one sun lays on level ground, into `fallen`: every direction by how squarely it arrives. */
function fallOn(
  air: Air,
  clean: Float32Array,
  haze: Float32Array,
  sun: number,
  dip: number,
  sunUp: number,
  sunAcross: number,
  fallen: Float64Array,
): void {
  for (let i = AIR_BELOW; i < AIR_UPS - 1; i++) {
    const low = Math.max(columnHeight(i, dip), 0);
    const high = Math.max(columnHeight(i + 1, dip), 0);
    const up = Math.sin((low + high) / 2);
    const across = Math.cos((low + high) / 2);
    const weight = ((high - low) * up * across * 2 * Math.PI) / TURNS;
    for (let t = 0; t < TURNS; t++) {
      const bearing = Math.cos(((t + 0.5) / TURNS) * Math.PI);
      const turn = across * sunAcross * bearing + up * sunUp;
      const cleanBy = cleanLobe(turn) * weight * 0.5;
      const hazeBy = hazeLobe(turn, air.hazeForward) * weight * 0.5;
      const a = ((bearing + 1) / 2) * (AIR_AROUND - 1);
      const a0 = Math.min(Math.floor(a), AIR_AROUND - 2);
      for (let row = 0; row < 2; row++) {
        const share = row === 0 ? 1 - (a - a0) : a - a0;
        const at = ((sun * AIR_AROUND + a0 + row) * AIR_UPS + i) * 4;
        for (let c = 0; c < 3; c++) {
          const cleanHere = (clean[at + c] as number) + (clean[at + 4 + c] as number);
          const hazeHere = (haze[at + c] as number) + (haze[at + 4 + c] as number);
          fallen[c] = (fallen[c] as number) + (cleanHere * cleanBy + hazeHere * hazeBy) * share;
        }
      }
    }
  }
}
