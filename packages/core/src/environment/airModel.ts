/**
 * The air about a planet, and what it does to light: how much of the sun's reaches a place, and how much
 * of what is scattered is scattered again.
 *
 * Three things are in it. Molecules, which scatter blue eight times as strongly as red and are why a sky is
 * blue and a setting sun is not; haze, dust and water that scatters every colour alike and mostly onward,
 * which is the glare about the sun; and ozone, which only absorbs, and keeps the zenith blue once the sun has
 * set. The constants are Bruneton's and Hillaire's for the Earth ("A Scalable and Production Ready Sky and
 * Atmosphere Rendering Technique", 2020), and so is the way light scattered more than once is counted: as if
 * it came from everywhere alike, which is what it very nearly does. **What that gives up** is a few percent in
 * air much thicker than the Earth's.
 *
 * Lengths here are kilometres, since that is the size of the thing; what a caller says is in metres.
 */
import type { Vec3 } from '../math/color.ts';

/** What the air is like. Every field has the Earth's on a clear day unless stated. */
export interface AirOptions {
  /** How far above the sea the sky is seen from, in metres. 200 unless stated. */
  readonly altitude?: number;
  /** How much dust and moisture there is: 1 a clear day, 4 a hazy one, 0 none. */
  readonly haze?: number;
  /** How much of what haze scatters goes on the way it was going, 0 to 1. 0.8 unless stated. */
  readonly hazeForward?: number;
  /** How much ozone there is, 1 for the Earth's. */
  readonly ozone?: number;
  /** How strongly clean air scatters red, green and blue, per kilometre at the sea. The Earth's is blue. */
  readonly scatter?: Readonly<Vec3>;
  /** What the ground gives back of the light on it: it lights the sky from below, and is the sky's lower half. */
  readonly ground?: Readonly<Vec3>;
  /** The planet's radius, in kilometres. */
  readonly radius?: number;
}

/** The air as the model reads it. */
export interface Air {
  readonly altitude: number;
  readonly radius: number;
  readonly top: number;
  readonly scatter: Readonly<Vec3>;
  readonly hazeScatter: number;
  readonly hazeExtinction: number;
  readonly hazeForward: number;
  readonly ozone: Readonly<Vec3>;
  readonly ground: Readonly<Vec3>;
}

/** The share of each a kilometre up: clean air halves every 5.5 km, haze every 800 m. */
const AIR_SCALE = 8;
const HAZE_SCALE = 1.2;
const OZONE_PEAK = 25;
const OZONE_REACH = 15;
const THICKNESS = 100;
const HAZE_SCATTER = 3.996e-3;
const HAZE_ABSORB = 4.4e-3;

const positive = (value: number | undefined, otherwise: number): number =>
  value !== undefined && Number.isFinite(value) ? Math.max(value, 0) : otherwise;

export function describeAir(options: AirOptions = {}): Air {
  const radius = positive(options.radius, 6360);
  const haze = positive(options.haze, 1);
  const ozone = positive(options.ozone, 1);
  return {
    /* A metre above the ground at the least: on it there is no telling the sky from the planet. */
    altitude: Math.min(Math.max(positive(options.altitude, 200), 1) / 1000, THICKNESS / 2),
    radius,
    top: radius + THICKNESS,
    scatter: options.scatter ?? [5.802e-3, 13.558e-3, 33.1e-3],
    hazeScatter: haze * HAZE_SCATTER,
    hazeExtinction: haze * (HAZE_SCATTER + HAZE_ABSORB),
    hazeForward: Math.min(positive(options.hazeForward, 0.8), 0.98),
    ozone: [0.65e-3 * ozone, 1.881e-3 * ozone, 0.085e-3 * ozone],
    ground: options.ground ?? [0.3, 0.3, 0.3],
  };
}

