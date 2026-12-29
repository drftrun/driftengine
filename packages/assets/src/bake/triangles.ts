/** The triangles of a mesh each on its own: where its corners are, which way it looks and how large it is, for whoever asks about them one by one. */

/** Its corners and where it looks, for each triangle: nine numbers, and three. */
export interface Triangles {
  readonly count: number;
  readonly corners: Float64Array;
  readonly normals: Float32Array;
  /** Twice nothing for one that has no size, which is in no cell. */
  readonly areas: Float64Array;
}

/** Every triangle of a mesh, by where its corners are and which way it is wound. */
export function trianglesOf(positions: Float32Array, indices: ArrayLike<number>): Triangles {
  const count = Math.floor(indices.length / 3);
  const corners = new Float64Array(count * 9);
  const normals = new Float32Array(count * 3);
  const areas = new Float64Array(count);
  for (let t = 0; t < count; t += 1) {
    const o = t * 9;
    for (let k = 0; k < 3; k += 1) {
      const from = (indices[t * 3 + k] as number) * 3;
      for (let a = 0; a < 3; a += 1) corners[o + k * 3 + a] = positions[from + a] as number;
    }
    const at = (i: number): number => corners[o + i] as number;
    const [ux, uy, uz] = [at(3) - at(0), at(4) - at(1), at(5) - at(2)];
    const [vx, vy, vz] = [at(6) - at(0), at(7) - at(1), at(8) - at(2)];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.hypot(nx, ny, nz);
    if (!(long > 0) || long === Infinity) continue;
    areas[t] = long / 2;
    normals[t * 3] = nx / long;
    normals[t * 3 + 1] = ny / long;
    normals[t * 3 + 2] = nz / long;
  }
  return { count, corners, normals, areas };
}
