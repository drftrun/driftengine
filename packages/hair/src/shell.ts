/** What casts the hair's shadow on everything else, and stands in for it where there are no strands: a ribbon a lock. */
import { boundsOfBox } from '@driftengine/core';
import type { Bounds, MeshData } from '@driftengine/core';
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

/**
 * The same mesh for hair that has moved, written over in place: `now` is its `HairMotion`.
 *
 * `bounds` is filled with the box it is in, found on the way. **Hand it to `updateMesh` with the positions**, which otherwise goes over all of them twice more to find it. A shell that is in shadow maps and in no picture needs no
 * normals there: leave them out, and half as much is uploaded.
 */
export function moveShell(
  mesh: MeshData,
  locks: HairLocks,
  now: HairShape,
  only?: ArrayLike<number>,
  bounds?: Bounds,
): void {
  const { steps, wide } = locks;
  const { line, out } = now;
  const { positions, normals } = mesh;
  const all = line.length / (steps * 3);
  const count = only?.length ?? all;
  /* What lies side by side lies over one another as well, so a quarter of them are twice as wide and not four times. */
  const wider = Math.sqrt(all / count);
  let most = 0;
  let x0 = line[0] ?? 0;
  let y0 = line[1] ?? 0;
  let z0 = line[2] ?? 0;
  let x1 = x0;
  let y1 = y0;
  let z1 = z0;
  let p = 0;
  for (let r = 0; r < count; r += 1) {
    const k = only === undefined ? r : (only[r] as number);
    const near = wide[k * 2] as number;
    const far = wide[k * 2 + 1] as number;
    const thins = (far - near) / (steps - 1);
    if (near > most) most = near;
    if (far > most) most = far;
    const first = k * steps * 3;
    const last = first + (steps - 1) * 3;
    for (let s = 0, o = first; s < steps; s += 1, o += 3) {
      const a = o === first ? o : o - 3;
      const b = o === last ? o : o + 3;
      const wx = (line[b] as number) - (line[a] as number);
      const wy = (line[b + 1] as number) - (line[a + 1] as number);
      const wz = (line[b + 2] as number) - (line[a + 2] as number);
      const nx = out[o] as number;
      const ny = out[o + 1] as number;
      const nz = out[o + 2] as number;
      let sx = wy * nz - wz * ny;
      let sy = wz * nx - wx * nz;
      let sz = wx * ny - wy * nx;
      const by = ((near + thins * s) * 0.5 * wider) / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
      sx *= by;
      sy *= by;
      sz *= by;
      const x = line[o] as number;
      const y = line[o + 1] as number;
      const z = line[o + 2] as number;
      positions[p] = x - sx;
      positions[p + 1] = y - sy;
      positions[p + 2] = z - sz;
      positions[p + 3] = x + sx;
      positions[p + 4] = y + sy;
      positions[p + 5] = z + sz;
      normals[p] = normals[p + 3] = nx;
      normals[p + 1] = normals[p + 4] = ny;
      normals[p + 2] = normals[p + 5] = nz;
      p += 6;
      if (x < x0) x0 = x;
      else if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      else if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      else if (z > z1) z1 = z;
    }
  }
  /* By half as much as the widest of them to every side. */
  const by = most * 0.5 * wider;
  if (bounds !== undefined)
    boundsOfBox(x0 - by, y0 - by, z0 - by, x1 + by, y1 + by, z1 + by, bounds);
}
