/**
 * Where a world looks like ground and is none: drawn, flat enough to walk on, and nothing solid under it.
 *
 * What is drawn and what is solid are two things made by two hands, and where the first is larger a game has a place that looks like any other and is fallen through. Nobody finds that by looking. This asks the world under every so many metres of a mesh, once, in a test or as a
 * world is built.
 *
 * What it gives up is time: it is a ray a place, so it is not for a frame. What would make it wrong is ground that is drawn on purpose where nobody can come, such as a far shore: leave that mesh out, or say so with a wall.
 */
import type { GroundProbe, GroundProbeHit } from './controller.ts';
import { createRayHit } from './query.ts';
import type { QueryFilter } from './query.ts';
import type { PhysicsWorld } from './world.ts';

/** A mesh as it is drawn, in the world's own place: its corners three numbers each, and three of them a triangle. */
export interface DrawnGround {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
}

/** How closely `unheldGround` looks, and what counts as ground and as holding somebody up. */
export interface UnheldOptions {
  /** How many metres apart places are asked after: 1 where nothing is said. */
  readonly every?: number;
  /** How far below or above what is drawn the solid may be: 0.5 metres where nothing is said. */
  readonly within?: number;
  /** The cosine of the steepest slope that counts as ground, as a character's is: 0.7 where nothing is said. */
  readonly slopeCos?: number;
  /** Which bodies hold anybody up. */
  readonly filter?: QueryFilter;
  /** Ground beside the bodies, as a character is given it. */
  readonly ground?: GroundProbe;
}

/** Ground that is drawn with nothing solid under it: how much there is, and where. */
export interface UnheldGround {
  /** How many square metres are drawn and not held. */
  readonly area: number;
  /** Some of the places, 32 at most and none beside another. */
  readonly places: readonly (readonly [number, number, number])[];
}

const MOST_PLACES = 32;
const longOf = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

/** Where `world` holds nobody up although ground is drawn there, so that whoever walks on it falls through. For a test of a level. */
export function unheldGround(
  world: PhysicsWorld,
  { positions, indices }: DrawnGround,
  { every = 1, within = 0.5, slopeCos = 0.7, filter, ground }: UnheldOptions = {},
): UnheldGround {
  const hit = createRayHit();
  const probed: GroundProbeHit = { y: 0, normalX: 0, normalY: 1, normalZ: 0 };
  const places: [number, number, number][] = [];
  let area = 0;
  const at = (corner: number, axis: number): number =>
    positions[(indices[corner] as number) * 3 + axis] as number;
  const isHeld = (x: number, y: number, z: number): boolean =>
    world.raycast(x, y + within, z, 0, -1, 0, 2 * within, hit, filter) ||
    (ground !== undefined &&
      ground.sample(x, z, probed, y + within) &&
      Math.abs(probed.y - y) <= within);
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [ax, ay, az] = [at(t, 0), at(t, 1), at(t, 2)];
    const [bx, by, bz] = [at(t + 1, 0) - ax, at(t + 1, 1) - ay, at(t + 1, 2) - az];
    const [cx, cy, cz] = [at(t + 2, 0) - ax, at(t + 2, 1) - ay, at(t + 2, 2) - az];
    const [nx, ny, nz] = [by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx];
    const twice = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (twice === 0 || ny / twice < slopeCos) continue;
    const longest = Math.max(
      longOf(bx, by, bz),
      longOf(cx, cy, cz),
      longOf(cx - bx, cy - by, cz - bz),
    );
    const parts = Math.max(1, Math.ceil(longest / every));
    const share = twice / 2 / (parts * parts);
    /* Cut into as many small ones along each side, and each asked after at its middle. */
    for (let i = 0; i < parts; i++)
      for (let j = 0; j < 2 * (parts - i) - 1; j++) {
        const isTurned = j % 2 === 1;
        const u = (i + (isTurned ? 2 / 3 : 1 / 3)) / parts;
        const v = (Math.floor(j / 2) + (isTurned ? 2 / 3 : 1 / 3)) / parts;
        const x = ax + bx * u + cx * v;
        const y = ay + by * u + cy * v;
        const z = az + bz * u + cz * v;
        if (isHeld(x, y, z)) continue;
        area += share;
        const isApart = places.every(([px, py, pz]) => longOf(px - x, py - y, pz - z) > 4 * every);
        if (places.length < MOST_PLACES && isApart) places.push([x, y, z]);
      }
  }
  return { area, places };
}
