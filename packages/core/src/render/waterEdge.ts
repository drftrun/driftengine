/**
 * Where water meets what stands in it: the film it runs up a thing, the foam it leaves there, the band it has wetted and
 * the soft line of a shallow edge. Decided here for both backends; drawn by `shaders/water.ts` and `shaders/waterWet.ts`.
 *
 * **How far off the thing is comes from the picture's depth and from the thing's own face.** A pixel of water knows the
 * place drawn behind it, and the plane of that place's face; where that plane comes up through the water is the waterline,
 * and how far the pixel is from it along the water is `face · (surface - seen) / |face along the water|`. That is exact for
 * anything flat, a wall, a hull's plank or a beach, from any height of the eye. What was tried beside it: the water's depth
 * along the view and its depth straight down, the two a soft edge is usually made by. Either lays foam over two metres of
 * shallows on a shore seen from above, where the water is a hand deep and its edge is nowhere near; and from the height of
 * somebody in a boat a pixel a metre out from a wall has ten centimetres of wall under it, so the second puts that pixel at
 * the edge as well. A field of what stands in the water, kept by the game, would know the far side of a post too, and cannot
 * know a thing to the centimetre it is drawn to, which is where the line is looked at.
 *
 * **What it gives up**: what the eye cannot see through the water it does not know, so the sides of a post have the foam that
 * `full` finds by looking round each pixel and none under `cheap`; a curved face is taken to be flat, which is wrong by the
 * square of the distance over its radius; and it reads a copy of the depth, so a renderer without `screenEffects` has none.
 * What would change it is a depth of what stands in the water drawn from above, which a desk could afford.
 */
import { mat4 } from 'gl-matrix';
import type { ReadonlyMat4 } from 'gl-matrix';

import type { WaterEdges } from './renderQuality.ts';
import type { ResolvedWater } from './waterDraw.ts';
import type { WaterBody } from './waterRenderer.ts';
import { GERSTNER_WAVES, createWavePoint, wavePointAt } from './waveField.ts';

/** What water does where it meets things. Absent from a body, it meets them in a straight line and leaves them dry. */
export interface WaterEdge {
  /**
   * How much foam there is at its edge, against what its waves make: 0 none, 1 as they make it, 2 a sea that froths. A still
   * pond makes nearly none whatever this says, as the waves are what foam is made by. Absent is 1.
   */
  readonly foam?: number;
  /** How dark and how shiny what it has wetted is, 0 to 1. Absent is 1. */
  readonly wet?: number;
}

/** Everything the two edge shaders need that the water does not already have, filled in place. */
export interface ResolvedWaterEdge {
  /** Whether any of it is drawn: 0 not at all, 1 cheaply, 2 in full. Then foam, then wet, as `uEdge` takes them. */
  readonly edge: Float32Array;
  /** How far over and under its level the water wets anything, metres. */
  reach: number;
  /** A screen position and a stored depth to the world, and back. */
  readonly depthToWorld: Float32Array;
  readonly worldToDepth: Float32Array;
}

export function createResolvedWaterEdge(): ResolvedWaterEdge {
  return {
    edge: new Float32Array(3),
    reach: 0,
    depthToWorld: new Float32Array(16),
    worldToDepth: new Float32Array(16),
  };
}

/** How high all the waves of a sea stand together at a gain of one, metres: a crest is no higher and a trough no lower. */
export const WAVES_TOGETHER = GERSTNER_WAVES.reduce(
  (sum, wave) => sum + (wave[2] * wave[3]) / (2 * Math.PI),
  0,
);

/** What a wall is wet by over the waves themselves in a flat calm, metres. */
const CALM_REACH = 0.4;

const TIERS: Readonly<Record<WaterEdges, number>> = { off: 0, cheap: 1, full: 2 };

const surface = createWavePoint();
const remap = new Float32Array(16);

/**
 * Whether this body has an edge to draw in this frame, and with what, into `out`. False draws the water as it was before it
 * had one: where the body asks for none, the quality is off, the eye is under the water, or none of it is in the picture,
 * which is asked first because what it spares is a copy of the frame's depth.
 *
 * `viewProjection` is the camera's own and not a corrected one. `reversed` is whether this context's depth runs backwards,
 * and `yDown` whether its pictures count their rows from the top, as WebGPU's do.
 */
