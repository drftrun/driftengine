/**
 * A mesh's morph targets wherever the mesh itself goes: turned with it, and found again under the names and with the ways round that its file
 * says. A target is a way and not a place, so what turns or scales a mesh turns or scales it and what only moves the mesh leaves it alone.
 */
import { morphNormals, withMorphArc } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';

/** Three rows of three. */
export type Rows = readonly number[];

const through = (m: Rows, v: readonly number[]): [number, number, number] =>
  [0, 3, 6].map(
    (r) =>
      (m[r] as number) * (v[0] as number) +
      (m[r + 1] as number) * (v[1] as number) +
      (m[r + 2] as number) * (v[2] as number),
  ) as [number, number, number];

/**
 * What a mesh's targets are once its points are taken through `points` and its normals through `normals`. `mesh` is as it was before that,
 * since how far a normal is turned depends on where it began wherever a mesh is squashed.
 */
export function placedMorphs(
  mesh: Pick<MeshData, 'normals' | 'morphTargets' | 'morphTargetCount' | 'morphNormals'>,
  points: Rows,
  normals: Rows,
): Pick<MeshData, 'morphTargets' | 'morphNormals'> {
  const { morphTargets, morphNormals: turns, morphTargetCount: count = 0 } = mesh;
  if (morphTargets === undefined) return {};
  const out = new Float32Array(morphTargets.length);
  for (let i = 0; i < out.length; i += 3) out.set(through(points, triple(morphTargets, i)), i);
  if (turns == null)
    return { morphTargets: out, ...(turns === null ? { morphNormals: null } : {}) };
  const turned = new Float32Array(turns.length);
  for (let i = 0; i < turned.length; i += 3) {
    const from = triple(mesh.normals, Math.floor(i / 3 / count) * 3);
    const by = triple(turns, i);
    if (by.every((each) => each === 0)) continue;
    /* As long as the normal it is added to was before it was brought back to one, so that any share of it is that share still. */
    const size = Math.hypot(...through(normals, from));
    if (!(size > 1e-8)) continue;
    turned.set(
      through(normals, by).map((each) => each / size),
      i,
    );
  }
  return { morphTargets: out, morphNormals: turned };
}
const triple = (from: Float32Array, i: number): [number, number, number] => [
  from[i] as number,
  from[i + 1] as number,
  from[i + 2] as number,
];

interface Said {
  /** Where a point of the file's mesh is once it is read. */
  readonly place: (at: readonly [number, number, number]) => readonly [number, number, number];
  readonly label: string;
  readonly warnings: string[];
  /** Whether what a file has not said of how far its targets turn is worked out. */
  readonly works: boolean;
}

/**
 * What a glTF mesh says of its targets in `extras`, put to the meshes made of it: their names in `targetNames`, which is where Blender and the
 * three.js exporter put them, and in `morphArcs` which go round something and the middle of it, by name, as `{ "blinkLeft": [0.03, 1.62, 0.08] }` in the
 * space the file has the mesh in, or a list of those for a target that goes round several. All of it is read as anything and checked, and what is not there is said in `warnings` and left.
 *
 * And how far each turns the skin, where the file has not said: over all of them at once, since two pieces of a head are one skin where they meet.
 */
export function saidOfTargets(
  meshes: readonly MeshData[],
  extras: Record<string, unknown> | undefined,
  { place, label, warnings, works }: Said,
): MeshData[] {
  if (meshes.every((mesh) => mesh.morphTargetCount === undefined)) return [...meshes];
  const arcs = Object.entries((extras?.['morphArcs'] ?? {}) as Record<string, unknown>);
  const made = meshes.map((mesh) => {
    let one = withTargetNames(mesh, extras);
    for (const [target, about] of arcs) {
      if (one.morphTargetCount === undefined) break;
      const all = (Array.isArray(about) && Array.isArray(about[0]) ? about : [about]) as unknown[];
      const middles = all.map((at) => (Array.isArray(at) ? at.map(Number) : []));
      const isTold = middles.every((at) => at.length === 3 && at.every(Number.isFinite));
      if (!isTold || !one.morphNames?.includes(target)) {
        const why = isTold ? 'it has no target of that name' : 'that is no place';
        warnings.push(`${label}: morphArcs says "${target}" goes round something, and ${why}`);
        continue;
      }
      one = withMorphArc(one, {
        target,
        about: middles.map((at) => place(at as [number, number, number])),
      });
    }
    return one;
  });
  if (
    !works ||
    made.every((mesh) => mesh.morphTargets === undefined || mesh.morphNormals !== undefined)
  )
    return made;
  const worked = morphNormals(made);
  return made.map((mesh, i) =>
    mesh.morphTargets === undefined || mesh.morphNormals !== undefined
      ? mesh
      : { ...mesh, morphNormals: worked[i] as Float32Array },
  );
}

/** As many names as the mesh has targets that are weighed. */
function withTargetNames(mesh: MeshData, extras: Record<string, unknown> | undefined): MeshData {
  const names = extras?.['targetNames'];
  if (mesh.morphTargetCount === undefined || !Array.isArray(names)) return mesh;
  const kept = names
    .slice(0, mesh.morphTargetCount - (mesh.morphArcs?.length ?? 0))
    .map((one) => (typeof one === 'string' ? one : ''));
  return kept.some((one) => one !== '') ? { ...mesh, morphNames: kept } : mesh;
}

/** The arrays of a mesh that have three numbers a target of each vertex, which whatever moves vertices about moves with them. */
export const MORPH_ARRAYS = ['morphTargets', 'morphNormals'] as const;

/** What of a mesh's targets is said once and not at each vertex, for a copy of it whose arrays are new. */
export function morphsSaid(mesh: MeshData): Partial<MeshData> {
  const { morphTargets, morphTargetCount, morphNames, morphArcs, morphNormals: turns } = mesh;
  if (morphTargets === undefined || morphTargetCount === undefined) return {};
  return {
    morphTargetCount,
    ...(morphNames === undefined ? {} : { morphNames }),
    ...(morphArcs === undefined ? {} : { morphArcs }),
    ...(turns === null ? { morphNormals: null } : {}),
  };
}
