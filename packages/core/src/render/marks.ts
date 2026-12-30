/**
 * Marks that stay where something happened: a hole, a scorch, a splash, a footprint, each a thin card lying on what it marks, with a colour, a relief and a roughness of its own, lit by every lamp and shaded by every shadow there is.
 *
 * **A store is one draw**, of as many as it is given room for, and holds what it holds whatever else goes on: a game keeps its footprints in one and its holes in another, and a thousand steps through a hall take none of the holes away.
 * When a store is full its oldest go, and they go by fading before the room is needed and not by being gone.
 *
 * ```ts
 * const holes = new Marks({ most: 256 });
 * const batch = renderer.createInstanced(renderer.createMesh(markMesh()), holes.data.capacity);
 * holes.lay({ at: hit.point, facing: hit.normal, size: 0.12, cell: pictures.cells.hole });
 * // …each frame
 * if (holes.update(dt)) renderer.uploadInstanced(batch, holes.data);
 * renderer.setMaterial({ albedo, normal, orm });
 * renderer.drawTranslucentInstanced(batch, holes.data);
 * ```
 *
 * What it gives up is what is not flat: a card on a pillar a hand wide stands off its sides, and `projectDecal` makes a mark of the pillar's own triangles for that. What would make it wrong is a mark on what moves; that one is laid
 * again where it is now (`relay`), or in a store that is drawn under the moving thing's own matrix.
 *
 * Laying one writes into arrays that were made once. Nothing is allocated.
 */
import type { MeshInstances } from './instances.ts';
import type { MeshData } from './mesh.ts';

type Three = readonly [number, number, number];
/** A picture's part of its sheet: how large, and from where. */
export type MarkCell = readonly [scaleU: number, scaleV: number, offsetU: number, offsetV: number];

/** A mark: where, on which surface, how large and which one of the sheet. */
export interface Mark {
  readonly at: Three;
  /** Straight out of what is marked, of length one. */
  readonly facing: Three;
  /** How wide it is, in metres. */
  readonly size: number;
  /** Which way is up in its picture: any that is not straight out. The world's up where absent, or north on a floor. */
  readonly up?: Three;
  /** And how far it is turned from there, in degrees: by chance for holes, so no two are alike. */
  readonly turn?: number;
  /** Longer than wide, so many times: a skid, a drop that ran. 1 where absent. */
  readonly stretch?: number;
  readonly tint?: Three;
  readonly opacity?: number;
  readonly cell?: MarkCell;
  /** Seconds it stays, where not as long as the store's do. */
  readonly lastsSec?: number;
}
/** How many it holds, and how it lets go of the oldest. */
export interface MarksOptions {
  /** How many there may be at once: 256 where absent. */
  readonly most?: number;
  /** Seconds one stays: for good where absent, until its place is needed. */
  readonly lastsSec?: number;
  /** Seconds it takes to go: 2 where absent. */
  readonly fadeSec?: number;
  /** Metres off what it lies on, or the two would flicker through each other: 0.003 where absent. */
  readonly lift?: number;
}

/** A store of marks, drawn at once, whose oldest fade before their place is needed. */
export class Marks {
  /** For `uploadInstanced` and `drawTranslucentInstanced`: the oldest first, so the newest lies on top. */
  readonly data: MeshInstances & {
    readonly alphas: Float32Array;
    readonly uvRegions: Float32Array;
  };
  private readonly most: number;
  private readonly lasts: number;
  private readonly fade: number;
  private readonly lift: number;
  /** Seconds each has left before it begins to go, how far it has gone, how strong it was laid, and which it is. */
  private readonly left: Float64Array;
  private readonly strong: Float32Array;
  private readonly going: Float32Array;
  private readonly names: Int32Array;
  private next = 1;
  private isNew = true;

  constructor({ most = 256, lastsSec = Infinity, fadeSec = 2, lift = 0.003 }: MarksOptions = {}) {
    this.most = Math.max(1, Math.floor(most));
    [this.lasts, this.fade, this.lift] = [lastsSec, Math.max(1e-3, fadeSec), lift];
    /* Room for an eighth more, which is where those that are going are. */
    const capacity = this.most + Math.max(4, this.most >> 3);
    this.data = {
      models: new Float32Array(capacity * 16),
      tints: new Float32Array(capacity * 3),
      alphas: new Float32Array(capacity),
      uvRegions: new Float32Array(capacity * 4),
      capacity,
      count: 0,
    };
    this.left = new Float64Array(capacity);
    this.strong = new Float32Array(capacity);
    this.going = new Float32Array(capacity);
    this.names = new Int32Array(capacity);
  }

  get count(): number {
    return this.data.count;
  }

