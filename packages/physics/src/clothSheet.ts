/**
 * A sheet of cloth that hangs from its top row, such as the skirt of a coat, out of where it lies and what it is made of.
 *
 * **A solver wants a mass for every point, a give for every tie and a share of speed for every second**, and nobody who has a coat in mind has
 * those. What cloth is can be weighed and measured instead, once, and is the same for a doll's coat and a giant's: `ClothMaterial`.
 *
 * What it gives up is any garment that is no grid: one with sleeves, or a neck in it, is `clothNet`'s.
 */
import { exactExp, exactLog } from './exact.ts';
import { lengthOf } from './lengthOf.ts';
import type { ClothUprightSetup } from './clothUpright.ts';
import type {
  ClothLimits,
  DistanceConstraints,
  SkinnedClothParameters,
  TetherConstraints,
} from './skinnedClothSetup.ts';

/** What a cloth is. */
export interface ClothMaterial {
  /** Kilos a square metre. Everything falls as fast; it shows in what the air does with it, and in how straight it hangs. */
  readonly weight: number;
  /** What it takes to bend it, in newtons a metre, which is how large its folds are. */
  readonly stiffness: number;
  /** Metres, and as far off what it lies on. A little more than it is keeps it from showing through. */
  readonly thickness: number;
  /** How much of a swing is left after a second, between 0 and 1, by itself and on nothing. */
  readonly swing: number;
  /** How hard it slides, against what presses it: about 0.4 for cloth on cloth. */
  readonly friction: number;
}

/** Cloths by name, to begin from. The weights are those of what is sold; how stiff each is was set by eye. */
export const CLOTHS = {
  silk: { weight: 0.06, stiffness: 1, thickness: 0.002, swing: 0.35, friction: 0.25 },
  shirt: { weight: 0.12, stiffness: 3, thickness: 0.002, swing: 0.3, friction: 0.4 },
  drill: { weight: 0.28, stiffness: 9, thickness: 0.003, swing: 0.3, friction: 0.45 },
  wool: { weight: 0.45, stiffness: 7, thickness: 0.005, swing: 0.25, friction: 0.5 },
  denim: { weight: 0.4, stiffness: 18, thickness: 0.003, swing: 0.25, friction: 0.45 },
  raincoat: { weight: 0.42, stiffness: 14, thickness: 0.004, swing: 0.3, friction: 0.3 },
  leather: { weight: 0.9, stiffness: 30, thickness: 0.004, swing: 0.2, friction: 0.45 },
} as const satisfies Record<string, ClothMaterial>;

/** Where a sheet lies on whoever wears it as they were modelled: rows of `across` points from its seam to its hem. */
export interface ClothGrid {
  /** Three floats a point, a row at a time, and each row from left to right for whoever looks at its outside. */
  readonly positions: Float32Array;
  readonly across: number;
  readonly down: number;
  /** Whether the last point of a row is beside its first, as round a skirt. */
  readonly isClosed?: boolean;
}

/** All of a `SkinnedClothSetup` but what ties it to a body, and its triangles for what is drawn on it. */
export interface ClothSheet {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly triangles: Uint32Array;
  readonly inverseMass: Float32Array;
  readonly distance: DistanceConstraints;
  readonly tethers: TetherConstraints;
  readonly limits: ClothLimits & {
    readonly maxDistance: Float32Array;
    readonly thickness: Float32Array;
  };
  readonly parameters: SkinnedClothParameters;
  /** What of it does not turn inside out, which a sheet that hangs may. */
  readonly upright?: ClothUprightSetup;
}

/** What the air takes from cloth that goes through it, in kilos a square metre a second. */
export const AIR = 0.22;
/** How much more it gives aslant than it does to be bent. */
export const ASLANT = 0.12;
/** A hand's breadth in a metre is held by its seam. What hangs below may go as far as it is long and a third more: out level, and no higher. */
const HELD = 0.08;
const FLIES = 1.35;
export const PLAY = 0.012;
/** What a point is off what it lies on, beside the cloth. */
export const OFF = 0.008;

/** The fifth root of the fourth power, of what is over nothing. */
const reaches = (share: number): number => (share > 0 ? exactExp(0.8 * exactLog(share)) : 0);

/**
 * A sheet of cloth out of where it lies and what it is made of: all that a solver wants but the body it is on, and its triangles. It hangs from
 * its first row, which is held.
 */
