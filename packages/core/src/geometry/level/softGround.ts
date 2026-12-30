/**
 * Ground that remembers: snow, sand or mud that a foot, a wheel or a body presses in, with what it pushed out standing round it as a rim, and that slowly fills again.
 *
 * It lies in squares, and each is a mesh of its own that is written again only while something in it changes, so a field nobody walks on costs what still ground costs. **What is pressed is asked for where it is drawn from**: `heightAt`
 * answers a foot, a rule and a camera with the ground they see, and it is the same for the same presses in the same steps.
 *
 * What it gives up is an overhang and anything finer than its step. What would make it wrong is a print that has to show the tread of a sole: that is a mark (`Marks`) laid in the hollow this makes.
 *
 * ```ts
 * const snow = new SoftGround({ min: [0, 0], max: [20, 20], heightAt: () => 0, deep: 0.18, fillSec: 120 });
 * const meshes = snow.tiles.map((tile) => renderer.createMesh(tile.mesh, { dynamic: true }));
 * // where a foot comes down, and once a step
 * snow.press(x, z, 0.14, 0.1);
 * snow.update(dt);
 * snow.tiles.forEach((tile, i) => tile.take() && renderer.updateMesh(meshes[i], tile.mesh.positions, tile.mesh.normals));
 * ```
 */
import type { MeshData } from '../../render/mesh.ts';

/** How large it is, how deep, and how fast it forgets. */
export interface SoftGroundOptions {
  readonly min: readonly [number, number];
  readonly max: readonly [number, number];
  /** How high it lies untouched, or null where there is none. */
  heightAt(x: number, z: number): number | null;
  /** How far it can be pressed in: a number, or by the place, as `LooseGround.depthAt` answers it. 0.15 m where absent. */
  readonly deep?: number | ((x: number, z: number) => number);
  /** Metres from one of its points to the next: 0.07 where absent. */
  readonly step?: number;
  /** How much of what is pushed out stands round it, 0 to 1: 0.5 where absent. Snow packs and leaves little, mud leaves most of it. */
  readonly rim?: number;
  /** Seconds in which two thirds of a hollow fill again: never where absent. */
  readonly fillSec?: number;
  readonly colour?: readonly [number, number, number];
  /** Points a side of one square: 32 where absent. */
  readonly square?: number;
}

/** One square of it, as a mesh that is written over. */
export interface SoftTile {
  readonly mesh: MeshData;
  /** Whether it is another than when this was last asked. */
  take(): boolean;
}
interface Tile extends SoftTile {
  readonly i0: number;
  readonly k0: number;
  readonly wide: number;
  readonly long: number;
  /** Pressed since it was last written; written since it was last taken. */
  isChanged: boolean;
  isFresh: boolean;
  /** Whether anything in it is still filling, and seconds since it was written while it did. */
  isAwake: boolean;
  since: number;
}
/** Below this it is as good as filled. */
const STILL = 0.0004;
/** Seconds between two pictures of ground that is only filling: nobody sees a tenth of a millimetre. */
const UNSEEN = 0.2;

/** Ground that is pressed in by what stands on it, and fills again. */
export class SoftGround {
  readonly tiles: readonly SoftTile[];
  private readonly own: readonly Tile[];
  private readonly nx: number;
  private readonly nz: number;
  private readonly dx: number;
  private readonly dz: number;
  private readonly base: Float32Array;
  private readonly most: Float32Array;
  /** How far each point is from where it lay: under nought pressed in, over it pushed up. */
  private readonly off: Float32Array;
  private readonly rim: number;
  private readonly fillSec: number;
  private readonly side: number;
  private readonly across: number;

  constructor(private readonly options: SoftGroundOptions) {
    const {
      min,
      max,
      heightAt,
      deep = 0.15,
      step = 0.07,
      rim = 0.5,
      fillSec = Infinity,
      colour = [0.8, 0.82, 0.86],
      square = 32,
    } = options;
    this.nx = Math.max(1, Math.ceil((max[0] - min[0]) / step)) + 1;
    this.nz = Math.max(1, Math.ceil((max[1] - min[1]) / step)) + 1;
    const { nx, nz } = this;
    this.dx = (max[0] - min[0]) / (nx - 1);
    this.dz = (max[1] - min[1]) / (nz - 1);
    [this.rim, this.fillSec, this.side] = [
      Math.max(0, Math.min(1, rim)),
      fillSec,
      Math.max(2, square),
    ];
    this.base = new Float32Array(nx * nz);
    this.most = new Float32Array(nx * nz);
    this.off = new Float32Array(nx * nz);
    for (let k = 0; k < nz; k += 1)
      for (let i = 0; i < nx; i += 1) {
        const [x, z] = [min[0] + i * this.dx, min[1] + k * this.dz];
        this.base[k * nx + i] = heightAt(x, z) ?? NaN;
        this.most[k * nx + i] = Math.max(0, typeof deep === 'number' ? deep : deep(x, z));
      }
    const own: Tile[] = [];
    this.across = Math.ceil((nx - 1) / this.side);
    for (let k0 = 0; k0 < nz - 1; k0 += this.side)
      for (let i0 = 0; i0 < nx - 1; i0 += this.side) own.push(this.tile(i0, k0, colour));
    this.own = this.tiles = own;
    for (const tile of own) this.write(tile);
  }

