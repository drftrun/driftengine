/** Rooms and sheets the tests light. */
import type { MeshData } from '@driftengine/drft';
import type { BakeMaterial, BakeMesh } from '../src/scene.ts';

/** A rectangle from a corner along two ways, facing where they turn from the one to the other. */
export function sheet(
  corner: number[],
  u: number[],
  v: number[],
  color: number[] = [0.5, 0.5, 0.5],
): MeshData {
  const at = (s: number, t: number): number[] => corner.map((x, c) => x + u[c]! * s + v[c]! * t);
  const n = [
    u[1]! * v[2]! - u[2]! * v[1]!,
    u[2]! * v[0]! - u[0]! * v[2]!,
    u[0]! * v[1]! - u[1]! * v[0]!,
  ];
  const long = Math.hypot(...n);
  return {
    positions: Float32Array.from([...at(0, 0), ...at(1, 0), ...at(1, 1), ...at(0, 1)]),
    normals: Float32Array.from(Array.from({ length: 4 }, () => n.map((x) => x / long)).flat()),
    colors: Float32Array.from(Array.from({ length: 4 }, () => color).flat()),
    emissive: new Float32Array(4),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}
/** A room seen from the inside: every wall faces in. */
export const room = (
  x: number,
  y: number,
  z: number,
  material?: BakeMaterial,
  color?: number[],
): BakeMesh[] =>
  [
    sheet([0, 0, 0], [0, 0, z], [x, 0, 0], color),
    sheet([0, y, 0], [x, 0, 0], [0, 0, z], color),
    sheet([0, 0, 0], [x, 0, 0], [0, y, 0], color),
    sheet([x, 0, z], [-x, 0, 0], [0, y, 0], color),
    sheet([0, 0, z], [0, 0, -z], [0, y, 0], color),
    sheet([x, 0, 0], [0, 0, z], [0, y, 0], color),
  ].map((mesh) => ({ mesh, ...(material === undefined ? {} : { material }) }));
