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
 * **But how clear the water is goes by its depth on gentle ground.** The triangles of a bed lean a few degrees each its own
 * way, and in a hand of water the plane of one comes up beside the pixel and its neighbour's nowhere, so by their faces each
 * triangle had water of its own, dark beside clear. Foam still goes by the face, and a wall's film.
 *
 * **What it gives up**: what the eye cannot see through the water it does not know, so the sides of a post have the foam that
 * `full` finds by looking round each pixel and none under `cheap`; a curved face is taken to be flat, which is wrong by the
 * square of the distance over its radius; and it reads a copy of the depth, so a renderer without `screenEffects` has none.
 * What would change it is a depth of what stands in the water drawn from above, which a desk could afford.
 */
import { liquidPace } from './liquid.ts';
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
  /** How dark and how shiny what it has wetted is, 0 to 1. Absent is 1. It shines where the sky is before it, and not where a wall is. */
  readonly wet?: number;
  /**
   * How long what the water has left stays dark and shiny, seconds: a wall between two waves, a shore as they draw back, the
   * sides of a pool that is drained. Half of it is gone in seven tenths of this. Absent is 10; 0 is dry at once. A falling
   * level is followed by the body's own object, so hand the same one over each frame.
   */
  readonly dries?: number;
  /**
   * How deep the water has to be to have all of its colour, metres: shallower than that it is clearer the less of it there is,
   * down to a film. 2 is a lake whose bed shows a long way out and whose middle is as dark as ever, and 0 a water that has
   * its colour to the last centimetre, but beside a wall. Absent is 0.15, a film along a shore.
   */
  readonly shallows?: number;
}

/** Everything the two edge shaders need that the water does not already have, filled in place. */
export interface ResolvedWaterEdge {
  /** Whether any of it is drawn: 0 not at all, 1 cheaply, 2 in full. Then foam, wet and the shallows, as `uEdge` takes them. */
  readonly edge: Float32Array;
  /** How far over and under its level the water wets anything, metres. */
  reach: number;
  /** A screen position and a stored depth to the world, and back. */
  readonly depthToWorld: Float32Array;
  readonly worldToDepth: Float32Array;
  /** How far over its level now the water stood a quarter, a half, the whole and twice as long ago as a thing takes to dry. */
  readonly was: Float32Array;
  /** How long that is, seconds. */
  dries: number;
}

export function createResolvedWaterEdge(): ResolvedWaterEdge {
  return {
    edge: new Float32Array(4),
    reach: 0,
    depthToWorld: new Float32Array(16),
    worldToDepth: new Float32Array(16),
    was: new Float32Array(4),
    dries: 0,
  };
}

/** How high all the waves of a sea stand together at a gain of one, metres: a crest is no higher and a trough no lower. */
export const WAVES_TOGETHER = GERSTNER_WAVES.reduce(
  (sum, wave) => sum + (wave[2] * wave[3]) / (2 * Math.PI),
  0,
);

/** How deep water is that has all its colour, where its maker does not say, metres. */
const SHALLOWS = 0.15;

/** What a wall is wet by over the waves themselves in a flat calm, metres. */
const CALM_REACH = 0.4;

const TIERS: Readonly<Record<WaterEdges, number>> = { off: 0, cheap: 1, full: 2 };

/** How long a thing stays wet where its water does not say, seconds. */
const DRIES = 10;
/** The ages a falling level is told at, against how long a thing takes to dry. */
const AGES: readonly number[] = [0.25, 0.5, 1, 2];
/** How many heights of its past a body keeps, a sixteenth of the oldest age apart. */
const KEPT = 34;

interface Stood {
  readonly at: Float64Array;
  readonly level: Float64Array;
  /** How many have been kept in all; the last is at this less one, round the ring. */
  count: number;
}
const stood = new WeakMap<WaterBody, Stood>();

/**
 * How far over where it is now this body's level stood lately, at the four ages `AGES` names, into `out`: 0 where it was no
 * higher. Each is the highest of that age and every nearer one, so a level that fell and rose again has wet what it covered.
 *
 * Kept by the body's own object from one frame it is drawn in to the next, and begun again where its clock goes back or stops
 * for longer than any of it would last. What it gives up: a body made anew each frame has no past.
 */