export const airDensity = (height: number): number => Math.exp(-Math.max(height, 0) / AIR_SCALE);
export const hazeDensity = (height: number): number => Math.exp(-Math.max(height, 0) / HAZE_SCALE);
const ozoneDensity = (height: number): number =>
  Math.max(0, 1 - Math.abs(height - OZONE_PEAK) / OZONE_REACH);

/** How far from a place `radius` from the centre to a sphere, along `up`, the cosine from straight up. */
export function toSphere(sphere: number, radius: number, up: number): number {
  const inside = radius * radius * (up * up - 1) + sphere * sphere;
  return inside < 0 ? Infinity : -radius * up + Math.sqrt(inside);
}

/** The same to the ground, or infinity where a line misses it. */
export function toGround(air: Air, radius: number, up: number): number {
  const inside = radius * radius * (up * up - 1) + air.radius * air.radius;
  return up >= 0 || inside < 0 ? Infinity : -radius * up - Math.sqrt(inside);
}

/* A table of what the air lets through, by how high a place is and which way it looks: the layout of
   Bruneton's, which is fine where lines graze the ground and nowhere needs to be finer. */
const THROUGH_UPS = 128;
const THROUGH_HEIGHTS = 32;
const THROUGH_STEPS = 40;
/* What light scattered twice and more adds, by how high and how far up the sun is. */
const AGAIN_SUNS = 16;
const AGAIN_HEIGHTS = 12;
const AGAIN_STEPS = 12;
const AGAIN_POLAR = 6;
const AGAIN_AROUND = 4;

/** What the air does, worked out once for a given air. */
export interface AirLight {
  readonly air: Air;
  /** How long a level line from the ground to the edge of the air is. */
  readonly widest: number;
  /** How much of each colour gets from a place to the edge of the air, three floats an entry. */
  readonly through: Float32Array;
  /** What each place returns, having scattered light already scattered, for a sun of one. */
  readonly again: Float32Array;
}

/**
 * What is taken from a line of light a kilometre long at `height`, into `out`, where clean air and haze are as
 * thick as `clean` and `dusty`: the caller has those already, and they are most of the arithmetic.
 */
export function extinction(
  air: Air,
  height: number,
  clean: number,
  dusty: number,
  out: Float64Array,
): void {
  const haze = air.hazeExtinction * dusty;
  const ozone = ozoneDensity(height);
  for (let c = 0; c < 3; c++) {
    /* And never nothing, which is divided by. */
    out[c] = (air.scatter[c] as number) * clean + haze + (air.ozone[c] as number) * ozone + 1e-9;
  }
}

/**
 * A line in `steps` pieces, each as its middle and its length in shares of the whole: shorter at the near end,
 * where the air is thickest for nearly every line there is.
 */
export function pieces(steps: number): Float64Array {
  const out = new Float64Array(steps * 2);
  for (let k = 0; k < steps; k++) {
    const near = (k / steps) * (k / steps);
    const far = ((k + 1) / steps) * ((k + 1) / steps);
    out[k * 2] = (near + far) / 2;
    out[k * 2 + 1] = far - near;
  }
  return out;
}

/** `out` mixed from a grid of three floats an entry, held at its edges. */
function bilinear(
  grid: Float32Array,
  columns: number,
  rows: number,
  x: number,
  y: number,
  out: Float64Array,
): void {
  const fx = Math.min(Math.max(x, 0), columns - 1);
  const fy = Math.min(Math.max(y, 0), rows - 1);
  const x0 = Math.min(Math.floor(fx), columns - 2);
  const y0 = Math.min(Math.floor(fy), rows - 2);
  const u = fx - x0;
  const v = fy - y0;
  const at = (y0 * columns + x0) * 3;
  const below = at + columns * 3;
  for (let c = 0; c < 3; c++) {
    const first = (grid[at + c] as number) * (1 - u) + (grid[at + 3 + c] as number) * u;
    const second = (grid[below + c] as number) * (1 - u) + (grid[below + 3 + c] as number) * u;
    out[c] = first * (1 - v) + second * v;
  }
}

