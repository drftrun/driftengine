/**
 * Where light comes from, learnt for every part of a level's space before the bake is done, so that rays are sent there.
 *
 * Most of what lights a room comes through a door, a hole or off one bright wall, and a ray sent anywhere finds that once in
 * hundreds. So a few places in each cell of space look all round first, and remember how much came from which of 384 patches of the
 * sky about them, apart for floors, ceilings and walls that face one way or another. Afterwards some rays are picked by that, and every ray is weighed by how likely it was picked, whichever way that
 * happened: the answer stays what it was and only gets there sooner. A cell that learnt nothing useful costs a few rays and no truth.
 *
 * It imports nothing, since threads load it.
 */

/** Patches from straight up to straight down, and round: all of one size, about ten degrees. */
export const DOWN = 16;
export const ROUND = 24;
export const PATCHES = DOWN * ROUND;

export interface GuideData {
  /** The corner of the first cell, how large a cell is, and how many there are each way. */
  readonly corner: readonly [number, number, number];
  readonly cell: number;
  readonly many: readonly [number, number, number];
  /** Which list each cell has for each of the six ways a surface may face, one more than its number, 0 for one nothing is in. */
  readonly lists: Uint32Array;
  /** Running sums over a list's patches, the last always 1; all 0 for a list that found nothing. */
  readonly sums: Float32Array;
}

/** The patch a way goes to. */
export function patchOf(dx: number, dy: number, dz: number): number {
  const down = Math.min(DOWN - 1, Math.max(0, Math.floor((0.5 - dy * 0.5) * DOWN)));
  const round = Math.min(
    ROUND - 1,
    Math.max(0, Math.floor((Math.atan2(dz, dx) / (2 * Math.PI) + 0.5) * ROUND)),
  );
  return down * ROUND + round;
}

/** Which of six ways a surface faces most: right, left, up, down, to us and away. */
export function faced(nx: number, ny: number, nz: number): number {
  const [x, y, z] = [Math.abs(nx), Math.abs(ny), Math.abs(nz)];
  if (y >= x && y >= z) return ny >= 0 ? 2 : 3;
  if (x >= z) return nx >= 0 ? 0 : 1;
  return nz >= 0 ? 4 : 5;
}

export interface Guide {
  /** Ask about a place; answers whether anything is known there. The other two are then about it. */
  at(x: number, y: number, z: number, nx: number, ny: number, nz: number): boolean;
  /** Pick a way by three numbers from 0 to 1, into `dx`, `dy` and `dz`. */
  pick(a: number, b: number, c: number): void;
  /** How likely that way is picked, for each steradian. */
  likely(dx: number, dy: number, dz: number): number;
  dx: number;
  dy: number;
  dz: number;
}

export function createGuide({ corner, cell, many, lists, sums }: GuideData): Guide {
  const each = PATCHES / (4 * Math.PI);
  let base = -1;
  const guide: Guide = {
    dx: 0,
    dy: 1,
    dz: 0,
    at(x, y, z, nx, ny, nz) {
      base = -1;
      const cx = Math.floor((x - corner[0]) / cell);
      const cy = Math.floor((y - corner[1]) / cell);
      const cz = Math.floor((z - corner[2]) / cell);
      if (cx < 0 || cy < 0 || cz < 0 || cx >= many[0] || cy >= many[1] || cz >= many[2])
        return false;
      const list = lists[((cz * many[1] + cy) * many[0] + cx) * 6 + faced(nx, ny, nz)] as number;
      if (list === 0 || sums[list * PATCHES - 1] === 0) return false;
      base = (list - 1) * PATCHES;
      return true;
    },
    pick(a, b, c) {
      let low = 0;
      let high = PATCHES - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if ((sums[base + middle] as number) > a) high = middle;
        else low = middle + 1;
      }
      const y = 1 - (2 * (Math.floor(low / ROUND) + b)) / DOWN;
      const spin = (((low % ROUND) + c) / ROUND - 0.5) * 2 * Math.PI;
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      guide.dx = Math.cos(spin) * flat;
      guide.dy = y;
      guide.dz = Math.sin(spin) * flat;
    },
    likely(dx, dy, dz) {
      const patch = patchOf(dx, dy, dz);
      return (
        ((sums[base + patch] as number) - (patch === 0 ? 0 : (sums[base + patch - 1] as number))) *
        each
      );
    },
  };
  return guide;
}

/** Cells of space there may be at the most: more are made larger. */
const MOST = 60_000;
/** Places a cell looks from. */
export const LOOKS = 12;

export interface GuidePlan {
  readonly corner: readonly [number, number, number];
  readonly cell: number;
  readonly many: readonly [number, number, number];
  readonly lists: Uint32Array;
  /** `LOOKS` places a cell that has any, by their number, the same ones again where there are fewer. */
  readonly looks: Uint32Array;
}