  /** One more. Answers its number, for `relay` and `take`. */
  lay(mark: Mark): number {
    const { data } = this;
    if (data.count === data.capacity) this.drop(0);
    const i = data.count;
    data.count += 1;
    const { tint = WHITE, opacity = 1, cell = WHOLE, lastsSec = this.lasts } = mark;
    this.place(i, mark);
    for (let c = 0; c < 3; c += 1) data.tints[i * 3 + c] = tint[c] as number;
    for (let c = 0; c < 4; c += 1) data.uvRegions[i * 4 + c] = cell[c] as number;
    this.strong[i] = data.alphas[i] = opacity;
    this.left[i] = lastsSec;
    this.going[i] = 0;
    this.isNew = true;
    return (this.names[i] = this.next++);
  }
  /** The same mark elsewhere: on what moves. Whether it is still there. */
  relay(
    which: number,
    mark: Pick<Mark, 'at' | 'facing' | 'size' | 'up' | 'turn' | 'stretch'>,
  ): boolean {
    const i = this.find(which);
    if (i < 0) return false;
    this.place(i, mark);
    this.isNew = true;
    return true;
  }
  /** Take one away, at once or by fading. */
  take(which: number, isAtOnce = false): void {
    const i = this.find(which);
    if (i < 0) return;
    if (isAtOnce) this.drop(i);
    else this.left[i] = 0;
  }
  clear(): void {
    this.data.count = 0;
    this.isNew = true;
  }

  /** Once a frame. Whether anything is another than it was, and has to be sent to the card. */
  update(dtSec: number): boolean {
    const { data, left, going, strong } = this;
    /* As many as there are too many are on their way out, the oldest. */
    const over = data.count - this.most;
    for (let i = 0; i < over; i += 1) left[i] = Math.min(left[i] as number, 0);
    for (let i = data.count - 1; i >= 0; i -= 1) {
      left[i] = (left[i] as number) - dtSec;
      if ((left[i] as number) > 0) continue;
      going[i] = (going[i] as number) + dtSec / this.fade;
      if ((going[i] as number) >= 1) this.drop(i);
      else data.alphas[i] = (strong[i] as number) * (1 - (going[i] as number));
      this.isNew = true;
    }
    const is = this.isNew;
    this.isNew = false;
    return is;
  }

  private find(which: number): number {
    for (let i = this.data.count - 1; i >= 0; i -= 1) if (this.names[i] === which) return i;
    return -1;
  }
  /** Out of the row, and those after it one down: they stay in the order they were laid. */
  private drop(i: number): void {
    const { data, left, going, strong, names } = this;
    const n = data.count;
    data.models.copyWithin(i * 16, (i + 1) * 16, n * 16);
    data.tints.copyWithin(i * 3, (i + 1) * 3, n * 3);
    data.uvRegions.copyWithin(i * 4, (i + 1) * 4, n * 4);
    data.alphas.copyWithin(i, i + 1, n);
    left.copyWithin(i, i + 1, n);
    going.copyWithin(i, i + 1, n);
    strong.copyWithin(i, i + 1, n);
    names.copyWithin(i, i + 1, n);
    data.count = n - 1;
    this.isNew = true;
  }

  private place(
    i: number,
    {
      at,
      facing,
      size,
      up,
      turn = 0,
      stretch = 1,
    }: Pick<Mark, 'at' | 'facing' | 'size' | 'up' | 'turn' | 'stretch'>,
  ): void {
    const [nx, ny, nz] = facing;
    /* On a floor the world's up is straight out: north is as good a way as any. */
    let [ux, uy, uz] = up ?? (Math.abs(ny) > 0.95 ? NORTH : UP);
    const along = ux * nx + uy * ny + uz * nz;
    ux -= along * nx;
    uy -= along * ny;
    uz -= along * nz;
    const long = Math.hypot(ux, uy, uz) || 1;
    ux /= long;
    uy /= long;
    uz /= long;
    const [rx, ry, rz] = [uy * nz - uz * ny, uz * nx - ux * nz, ux * ny - uy * nx];
    const a = (turn * Math.PI) / 180;
    const [c, s] = [Math.cos(a) * size, Math.sin(a) * size];
    const { models } = this.data;
    const m = i * 16;
    models[m] = rx * c + ux * s;
    models[m + 1] = ry * c + uy * s;
    models[m + 2] = rz * c + uz * s;
    models[m + 4] = (ux * c - rx * s) * stretch;
    models[m + 5] = (uy * c - ry * s) * stretch;
    models[m + 6] = (uz * c - rz * s) * stretch;
    models[m + 8] = nx * size;
    models[m + 9] = ny * size;
    models[m + 10] = nz * size;
    models[m + 3] = models[m + 7] = models[m + 11] = 0;
    models[m + 12] = at[0] + nx * this.lift;
    models[m + 13] = at[1] + ny * this.lift;
    models[m + 14] = at[2] + nz * this.lift;
    models[m + 15] = 1;
  }
}
const WHITE: Three = [1, 1, 1];
const WHOLE: MarkCell = [1, 1, 0, 0];
const UP: Three = [0, 1, 0];
const NORTH: Three = [0, 0, -1];

/** The card a mark is: a metre square about its middle, looking along z, with its picture's up as y. */
export function markMesh(): MeshData {
  return {
    positions: new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(1),
    emissive: new Float32Array(4),
    uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
    /* The rows of its picture run down it, and its relief was worked out along them: so the second way does as well. */
    tangents: new Float32Array([1, 0, 0, -1, 1, 0, 0, -1, 1, 0, 0, -1, 1, 0, 0, -1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}
