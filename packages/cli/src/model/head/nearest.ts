/** The nearest place on a surface, asked thousands of times: its triangles in cells, the cells asked outwards until none can be nearer. */
import type { MeshData } from '@driftengine/drft';

export interface Nearest {
  readonly far: number;
  readonly triangle: number;
  /** How much of its second and its third corner that place is. */
  readonly u: number;
  readonly v: number;
}

export function nearestOn(
  { positions: p, indices }: Pick<MeshData, 'positions' | 'indices'>,
  cell: number,
) {
  const cells = new Map<number, number[]>();
  const key = (x: number, y: number, z: number): number =>
    (x + 2048) * 16777216 + (y + 2048) * 4096 + (z + 2048);
  const of = (x: number): number => Math.max(-2048, Math.min(2047, Math.floor(x / cell)));
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]! * 3, indices[t + 1]! * 3, indices[t + 2]! * 3];
    const [lo, hi] = [0, 1, 2].reduce<[number[], number[]]>(
      (all, k) => [
        [...all[0], of(Math.min(p[a + k]!, p[b + k]!, p[c + k]!))],
        [...all[1], of(Math.max(p[a + k]!, p[b + k]!, p[c + k]!))],
      ],
      [[], []],
    );
    for (let x = lo[0]!; x <= hi[0]!; x += 1)
      for (let y = lo[1]!; y <= hi[1]!; y += 1)
        for (let z = lo[2]!; z <= hi[2]!; z += 1) {
          const at = key(x, y, z);
          const own = cells.get(at);
          if (own === undefined) cells.set(at, [t]);
          else own.push(t);
        }
  }
  /** The nearest that is not farther than `most` and faces the way `n` does, or null. */
  return (
    q: readonly [number, number, number],
    n: readonly [number, number, number] | null,
    most: number,
  ): Nearest | null => {
    let best: Nearest | null = null;
    let least = most * most;
    const [cx, cy, cz] = [of(q[0]), of(q[1]), of(q[2])];
    for (let ring = 0; (ring - 1) * cell <= Math.sqrt(least); ring += 1)
      for (let x = -ring; x <= ring; x += 1)
        for (let y = -ring; y <= ring; y += 1)
          for (
            let z = -ring;
            z <= ring;
            z += Math.max(Math.abs(x), Math.abs(y)) === ring || ring === 0 ? 1 : 2 * ring
          )
            for (const t of cells.get(key(cx + x, cy + y, cz + z)) ?? []) {
              const a = indices[t]! * 3;
              const b = indices[t + 1]! * 3;
              const c = indices[t + 2]! * 3;
              const found = onTriangle(q, p, a, b, c);
              if (found >= least) continue;
              if (n !== null && faces(p, a, b, c, n) < 0.35) continue;
              least = found;
              best = { far: Math.sqrt(least), triangle: t / 3, u: on.u, v: on.v };
            }
    return best;
  };
}

function faces(
  p: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
  n: readonly [number, number, number],
): number {
  const [ex, ey, ez] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
  const [gx, gy, gz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
  const [x, y, z] = [ey * gz - ez * gy, ez * gx - ex * gz, ex * gy - ey * gx];
  return (x * n[0] + y * n[1] + z * n[2]) / (Math.hypot(x, y, z) || 1);
}

/** Where on it the nearest place of the triangle last asked is: written over each time, since it is asked millions of times. */
const on = { u: 0, v: 0 };
/** How far the nearest place of one triangle is, squared. */
function onTriangle(
  q: readonly [number, number, number],
  p: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): number {
  const ax = p[a]!;
  const ay = p[a + 1]!;
  const az = p[a + 2]!;
  const ex = p[b]! - ax;
  const ey = p[b + 1]! - ay;
  const ez = p[b + 2]! - az;
  const gx = p[c]! - ax;
  const gy = p[c + 1]! - ay;
  const gz = p[c + 2]! - az;
  const rx = q[0] - ax;
  const ry = q[1] - ay;
  const rz = q[2] - az;
  const ee = ex * ex + ey * ey + ez * ez;
  const eg = ex * gx + ey * gy + ez * gz;
  const gg = gx * gx + gy * gy + gz * gz;
  const re = rx * ex + ry * ey + rz * ez;
  const rg = rx * gx + ry * gy + rz * gz;
  const under = ee * gg - eg * eg || 1e-30;
  let u = (gg * re - eg * rg) / under;
  let v = (ee * rg - eg * re) / under;
  let least = Infinity;
  /* Off its three sides, the nearest is on one of them. */
  if (u < 0 || v < 0 || u + v > 1) {
    const s = Math.max(0, Math.min(1, re / (ee || 1)));
    const t = Math.max(0, Math.min(1, rg / (gg || 1)));
    const k = Math.max(0, Math.min(1, (gg - eg + re - rg) / (ee + gg - 2 * eg || 1)));
    const one = (rx - ex * s) ** 2 + (ry - ey * s) ** 2 + (rz - ez * s) ** 2;
    const two = (rx - gx * t) ** 2 + (ry - gy * t) ** 2 + (rz - gz * t) ** 2;
    const h = 1 - k;
    const three =
      (rx - ex * k - gx * h) ** 2 + (ry - ey * k - gy * h) ** 2 + (rz - ez * k - gz * h) ** 2;
    least = Math.min(one, two, three);
    if (least === one) [u, v] = [s, 0];
    else if (least === two) [u, v] = [0, t];
    else [u, v] = [k, h];
  } else
    least = (rx - ex * u - gx * v) ** 2 + (ry - ey * u - gy * v) ** 2 + (rz - ez * u - gz * v) ** 2;
  on.u = u;
  on.v = v;
  return least;
}
