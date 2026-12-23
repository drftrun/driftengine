/**
 * Cards that swing as hair does: a mesh of hair moved by the same locks that strands are grown from.
 *
 * **Cards are hair as well, and for most of a game the right one**: every backend draws them, a crowd of them, and from the length of a room nobody can tell. What they
 * lack is a skeleton's worth of joints to hang by, so they follow the locks: each corner of a card is tied once to the place on a lock it is nearest to,
 * and goes and turns with it.
 *
 * On the processor, a few tenths of a microsecond a corner: thirty thousand corners are some four tenths of a millisecond, and the mesh is
 * handed over again with `updateMesh` when it has moved, so it is made `dynamic`. That takes places and facings and no tangents: which way a strand runs stays as
 * it was modelled, and hair that hangs far from there shines a little as it did before. What would make it wrong is a cut of a quarter of a million triangles, whose cards want
 * joints or a shader of their own.
 */
import type { HairLocks, HairShape } from './locks.ts';
import { countLocks } from './locks.ts';
import type { HairMotion } from './motion.ts';

/** What of a mesh moves with the hair. All of them are written over in place. */
export interface CardMesh {
  readonly positions: Float32Array;
  readonly normals?: Float32Array;
}

/** A mesh of cards moved by the locks that strands are grown from. The top of this file has when to use one. */
export class HairCards {
  /** For each corner the place on the locks it goes with, or -1 for one that is too far from all of them: a brow, a lash. */
  readonly tied: Int32Array;
  private readonly rest: CardMesh;
  private readonly count: number;
  /** How each place of each lock was turned and is, nine numbers each: along it, across it, out of it. */
  private readonly was: Float32Array;
  private readonly now: Float32Array;

  /**
   * `mesh` is the cards as they were modelled, in the same space as the locks. `reach` is how far from a lock a corner may be and still be of the hair, in metres.
   */
  constructor(
    private readonly locks: HairLocks,
    mesh: CardMesh,
    reach = 0.03,
  ) {
    countLocks(locks);
    this.count = locks.line.length / 3;
    this.rest = {
      positions: mesh.positions.slice(),
      ...(mesh.normals === undefined ? {} : { normals: mesh.normals.slice() }),
    };
    this.was = new Float32Array(this.count * 9);
    this.now = new Float32Array(this.count * 9);
    this.tied = nearestPlaces(locks.line, mesh.positions, reach);
    turns(locks.steps, locks, this.was);
  }

  /** The cards where the hair is now, into `mesh`: whether there was anything to do, and so whether to hand it over again. */
  move(motion: HairMotion, mesh: CardMesh): boolean {
    if (!motion.hasMoved) return false;
    const { locks, rest, tied, was, now } = this;
    turns(locks.steps, motion, now);
    const line = motion.line;
    for (let i = 0; i < tied.length; i += 1) {
      const place = tied[i] as number;
      if (place < 0) continue;
      const [o, p, t] = [i * 3, place * 3, place * 9];
      const x = (rest.positions[o] as number) - (locks.line[p] as number);
      const y = (rest.positions[o + 1] as number) - (locks.line[p + 1] as number);
      const z = (rest.positions[o + 2] as number) - (locks.line[p + 2] as number);
      turn(was, now, t, x, y, z, mesh.positions, o);
      mesh.positions[o] = (mesh.positions[o] as number) + (line[p] as number);
      mesh.positions[o + 1] = (mesh.positions[o + 1] as number) + (line[p + 1] as number);
      mesh.positions[o + 2] = (mesh.positions[o + 2] as number) + (line[p + 2] as number);
      const { normals } = rest;
      if (normals !== undefined && mesh.normals !== undefined)
        turn(was, now, t, at(normals, o), at(normals, o + 1), at(normals, o + 2), mesh.normals, o);
    }
    return true;
  }
}

const at = (from: Float32Array, i: number): number => from[i] as number;

/** A way told as a place was turned, told as it is turned now. */
function turn(
  was: Float32Array,
  now: Float32Array,
  t: number,
  x: number,
  y: number,
  z: number,
  to: Float32Array,
  o: number,
): void {
  const a = x * at(was, t) + y * at(was, t + 1) + z * at(was, t + 2);
  const b = x * at(was, t + 3) + y * at(was, t + 4) + z * at(was, t + 5);
  const c = x * at(was, t + 6) + y * at(was, t + 7) + z * at(was, t + 8);
  to[o] = a * at(now, t) + b * at(now, t + 3) + c * at(now, t + 6);
  to[o + 1] = a * at(now, t + 1) + b * at(now, t + 4) + c * at(now, t + 7);
  to[o + 2] = a * at(now, t + 2) + b * at(now, t + 5) + c * at(now, t + 8);
}

/** How each place of each lock is turned: along the lock, and out of the head as near as that lets it. */
function turns(steps: number, { line, out }: HairShape, into: Float32Array): void {
  for (let i = 0; i < line.length / 3; i += 1) {
    const s = i % steps;
    const [a, b] = [(s === 0 ? i : i - 1) * 3, (s === steps - 1 ? i : i + 1) * 3];
    let ax = at(line, b) - at(line, a);
    let ay = at(line, b + 1) - at(line, a + 1);
    let az = at(line, b + 2) - at(line, a + 2);
    let l = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
    ax /= l;
    ay /= l;
    az /= l;
    const o = i * 3;
    let bx = ay * at(out, o + 2) - az * at(out, o + 1);
    let by = az * at(out, o) - ax * at(out, o + 2);
    let bz = ax * at(out, o + 1) - ay * at(out, o);
    l = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
    bx /= l;
    by /= l;
    bz /= l;
    const t = i * 9;
    into[t] = ax;
    into[t + 1] = ay;
    into[t + 2] = az;
    into[t + 3] = bx;
    into[t + 4] = by;
    into[t + 5] = bz;
    into[t + 6] = by * az - bz * ay;
    into[t + 7] = bz * ax - bx * az;
    into[t + 8] = bx * ay - by * ax;
  }
}

/** The nearest of the locks' places to each corner, by cells as large as `reach`, or -1. */
function nearestPlaces(line: Float32Array, corners: Float32Array, reach: number): Int32Array {
  const cells = new Map<string, number[]>();
  const cellOf = (x: number, y: number, z: number): string =>
    `${Math.floor(x / reach)},${Math.floor(y / reach)},${Math.floor(z / reach)}`;
  for (let i = 0; i < line.length / 3; i += 1) {
    const key = cellOf(at(line, i * 3), at(line, i * 3 + 1), at(line, i * 3 + 2));
    const all = cells.get(key);
    if (all === undefined) cells.set(key, [i]);
    else all.push(i);
  }
  const tied = new Int32Array(corners.length / 3).fill(-1);
  for (let c = 0; c < tied.length; c += 1) {
    const [x, y, z] = [at(corners, c * 3), at(corners, c * 3 + 1), at(corners, c * 3 + 2)];
    let near = reach * reach;
    for (let k = 0; k < 27; k += 1) {
      const all = cells.get(
        cellOf(
          x + ((k % 3) - 1) * reach,
          y + ((Math.floor(k / 3) % 3) - 1) * reach,
          z + (Math.floor(k / 9) - 1) * reach,
        ),
      );
      for (const i of all ?? []) {
        const d =
          (x - at(line, i * 3)) ** 2 +
          (y - at(line, i * 3 + 1)) ** 2 +
          (z - at(line, i * 3 + 2)) ** 2;
        if (d >= near) continue;
        near = d;
        tied[c] = i;
      }
    }
  }
  return tied;
}
