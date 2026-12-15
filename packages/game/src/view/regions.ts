/**
 * A large world's regions, at the detail their distance earns: each drawn at the coarsest of its levels whose error stays
 * under a pixel and a half, the change crossfaded, and a finer level paged in as it is chosen, with a coarser one standing
 * in until it has arrived.
 *
 * What a model baked as a world brings: its regions are never among its parts, because a region's levels are alternatives
 * and only one is drawn. Chosen once a frame from the camera and drawn from that choice in every pass, so a reflection
 * does not move the crossfade on. The world is placed by its thing, which neither turns nor grows while it is a world:
 * its bounds are carried by the thing's matrix once, as they arrive.
 */
import {
  HlodSet,
  createHlodDraws,
  frustumFromViewProjection,
  projectionScaleOf,
} from '@driftengine/core';
import type { Camera, HlodDraws, RendererApi } from '@driftengine/core';
import type { DrftLoader, DrftPart } from '@driftengine/assets';

/** One world a thing shows: the choice of its regions, and what was chosen this frame. */
export interface World {
  readonly set: HlodSet;
  readonly draws: HlodDraws;
  count: number;
}

const corner = new Float32Array(6);
const frustum = new Float32Array(24);

/** The choice of a loader's regions, made the first time it has any and kept up as more arrive. */
export function worldOf(
  loader: DrftLoader,
  at: ArrayLike<number>,
  known: World | null,
): World | null {
  const { regions } = loader;
  if (regions.size === 0) return null;
  const world = known ?? {
    set: new HlodSet({ capacity: Math.max(16, regions.size * 2), fadeSec: 0.4 }),
    draws: createHlodDraws(Math.max(16, regions.size * 2)),
    count: 0,
  };
  for (const [id, region] of regions) {
    /* Once it is whole: registered before its coarse levels arrived, it would never be drawn at them. */
    if (world.set.has(id) || region.pending > 0 || region.levels.length === 0) continue;
    placedBox(at, region.bounds, corner);
    const scale = Math.hypot(at[0] as number, at[1] as number, at[2] as number);
    world.set.add(
      id,
      corner,
      region.levels.map((level) => level.error * scale),
    );
  }
  return world;
}

/** Choose each region's level for this frame, and page in what is chosen. */
export function chooseRegions(
  world: World,
  loader: DrftLoader,
  eye: Camera,
  heightPx: number,
  dt: number,
): void {
  const scale = projectionScaleOf(eye.fovYDeg, heightPx) * 1.5;
  frustumFromViewProjection(eye.viewProjection, frustum);
  world.count = world.set.select(eye.position, scale, frustum, null, dt, world.draws);
  for (let i = 0; i < world.count; i += 1)
    loader.pageRegion(world.draws.region[i] as number, world.draws.level[i] as number, true);
}

/**
 * Each chosen region at its level, or the nearest coarser one that has arrived where it has not: `drawPart` sets the
 * material and draws, as the model view draws any part.
 */
export function drawRegions(
  world: World,
  loader: DrftLoader,
  renderer: RendererApi,
  drawPart: (part: DrftPart) => void,
): void {
  for (let i = 0; i < world.count; i += 1) {
    const region = loader.regions.get(world.draws.region[i] as number);
    if (region === undefined) continue;
    let level = world.draws.level[i] as number;
    while (level < region.levels.length - 1 && region.levels[level]?.resident !== true) level += 1;
    const chosen = region.levels[level];
    if (chosen === undefined) continue;
    const dither = world.draws.dither[i] as number;
    if (dither !== 0) renderer.setDitherFade(dither);
    for (const part of chosen.parts) drawPart(part);
    if (dither !== 0) renderer.setDitherFade(0);
  }
}

/** A box of the file carried into the world by a matrix: the box round its eight corners. */
function placedBox(at: ArrayLike<number>, box: ArrayLike<number>, out: Float32Array): void {
  out.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let c = 0; c < 8; c += 1) {
    const x = box[c & 1 ? 3 : 0] as number;
    const y = box[c & 2 ? 4 : 1] as number;
    const z = box[c & 4 ? 5 : 2] as number;
    for (let k = 0; k < 3; k += 1) {
      const v =
        (at[k] as number) * x +
        (at[4 + k] as number) * y +
        (at[8 + k] as number) * z +
        (at[12 + k] as number);
      out[k] = Math.min(out[k] as number, v);
      out[3 + k] = Math.max(out[3 + k] as number, v);
    }
  }
}
