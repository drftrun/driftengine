/**
 * A shape as a distance, and a surface made of one.
 *
 * A body built from tubes shows its joints: where an arm meets a shoulder there is a seam no light forgives. A distance
 * blends, so the surface that comes out of it is one skin from the fingers to the heels, and a garment is the same
 * shape a centimetre further out and cut where it ends.
 */

/** A part of a body: a limb that tapers, or an egg, and the joint that carries it. */
export interface Part {
  readonly joint: number;
  /** One end and the other, the same for an egg. */
  readonly a: readonly [number, number, number];
  readonly b: readonly [number, number, number];
  /** How thick at each end. For an egg, its three halves over x, y and z. */
  readonly r: readonly [number, number, number];
  readonly egg: boolean;
  /** An egg's turn about z, as a sine and a cosine. */
  readonly sin: number;
  readonly cos: number;
  /** How softly it runs into the parts before it, in metres. */
  readonly soft: number;
}

export function distanceTo(part: Part, x: number, y: number, z: number): number {
  const { a, b, r } = part;
  if (part.egg) {
    const dx = x - a[0];
    const dy = y - a[1];
    const px = (dx * part.cos + dy * part.sin) / r[0];
    const py = (dy * part.cos - dx * part.sin) / r[1];
    const pz = (z - a[2]) / r[2];
    const k = Math.sqrt(px * px + py * py + pz * pz);
    const g = Math.sqrt((px / r[0]) ** 2 + (py / r[1]) ** 2 + (pz / r[2]) ** 2);
    return g < 1e-9 ? -Math.min(r[0], r[1], r[2]) : (k * (k - 1)) / g;
  }
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const length = bx * bx + by * by + bz * bz;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / length));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r[0] + (r[1] - r[0]) * t);
}

/** Two shapes as one, with the crease between them filled over `soft` metres. */
export function joined(a: number, b: number, soft: number): number {
  const h = Math.max(0, soft - Math.abs(a - b)) / soft;
  return Math.min(a, b) - (h * h * soft) / 4;
}

/**
 * Parts as one shape, of which only the near ones are asked. A point on a hand is told nothing by a knee, and a body is
 * forty parts: before a block of points is looked at, `focus` finds the few that can reach it.
 */
export class Blend {
  private near: readonly Part[];

  constructor(readonly parts: readonly Part[]) {
    this.near = parts;
  }

  focus(x: number, y: number, z: number, r: number): void {
    const from = this.parts.map((part) => distanceTo(part, x, y, z));
    const least = Math.min(...from);
    this.near = this.parts.filter((part, i) => (from[i] as number) < least + part.soft + 2.4 * r);
  }

  readonly at = (x: number, y: number, z: number): number => distanceOf(this.near, x, y, z);
}

export function distanceOf(parts: readonly Part[], x: number, y: number, z: number): number {
  let d = Infinity;
  for (const part of parts) {
    const one = distanceTo(part, x, y, z);
    d = d === Infinity ? one : joined(d, one, part.soft);
  }
  return d;
}

export type Distance = (x: number, y: number, z: number) => number;

export interface Surface {
  readonly positions: number[];
  readonly normals: number[];
  readonly indices: number[];
}

/**
 * The surface where a distance is nought, over a box cut into cells of one size.
 *
 * A point in each cell the surface passes through, at the middle of where it crosses the cell's edges, and a square
 * between the four cells around each edge that is crossed. It gives rounder and fewer triangles than the method that
 * puts points on the edges, and what it gives up is a sharp corner smaller than a cell, which no body has.
 *
 * `shade` is the distance it is lit by, where that is another: a gap no wider than a cell is a dark hole by its own.
 */
