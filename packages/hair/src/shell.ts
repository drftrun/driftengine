/** What casts the hair's shadow on everything else, and stands in for it where there are no strands: a ribbon a lock. */
import type { MeshData } from '@driftengine/core';
import { countLocks } from './locks.ts';
import type { HairLocks, HairShape } from './locks.ts';

/**
 * A mesh with one ribbon for each lock, as wide as it is, for a shadow map: a few thousand triangles, where every hair in every lamp's map would
 * be some millions. In the head's own space, as the locks are.
 *
 * **For a shadow and not for the eye.** It is solid, so what is under a thin fringe is in full shade.
 *
 * **`only` is for a cut of thousands**: a ribbon for these locks and none for the rest, each as much wider as there are fewer, and what stays on the head
 * has the head's own shadow. `HairMotion.guides` are the ones to say. `moveShell` wants the same.
 */
export function hairShell(
  locks: HairLocks,
  color: readonly [number, number, number] = [0, 0, 0],
  only?: ArrayLike<number>,
): MeshData {
  const count = only?.length ?? countLocks(locks);
  const { steps } = locks;
  const n = count * steps * 2;
  const mesh = {
    positions: new Float32Array(n * 3),
    normals: new Float32Array(n * 3),
    colors: new Float32Array(n * 3),
    emissive: new Float32Array(n),
    indices: new Uint32Array(count * (steps - 1) * 6),
  };
  for (let i = 0; i < n; i += 1) mesh.colors.set(color, i * 3);
  let o = 0;
  for (let k = 0; k < count; k += 1)
    for (let s = 0; s < steps - 1; s += 1) {
      const a = (k * steps + s) * 2;
      mesh.indices.set([a, a + 1, a + 3, a, a + 3, a + 2], o);
      o += 6;
    }
  moveShell(mesh, locks, locks, only);
  return mesh;
}

/** The same mesh for hair that has moved, written over in place: `now` is its `HairMotion`. */
export function moveShell(
  mesh: MeshData,
  locks: HairLocks,
  now: HairShape,
  only?: ArrayLike<number>,
): void {
  const { steps, wide } = locks;
  const { line, out } = now;
  const { positions, normals } = mesh;
  const all = line.length / (steps * 3);
  const count = only?.length ?? all;
  /* What lies side by side lies over one another as well, so a quarter of them are twice as wide and not four times. */
  const wider = Math.sqrt(all / count);
  for (let r = 0; r < count; r += 1) {
    const k = only === undefined ? r : (only[r] as number);
    for (let s = 0; s < steps; s += 1) {
      const o = (k * steps + s) * 3;
      const [a, b] = [s === 0 ? o : o - 3, s === steps - 1 ? o : o + 3];
      const wx = (line[b] as number) - (line[a] as number);
      const wy = (line[b + 1] as number) - (line[a + 1] as number);
      const wz = (line[b + 2] as number) - (line[a + 2] as number);
      const nx = out[o] as number;
      const ny = out[o + 1] as number;
      const nz = out[o + 2] as number;
      const sx = wy * nz - wz * ny;
      const sy = wz * nx - wx * nz;
      const sz = wx * ny - wy * nx;
      const t = s / (steps - 1);
      const half =
        ((wide[k * 2] as number) * (1 - t) + (wide[k * 2 + 1] as number) * t) * 0.5 * wider;
      const by = half / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
      for (let q = 0; q < 2; q += 1) {
        const p = ((r * steps + s) * 2 + q) * 3;
        const to = q === 0 ? -by : by;
        positions[p] = (line[o] as number) + sx * to;
        positions[p + 1] = (line[o + 1] as number) + sy * to;
        positions[p + 2] = (line[o + 2] as number) + sz * to;
        normals[p] = nx;
        normals[p + 1] = ny;
        normals[p + 2] = nz;
      }
    }
  }
}
