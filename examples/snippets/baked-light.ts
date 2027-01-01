/**
 * A level drawn with the light that was baked into its file, and somebody in it lit by the same bake.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about baked light.
 */
import { createLightSampler } from '@driftengine/core';
import type { LightSampler, MeshData, PointLightSource, RendererApi } from '@driftengine/core';
import { DrftLoader } from '@driftengine/assets';
import { cornerLightOf, readDrft } from '@driftengine/drft';

// #region level
/** The pages are in the file, and the loader puts each on the walls it was made for: nothing else is to be done. */
export function openLevel(renderer: RendererApi): DrftLoader {
  const level = new DrftLoader(renderer, {
    halfLight: matchMedia('(pointer: coarse)').matches,
    checkLight: location.hostname === 'localhost',
  });
  void level.load('/level.drft', { fit: 'none' });
  return level;
}

/** A lamp that is in the pages lights whoever walks past it, and no wall that has its light already. */
export const lamp: PointLightSource = {
  x: 2,
  y: 2.4,
  z: 1,
  r: 3,
  g: 2,
  b: 1,
  radius: 8,
  flicker: 0,
  shadowNear: 0.05,
  sourceRadius: 0.05,
  inLightmap: true,
};
// #endregion

// #region switched
/** The lamps of one room, by the name of their group: from 0 for out to 1 as they were baked. */
export function light(level: DrftLoader, room: string, strength: number): void {
  const lamps = level.lightSwitches[room];
  if (lamps !== undefined) lamps.strength = strength;
}
// #endregion

// #region lamps
/** One number for every lamp of the place, and for the light that is baked from them. */
export const lamps = { strength: 1 };

/** The level as it is with its lamps out, and the light of the lamps alone laid over it. */
export async function openWithLamps(renderer: RendererApi): Promise<DrftLoader> {
  const bytes = await (await fetch('/level.lamps.drft')).arrayBuffer();
  const level = new DrftLoader(renderer, {
    secondLight: { pages: readDrft(bytes).lightPages, by: lamps },
  });
  await level.load('/level.drft', { fit: 'none' });
  return level;
}

/** Somebody pulls the switch: they flicker, and are out. Called before each picture, with the seconds since. */
export function goOut(seconds: number): void {
  lamps.strength = seconds < 0.4 && Math.sin(seconds * 40) > 0 ? 0.6 : 0;
}
// #endregion

// #region walker
let air: LightSampler | null = null;
const here = new Float32Array(27);

/** Each frame, before somebody at this place is drawn: the light that reaches them there. */
export function lightAt(renderer: RendererApi, level: DrftLoader, x: number, y: number, z: number) {
  if (air === null && level.lightSamples !== null) air = createLightSampler(level.lightSamples);
  if (air === null) return;
  air.at(x, y + 1, z, here);
  renderer.setAmbientSH(here);
}

/** And after them, for what is lit by the environment again. */
export const lightEverywhere = (renderer: RendererApi) => renderer.setAmbientSH(null);
// #endregion

// #region own
/** A wall `long` metres by `high` with its light laid out by whoever built it: one piece, flat, and in metres. */
export function wall(long: number, high: number): MeshData {
  return {
    positions: new Float32Array([0, 0, 0, long, 0, 0, long, high, 0, 0, high, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(0.7),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    lightmapUvs: new Float32Array([0, 0, long, 0, long, high, 0, high]),
  };
}
// #endregion

// #region corners
/** What falls on each point of a mesh: three numbers, linear, in the order of its points. Null where its light is on a page. */
export async function lightOf(mesh: number): Promise<Float32Array | null> {
  const level = readDrft(await (await fetch('/level.drft')).arrayBuffer());
  return cornerLightOf(level, mesh);
}
// #endregion
