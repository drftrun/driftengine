/**
 * The body before anything was put on it, kept with the model: what is under trousers is taken out, and a shirt that goes over them is cut from the hips that are under them.
 *
 * It is a body's places, what they hang from and its triangles, and no more: about half a megabyte of a person. What would make it wrong is a step that moves the skin itself, a body scaled or posed anew: that is done before anybody is dressed.
 */
import type { DrftData, MeshData } from '@driftengine/drft';

const NAME = 'body before clothes';
const isOf = (one: DrftData): boolean => one.name.startsWith(NAME);

export function keptBody(data: readonly DrftData[] | undefined, body: MeshData): DrftData[] {
  const { positions, indices, joints, weights } = body;
  return [
    ...(data ?? []).filter((one) => !isOf(one)),
    { name: `${NAME}: places`, values: positions, width: 3 },
    { name: `${NAME}: triangles`, values: Uint32Array.from(indices), width: 3 },
    { name: `${NAME}: joints`, values: Uint16Array.from(joints!), width: 4 },
    { name: `${NAME}: weights`, values: weights!, width: 4 },
  ];
}

export function bodyKept(data: readonly DrftData[] | undefined): MeshData | null {
  const [positions, indices, joints, weights] = ['places', 'triangles', 'joints', 'weights'].map(
    (what) => data?.find((one) => one.name === `${NAME}: ${what}`)?.values,
  );
  if (!(positions instanceof Float32Array) || !(indices instanceof Uint32Array)) return null;
  if (joints === undefined || typeof joints === 'string' || !(weights instanceof Float32Array))
    return null;
  const corners = positions.length / 3;
  /* Which way each corner faces is read off the triangles. */
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const e = [0, 1, 2].map((k) => positions[b + k]! - positions[a + k]!) as [
      number,
      number,
      number,
    ];
    const g = [0, 1, 2].map((k) => positions[c + k]! - positions[a + k]!) as [
      number,
      number,
      number,
    ];
    const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) normals[v + k]! += n[k]!;
  }
  return {
    positions,
    normals,
    colors: new Float32Array(corners * 3).fill(1),
    emissive: new Float32Array(corners),
    indices,
    joints: Float32Array.from(joints),
    weights,
  };
}