export function clothSheet(grid: ClothGrid, material: ClothMaterial): ClothSheet {
  const { positions, across, down, isClosed = false } = grid;
  const count = across * down;
  if (across < 2 || down < 2)
    throw new Error('cloth sheet: it wants two points across and two down');
  if (positions.length !== count * 3)
    throw new Error(
      `cloth sheet: it is ${across} by ${down} points and has ${positions.length / 3}`,
    );
  checkMaterial(material, 'cloth sheet');

  const far = (a: number, b: number): number =>
    lengthOf(
      (positions[a * 3] as number) - (positions[b * 3] as number),
      (positions[a * 3 + 1] as number) - (positions[b * 3 + 1] as number),
      (positions[a * 3 + 2] as number) - (positions[b * 3 + 2] as number),
    );
  /** The point so many to the right of one and so many below it, or -1 where the sheet ends. */
  const beside = (i: number, j: number): number => {
    if (j >= down || (!isClosed && i >= across)) return -1;
    return j * across + (i % across);
  };

  const triangles: number[] = [];
  const pairs: number[] = [];
  const rest: number[] = [];
  const compliance: number[] = [];
  const tie = (a: number, b: number, give: number): void => {
    if (a < 0 || b < 0 || a === b) return;
    pairs.push(a, b);
    rest.push(far(a, b));
    compliance.push(give);
  };
  const bends = 1 / material.stiffness;
  for (let j = 0; j < down; j += 1)
    for (let i = 0; i < across; i += 1) {
      const [at, right, below, over] = [
        beside(i, j),
        beside(i + 1, j),
        beside(i, j + 1),
        beside(i + 1, j + 1),
      ] as [number, number, number, number];
      if (over >= 0) triangles.push(at, below, right, right, below, over);
      tie(at, right, 0);
      tie(at, below, 0);
      tie(at, over, ASLANT * bends);
      if (over >= 0) tie(right, below, ASLANT * bends);
      tie(at, beside(i + 2, j), bends);
      tie(at, beside(i, j + 2), bends);
    }

  const { normals, share } = faced(positions, triangles);
  const inverseMass = Float32Array.from(share, (area, v) =>
    v < across ? 0 : 1 / (material.weight * Math.max(area, 1e-6)),
  );
  const maxDistance = new Float32Array(count);
  const lengths = new Float32Array(count - across);
  for (let i = 0; i < across; i += 1) {
    let long = 0;
    for (let j = 1; j < down; j += 1) {
      long += far((j - 1) * across + i, j * across + i);
      lengths[(j - 1) * across + i] = long * 1.02;
    }
    for (let j = 1; j < down; j += 1)
      maxDistance[j * across + i] = PLAY + FLIES * long * reaches(j / (down - 1) - HELD);
  }
  return {
    positions,
    normals,
    triangles: Uint32Array.from(triangles),
    inverseMass,
    distance: {
      pairs: Uint32Array.from(pairs),
      rest: Float32Array.from(rest),
      compliance: Float32Array.from(compliance),
    },
    tethers: {
      particles: Uint32Array.from(lengths, (_, k) => k + across),
      anchors: Uint32Array.from(lengths, (_, k) => k % across),
      lengths,
    },
    limits: { maxDistance, thickness: new Float32Array(count).fill(OFF + material.thickness) },
    parameters: runsAt(material),
  };
}

/** What a solver runs at for a cloth. */
export const runsAt = (material: ClothMaterial): SkinnedClothParameters => ({
  step: 1 / 60,
  /* More steps of fewer passes: with two of eight a tight skirt was not up a leg in time, and the leg went through it. */
  substeps: 4,
  iterations: 4,
  maxSteps: 3,
  damping: exactLog(material.swing),
  drag: -AIR / material.weight,
  friction: material.friction,
  teleportDistance: 0.5,
  settleSteps: 40,
  blendSteps: 4,
});

/** Refuse a cloth that is made of nothing. */
export function checkMaterial(material: ClothMaterial, whose: string): void {
  for (const [name, value] of Object.entries(material) as [string, number][])
    if (!(value > 0) && name !== 'friction' && name !== 'thickness')
      throw new Error(`${whose}: its ${name} is ${value}`);
}

