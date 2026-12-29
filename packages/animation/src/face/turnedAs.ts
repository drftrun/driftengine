/** A skin with its points elsewhere, and its surface turned as they were moved: its normals, and its tangents where it has any. */
import { morphNormals } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';

/**
 * Each normal is turned as the triangles round it are and not made anew, so one that a modeller set stays theirs, a seam stays closed, and where nothing
 * moved nothing changes.
 */
export function turnedAs(skin: MeshData, positions: Float32Array): MeshData {
  const { normals, indices, tangents } = skin;
  const by = positions.map((x, k) => x - (skin.positions[k] as number));
  const [turn] = morphNormals([
    { positions: skin.positions, normals, indices, morphTargets: by, morphTargetCount: 1 },
  ]);
  const turned = Float32Array.from(normals);
  for (let v = 0; v < turned.length; v += 3) {
    const n = [0, 1, 2].map((c) => (normals[v + c] as number) + (turn?.[v + c] ?? 0));
    if (n.every((x, c) => x === normals[v + c])) continue;
    const long = Math.hypot(...n) || 1;
    for (let c = 0; c < 3; c += 1) turned[v + c] = (n[c] as number) / long;
  }
  const made = { ...skin, positions, normals: turned };
  if (tangents === undefined) return made;
  /* Along the picture as before, and square to the surface again. */
  const along = Float32Array.from(tangents);
  for (let v = 0; v < along.length / 4; v += 1) {
    const n = turned.subarray(v * 3, v * 3 + 3);
    const t = along.subarray(v * 4, v * 4 + 3);
    const off = [0, 1, 2].reduce((sum, c) => sum + (n[c] as number) * (t[c] as number), 0);
    const flat = Array.from(t, (x, c) => x - off * (n[c] as number));
    const long = Math.hypot(...flat);
    if (long > 1e-6) t.set(flat.map((x) => x / long));
  }
  return { ...made, tangents: along };
}
