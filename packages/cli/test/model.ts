/** What the tests of this folder measure with. */
import type { MeshData } from '@driftengine/drft';

/** What a closed body holds, and less than nothing where it is inside out. */
export function solidVolume({ positions: p, indices }: MeshData): number {
  let sum = 0;
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    sum +=
      p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) -
      p[a + 1]! * (p[b]! * p[c + 2]! - p[b + 2]! * p[c]!) +
      p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
  }
  return sum / 6;
}

/** A ball of one metre with a seam down its back, as a picture round it leaves one, bones and a face that does one thing. */
export function ball(rows = 24, round = 36): MeshData {
  const [positions, normals, uvs, indices]: number[][] = [[], [], [], []];
  for (let r = 0; r <= rows; r += 1)
    for (let k = 0; k <= round; k += 1) {
      const [a, b] = [(r / rows) * Math.PI, (k / round) * Math.PI * 2];
      const n = [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)].map((x) =>
        Math.abs(x) < 1e-12 ? 0 : x,
      );
      normals!.push(...n);
      positions!.push(...n);
      uvs!.push(k / round, r / rows);
      if (r === rows || k === round) continue;
      const at = r * (round + 1) + k;
      if (r > 0) indices!.push(at, at + round + 1, at + 1);
      if (r < rows - 1) indices!.push(at + 1, at + round + 1, at + round + 2);
    }
  const n = positions!.length / 3;
  return {
    positions: Float32Array.from(positions!),
    normals: Float32Array.from(normals!),
    colors: new Float32Array(n * 3).fill(0.5),
    emissive: new Float32Array(n),
    uvs: Float32Array.from(uvs!),
    joints: Float32Array.from({ length: n * 4 }, (_, i) =>
      i % 4 === 0 ? (positions![Math.floor(i / 4) * 3 + 1]! > 0 ? 1 : 0) : 0,
    ),
    weights: Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)),
    morphTargets: Float32Array.from(positions!, (x) => x * 0.1),
    morphTargetCount: 1,
    indices: Uint32Array.from(indices!),
  };
}