  /** Something round comes down here, so deep and so wide: `depth` metres in, less where there is not that much of it. */
  press(x: number, z: number, radius: number, depth: number): void {
    this.drag(x, z, x, z, radius, depth);
  }

  /** The same from one place to another: a wheel in one step, a body that is pulled. */
  drag(x0: number, z0: number, x1: number, z1: number, radius: number, depth: number): void {
    const { nx, nz, dx, dz, off, most, base } = this;
    const [minX, minZ] = this.options.min;
    /* What is pushed out stands in a ring half as wide again, and is as much as was in the hollow: 0.55 of a cylinder. */
    const far = radius * 1.7;
    const high = (depth * this.rim * 0.55) / (1.7 * 1.7 - 1) / 0.45;
    const [i0, i1] = [
      Math.max(0, Math.floor((Math.min(x0, x1) - far - minX) / dx)),
      Math.min(nx - 1, Math.ceil((Math.max(x0, x1) + far - minX) / dx)),
    ];
    const [k0, k1] = [
      Math.max(0, Math.floor((Math.min(z0, z1) - far - minZ) / dz)),
      Math.min(nz - 1, Math.ceil((Math.max(z0, z1) + far - minZ) / dz)),
    ];
    if (i0 > i1 || k0 > k1) return;
    const [lx, lz] = [x1 - x0, z1 - z0];
    const long = lx * lx + lz * lz;
    for (let k = k0; k <= k1; k += 1)
      for (let i = i0; i <= i1; i += 1) {
        const n = k * nx + i;
        if (Number.isNaN(base[n] as number)) continue;
        const [px, pz] = [minX + i * dx - x0, minZ + k * dz - z0];
        const t = long === 0 ? 0 : Math.max(0, Math.min(1, (px * lx + pz * lz) / long));
        const r = Math.hypot(px - t * lx, pz - t * lz) / radius;
        const is = off[n] as number;
        if (r < 1) {
          /* Flat below, and up at its side. What is pressed deeper already stays that. */
          const goes = -Math.min(most[n] as number, depth * (1 - soft((r - 0.55) / 0.45)));
          off[n] = Math.min(is, goes);
        } else if (r < 1.7 && is > -STILL) {
          const lump =
            high *
            soft((r - 1) / 0.18) *
            (1 - soft((r - 1.18) / 0.52)) *
            Math.min(1, (most[n] as number) / Math.max(1e-6, depth));
          off[n] = Math.max(is, lump);
        }
      }
    this.wake(i0, i1, k0, k1);
  }

  /** Once a step: hollows fill and rims sink. */
  update(dtSec: number): void {
    if (this.fillSec === Infinity) return;
    const { nx, nz, off } = this;
    const left = Math.exp(-dtSec / this.fillSec);
    for (const tile of this.own) {
      if (!tile.isAwake) continue;
      let isAwake = false;
      /* A point on the seam of two squares is the later one's, or it would fill twice as fast. */
      const [i1, k1] = [
        Math.min(tile.i0 + tile.wide - 1, nx - 1),
        Math.min(tile.k0 + tile.long - 1, nz - 1),
      ];
      for (let k = tile.k0; k < k1 || (k === k1 && k === nz - 1); k += 1)
        for (let i = tile.i0; i < i1 || (i === i1 && i === nx - 1); i += 1) {
          const n = k * nx + i;
          const is = (off[n] as number) * left;
          off[n] = Math.abs(is) < STILL ? 0 : is;
          isAwake ||= off[n] !== 0;
        }
      tile.isAwake = isAwake;
      tile.since += dtSec;
      if (tile.since >= UNSEEN || !isAwake) this.wake(tile.i0, i1, tile.k0, k1, false);
    }
    this.flush();
  }

  /** How high it is there now, pressed in or not; null where there is none. */
  heightAt(x: number, z: number): number | null {
    const at = this.sample(x, z, true);
    return Number.isNaN(at) ? null : at;
  }
  /** How far it is pressed in there, or pushed up: under nought, or over. */
  pressedAt(x: number, z: number): number {
    const at = this.sample(x, z, false);
    return Number.isNaN(at) ? 0 : at;
  }

