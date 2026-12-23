/**
 * A model's meshes with nothing on them, for the parts of it that wear a material of the project's.
 *
 * A file writes a good deal of a surface into its vertices: its colour, how it shines, what of it glows. None of that can be
 * taken out at a draw, and a material over it is a mixture of two. So a model something of which is dressed is read a second
 * time, bare, and a dressed part is drawn with that mesh and every other part with its own. What it costs is the memory of
 * the model again, for the models that are dressed and for no others.
 */
import type { MeshData } from '@driftengine/drft';

/** Where a picture lies on a mesh that does not say: flat on whichever side a surface faces most, a metre of it to a metre. */
export function boxUvs(
  positions: Float32Array,
  normals: Float32Array,
  from: readonly [number, number, number] = [0, 0, 0],
): Float32Array {
  const uvs = new Float32Array((positions.length / 3) * 2);
  for (let i = 0, k = 0; i < positions.length; i += 3, k += 2) {
    const [x, y, z] = [0, 1, 2].map((c) => (positions[i + c] as number) - (from[c] as number)) as [
      number,
      number,
      number,
    ];
    const [nx, ny, nz] = [0, 1, 2].map((c) => Math.abs(normals[i + c] as number)) as [
      number,
      number,
      number,
    ];
    /* To the right and up as each side is looked at, so that what is written on it can be read. */
    if (ny >= nx && ny >= nz) [uvs[k], uvs[k + 1]] = [x, -z];
    else if (nx >= nz) [uvs[k], uvs[k + 1]] = [(normals[i] as number) > 0 ? -z : z, y];
    else [uvs[k], uvs[k + 1]] = [(normals[i + 2] as number) > 0 ? x : -x, y];
  }
  return uvs;
}

/** A model's own place for its pictures, the other way up: files count from the top and a picture of the project from below. */
function turned(uvs: Float32Array): Float32Array {
  const out = uvs.slice();
  for (let i = 1; i < out.length; i += 2) out[i] = 1 - (out[i] as number);
  return out;
}

/** Its shape, how it bends and where a picture lies, and white. It can glow, and does where its material says so. */
export function bare(mesh: MeshData, from?: readonly [number, number, number]): MeshData {
  const { positions, normals, indices, joints, weights, morphTargets, morphTargetCount } = mesh;
  const { morphNormals, morphArcs } = mesh;
  return {
    positions,
    normals,
    indices,
    colors: new Float32Array(mesh.colors.length).fill(1),
    emissive: new Float32Array(mesh.emissive.length).fill(1),
    uvs: mesh.uvs === undefined ? boxUvs(positions, normals, from) : turned(mesh.uvs),
    ...(joints === undefined || weights === undefined ? {} : { joints, weights }),
    ...(morphTargets === undefined || morphTargetCount === undefined
      ? {}
      : {
          morphTargets,
          morphTargetCount,
          ...(morphNormals === undefined ? {} : { morphNormals }),
          ...(morphArcs === undefined ? {} : { morphArcs }),
        }),
  };
}

/** What to call each part: its surface's name, and a number after it where that is taken. */
export function namesOf(parts: readonly { readonly name: string }[]): readonly string[] {
  const taken = new Set<string>();
  return parts.map(({ name }) => {
    const base = name.trim() === '' ? 'Part' : name.trim();
    let said = base;
    for (let n = 2; taken.has(said); n += 1) said = `${base} ${n}`;
    taken.add(said);
    return said;
  });
}