/**
 * Which cells there are and which places look out for each. `places` is `step` numbers a place: where it is, how it faces, and whatever else.
 * A cell is about a tenth of the way across a room: `size` over 40, and never under a quarter of a metre.
 */
export function planGuide(places: Float32Array, step: number, size: number): GuidePlan {
  const count = places.length / step;
  const least = [Infinity, Infinity, Infinity];
  const most = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i++)
    for (let c = 0; c < 3; c++) {
      least[c] = Math.min(least[c]!, places[i * step + c]!);
      most[c] = Math.max(most[c]!, places[i * step + c]!);
    }
  if (count === 0)
    return {
      corner: [0, 0, 0],
      cell: 1,
      many: [0, 0, 0],
      lists: new Uint32Array(0),
      looks: new Uint32Array(0),
    };
  for (let cell = Math.min(2, Math.max(0.25, size / 40)); ; cell *= 1.3) {
    const many = [0, 1, 2].map((c) => Math.floor((most[c]! - least[c]!) / cell) + 1) as [
      number,
      number,
      number,
    ];
    if (many[0] * many[1] * many[2] > 5e6) continue;
    const lists = new Uint32Array(many[0] * many[1] * many[2] * 6);
    const held: number[][] = [];
    /* Every so many-th place, which for a level of millions is still hundreds a cell. */
    const skip = Math.max(1, Math.floor(count / 4e6));
    let isOver = false;
    for (let i = 0; i < count && !isOver; i += skip) {
      const [x, y, z] = [0, 1, 2].map((c) =>
        Math.floor((places[i * step + c]! - least[c]!) / cell),
      ) as [number, number, number];
      const p = i * step;
      const at =
        ((z * many[1] + y) * many[0] + x) * 6 +
        faced(places[p + 3]!, places[p + 4]!, places[p + 5]!);
      if (lists[at] === 0) lists[at] = held.push([]);
      held[lists[at]! - 1]!.push(i);
      isOver = held.length > MOST;
    }
    if (isOver) continue;
    const looks = new Uint32Array(held.length * LOOKS);
    held.forEach((list, k) => {
      for (let j = 0; j < LOOKS; j++)
        looks[k * LOOKS + j] = list[Math.floor(((j + 0.5) / LOOKS) * list.length)]!;
    });
    return { corner: least as unknown as [number, number, number], cell, many, lists, looks };
  }
}

/**
 * What the cells found, as what rays are picked by: every cell takes something of the ones beside it, so that a hole only a
 * neighbour saw is known here too, and every patch something of the ones round it.
 */
export function madeGuide(
  { corner, cell, many, lists }: GuidePlan,
  found: Float32Array,
): GuideData {
  const count = found.length / PATCHES;
  const where = new Uint32Array(count);
  for (let at = 0; at < lists.length; at++) if (lists[at]! > 0) where[lists[at]! - 1] = at;
  const sums = new Float32Array(found.length);
  const mixed = new Float64Array(PATCHES);
  const spread = new Float64Array(PATCHES);
  for (let k = 0; k < count; k++) {
    mixed.fill(0);
    const way = where[k]! % 6;
    const at = Math.floor(where[k]! / 6);
    const x = at % many[0];
    const y = Math.floor(at / many[0]) % many[1];
    const z = Math.floor(at / many[0] / many[1]);
    for (let dz = -1; dz <= 1; dz++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const [cx, cy, cz] = [x + dx, y + dy, z + dz];
          if (cx < 0 || cy < 0 || cz < 0 || cx >= many[0] || cy >= many[1] || cz >= many[2])
            continue;
          const list = lists[((cz * many[1] + cy) * many[0] + cx) * 6 + way]!;
          if (list === 0) continue;
          const share = dx === 0 && dy === 0 && dz === 0 ? 1 : 0.25;
          for (let p = 0; p < PATCHES; p++)
            mixed[p] = mixed[p]! + found[(list - 1) * PATCHES + p]! * share;
        }
    let total = 0;
    for (let p = 0; p < PATCHES; p++) {
      const down = Math.floor(p / ROUND);
      const round = p % ROUND;
      const beside =
        mixed[down * ROUND + ((round + 1) % ROUND)]! +
        mixed[down * ROUND + ((round + ROUND - 1) % ROUND)]! +
        (down > 0 ? mixed[p - ROUND]! : 0) +
        (down < DOWN - 1 ? mixed[p + ROUND]! : 0);
      spread[p] = mixed[p]! + beside * 0.12;
      total += spread[p]!;
    }
    if (total <= 0) continue;
    let sum = 0;
    for (let p = 0; p < PATCHES; p++) {
      sum += spread[p]! / total;
      sums[k * PATCHES + p] = sum;
    }
    sums[(k + 1) * PATCHES - 1] = 1;
  }
  return { corner, cell, many, lists, sums };
}
