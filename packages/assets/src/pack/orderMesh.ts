/**
 * A mesh in the order a device draws with least work, every vertex's numbers going with it: what `packModel`
 * does to a glTF's streams, for a mesh that goes into a container.
 *
 * Every array is moved by how many numbers it has for a vertex, so an attribute a mesh gains later is moved
 * too and not left behind. A mesh nobody can tell apart by its order, one blended over itself, is the
 * caller's to leave alone.
 */
import type { MeshData } from '@driftengine/drft';

import { followingOrder, metOrder, outsideFirst, shadedPerTriangle } from './order.ts';

/** How much less vertex work a new order has to come to before the old one is given up. */
export const KEPT_ORDER = 0.98;

/** `indices` in an order that follows itself, with its outside first. One already as good is kept. */
export function drawOrder(indices: Uint32Array, positions: Float32Array): Uint32Array {
  const vertices = positions.length / 3;
  const following = followingOrder(indices, vertices);
  const better =
    shadedPerTriangle(following, vertices) < shadedPerTriangle(indices, vertices) * KEPT_ORDER;
  return outsideFirst(better ? following : indices, positions);
}

/** `mesh` with its triangles in that order and its vertices as they are met; one no triangle names goes. */
export function orderMesh(mesh: MeshData): MeshData {
  const vertices = mesh.positions.length / 3;
  const indices = drawOrder(mesh.indices, mesh.positions).slice();
  const old = metOrder(indices, vertices);
  const out: Record<string, unknown> = { ...mesh, indices };
  for (const [name, values] of Object.entries(mesh)) {
    if (!(values instanceof Float32Array)) continue;
    const width = values.length / vertices;
    const moved = new Float32Array(old.length * width);
    for (let v = 0; v < old.length; v++) {
      const from = (old[v] as number) * width;
      for (let k = 0; k < width; k++) moved[v * width + k] = values[from + k] as number;
    }
    out[name] = moved;
  }
  return out as unknown as MeshData;
}