/**
 * How much of a line of light gets to a place `radius` from the centre from outside the air, `up` the cosine of
 * how far from overhead it comes. One that the ground is in the way of is taken as grazing it.
 */
export function lineThrough(light: AirLight, radius: number, up: number, out: Float64Array): void {
  const { air, through, widest } = light;
  const seen = Math.max(up, horizonAt(air, radius) + 1e-6);
  const rho = Math.sqrt(Math.max(0, radius * radius - air.radius * air.radius));
  const least = air.top - radius;
  const most = rho + widest;
  const u = (toSphere(air.top, radius, seen) - least) / (most - least);
  bilinear(
    through,
    THROUGH_UPS,
    THROUGH_HEIGHTS,
    u * (THROUGH_UPS - 1),
    (rho / widest) * (THROUGH_HEIGHTS - 1),
    out,
  );
}

/** The cosine from overhead of the ground's edge, seen from `radius`. */
function horizonAt(air: Air, radius: number): number {
  const closer = air.radius / radius;
  return -Math.sqrt(Math.max(0, 1 - closer * closer));
}

/** The same for the sun, which is a disc: none of it where the ground hides it, and some while it sets. */
export function sunThrough(light: AirLight, radius: number, up: number, out: Float64Array): void {
  /* A quarter of a degree each way, so it sets over that much. */
  const shown = Math.min(Math.max((up - horizonAt(light.air, radius)) / 0.0093 + 0.5, 0), 1);
  if (shown === 0) {
    out.fill(0);
    return;
  }
  lineThrough(light, radius, up, out);
  const share = shown * shown * (3 - 2 * shown);
  for (let c = 0; c < 3; c++) out[c] = (out[c] as number) * share;
}

/** What a place returns of light scattered before it got there, for a kilometre of air that scatters. */
export function scatteredAgain(
  light: AirLight,
  radius: number,
  up: number,
  out: Float64Array,
): void {
  const { air, again } = light;
  const x = signedRoot(up) * 0.5 + 0.5;
  const y = Math.sqrt(Math.max(radius - air.radius, 0) / THICKNESS);
  bilinear(again, AGAIN_SUNS, AGAIN_HEIGHTS, x * (AGAIN_SUNS - 1), y * (AGAIN_HEIGHTS - 1), out);
}

/** Finer about zero, where the sun is at the horizon and everything changes. */
const signedRoot = (value: number): number => Math.sign(value) * Math.sqrt(Math.abs(value));
const signedSquare = (value: number): number => value * Math.abs(value);

/** Work out what `air` does, some tens of milliseconds of arithmetic. */
export function lightThrough(air: Air): AirLight {
  const through = new Float32Array(THROUGH_UPS * THROUGH_HEIGHTS * 3);
  const again = new Float32Array(AGAIN_SUNS * AGAIN_HEIGHTS * 3);
  const widest = Math.sqrt(air.top * air.top - air.radius * air.radius);
  const light = { air, widest, through, again };
  fillThrough(light);
  fillAgain(light);
  return light;
}

function fillThrough({ air, widest, through }: AirLight): void {
  const taken = new Float64Array(3);
  const depth = new Float64Array(3);
  const cut = pieces(THROUGH_STEPS);
  for (let j = 0; j < THROUGH_HEIGHTS; j++) {
    const rho = (widest * j) / (THROUGH_HEIGHTS - 1);
    const radius = Math.sqrt(rho * rho + air.radius * air.radius);
    for (let i = 0; i < THROUGH_UPS; i++) {
      const [least, most] = [air.top - radius, rho + widest];
      const length = least + ((most - least) * i) / (THROUGH_UPS - 1);
      const up =
        length === 0
          ? 1
          : Math.min(
              Math.max((widest * widest - rho * rho - length * length) / (2 * radius * length), -1),
              1,
            );
      depth.fill(0);
      for (let k = 0; k < THROUGH_STEPS; k++) {
        const t = length * (cut[k * 2] as number);
        const step = length * (cut[k * 2 + 1] as number);
        const height = Math.sqrt(radius * radius + t * t + 2 * radius * t * up) - air.radius;
        extinction(air, height, airDensity(height), hazeDensity(height), taken);
        for (let c = 0; c < 3; c++) depth[c] = (depth[c] as number) + (taken[c] as number) * step;
      }
      const at = (j * THROUGH_UPS + i) * 3;
      for (let c = 0; c < 3; c++) through[at + c] = Math.exp(-(depth[c] as number));
    }
  }
}

