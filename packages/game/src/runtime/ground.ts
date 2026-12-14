/**
 * Hills from a number: the same field for what is drawn, what is walked on and what grows on it.
 *
 * Four layers of smooth noise over whole-number corners. It uses no `sin`, so every machine makes the same hills
 * from the same number, to the last bit.
 */
import { hashToUnit } from '@driftengine/core';
import { levelUnder } from '../road/level.ts';
import type { RoadLine } from '../road/line.ts';
import type { Thing } from './thing.ts';

export interface Ground {
  readonly width: number;
  readonly depth: number;
  readonly spacingM: number;
  readonly heights: Float32Array;
  readonly origin: Float32Array;
}

const corner = (ix: number, iz: number, seed: number): number =>
  hashToUnit(
    Math.imul(ix + 4096, 374761393) ^
      Math.imul(iz + 4096, 668265263) ^
      Math.imul(seed + 1, 1274126177),
  );

const smooth = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

function noise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const u = smooth(x - ix);
  const v = smooth(z - iz);
  const a = corner(ix, iz, seed);
  const b = corner(ix + 1, iz, seed);
  const c = corner(ix, iz + 1, seed);
  const d = corner(ix + 1, iz + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const MOST_SAMPLES = 257;

/** The last few fields made, by the numbers they came from: an editor makes the same scene again at every change. */
const known = new Map<string, Float32Array>();

/** The field of a thing with `terrain`, centred on where it stands. */
export function makeGround(thing: Thing, roads: readonly RoadLine[] = []): Ground {
  const size = Math.max(10, thing.number('terrain', 'size'));
  const height = thing.number('terrain', 'height');
  const hills = Math.max(1, thing.number('terrain', 'hills'));
  const flat = thing.number('terrain', 'flat');
  const seed = thing.number('terrain', 'seed');
  const samples = Math.min(MOST_SAMPLES, Math.max(17, Math.round(size / 0.75) + 1));
  const spacingM = size / (samples - 1);
  const way = roads.map((one) => `${one.width}:${one.at.join()}:${one.lean.join()}`).join(';');
  const key = [
    size,
    height,
    hills,
    flat,
    seed,
    way,
    way === '' ? '' : `${thing.x},${thing.y},${thing.z}`,
  ].join('|');
  const origin = new Float32Array([thing.x - size / 2, thing.y, thing.z - size / 2]);
  let heights = known.get(key);
  if (heights === undefined) {
    heights = heightsOf(samples, spacingM, size, height, hills, flat, seed);
    if (roads.length > 0)
      levelUnder({ width: samples, depth: samples, spacingM, heights, origin }, roads);
    known.set(key, heights);
    if (known.size > 6) known.delete(known.keys().next().value as string);
  }
  return {
    width: samples,
    depth: samples,
    spacingM,
    heights,
    origin,
  };
}

function heightsOf(
  samples: number,
  spacingM: number,
  size: number,
  height: number,
  hills: number,
  flat: number,
  seed: number,
): Float32Array {
  const heights = new Float32Array(samples * samples);
  for (let iz = 0; iz < samples; iz += 1) {
    for (let ix = 0; ix < samples; ix += 1) {
      const x = ix * spacingM - size / 2;
      const z = iz * spacingM - size / 2;
      let sum = 0;
      let weight = 1;
      let total = 0;
      for (let layer = 0; layer < 4; layer += 1) {
        const scale = 2 ** layer / hills;
        sum += noise(x * scale, z * scale, seed + layer * 101) * weight;
        total += weight;
        weight *= 0.45;
      }
      const away = Math.sqrt(x * x + z * z);
      const rises =
        flat <= 0 ? 1 : smooth(Math.min(1, Math.max(0, (away - flat) / Math.max(4, hills * 0.6))));
      heights[iz * samples + ix] = (sum / total - 0.35) * height * rises;
    }
  }
  return heights;
}

/** The height of the ground in the world at a place, or null outside the field. */
export function groundAt(ground: Ground, x: number, z: number): number | null {
  const fx = (x - (ground.origin[0] as number)) / ground.spacingM;
  const fz = (z - (ground.origin[2] as number)) / ground.spacingM;
  if (fx < 0 || fz < 0 || fx > ground.width - 1 || fz > ground.depth - 1) return null;
  const ix = Math.min(ground.width - 2, Math.floor(fx));
  const iz = Math.min(ground.depth - 2, Math.floor(fz));
  const u = fx - ix;
  const v = fz - iz;
  const at = (dx: number, dz: number): number =>
    ground.heights[(iz + dz) * ground.width + ix + dx] as number;
  const mixed =
    (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  return mixed + (ground.origin[1] as number);
}
