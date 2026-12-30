/**
 * Light that was baked somewhere else, given beside the model: a page in `.exr` or `.hdr`, and where it comes from in a picture of its own if there is one.
 *
 * What a page holds here is what a white surface gives back where it lies, in the units of every other light: under a directional light of colour `c` that is `c`. A baker that says how much light arrives says pi times as much, and one
 * that works in watts something else again, so there is a factor and no guess.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { packRgb9e5 } from '@driftengine/core';
import { decodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';
import { LIGHT_HOLDS, placesOn } from '@driftengine/drft';
import type {
  DrftLightBind,
  DrftLightPage,
  DrftSource,
  LightKind,
  MeshData,
} from '@driftengine/drft';
import { readLight } from '../pictures.ts';
import { Refusal } from '../task.ts';

export interface GivenLight {
  readonly page: string;
  /** `rgb` a direction and `a` the even share, each `v * 0.5 + 0.5`, as a page keeps them. */
  readonly direction?: string;
  /** What every value is multiplied by. */
  readonly exposure?: number;
  /** What light is in it, which the game then leaves out of its own. */
  readonly holds?: readonly string[];
}

const KINDS = Object.keys(LIGHT_HOLDS) as LightKind[];

export async function withGivenLight(
  source: DrftSource,
  given: GivenLight,
  root: string,
): Promise<{ readonly source: DrftSource; readonly worn: number }> {
  const { exposure = 1, holds = ['bounce', 'sky', 'lamps', 'glow'] } = given;
  const wrong = holds.find((one) => !KINDS.includes(one as LightKind));
  if (wrong !== undefined)
    throw new Refusal(`Light holds no "${wrong}"`, { fix: `It may hold ${KINDS.join(', ')}` });
  const { width, height, light } = await readLight(path.resolve(root, given.page));
  const irradiance = new Uint32Array(width * height);
  let isLit = false;
  for (let i = 0; i < irradiance.length; i += 1) {
    const [r, g, b] = [0, 1, 2].map((c) =>
      Math.max(0, (light[i * 3 + c] as number) * exposure),
    ) as [number, number, number];
    isLit ||= r + g + b > 0;
    irradiance[i] = packRgb9e5(r, g, b);
  }
  if (!isLit) throw new Refusal(`${given.page} is black from corner to corner`);
  let direction: Uint8Array | undefined;
  if (given.direction !== undefined) {
    const picture = rgbaOf(decodePng(readFileSync(path.resolve(root, given.direction))));
    if (picture.width !== width || picture.height !== height)
      throw new Refusal(
        `${given.direction} is ${picture.width} by ${picture.height}, and the light ${width} by ${height}`,
      );
    direction = new Uint8Array(picture.rgba);
  }
  const lit = source.meshes.flatMap((mesh, i) =>
    'lightmapUvs' in mesh && mesh.lightmapUvs !== undefined ? [{ mesh: mesh as MeshData, i }] : [],
  );
  if (lit.length === 0)
    throw new Refusal('No mesh of it says where it lies on a page of light', {
      fix: 'Name the set of coordinates with --lightmap-uv: 1 for the second one, or its name',
    });
  const first = source.lightPages?.length ?? 0;
  const page: DrftLightPage = {
    width,
    height,
    irradiance,
    ...(direction === undefined ? {} : { direction }),
    holds: holds as LightKind[],
  };
  const binds = lit.map(({ mesh, i }): DrftLightBind => ({
    mesh: i,
    page: first,
    region: [1, 1, 0, 0],
    places: placesOn(mesh),
  }));
  return {
    source: {
      ...source,
      lightPages: [...(source.lightPages ?? []), page],
      lightBinds: [...(source.lightBinds ?? []), ...binds],
    },
    worn: lit.length,
  };
}
