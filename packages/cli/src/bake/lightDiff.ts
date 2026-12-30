/** What of the baked light in two files is not the same: pages texel for texel, what wears them, and the places in the air. */
import { unpackRgb9e5 } from '@driftengine/core';
import { LIGHT_SAMPLE } from '@driftengine/drft';
import type { DrftAsset } from '@driftengine/drft';

export interface LightDiffers {
  /** In words, one for each kind of thing that differs; empty where all of it is the same. */
  readonly says: readonly string[];
  /** Of the pages that are as large in both: how far apart their values are, in the middle and at most. */
  readonly pages: readonly {
    readonly page: number;
    readonly mean: number;
    readonly most: number;
  }[];
  /** The farthest of all of them. */
  readonly most: number;
}

export function lightDiffers(a: DrftAsset, b: DrftAsset): LightDiffers {
  const says: string[] = [];
  const pages: { page: number; mean: number; most: number }[] = [];
  if (a.lightPages.length !== b.lightPages.length)
    says.push(`${a.lightPages.length} pages against ${b.lightPages.length}`);
  const [one, other] = [
    [0, 0, 0],
    [0, 0, 0],
  ] as [number[], number[]];
  for (const [i, was] of a.lightPages.entries()) {
    const is = b.lightPages[i];
    if (is === undefined) break;
    if (is.width !== was.width || is.height !== was.height) {
      says.push(`page ${i} is ${was.width} by ${was.height} against ${is.width} by ${is.height}`);
      continue;
    }
    let [sum, most] = [0, 0];
    for (let t = 0; t < was.irradiance.length; t += 1) {
      if (was.irradiance[t] === is.irradiance[t]) continue;
      unpackRgb9e5(was.irradiance[t] as number, one);
      unpackRgb9e5(is.irradiance[t] as number, other);
      for (let c = 0; c < 3; c += 1) {
        const off = Math.abs((one[c] as number) - (other[c] as number));
        sum += off;
        most = Math.max(most, off);
      }
    }
    if (most > 0) pages.push({ page: i, mean: sum / (was.irradiance.length * 3), most });
    else if (!sameBytes(was.direction, is.direction))
      says.push(`page ${i} says another way the light comes from`);
    if (was.holds.join() !== is.holds.join())
      says.push(`page ${i} holds ${was.holds.join(', ')} against ${is.holds.join(', ')}`);
  }
  for (const { page, mean, most } of pages)
    says.push(
      `page ${page} differs by ${mean.toPrecision(2)} in the middle and ${most.toPrecision(2)} at most`,
    );
  const worn = (asset: DrftAsset): string =>
    JSON.stringify(
      asset.lightBinds.map(({ mesh, page, region, copies }) => [
        mesh,
        page,
        region,
        [...(copies ?? [])],
      ]),
    );
  if (worn(a) !== worn(b))
    says.push(
      `${a.lightBinds.length} meshes wear light against ${b.lightBinds.length}, or lie elsewhere on it`,
    );

  const [near, far] = [a.lightSamples, b.lightSamples];
  const count = (one: typeof near): number => (one?.light.length ?? 0) / LIGHT_SAMPLE;
  if (count(near) !== count(far))
    says.push(`${count(near)} places in the air against ${count(far)}`);
  else if (near !== null && far !== null) {
    let apart = 0;
    for (let i = 0; i < near.light.length; i += 1)
      apart = Math.max(apart, Math.abs((near.light[i] as number) - (far.light[i] as number)));
    if (apart > 0 || near.positions.some((x, i) => x !== far.positions[i]))
      says.push(`the light in the air differs by ${apart.toPrecision(2)} at most`);
  }
  return { says, pages, most: Math.max(0, ...pages.map(({ most }) => most)) };
}

const sameBytes = (a: Uint8Array | undefined, b: Uint8Array | undefined): boolean =>
  a === b ||
  (a !== undefined && b !== undefined && a.length === b.length && a.every((x, i) => x === b[i]));

/** What baked light a file has, in a few words. */
export function lightOf({ lightPages, lightBinds, lightSamples }: DrftAsset): string {
  if (lightPages.length === 0 && lightSamples === null) return 'none';
  const sizes = lightPages.map(({ width, height }) => `${width}x${height}`);
  return `${lightPages.length} (${sizes.join(' ')}) for ${lightBinds.length}, ${(lightSamples?.light.length ?? 0) / LIGHT_SAMPLE} in the air`;
}