export function surfaceOf(
  field: Distance,
  low: readonly [number, number, number],
  high: readonly [number, number, number],
  cell: number,
  focus: (x: number, y: number, z: number, r: number) => void = () => undefined,
  shade: Distance = field,
): Surface {
  const [nx, ny, nz] = [0, 1, 2].map(
    (k) => Math.ceil(((high[k] as number) - (low[k] as number)) / cell) + 1,
  ) as [number, number, number];
  const held = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  /* Four cells at a time first: a block whose middle is further from the surface than its own corner has none of it. */
  const block = 4;
  const around = cell * (block / 2) * 1.75;
  const passed: number[] = [];
  const each = (visit: (i: number, j: number, k: number) => void): void => {
    for (let k = 0; k < nz; k += block)
      for (let j = 0; j < ny; j += block) for (let i = 0; i < nx; i += block) visit(i, j, k);
  };
  each((i, j, k) => {
    const half = (block - 1) / 2;
    const [x, y, z] = [
      low[0] + (i + half) * cell,
      low[1] + (j + half) * cell,
      low[2] + (k + half) * cell,
    ];
    focus(x, y, z, around + cell);
    const d = field(x, y, z);
    const empty = Math.abs(d) > cell * block * 0.9 + cell * 1.5;
    if (!empty) passed.push(i, j, k);
    for (let c = k; c < Math.min(nz, k + block); c += 1)
      for (let b = j; b < Math.min(ny, j + block); b += 1)
        for (let a = i; a < Math.min(nx, i + block); a += 1)
          held[at(a, b, c)] = empty
            ? d
            : field(low[0] + a * cell, low[1] + b * cell, low[2] + c * cell);
  });

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const point = new Int32Array(nx * ny * nz).fill(-1);
  const eps = cell * 0.4;
  const vertex = (i: number, j: number, k: number): void => {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let n = 0;
    for (let edge = 0; edge < 12; edge += 1) {
      const axis = edge >> 2;
      const [u, v] = [edge & 1, (edge >> 1) & 1];
      const [a0, b0, c0] = axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0];
      const d0 = held[at(i + a0, j + b0, k + c0)] as number;
      const d1 = held[
        at(
          i + a0 + (axis === 0 ? 1 : 0),
          j + b0 + (axis === 1 ? 1 : 0),
          k + c0 + (axis === 2 ? 1 : 0),
        )
      ] as number;
      if (d0 < 0 === d1 < 0) continue;
      const t = d0 / (d0 - d1);
      sx += a0 + (axis === 0 ? t : 0);
      sy += b0 + (axis === 1 ? t : 0);
      sz += c0 + (axis === 2 ? t : 0);
      n += 1;
    }
    if (n === 0) return;
    const x = low[0] + (i + sx / n) * cell;
    const y = low[1] + (j + sy / n) * cell;
    const z = low[2] + (k + sz / n) * cell;
    point[at(i, j, k)] = positions.length / 3;
    positions.push(x, y, z);
    const gx = shade(x + eps, y, z) - shade(x - eps, y, z);
    const gy = shade(x, y + eps, z) - shade(x, y - eps, z);
    const gz = shade(x, y, z + eps) - shade(x, y, z - eps);
    const length = Math.hypot(gx, gy, gz) || 1;
    normals.push(gx / length, gy / length, gz / length);
  };
  /* A block next to one the surface passes through may hold a cell it only just enters, so its neighbours' edge counts. */
  for (let p = 0; p < passed.length; p += 3) {
    const [i, j, k] = [passed[p] as number, passed[p + 1] as number, passed[p + 2] as number];
    const half = (block - 1) / 2;
    focus(
      low[0] + (i + half) * cell,
      low[1] + (j + half) * cell,
      low[2] + (k + half) * cell,
      around + cell,
    );
    for (let c = k; c < Math.min(nz - 1, k + block); c += 1)
      for (let b = j; b < Math.min(ny - 1, j + block); b += 1)
        for (let a = i; a < Math.min(nx - 1, i + block); a += 1) vertex(a, b, c);
  }

  const square = (a: number, b: number, c: number, d: number, turned: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (turned) indices.push(a, c, b, b, c, d);
    else indices.push(a, b, c, b, d, c);
  };
  const p = (a: number, b: number, c: number): number => point[at(a, b, c)] as number;
  for (let k = 1; k < nz - 1; k += 1)
    for (let j = 1; j < ny - 1; j += 1)
      for (let i = 1; i < nx - 1; i += 1) {
        const inside = (held[at(i, j, k)] as number) < 0;
        if (inside !== (held[at(i + 1, j, k)] as number) < 0)
          square(p(i, j - 1, k - 1), p(i, j, k - 1), p(i, j - 1, k), p(i, j, k), !inside);
        if (inside !== (held[at(i, j + 1, k)] as number) < 0)
          square(p(i - 1, j, k - 1), p(i - 1, j, k), p(i, j, k - 1), p(i, j, k), !inside);
        if (inside !== (held[at(i, j, k + 1)] as number) < 0)
          square(p(i - 1, j - 1, k), p(i, j - 1, k), p(i - 1, j, k), p(i, j, k), !inside);
      }
  return { positions, normals, indices };
}
