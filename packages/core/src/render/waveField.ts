/**
 * The wave field off the device: the height and the face of the water over a place, for whatever floats on it.
 *
 * The same sum `shaders/gerstner.ts` displaces a water surface by, over the same table, so a boat rides the crest that is
 * drawn under it and not a crest of its own. The shader's table is written from `GERSTNER_WAVES`, so the two cannot be
 * edited apart, and the arithmetic below is the shader's, line for line.
 *
 * **A Gerstner wave moves water sideways as well as up**, so the water over a place is water that rested somewhere else.
 * It is found by asking where the water over the place came from and asking again from there: each answer moves less than
 * the last while the sea is steep by less than one in all, which a sea that does not fold over itself is. Eight asks at most.
 *
 * What it gives up: the shader fades its waves out towards the rim of its grid, far off, and this does not; something that
 * far from the eye is too small to show which crest it is on.
 *
 * **Reproducible to the bit**, with the engine's own sine and cosine and no `Math.hypot`: where a thing floats is part of a
 * game's run, and a run is replayed and played across computers whose `Math.sin` may differ in its last place.
 */
import { exactCos, exactSin } from '@driftengine/physics';

/** Each wave: its bearing as x and z, its steepness, and its length in metres. Amplitude is steepness over wavenumber. */
export const GERSTNER_WAVES: readonly (readonly [number, number, number, number])[] = [
  [1, 0, 0.115, 34],
  [0.6, 0.8, 0.1, 18],
  [-0.7, 0.7, 0.08, 9],
  [0.2, -0.98, 0.06, 5],
];

/** How far each wave turns towards the wind: a swell and its cross-chop rather than one bearing for all. */
export const GERSTNER_TOWARDS_WIND = 0.62;

/** How high the four of them stand where all their crests meet, in metres, for a sea of a gain of 1. */
export const GERSTNER_CREST = GERSTNER_WAVES.reduce(
  (sum, [, , steepness, length]) => sum + (steepness * length) / (2 * Math.PI),
  0,
);

/** Where a body's waves begin to lessen toward its rim and where there are none left, as shares of the way from its middle. */
export const WAVE_FADE = [0.35, 0.97] as const;

/** The water over a place: how high it stands over its level, which way its face looks, and where it rested. */
export interface WavePoint {
  height: number;
  normalX: number;
  normalY: number;
  normalZ: number;
  /** Where the water now over the place rested, and how far the waves have carried it from there. */
  restX: number;
  restZ: number;
  sideX: number;
  sideZ: number;
  /** How fast that water is going, metres a second: round its orbit, so a thing floating in it is carried round too. */
  velX: number;
  velY: number;
  velZ: number;
}

/** A point of water to be written over and over, at rest and level. */
export function createWavePoint(): WavePoint {
  return {
    height: 0,
    normalX: 0,
    normalY: 1,
    normalZ: 0,
    restX: 0,
    restZ: 0,
    sideX: 0,
    sideZ: 0,
    velX: 0,
    velY: 0,
    velZ: 0,
  };
}

const bearing = new Float64Array(GERSTNER_WAVES.length * 2);
let bearingFor = [Number.NaN, Number.NaN];

/** Each wave's bearing turned partway to the wind, as the shader's `gerstnerDirection` turns it. */
function bearings(windX: number, windZ: number): void {
  if (bearingFor[0] === windX && bearingFor[1] === windZ) return;
  bearingFor = [windX, windZ];
  GERSTNER_WAVES.forEach(([x, z], i) => {
    const own = Math.sqrt(x * x + z * z);
    const wind = Math.sqrt(windX * windX + windZ * windZ) || 1;
    const bx = x / own + (windX / wind - x / own) * GERSTNER_TOWARDS_WIND;
    const bz = z / own + (windZ / wind - z / own) * GERSTNER_TOWARDS_WIND;
    const length = Math.sqrt(bx * bx + bz * bz) || 1;
    bearing[i * 2] = bx / length;
    bearing[i * 2 + 1] = bz / length;
  });
}

/** The waves' sideways carry of the water resting at (x, z), into `out.side`; and, with `whole`, its height and face. */
function sum(
  x: number,
  z: number,
  seconds: number,
  gain: number,
  out: WavePoint,
  whole: boolean,
): void {
  let sx = 0;
  let sz = 0;
  let h = 0;
  let nx = 0;
  let ny = 1;
  let nz = 0;
  let vx = 0;
  let vy = 0;
  let vz = 0;
  for (let i = 0; i < GERSTNER_WAVES.length; i += 1) {
    const wave = GERSTNER_WAVES[i] as readonly [number, number, number, number];
    const dx = bearing[i * 2] as number;
    const dz = bearing[i * 2 + 1] as number;
    const steepness = wave[2] * gain;
    const k = (Math.PI * 2) / wave[3];
    const f = k * (dx * x + dz * z - Math.sqrt(9.81 / k) * seconds);
    const a = steepness / k;
    const c = exactCos(f);
    const s = exactSin(f);
    sx += dx * a * c;
    sz += dz * a * c;
    if (!whole) continue;
    h += a * s;
    /* The phase runs back at sqrt(g k) a second, so the water's place turns at that rate round a circle of radius a. */
    const round = steepness * Math.sqrt(9.81 / k);
    vx += dx * round * s;
    vz += dz * round * s;
    vy -= round * c;
    nx -= dx * steepness * c;
    nz -= dz * steepness * c;
    ny -= steepness * s;
  }
  out.sideX = sx;
  out.sideZ = sz;
  if (!whole) return;
  const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  out.height = h;
  out.velX = vx;
  out.velY = vy;
  out.velZ = vz;
  out.normalX = nx / length;
  out.normalY = ny / length;
  out.normalZ = nz / length;
}

/**
 * The water over (x, z) at `seconds`, for a wind blowing along (windX, windZ) and a sea built up by `gain`: the
 * shader's `uWaveGain`, its sea state's steepness times the body's wave scale. Allocates nothing.
 */
export function wavePointAt(
  x: number,
  z: number,
  seconds: number,
  windX: number,
  windZ: number,
  gain: number,
  out: WavePoint,
): WavePoint {
  bearings(windX, windZ);
  let rx = x;
  let rz = z;
  for (let ask = 0; ask < 8; ask += 1) {
    sum(rx, rz, seconds, gain, out, false);
    const nx = x - out.sideX;
    const nz = z - out.sideZ;
    const moved = Math.abs(nx - rx) + Math.abs(nz - rz);
    rx = nx;
    rz = nz;
    if (moved < 1e-7) break;
  }
  out.restX = rx;
  out.restZ = rz;
  sum(rx, rz, seconds, gain, out, true);
  return out;
}

/**
 * The water that rests at (restX, restZ) when the sea is calm, at `seconds`: how far the waves have carried it, how high
 * it stands and how fast it goes. Where a floating thing is known by the water it sits in rather than by a place on the
 * surface, which is cheaper than `wavePointAt` and is the same water. Allocates nothing.
 */
export function waterParticleAt(
  restX: number,
  restZ: number,
  seconds: number,
  windX: number,
  windZ: number,
  gain: number,
  out: WavePoint,
): WavePoint {
  bearings(windX, windZ);
  out.restX = restX;
  out.restZ = restZ;
  sum(restX, restZ, seconds, gain, out, true);
  return out;
}