  private sample(x: number, z: number, isWhole: boolean): number {
    const { nx, nz, dx, dz, off, base } = this;
    const [u, v] = [(x - this.options.min[0]) / dx, (z - this.options.min[1]) / dz];
    if (u < 0 || v < 0 || u > nx - 1 || v > nz - 1) return NaN;
    const [i, k] = [Math.min(nx - 2, Math.floor(u)), Math.min(nz - 2, Math.floor(v))];
    const at = (a: number, b: number): number => {
      const n = (k + b) * nx + i + a;
      return (off[n] as number) + (isWhole ? (base[n] as number) : 0);
    };
    const near = at(0, 0) + (at(1, 0) - at(0, 0)) * (u - i);
    return near + (at(0, 1) + (at(1, 1) - at(0, 1)) * (u - i) - near) * (v - k);
  }

  /** The squares that have any of these points, or one beside them that they lean on. */
  private wake(i0: number, i1: number, k0: number, k1: number, isPressed = true): void {
    const { side, across } = this;
    const rows = this.own.length / across;
    for (
      let r = Math.max(0, Math.floor((k0 - 1) / side));
      r <= Math.min(rows - 1, Math.floor((k1 + 1) / side));
      r += 1
    )
      for (
        let c = Math.max(0, Math.floor((i0 - 1) / side));
        c <= Math.min(across - 1, Math.floor((i1 + 1) / side));
        c += 1
      ) {
        const tile = this.own[r * across + c] as Tile;
        tile.isChanged = true;
        if (isPressed) tile.isAwake = true;
      }
    if (isPressed) this.flush();
  }
  private flush(): void {
    for (const tile of this.own) if (tile.isChanged) this.write(tile);
  }

  private tile(i0: number, k0: number, colour: readonly [number, number, number]): Tile {
    const { nx, nz, side, dx, dz, base } = this;
    const [wide, long] = [Math.min(side, nx - 1 - i0) + 1, Math.min(side, nz - 1 - k0) + 1];
    const count = wide * long;
    const mesh = {
      positions: new Float32Array(count * 3),
      normals: new Float32Array(count * 3),
      colors: new Float32Array(count * 3),
      emissive: new Float32Array(count),
      uvs: new Float32Array(count * 2),
      indices: new Uint32Array(0),
    };
    const indices: number[] = [];
    const isThere = (a: number, b: number): boolean =>
      !Number.isNaN(base[(k0 + b) * nx + i0 + a] as number);
    for (let b = 0; b < long; b += 1)
      for (let a = 0; a < wide; a += 1) {
        const v = b * wide + a;
        const [x, z] = [this.options.min[0] + (i0 + a) * dx, this.options.min[1] + (k0 + b) * dz];
        mesh.positions.set([x, 0, z], v * 3);
        mesh.uvs.set([x, z], v * 2);
        mesh.colors.set(colour, v * 3);
        if (
          a + 1 < wide &&
          b + 1 < long &&
          isThere(a, b) &&
          isThere(a + 1, b) &&
          isThere(a, b + 1) &&
          isThere(a + 1, b + 1)
        )
          indices.push(v, v + wide, v + wide + 1, v, v + wide + 1, v + 1);
      }
    const tile: Tile = {
      mesh: { ...mesh, indices: Uint32Array.from(indices) },
      i0,
      k0,
      wide,
      long,
      isChanged: false,
      isFresh: false,
      isAwake: false,
      since: 0,
      take: () => {
        const is = tile.isFresh;
        tile.isFresh = false;
        return is;
      },
    };
    return tile;
  }
  private write(tile: Tile): void {
    const { nx, nz, dx, dz, base, off } = this;
    const { positions, normals } = tile.mesh;
    const at = (i: number, k: number, own: number): number => {
      const n = Math.max(0, Math.min(nz - 1, k)) * nx + Math.max(0, Math.min(nx - 1, i));
      const is = (base[n] as number) + (off[n] as number);
      return Number.isNaN(is) ? own : is;
    };
    for (let b = 0; b < tile.long; b += 1)
      for (let a = 0; a < tile.wide; a += 1) {
        const v = (b * tile.wide + a) * 3;
        const [i, k] = [tile.i0 + a, tile.k0 + b];
        const own = at(i, k, 0);
        positions[v + 1] = own;
        /* From the whole field and not from the square, so two that meet are lit alike along the seam. */
        const sx = (at(i + 1, k, own) - at(i - 1, k, own)) / (2 * dx);
        const sz = (at(i, k + 1, own) - at(i, k - 1, own)) / (2 * dz);
        const l = 1 / Math.sqrt(sx * sx + 1 + sz * sz);
        normals[v] = -sx * l;
        normals[v + 1] = l;
        normals[v + 2] = -sz * l;
      }
    tile.isChanged = false;
    tile.isFresh = true;
    tile.since = 0;
  }
}
const soft = (x: number): number => {
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * (3 - 2 * t);
};
