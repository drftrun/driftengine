/**
 * The edge before somebody: whether there is a wall they come up to, how high its top is, and whether there is room to get up on to it and to stand there.
 *
 * **Room is asked on the side they come from as well.** Whoever climbs is over the edge with their head and their back before any of them is in over it, so what hangs low before a wall is in their way as much as what hangs low on top. Asked on top alone, a body goes up through a ceiling.
 *
 * It tells and does nothing: how they go up is `CharacterController`'s or the game's own, and how it is drawn is `OnEdge` of `@driftengine/animation`, which takes what is found here as its edge. What it gives up is an edge that is met aslant by more than sixty degrees, and one thinner than `INTO`. **What would make it wrong** is a body that is no box or upright wall at its top, where every ray finds another edge: ask again as they come nearer.
 */
import { createRayHit } from './query.ts';
import type { QueryFilter, RayHit } from './query.ts';
import { boxShape } from './shape.ts';
import type { ConvexShape } from './shape.ts';
import type { ShapePose } from './manifold.ts';
import type { PhysicsWorld } from './world.ts';

/** Who comes to it, and what they can do. */
export interface EdgeSearch {
  /** Between their feet, in the world. */
  readonly from: ArrayLike<number>;
  /** Which way they come, level: its length does not matter. */
  readonly toward: ArrayLike<number>;
  /** How far ahead of the middle of them a wall may be, in metres: 0.7 unless said. */
  readonly reach?: number;
  /** How high over their feet an edge is one they get up on to, in metres. What is lower than the first is a step. 0.45 to 2.4 unless said. */
  readonly lowest?: number;
  readonly highest?: number;
  /** Half of how wide they are, and how tall, in metres: 0.25 and 1.8 unless said. */
  readonly half?: number;
  readonly tall?: number;
  /** How much of them is over the edge on the side they come from as they go up, in metres: bent over it, 1.45 of somebody 1.8 tall. */
  readonly over?: number;
  readonly filter?: QueryFilter;
}
/** An edge that was found, written over by the next that is. */
export interface EdgeFound {
  /** A place on it, straight before them, and which way is out of the wall: level and of length one. For `OnEdge` as they are. */
  readonly at: Float64Array;
  readonly out: Float64Array;
  /** How high over their feet it is, in metres. */
  height: number;
  /** Whether there is a wall for their feet under it, or it is the edge of a slab. */
  hasWall: boolean;
  /** How much air is over the edge on the side they come from, and on top of it, in metres, and no more than they need. */
  before: number;
  above: number;
  /** Whether there is room to get up there: enough of both. One that only hangs from it needs none. */
  climbs: boolean;
  /** Whose edge it is. */
  body: number;
}
/** An empty one, for `edgeBefore` to write to: one for each who looks. */
export const createEdgeFound = (): EdgeFound => ({
  at: new Float64Array(3),
  out: new Float64Array(3),
  height: 0,
  hasWall: false,
  before: 0,
  above: 0,
  climbs: false,
  body: -1,
});

/** How far in from its face a top is looked for, in metres, how far apart the heights are at which a face is, and how level a top is to be stood on. */
const INTO = 0.06;
const APART = 0.15;
const LEVEL = 0.7;
/** How upright a face is, and how straight they come to it, as sines and cosines of the angle. */
const UPRIGHT = 0.35;
const STRAIGHT = 0.5;
/** Clear of the wall and of the top, in metres, so that neither is in the way of what goes along it. */
const CLEAR = 0.02;

const face: RayHit = createRayHit();
const top: RayHit = createRayHit();
const free: RayHit = createRayHit();
const pose: ShapePose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
/** A flat plate as wide as they are, that is sent up: made once for each width there is. */
const plates = new Map<number, ConvexShape>();

/** By a square root, which every engine rounds alike, and not by `Math.hypot`, which none has to. */
const longOf = (x: number, z: number): number => Math.sqrt(x * x + z * z);

/** Look for the edge before somebody, into `out`. Answers whether there is one, which is not yet that they can get up on to it: `climbs` says that. */
export function edgeBefore(world: PhysicsWorld, search: EdgeSearch, out: EdgeFound): boolean {
  const { from, toward, reach = 0.7, lowest = 0.45, highest = 2.4, half = 0.25 } = search;
  const { tall = 1.8, over = tall * 0.806, filter } = search;
  const [x, y, z] = [from[0] as number, from[1] as number, from[2] as number];
  const long = longOf(toward[0] as number, toward[2] as number);
  if (!(long > 1e-6)) return false;
  const [dx, dz] = [(toward[0] as number) / long, (toward[2] as number) / long];
  /* The nearest upright face at any of the heights it may be at, from below: a slab has none but its own edge. */
  let isFaced = false;
  for (let up = lowest - CLEAR; up <= highest && !isFaced; up += APART) {
    if (!world.raycast(x, y + up, z, dx, 0, dz, reach, face, filter)) continue;
    if (face.fraction <= 0 || Math.abs(face.ny) > UPRIGHT) return false;
    isFaced = -(face.nx * dx + face.nz * dz) > STRAIGHT * longOf(face.nx, face.nz);
    if (!isFaced) return false;
  }
  if (!isFaced) return false;
  const flat = longOf(face.nx, face.nz);
  out.out[0] = face.nx / flat;
  out.out[1] = 0;
  out.out[2] = face.nz / flat;
  /* Down on to its top from as high as they get, a little in from its face. */
  const [tx, tz] = [face.x - (out.out[0] as number) * INTO, face.z - (out.out[2] as number) * INTO];
  const from_ = highest + CLEAR;
  if (!world.raycast(tx, y + from_, tz, 0, -1, 0, from_ - lowest, top, filter)) return false;
  /* From inside of something: it goes on up past where they get to. */
  if (top.fraction <= 0 || top.ny < LEVEL) return false;
  out.at[0] = face.x;
  out.at[1] = top.y;
  out.at[2] = face.z;
  out.height = top.y - y;
  out.body = top.body;
  out.hasWall = world.raycast(
    x,
    y + Math.max(CLEAR, out.height - 0.9),
    z,
    dx,
    0,
    dz,
    reach + INTO,
    free,
    filter,
  );
  const [ox, oz] = [out.out[0] as number, out.out[2] as number];
  out.before = air(
    world,
    face.x + ox * (half + CLEAR),
    y,
    face.z + oz * (half + CLEAR),
    out.height,
    over,
    half,
    filter,
  );
  out.above = air(
    world,
    face.x - ox * (half + CLEAR),
    out.at[1] as number,
    face.z - oz * (half + CLEAR),
    0,
    tall,
    half,
    filter,
  );
  out.climbs = out.before >= over - 1e-3 && out.above >= tall - 1e-3;
  return true;
}

/** How much air is over `y + up` there, as wide as somebody, up to `most`: less than nought where even the way to there is not free. */
function air(
  world: PhysicsWorld,
  x: number,
  y: number,
  z: number,
  up: number,
  most: number,
  half: number,
  filter: QueryFilter | undefined,
): number {
  let plate = plates.get(half);
  if (plate === undefined) plates.set(half, (plate = boxShape(half * 0.7, CLEAR / 2, half * 0.7)));
  pose.x = x;
  pose.y = y + CLEAR * 2;
  pose.z = z;
  const goes = up + most - CLEAR * 2.5;
  return world.shapecast(plate, pose, 0, goes, 0, free, filter)
    ? free.fraction * goes + CLEAR * 2.5 - up
    : most;
}
