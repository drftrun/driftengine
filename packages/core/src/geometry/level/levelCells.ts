/**
 * A level said in boxes, as the grid all their sides make: which cells are solid, and whose the air is in those that are not. Everything a level is made into (its picture, what is bumped into, what throws its shadow) is read off this
 * one grid, so none of them can be of another level than the others.
 *
 * What it gives up is a wall that is not along an axis. What would make it wrong is hundreds of boxes that share no side: the grid costs a few bytes a cell, and a hundred boxes with every side its own are eight million.
 */
import type { BoxOperation } from '../boxCsg.ts';

export type Corner = readonly [number, number, number];

/** A box of a level: a room, a way through or something solid. */
export interface LevelVolume {
  readonly min: Corner;
  readonly max: Corner;
  /** `room` is open inside with walls, a floor and a ceiling round it; `opening` goes through whatever stands there, a door or a window; `block` is solid, a pillar or a step. */
  readonly as: 'room' | 'opening' | 'block';
  /** Which of the styles it is dressed in: a room's is its walls', a block's its own. */
  readonly style?: string;
  /** A room with no ceiling: a yard. */
  readonly isOpen?: boolean;
}

export interface LevelCells {
  readonly axes: readonly [readonly number[], readonly number[], readonly number[]];
  readonly counts: Corner;
  /** 1 where it is solid. */
  readonly solid: Uint8Array;
  /** The volume a cell is of: the room or opening of one that is air, the block of one that is solid. -1 is the outside, and a plain wall. */
  readonly of: Int32Array;
  /** What was done, in the order it was done, for `solidBoxBoolean`. */
  readonly operations: readonly BoxOperation[];
}
const SAME = 1e-6;

/** Rooms with walls so thick round them, hollowed out; then the blocks that stand in them; then what goes through. */
export function levelCells(volumes: readonly LevelVolume[], thickness: number): LevelCells {
  const operations: BoxOperation[] = [];
  const owner: number[] = [];
  const add = (
    op: BoxOperation['op'],
    { min, max }: LevelVolume,
    at: number,
    grow = 0,
    top = grow,
  ): void => {
    operations.push({
      op,
      box: [
        min[0] - grow,
        min[1] - grow,
        min[2] - grow,
        max[0] + grow,
        max[1] + top,
        max[2] + grow,
      ],
    });
    owner.push(at);
  };
  volumes.forEach(
    (one, i) =>
      one.as === 'room' &&
      add('union', one, -1 - i, thickness, one.isOpen === true ? 0 : thickness),
  );
  volumes.forEach((one, i) => one.as === 'room' && add('subtract', one, i));
  volumes.forEach((one, i) => one.as === 'block' && add('union', one, i));
  volumes.forEach((one, i) => one.as === 'opening' && add('subtract', one, i));
  const axes = [0, 1, 2].map((a) => {
    const values = operations
      .flatMap(({ box }) => [box[a] as number, box[a + 3] as number])
      .sort((p, q) => p - q);
    return values.filter((value, i) => i === 0 || value - (values[i - 1] as number) > SAME);
  }) as unknown as LevelCells['axes'];
  const counts = axes.map((axis) => Math.max(0, axis.length - 1)) as unknown as Corner;
  const [nx, ny, nz] = counts;
  const solid = new Uint8Array(nx * ny * nz);
  const of = new Int32Array(nx * ny * nz).fill(-1);
  const near = (axis: readonly number[], value: number): number =>
    axis.findIndex((one) => Math.abs(one - value) <= SAME);
  operations.forEach(({ box, op }, k) => {
    const from = [0, 1, 2].map((a) => near(axes[a] as readonly number[], box[a] as number)) as [
      number,
      number,
      number,
    ];
    const to = [0, 1, 2].map((a) => near(axes[a] as readonly number[], box[a + 3] as number)) as [
      number,
      number,
      number,
    ];
    const whose = Math.max(-1, owner[k] as number);
    for (let z = from[2]; z < to[2]; z += 1)
      for (let y = from[1]; y < to[1]; y += 1)
        for (let x = from[0]; x < to[0]; x += 1) {
          const at = (z * ny + y) * nx + x;
          if (op === 'subtract' && solid[at] === 0 && of[at] !== -1) continue;
          solid[at] = op === 'union' ? 1 : 0;
          of[at] = whose;
        }
  });
  return { axes, counts, solid, of, operations };
}

/** The solid of it as few boxes, for whoever bumps into it: `[x0, y0, z0, x1, y1, z1]` each. */
export function levelBoxes({ axes, counts, solid }: LevelCells): BoxOperation['box'][] {
  const [nx, ny, nz] = counts;
  const left = solid.slice();
  const at = (x: number, y: number, z: number): number => (z * ny + y) * nx + x;
  const boxes: BoxOperation['box'][] = [];
  /* Along the ground first, then up: a floor comes out as one box, where up first would cut it into the strips under the walls. */
  for (let y = 0; y < ny; y += 1)
    for (let z = 0; z < nz; z += 1)
      for (let x = 0; x < nx; x += 1) {
        if (left[at(x, y, z)] !== 1) continue;
        let [x1, z1, y1] = [x + 1, z + 1, y + 1];
        while (x1 < nx && left[at(x1, y, z)] === 1) x1 += 1;
        const row = (yy: number, zz: number): boolean => {
          for (let i = x; i < x1; i += 1) if (left[at(i, yy, zz)] !== 1) return false;
          return true;
        };
        while (z1 < nz && row(y, z1)) z1 += 1;
        const slab = (yy: number): boolean => {
          for (let k = z; k < z1; k += 1) if (!row(yy, k)) return false;
          return true;
        };
        while (y1 < ny && slab(y1)) y1 += 1;
        for (let k = z; k < z1; k += 1)
          for (let j = y; j < y1; j += 1) for (let i = x; i < x1; i += 1) left[at(i, j, k)] = 0;
        const [xs, ys, zs] = axes;
        boxes.push([xs[x], ys[y], zs[z], xs[x1], ys[y1], zs[z1]] as unknown as BoxOperation['box']);
      }
  return boxes;
}
