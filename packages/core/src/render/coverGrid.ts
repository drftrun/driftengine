import { createSurfaceHit } from '../physics/ribbonSurface.ts';
import type { GroundSurface } from '../physics/ribbonSurface.ts';

/**
 * How high the first thing is that rain meets, in every column round a viewer: a small square of heights read out of a
 * game's own `GroundSurface`, for a card that places the drops itself to keep them from under a roof and to splash where
 * they land.
 *
 * **It goes with the viewer a cell at a time and is never made over.** A place's cell is its whole number of cells, brought
 * round by a mask, so a step to one side asks for one new line of columns and every other one stays where it was. Two
 * questions a drop a frame, which is what asking for each drop cost, were 4,400 for a field of 2,200; standing still this
 * asks 32.
 *
 * What it gives up: an eave is a cell wide, and what moves, a door or a lift, is seen within a couple of seconds, as each
 * column is asked again in its turn. What would make it wrong is a world narrower than a cell, such as a grating.
 */

/** Columns to a side, a power of two: a shader brings a cell round with a mask. */
export const COVER_SIDE = 64;
/** What a column answers where there is nothing in it: far below anything. */
export const NO_COVER = -1.0e6;
/** How many columns are asked again a frame, so that a ground still loading and a door that shut are seen. */
const AGAIN = 32;
/** How far up or down a viewer goes before every column is asked again: what is over and what is under is counted from them. */
const LEVEL_M = 2;

export class CoverGrid {
  /** Row by row along z, each a height in metres. */
  readonly heights = new Float32Array(COVER_SIDE * COVER_SIDE).fill(NO_COVER);
  /** Counts up with every change, for whoever keeps a copy of `heights`. */
  revision = 0;
  readonly cellM: number;
  private readonly hit = createSurfaceHit();
  private atX = 0;
  private atZ = 0;
  private atY = 0;
  private begun = false;
  private next = 0;

  /** `reachM`: how far from the viewer it goes. `aboveM`: how far over and under them something is looked for. */
  constructor(
    private readonly ground: GroundSurface,
    reachM: number,
    private readonly aboveM: number,
  ) {
    this.cellM = (reachM * 2) / (COVER_SIDE - 2);
  }

  /** Bring it to a viewer. Allocates nothing. */
  update(x: number, y: number, z: number): void {
    const cx = Math.floor(x / this.cellM);
    const cz = Math.floor(z / this.cellM);
    const half = COVER_SIDE / 2;
    const afresh = !this.begun || Math.abs(y - this.atY) > LEVEL_M;
    if (afresh) this.atY = y;
    if (afresh || Math.abs(cx - this.atX) >= COVER_SIDE || Math.abs(cz - this.atZ) >= COVER_SIDE) {
      for (let j = cz - half; j < cz + half; j++)
        for (let i = cx - half; i < cx + half; i++) this.ask(i, j);
    } else {
      /* The columns and then the rows it has come to, each asked once. */
      for (let i = cx - half; i < cx + half; i++) {
        const isNew = i < this.atX - half || i >= this.atX + half;
        for (let j = cz - half; j < cz + half; j++)
          if (isNew || j < this.atZ - half || j >= this.atZ + half) this.ask(i, j);
      }
      for (let k = 0; k < AGAIN; k++) {
        this.next = (this.next + 1) % (COVER_SIDE * COVER_SIDE);
        this.ask(
          cx - half + (this.next % COVER_SIDE),
          cz - half + Math.floor(this.next / COVER_SIDE),
        );
      }
    }
    this.begun = true;
    this.atX = cx;
    this.atZ = cz;
  }

  /** The height in the column a place is in, `NO_COVER` where there is nothing or nobody has asked. */
  at(x: number, z: number): number {
    return this.heights[
      this.slot(Math.floor(x / this.cellM), Math.floor(z / this.cellM))
    ] as number;
  }

  private slot(i: number, j: number): number {
    return (j & (COVER_SIDE - 1)) * COVER_SIDE + (i & (COVER_SIDE - 1));
  }

  private ask(i: number, j: number): void {
    const found = this.ground.sampleBand(
      (i + 0.5) * this.cellM,
      (j + 0.5) * this.cellM,
      this.hit,
      this.atY - this.aboveM,
      this.atY + this.aboveM,
    );
    const height = found ? this.hit.y : NO_COVER;
    const slot = this.slot(i, j);
    if (this.heights[slot] === height) return;
    this.heights[slot] = Number.isFinite(height) ? height : NO_COVER;
    this.revision += 1;
  }
}
