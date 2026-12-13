import { MAX_UINT16_VERTICES } from './indexWidth.ts';
import type { Bounds } from '../math/bounds.ts';
import type { MeshData } from './mesh.ts';

/**
 * Several meshes already on the device as one, by copying their vertices there.
 *
 * **A loader uploads a model twice**: each part as it arrives, so there is something to look at, and
 * then every part that draws alike as one mesh, so there are seven draws rather than 188. The second
 * time packed the same vertices into the same bytes and sent them again, which was a third of the main
 * thread's work in loading a hall of 262,000 triangles. The bytes are already there; only the indices
 * change, each member's moved past the vertices before it.
 *
 * Each backend copies its own buffers and this holds what both have to agree on. **Null is the answer
 * for members laid out differently**: one without tangents beside one with them, or a white mesh beside
 * a red one, whose single colour is a constant rather than a stream (`vertexPacking.ts`). The caller
 * then builds it from the data, as it always did.
 */

/** The members' indices as one list, as narrow as the vertices they name between them allow. */
export function joinIndices(members: readonly MeshData[]): Uint16Array | Uint32Array {
  let vertices = 0;
  let count = 0;
  for (const member of members) {
    vertices += member.positions.length / 3;
    count += member.indices.length;
  }
  /* Padded to whole words where they are narrow, as `compactIndices` pads them. */
  const out =
    vertices > MAX_UINT16_VERTICES ? new Uint32Array(count) : new Uint16Array(count + (count % 2));
  let at = 0;
  let past = 0;
  for (const member of members) {
    const from = member.indices;
    for (let i = 0; i < from.length; i++) out[at + i] = (from[i] as number) + past;
    at += from.length;
    past += member.positions.length / 3;
  }
  return out;
}

/**
 * The bounds `boundsOfPositions` would measure over all of them, into `out`: the boxes joined, then the
 * furthest vertex from the middle of that, which no member's own sphere can say.
 */
export function joinBounds(
  members: readonly { readonly bounds: Bounds }[],
  data: readonly MeshData[],
  out: Bounds,
): Bounds {
  for (let axis = 0; axis < 3; axis++) {
    let least = Infinity;
    let most = -Infinity;
    for (const { bounds } of members) {
      least = Math.min(least, bounds.min[axis] as number);
      most = Math.max(most, bounds.max[axis] as number);
    }
    out.min[axis] = least;
    out.max[axis] = most;
  }
  /* From the box, as that measures it: `centre` holds the same middle rounded to 32 bits. */
  const middle = (axis: number): number =>
    ((out.min[axis] as number) + (out.max[axis] as number)) * 0.5;
  const x = middle(0);
  const y = middle(1);
  const z = middle(2);
  out.centre.set([x, y, z]);
  let furthest = 0;
  for (const { positions } of data) {
    for (let i = 0; i + 2 < positions.length; i += 3) {
      const dx = (positions[i] as number) - x;
      const dy = (positions[i + 1] as number) - y;
      const dz = (positions[i + 2] as number) - z;
      const apart = dx * dx + dy * dy + dz * dz;
      if (apart > furthest) furthest = apart;
    }
  }
  out.radius = Math.sqrt(furthest);
  return out;
}