function fillAgain(light: AirLight): void {
  const { air, again } = light;
  const [taken, sun, left, first, share] = [0, 1, 2, 3, 4].map(() => new Float64Array(3)) as [
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
  ];
  const cut = pieces(AGAIN_STEPS);
  for (let j = 0; j < AGAIN_HEIGHTS; j++) {
    const height = Math.max((j / (AGAIN_HEIGHTS - 1)) ** 2 * THICKNESS, 1e-3);
    const radius = air.radius + Math.min(height, THICKNESS - 1e-3);
    for (let i = 0; i < AGAIN_SUNS; i++) {
      const sunUp = signedSquare((i / (AGAIN_SUNS - 1)) * 2 - 1);
      const sunAcross = Math.sqrt(Math.max(0, 1 - sunUp * sunUp));
      first.fill(0);
      share.fill(0);
      for (let p = 0; p < AGAIN_POLAR; p++) {
        const up = ((p + 0.5) / AGAIN_POLAR) * 2 - 1;
        const across = Math.sqrt(1 - up * up);
        const ground = toGround(air, radius, up);
        const length = Math.min(ground, toSphere(air.top, radius, up));
        for (let a = 0; a < AGAIN_AROUND; a++) {
          /* Half the way round, the other half being its mirror. */
          const facing =
            Math.cos(((a + 0.5) / AGAIN_AROUND) * Math.PI) * across * sunAcross + up * sunUp;
          left.fill(1);
          for (let k = 0; k < AGAIN_STEPS; k++) {
            const t = length * (cut[k * 2] as number);
            const step = length * (cut[k * 2 + 1] as number);
            const there = Math.sqrt(radius * radius + t * t + 2 * radius * t * up);
            const h = there - air.radius;
            const clean = airDensity(h);
            const dusty = hazeDensity(h);
            extinction(air, h, clean, dusty, taken);
            sunThrough(light, there, (radius * sunUp + t * facing) / there, sun);
            for (let c = 0; c < 3; c++) {
              const scatter = (air.scatter[c] as number) * clean + air.hazeScatter * dusty;
              const passed = Math.exp(-(taken[c] as number) * step);
              const held = ((left[c] as number) * (1 - passed)) / (taken[c] as number);
              first[c] = (first[c] as number) + (sun[c] as number) * scatter * held;
              share[c] = (share[c] as number) + scatter * held;
              left[c] = (left[c] as number) * passed;
            }
          }
          if (ground === Infinity) continue;
          const groundUp = (radius * sunUp + length * facing) / air.radius;
          sunThrough(light, air.radius, groundUp, sun);
          for (let c = 0; c < 3; c++) {
            /* A lambertian ground: what the sun lays on it, in the same terms, and the sky's share of it. */
            const back = (left[c] as number) * (air.ground[c] as number);
            first[c] = (first[c] as number) + back * Math.max(groundUp, 0) * (sun[c] as number) * 4;
            share[c] = (share[c] as number) + back;
          }
        }
      }
      const at = (j * AGAIN_SUNS + i) * 3;
      const rays = AGAIN_POLAR * AGAIN_AROUND;
      for (let c = 0; c < 3; c++) {
        /* Every order after the second is the one before it, times the share that scatters again. */
        const second = (first[c] as number) / rays / (4 * Math.PI);
        again[at + c] = second / (1 - Math.min((share[c] as number) / rays, 0.98));
      }
    }
  }
}
