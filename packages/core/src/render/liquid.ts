/**
 * What a body of water is when it is no water: oil, tar, mud, milk, lava.
 *
 * **Six numbers and not a kind**, since what the eye tells a liquid by is few things: how much it sends back and bends, which is
 * its index; how thick it runs, which is how high, how fast and how fine its waves are and whether it foams; a film of colours
 * on it; what it leaves of itself on what it has touched; and light of its own, under a crust or not. Its colours and how much
 * it hides are the body's own, as they always were. `LIQUIDS` has the ones people ask for by name, each a body but for its place.
 *
 * What it gives up: it is a surface with waves and not a fluid, so tar does not fold and mud does not heap. The waves of a thick
 * one are the sea's, lower and slower: whoever floats something on it hands `wavePointAt` the time by `liquidPace` and the wave
 * scale by `liquidHeight`, as the surface is drawn.
 */
import type { Vec3 } from '../math/color.ts';
import type { WaterBody } from './waterRenderer.ts';

/** What makes a body of water another liquid. Every field left out is water's: see the head of this file. */
export interface Liquid {
  /**
   * Its index of refraction: 1.333 is water, 1.47 oil, 1.63 tar. What it mirrors looked straight down on goes by it, two hundredths
   * for water and six for tar, and so does the window overhead seen from under it (`UnderwaterAtmosphere.index`). Absent, water's.
   */
  readonly index?: number;
  /**
   * How thick it runs, 0 to 1: 0 is water, 0.3 oil, 0.9 tar. Its waves are lower and slower, the fine ones go, and it does not
   * foam. Absent is 0.
   */
  readonly thickness?: number;
  /** How much of a film of colours lies on it, 0 to 1, as on petrol. Absent is 0. */
  readonly film?: number;
  /** The colour of its foam and its splashes in white light. Absent, water's white. */
  readonly foam?: Vec3;
  /**
   * How much of itself it leaves on what it has touched, 0 to 1: water only darkens a wall, and tar covers it. It goes as the wet
   * does, by `WaterEdge.dries`, which is worth raising with it. Absent is 0.
   */
  readonly stain?: number;
  /** The colour it leaves, where that is not its own: a paint that dries darker than it lies, a dye, rust. Absent, its own two mixed. */
  readonly stainColor?: Vec3;
  /** Light of its own, added whatever falls on it: lava's. Absent, none. */
  readonly glow?: Vec3;
  /** How much of it has set over its glow, 0 to 1, in plates that drift. Absent is 0. */
  readonly crust?: number;
}

/** What the shaders and the waves take of one, filled in place. */
export interface ResolvedLiquid {
  /** How fast its waves and rings go, against water's. */
  pace: number;
  /** How rough its surface is of what a wind makes: the body's own chop with it. */
  chop: number;
  /** `uLiquid`: what it sends back looked straight down on, its index, its film and its crust. */
  readonly look: Float32Array;
  readonly foam: Float32Array;
  readonly glow: Float32Array;
  /** The colour it leaves and how much of it. */
  readonly stain: Float32Array;
}

export function createResolvedLiquid(): ResolvedLiquid {
  return {
    pace: 1,
    chop: 1,
    look: new Float32Array(4),
    foam: new Float32Array(3),
    glow: new Float32Array(3),
    stain: new Float32Array(4),
  };
}

const WATER_INDEX = 1.333;
/** What water has always sent back here, a rounding under what its index says. */
const WATER_SENDS = 0.02;
const FOAM: Vec3 = [0.92, 0.96, 1];
const NONE: Vec3 = [0, 0, 0];

const unit = (value: number | undefined): number =>
  value !== undefined && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/** How fast the waves of a liquid go against water's, 0.05 to 1: what the time its surface is asked at is multiplied by. */
export function liquidPace(liquid: Liquid | undefined): number {
  return 1 - 0.95 * unit(liquid?.thickness);
}

/** How high they are against water's: what `seaStateForWind`'s steepness is multiplied by beside the body's `waveScale`. */
export function liquidHeight(liquid: Liquid | undefined): number {
  return 1 - 0.85 * unit(liquid?.thickness);
}

/** How much a liquid foams against water: a thick one hardly. */
export function liquidFoams(liquid: Liquid | undefined): number {
  const thin = 1 - unit(liquid?.thickness);
  return thin * thin;
}

export function resolveLiquid(body: WaterBody, out: ResolvedLiquid): ResolvedLiquid {
  const { liquid } = body;
  const thin = 1 - unit(liquid?.thickness);
  out.pace = liquidPace(liquid);
  out.chop = (body.chop ?? 1) * thin * Math.sqrt(thin);
  const index = liquid?.index;
  const known =
    index !== undefined && Number.isFinite(index) ? Math.min(3, Math.max(1.01, index)) : 0;
  const share = (known - 1) / (known + 1);
  out.look[0] = known > 0 ? share * share : WATER_SENDS;
  out.look[1] = known > 0 ? known : WATER_INDEX;
  out.look[2] = unit(liquid?.film);
  out.look[3] = unit(liquid?.crust);
  out.foam.set(liquid?.foam ?? FOAM);
  out.glow.set(liquid?.glow ?? NONE);
  /* What it leaves is thin, so it is the shallow colour that shows, and half the deep. */
  const stains = unit(liquid?.stain);
  for (let c = 0; c < 3; c++) {
    const mixed = 0.5 * ((body.deepColor[c] as number) + (body.shallowColor[c] as number));
    out.stain[c] = stains > 0 ? Math.max(0, liquid?.stainColor?.[c] ?? mixed) : 0;
  }
  out.stain[3] = stains;
  return out;
}