export function resolveWaterEdge(
  body: WaterBody,
  quality: WaterEdges,
  water: ResolvedWater,
  eye: ArrayLike<number>,
  viewProjection: ReadonlyMat4,
  seconds: number,
  windX: number,
  windZ: number,
  reversed: boolean,
  yDown: boolean,
  out: ResolvedWaterEdge,
): boolean {
  const tier = TIERS[quality];
  const foam = body.edge?.foam ?? 1;
  const wet = Math.min(1, body.edge?.wet ?? 1);
  out.edge[0] = 0;
  if (body.edge === undefined || tier === 0 || (foam <= 0 && wet <= 0)) return false;
  if ((body.visibility ?? 1) <= 0) return false;

  const ex = eye[0] as number;
  const ey = eye[1] as number;
  const ez = eye[2] as number;
  const gain = water.waveGain;
  out.reach = CALM_REACH + 2.6 * WAVES_TOGETHER * gain;
  const top = body.level + out.reach;
  if (ey < top) {
    /* Between the crests, where a low eye in a boat is: over the water where the waves have it here, or under it. */
    wavePointAt(ex, ez, seconds, windX, windZ, gain, surface);
    if (ey < body.level + surface.height) return false;
  }

  /* Column major: a stored depth back to the clip space the camera's own matrix was made in, which runs -1 to 1. */
  remap.fill(0);
  remap[0] = 1;
  remap[5] = yDown ? -1 : 1;
  remap[10] = reversed ? -2 : 2;
  remap[14] = reversed ? 1 : -1;
  remap[15] = 1;
  if (mat4.invert(out.depthToWorld, viewProjection) === null) return false;
  mat4.multiply(out.depthToWorld, out.depthToWorld, remap);
  if (mat4.invert(out.worldToDepth, out.depthToWorld) === null) return false;

  if (ey > top && onlyOver(out.depthToWorld, reversed ? 0 : 1, top)) return false;
  if (water.bounded && !boxSeen(viewProjection, water, body.level, out.reach)) return false;

  out.edge[0] = tier;
  out.edge[1] = Math.max(0, foam);
  out.edge[2] = Math.max(0, wet);
  return true;
}

/** Whether all four corners of the picture look at somewhere higher than `top`, however far. */
function onlyOver(depthToWorld: Float32Array, far: number, top: number): boolean {
  const m = depthToWorld;
  for (let corner = 0; corner < 4; corner += 1) {
    const x = (corner & 1) === 0 ? -1 : 1;
    const y = (corner & 2) === 0 ? -1 : 1;
    const high =
      (m[1] as number) * x + (m[5] as number) * y + (m[9] as number) * far + (m[13] as number);
    const w =
      (m[3] as number) * x + (m[7] as number) * y + (m[11] as number) * far + (m[15] as number);
    if (high / w <= top) return false;
  }
  return true;
}

/** Whether any of a bounded body, as deep and as high as it wets, is in the picture: no side of it has the whole box out. */
function boxSeen(
  viewProjection: ReadonlyMat4,
  water: ResolvedWater,
  level: number,
  reach: number,
): boolean {
  const m = viewProjection as ArrayLike<number>;
  const fx = water.forward[0] as number;
  const fz = water.forward[1] as number;
  const hx = water.half[0] as number;
  const hz = water.half[1] as number;
  let out = 0b111111;
  for (let corner = 0; corner < 8; corner += 1) {
    const across = (corner & 1) === 0 ? -hx : hx;
    const along = (corner & 2) === 0 ? -hz : hz;
    const x = (water.origin[0] as number) + fz * across + fx * along;
    const z = (water.origin[1] as number) - fx * across + fz * along;
    const y = level + ((corner & 4) === 0 ? -reach : reach);
    const cx =
      (m[0] as number) * x + (m[4] as number) * y + (m[8] as number) * z + (m[12] as number);
    const cy =
      (m[1] as number) * x + (m[5] as number) * y + (m[9] as number) * z + (m[13] as number);
    const cz =
      (m[2] as number) * x + (m[6] as number) * y + (m[10] as number) * z + (m[14] as number);
    const cw =
      (m[3] as number) * x + (m[7] as number) * y + (m[11] as number) * z + (m[15] as number);
    out &=
      (cx < -cw ? 1 : 0) |
      (cx > cw ? 2 : 0) |
      (cy < -cw ? 4 : 0) |
      (cy > cw ? 8 : 0) |
      (cz < -cw ? 16 : 0) |
      (cz > cw ? 32 : 0);
  }
  return out === 0;
}
