/** Which part of a model a line of sight meets first, for a press on its picture. */
import { placed, back, turned } from './matrix.ts';
import type { Model, Triple } from './step.ts';

export interface Touched {
  readonly part: number;
  readonly at: Triple;
  readonly far: number;
}

/** Which part somebody meant who pressed on a picture of the model. */
export function touched(
  model: Model,
  from: ArrayLike<number>,
  toward: ArrayLike<number>,
  skip: (part: number) => boolean = () => false,
): Touched | null {
  let best: { part: number; far: number } | null = null;
  const long = Math.hypot(toward[0]!, toward[1]!, toward[2]!) || 1;
  const way = [toward[0]! / long, toward[1]! / long, toward[2]! / long] as const;
  const eye = [from[0]!, from[1]!, from[2]!] as const;
  model.meshes.forEach((mesh, part) => {
    if (!('positions' in mesh) || skip(part)) return;
    const copies = [
      ...(model.instances ?? []),
      ...(model.regions ?? []).flatMap(({ instances }) => instances),
    ].filter((one) => one.mesh === part);
    const places = copies.flatMap(({ transforms }) =>
      Array.from({ length: transforms.length / 16 }, (_, i) =>
        transforms.subarray(i * 16, i * 16 + 16),
      ),
    );
    for (const place of places.length === 0 ? [null] : places) {
      /* The line taken to where the mesh lies, whose lengths are its own: the share along it is the same in both. */
      const inside = place === null ? null : back(place);
      const [o, d] = inside === null ? [eye, way] : [placed(inside, eye), turned(inside, way)];
      const far = nearest(mesh.positions, mesh.indices, o, d);
      if (far !== null && (best === null || far < best.far)) best = { part, far };
    }
  });
  const found = best as { part: number; far: number } | null;
  return found === null
    ? null
    : { ...found, at: eye.map((x, c) => x + way[c]! * found.far) as unknown as Triple };
}

function nearest(
  p: Float32Array,
  indices: Uint32Array,
  [ox, oy, oz]: readonly number[],
  [dx, dy, dz]: readonly number[],
): number | null {
  let best = Infinity;
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const [ax, ay, az] = [p[a]!, p[a + 1]!, p[a + 2]!];
    const [ux, uy, uz] = [p[b]! - ax, p[b + 1]! - ay, p[b + 2]! - az];
    const [vx, vy, vz] = [p[c]! - ax, p[c + 1]! - ay, p[c + 2]! - az];
    const [px, py, pz] = [dy! * vz - dz! * vy, dz! * vx - dx! * vz, dx! * vy - dy! * vx];
    const det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-18) continue;
    const [tx, ty, tz] = [ox! - ax, oy! - ay, oz! - az];
    const u = (tx * px + ty * py + tz * pz) / det;
    if (u < 0 || u > 1) continue;
    const [qx, qy, qz] = [ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux];
    const v = (dx! * qx + dy! * qy + dz! * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const far = (vx * qx + vy * qy + vz * qz) / det;
    if (far > 1e-6 && far < best) best = far;
  }
  return best === Infinity ? null : best;
}