/** A liquid by name: everything a body of it is but for where it lies. */
export type LiquidBody = Omit<WaterBody, 'level'>;

/**
 * The liquids people ask for by name, each to be spread into a body: `{ level: 0.4, ...LIQUIDS.oil }`. Colours are what they are
 * in white light; every field can be written over.
 */
export const LIQUIDS = {
  water: {
    deepColor: [0.005, 0.044, 0.058],
    shallowColor: [0.05, 0.27, 0.25],
    density: 0.75,
    edge: {},
  },
  /** Crude: black-brown, slick, and hardly seen into. */
  oil: {
    deepColor: [0.004, 0.003, 0.002],
    shallowColor: [0.03, 0.018, 0.007],
    density: 0.985,
    liquid: { index: 1.48, thickness: 0.4, film: 0.25, foam: [0.32, 0.22, 0.12], stain: 0.85 },
    edge: { dries: 60, foam: 0.4, shallows: 0.04 },
  },
  /** Thin and clear, and every colour on it. */
  petrol: {
    deepColor: [0.02, 0.025, 0.02],
    shallowColor: [0.1, 0.1, 0.06],
    density: 0.5,
    liquid: { index: 1.43, thickness: 0.12, film: 1, foam: [0.7, 0.68, 0.6], stain: 0.15 },
    edge: { dries: 6, foam: 0.5 },
  },
  /** Black, all but still, and on everything it has touched. */
  tar: {
    deepColor: [0.002, 0.002, 0.002],
    shallowColor: [0.009, 0.008, 0.007],
    density: 1,
    liquid: { index: 1.63, thickness: 0.92, foam: [0.05, 0.045, 0.04], stain: 1 },
    edge: { dries: 300, foam: 0, shallows: 0 },
  },
  /** White until it is given a colour: `{ level, ...LIQUIDS.paint, ...paintOf([0.6, 0.02, 0.02]) }`. What it leaves stays. */
  paint: {
    deepColor: [0.72, 0.72, 0.7],
    shallowColor: [0.8, 0.8, 0.78],
    density: 1,
    liquid: { index: 1.5, thickness: 0.45, foam: [0.9, 0.9, 0.88], stain: 1 },
    edge: { dries: 3600, foam: 0, shallows: 0 },
  },
  mud: {
    deepColor: [0.05, 0.03, 0.015],
    shallowColor: [0.16, 0.1, 0.055],
    density: 1,
    liquid: { index: 1.36, thickness: 0.72, foam: [0.4, 0.3, 0.2], stain: 0.8 },
    edge: { dries: 90, foam: 0.3, shallows: 0.03 },
  },
  milk: {
    deepColor: [0.75, 0.73, 0.66],
    shallowColor: [0.85, 0.83, 0.77],
    density: 1,
    liquid: { index: 1.35, thickness: 0.15, foam: [0.97, 0.96, 0.92], stain: 0.5 },
    edge: { dries: 20, shallows: 0.02 },
  },
  blood: {
    deepColor: [0.07, 0.002, 0.002],
    shallowColor: [0.24, 0.008, 0.006],
    density: 0.98,
    liquid: { index: 1.35, thickness: 0.3, foam: [0.6, 0.08, 0.06], stain: 0.8 },
    edge: { dries: 90, foam: 0.5, shallows: 0.05 },
  },
  /** Something nobody should fall into. */
  acid: {
    deepColor: [0.03, 0.13, 0.005],
    shallowColor: [0.22, 0.55, 0.03],
    density: 0.8,
    liquid: {
      index: 1.4,
      thickness: 0.2,
      foam: [0.8, 1, 0.5],
      stain: 0.4,
      glow: [0.05, 0.16, 0.008],
    },
    edge: { dries: 15 },
  },
  lava: {
    deepColor: [0.012, 0.009, 0.008],
    shallowColor: [0.03, 0.02, 0.016],
    density: 1,
    liquid: {
      index: 1.6,
      thickness: 0.88,
      foam: [0.2, 0.1, 0.05],
      glow: [7, 1.5, 0.16],
      crust: 0.72,
    },
    edge: { wet: 0, foam: 0, shallows: 0 },
  },
} as const satisfies Readonly<Record<string, LiquidBody>>;

/** A name `LIQUIDS` has. */
export type LiquidName = keyof typeof LIQUIDS;

/** The colours of a paint of one colour, linear, to be spread over `LIQUIDS.paint`: it is that colour where it lies and where it has been. */
export function paintOf(color: Vec3): Pick<WaterBody, 'deepColor' | 'shallowColor' | 'liquid'> {
  return {
    deepColor: [color[0] * 0.9, color[1] * 0.9, color[2] * 0.9],
    shallowColor: color,
    liquid: {
      ...LIQUIDS.paint.liquid,
      foam: [0.4 + 0.6 * color[0], 0.4 + 0.6 * color[1], 0.4 + 0.6 * color[2]],
      stainColor: color,
    },
  };
}