export function stoodLately(
  body: WaterBody,
  seconds: number,
  dries: number,
  out: Float32Array,
): void {
  out.fill(0);
  if (dries <= 0) return;
  let past = stood.get(body);
  if (past === undefined) {
    past = { at: new Float64Array(KEPT), level: new Float64Array(KEPT), count: 0 };
    stood.set(body, past);
  }
  const oldest = dries * (AGES[AGES.length - 1] as number);
  const { at, level } = past;
  const last = past.count === 0 ? -Infinity : (at[(past.count - 1) % KEPT] as number);
  if (seconds < last || seconds - last > oldest) past.count = 0;
  /* What stood no higher than the water does now tells nothing: it is covered. So what is kept falls from the oldest to the last,
     and the last is where the water stood until it began to fall. */
  const from = Math.max(0, past.count - KEPT);
  while (past.count > from && (level[(past.count - 1) % KEPT] as number) <= body.level)
    past.count -= 1;
  const kept = past.count === from ? -Infinity : (at[(past.count - 1) % KEPT] as number);
  if (seconds - kept >= oldest / (KEPT - 2) || past.count === from) {
    at[past.count % KEPT] = seconds;
    level[past.count % KEPT] = body.level;
    past.count += 1;
  }
  /* From now back: between two that were kept the level went evenly from one to the other. */
  let nearerAt = seconds;
  let nearer = body.level;
  let highest = body.level;
  let next = 0;
  for (let i = past.count - 1; i >= Math.max(0, past.count - KEPT) && next < AGES.length; i--) {
    const when = at[i % KEPT] as number;
    const high = level[i % KEPT] as number;
    while (next < AGES.length && seconds - (AGES[next] as number) * dries >= when) {
      const asked = seconds - (AGES[next] as number) * dries;
      const t = nearerAt > when ? (asked - when) / (nearerAt - when) : 1;
      out[next] = Math.max(0, Math.max(highest, high + (nearer - high) * t) - body.level);
      next += 1;
    }
    highest = Math.max(highest, high);
    nearerAt = when;
    nearer = high;
  }
  for (; next < AGES.length; next++) out[next] = Math.max(0, highest - body.level);
}

const surface = createWavePoint();
const remap = new Float32Array(16);

/**
 * A pixel's place in a copy of the picture and its stored depth to the world, and the way back, into `out`. False where the
 * camera has no such way.
 */
export function screenOfPicture(
  viewProjection: ReadonlyMat4,
  reversed: boolean,
  yDown: boolean,
  out: Pick<ResolvedWaterEdge, 'depthToWorld' | 'worldToDepth'>,
): boolean {
  /* Column major: a stored depth back to the clip space the camera's own matrix was made in, which runs -1 to 1. */
  remap.fill(0);
  remap[0] = 1;
  remap[5] = yDown ? -1 : 1;
  remap[10] = reversed ? -2 : 2;
  remap[14] = reversed ? 1 : -1;
  remap[15] = 1;
  if (mat4.invert(out.depthToWorld, viewProjection) === null) return false;
  mat4.multiply(out.depthToWorld, out.depthToWorld, remap);
  return mat4.invert(out.worldToDepth, out.depthToWorld) !== null;
}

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
  if (body.edge === undefined || tier === 0) return false;
  if (foam <= 0 && wet <= 0 && (body.edge.shallows ?? 0) <= 0) return false;
  if ((body.visibility ?? 1) <= 0) return false;

  const ex = eye[0] as number;
  const ey = eye[1] as number;
  const ez = eye[2] as number;
  const gain = water.waveGain;
  /* In the liquid's own time, as `seconds` is. */
  out.dries = Math.max(0, body.edge.dries ?? DRIES) * liquidPace(body.liquid);
  stoodLately(body, seconds, wet > 0 ? out.dries : 0, out.was);
  out.reach = CALM_REACH + 2.6 * WAVES_TOGETHER * gain + (out.was[3] as number);
  const top = body.level + out.reach;
  if (ey < top) {
    /* Between the crests, where a low eye in a boat is: over the water where the waves have it here, or under it. */
    wavePointAt(ex, ez, seconds, windX, windZ, gain, surface);
    if (ey < body.level + surface.height) return false;
  }

  if (!screenOfPicture(viewProjection, reversed, yDown, out)) return false;

  if (ey > top && onlyOver(out.depthToWorld, reversed ? 0 : 1, top)) return false;
  if (water.bounded && !boxSeen(viewProjection, water, body.level, out.reach)) return false;

  out.edge[0] = tier;
  out.edge[1] = Math.max(0, foam);
  out.edge[2] = Math.max(0, wet);
  out.edge[3] = Math.max(0, body.edge.shallows ?? SHALLOWS);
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