/** Which way each point faces, and its third of every triangle round it, in square metres. */
export function faced(
  positions: Float32Array,
  triangles: ArrayLike<number>,
): { normals: Float32Array; share: Float32Array } {
  const normals = new Float32Array(positions.length);
  const share = new Float32Array(positions.length / 3);
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t], triangles[t + 1], triangles[t + 2]] as [
      number,
      number,
      number,
    ];
    const side = (p: number, k: number): number =>
      (positions[p * 3 + k] as number) - (positions[a * 3 + k] as number);
    const x = side(b, 1) * side(c, 2) - side(b, 2) * side(c, 1);
    const y = side(b, 2) * side(c, 0) - side(b, 0) * side(c, 2);
    const z = side(b, 0) * side(c, 1) - side(b, 1) * side(c, 0);
    const third = lengthOf(x, y, z) / 6;
    for (const p of [a, b, c]) {
      share[p] = (share[p] as number) + third;
      normals[p * 3] = (normals[p * 3] as number) + x;
      normals[p * 3 + 1] = (normals[p * 3 + 1] as number) + y;
      normals[p * 3 + 2] = (normals[p * 3 + 2] as number) + z;
    }
  }
  for (let v = 0; v < share.length; v += 1) {
    const long =
      lengthOf(
        normals[v * 3] as number,
        normals[v * 3 + 1] as number,
        normals[v * 3 + 2] as number,
      ) || 1;
    for (let k = 0; k < 3; k += 1) normals[v * 3 + k] = (normals[v * 3 + k] as number) / long;
  }
  return { normals, share };
}

/** Which of a sheet each point of a mesh goes with: a `ClothBindingData`, for `createClothBinding`. */
export interface SheetBinding {
  readonly triangles: Uint32Array;
  readonly coordinates: Float32Array;
  readonly offsets: Float32Array;
  readonly weights: Float32Array;
  readonly rest: Float32Array;
}

/**
 * Bind what is drawn to a sheet that lies in it: each point to the triangle it lies over, where on it and how far off. `weights` says how much
 * of each point goes with the cloth, and a point with none is not looked for. Off to the side of a triangle counts for more than above it.
 */
export function bindToSheet(
  positions: Float32Array,
  sheet: Pick<ClothSheet, 'positions' | 'triangles'>,
  weights: Float32Array,
): SheetBinding {
  const count = positions.length / 3;
  const { triangles: faces, positions: rest } = sheet;
  const triangles = new Uint32Array(count * 3);
  const coordinates = new Float32Array(count * 2);
  const offsets = new Float32Array(count);
  const e = [0, 0, 0];
  const g = [0, 0, 0];
  const o = [0, 0, 0];
  for (let v = 0; v < count; v += 1) {
    if (!((weights[v] as number) > 0)) continue;
    let least = Infinity;
    for (let t = 0; t < faces.length; t += 3) {
      const a = (faces[t] as number) * 3;
      for (let k = 0; k < 3; k += 1) {
        const from = rest[a + k] as number;
        e[k] = (rest[(faces[t + 1] as number) * 3 + k] as number) - from;
        g[k] = (rest[(faces[t + 2] as number) * 3 + k] as number) - from;
        o[k] = (positions[v * 3 + k] as number) - from;
      }
      const [ex, ey, ez] = e as [number, number, number];
      const [gx, gy, gz] = g as [number, number, number];
      const [ox, oy, oz] = o as [number, number, number];
      const [nx, ny, nz] = [ey * gz - ez * gy, ez * gx - ex * gz, ex * gy - ey * gx] as const;
      const long = lengthOf(nx, ny, nz);
      if (long === 0) continue;
      const off = (ox * nx + oy * ny + oz * nz) / long;
      const ee = ex * ex + ey * ey + ez * ez;
      const eg = ex * gx + ey * gy + ez * gz;
      const gg = gx * gx + gy * gy + gz * gz;
      const oe = ox * ex + oy * ey + oz * ez;
      const og = ox * gx + oy * gy + oz * gz;
      const flat = ee * gg - eg * eg;
      const second = (gg * oe - eg * og) / flat;
      const third = (ee * og - eg * oe) / flat;
      const aside = Math.max(0, -second, -third, second + third - 1) * Math.sqrt(Math.max(ee, gg));
      const cost = aside * 3 + Math.abs(off);
      if (cost >= least) continue;
      least = cost;
      for (let k = 0; k < 3; k += 1) triangles[v * 3 + k] = faces[t + k] as number;
      coordinates[v * 2] = second;
      coordinates[v * 2 + 1] = third;
      offsets[v] = off;
    }
  }
  return { triangles, coordinates, offsets, weights, rest };
}
