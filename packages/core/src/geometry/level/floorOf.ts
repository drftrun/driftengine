/**
 * How high the floor is anywhere in a place made of triangles, asked from a height: what `looseGround` asks, for a hall out of a model. The highest face under that height that looks up is the floor; where the first one met on the
 * way down looks down, that height was inside a wall.
 *
 * Triangles are kept by the square of ground they are over, so asking a hundred thousand times is not a hundred thousand times all of them. What it gives up is a wall of a single sheet, which has no inside to be in.
 */
import type { MeshData } from '../../render/mesh.ts';

type Shape = Pick<MeshData, 'positions' | 'indices'>;

/** How high the floor of these meshes is at a place, seen from a height, and null where there is none. */
export function floorOf(
  meshes: readonly Shape[],
  from = Infinity,
): (x: number, z: number) => number | null {
  let [x0, z0, x1, z1, count] = [Infinity, Infinity, -Infinity, -Infinity, 0];
  for (const { positions: p, indices } of meshes) {
    count += indices.length / 3;
    for (let i = 0; i < p.length; i += 3) {
      x0 = Math.min(x0, p[i] as number);
      x1 = Math.max(x1, p[i] as number);
      z0 = Math.min(z0, p[i + 2] as number);
      z1 = Math.max(z1, p[i + 2] as number);
    }
  }
  if (count === 0) return () => null;
  const side = Math.max(0.05, Math.sqrt(((x1 - x0) * (z1 - z0)) / Math.min(40_000, count)));
  const [wide, long] = [Math.floor((x1 - x0) / side) + 1, Math.floor((z1 - z0) / side) + 1];
  const over: number[][] = Array.from({ length: wide * long }, () => []);
  const rows = new Float64Array(count * 9);
  let at = 0;
  const column = (value: number): number =>
    Math.max(0, Math.min(wide - 1, Math.floor((value - x0) / side)));
  const row = (value: number): number =>
    Math.max(0, Math.min(long - 1, Math.floor((value - z0) / side)));
  for (const { positions: p, indices } of meshes)
    for (let t = 0; t < indices.length; t += 3, at += 9) {
      for (let k = 0; k < 3; k += 1)
        for (let c = 0; c < 3; c += 1)
          rows[at + k * 3 + c] = p[(indices[t + k] as number) * 3 + c] as number;
      const [ax, bx, cx] = [rows[at], rows[at + 3], rows[at + 6]] as [number, number, number];
      const [az, bz, cz] = [rows[at + 2], rows[at + 5], rows[at + 8]] as [number, number, number];
      for (let k = row(Math.min(az, bz, cz)); k <= row(Math.max(az, bz, cz)); k += 1)
        for (let i = column(Math.min(ax, bx, cx)); i <= column(Math.max(ax, bx, cx)); i += 1)
          (over[k * wide + i] as number[]).push(at);
    }
  return (x, z) => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return null;
    let high = -Infinity;
    let isUp = false;
    for (const t of over[row(z) * wide + column(x)] as number[]) {
      const [ax, ay, az] = [rows[t], rows[t + 1], rows[t + 2]] as [number, number, number];
      const [ux, uz] = [(rows[t + 3] as number) - ax, (rows[t + 5] as number) - az];
      const [vx, vz] = [(rows[t + 6] as number) - ax, (rows[t + 8] as number) - az];
      /* Twice what it covers of the ground: over nought it looks up, and an upright one covers none. */
      const covers = uz * vx - ux * vz;
      if (Math.abs(covers) < 1e-12) continue;
      const [px, pz] = [x - ax, z - az];
      const b = (pz * vx - px * vz) / covers;
      const c = (uz * px - ux * pz) / covers;
      if (b < -1e-6 || c < -1e-6 || b + c > 1 + 1e-6) continue;
      const y = ay + b * ((rows[t + 4] as number) - ay) + c * ((rows[t + 7] as number) - ay);
      if (y > from || y < high || (y === high && isUp)) continue;
      [high, isUp] = [y, covers > 0];
    }
    return high === -Infinity ? null : isUp ? high : Infinity;
  };
}
