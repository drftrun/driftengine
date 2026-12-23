/**
 * Hard parts, held by one bone: what a model says is rigid is looked at when it is read, and is turned away where it is not.
 *
 * A plate, a helmet or a belt's buckle that is weighted between two joints is bent by every movement and shrunk by a large one, and nothing
 * done afterwards puts that right. So `drift_rigid` on a node or a mesh, a custom property in Blender and `extras` in a glTF, is a promise that
 * each piece of it is held by one joint and wholly. A mesh may be many plates on many bones: each piece that hangs together is one.
 */
import type { MeshData } from '@driftengine/drft';
import { DrftError } from '@driftengine/drft';

/** Whether an author said so, in the `extras` of a node or a mesh: `true`, or a number as some exporters write one. */
export const saidRigid = (extras: unknown): boolean => {
  const said = (extras as Record<string, unknown> | null | undefined)?.['drift_rigid'];
  return said === true || said === 1;
};

/** Every piece of a mesh that is not held by one joint alone, told with where it is and by whom it is held. Empty is a rigid mesh. */
export function mixedPieces(
  mesh: MeshData,
  names: readonly string[],
): { readonly vertex: number; readonly held: readonly string[] }[] {
  const { joints, weights, joints2, weights2 } = mesh;
  if (joints === undefined || weights === undefined) return [];
  const count = mesh.positions.length / 3;
  const pieces = piecesOf(mesh, count);
  /** What holds each piece, by its first vertex: every joint with any weight in it. */
  const held = new Map<number, Set<number>>();
  for (let v = 0; v < count; v += 1) {
    const piece = pieces(v);
    let of = held.get(piece);
    if (of === undefined) held.set(piece, (of = new Set()));
    for (const [js, ws] of [
      [joints, weights],
      [joints2, weights2],
    ] as const)
      for (let k = v * 4; k < v * 4 + 4; k += 1) if ((ws?.[k] ?? 0) > 0) of.add(js?.[k] ?? 0);
  }
  return [...held].flatMap(([vertex, by]) =>
    by.size < 2 ? [] : [{ vertex, held: [...by].map((j) => names[j] ?? `joint ${j}`) }],
  );
}

/** Refuse a mesh that is said to be rigid and is not. For a build and for an import alike: it is not what its author made. */
export function refuseMixed(mesh: MeshData, names: readonly string[], what: string): void {
  const mixed = mixedPieces(mesh, names);
  const [first] = mixed;
  if (first === undefined) return;
  const [x, y, z] = [0, 1, 2].map((c) => (mesh.positions[first.vertex * 3 + c] ?? 0).toFixed(3));
  throw new DrftError(
    `${what} says it is rigid, and ${mixed.length === 1 ? 'a piece' : `${mixed.length} pieces`} of it ` +
      `${mixed.length === 1 ? 'is' : 'are'} held by more than one joint: the one at ${x}, ${y}, ${z} by ${first.held.join(', ')}. ` +
      `Give each piece a weight of 1 to one of them, or take \`drift_rigid\` off it.`,
  );
}

/** Which piece a vertex is of: whatever is joined by triangles, and by standing in the very same place, since a seam is two vertices and one plate. */
function piecesOf({ positions, indices }: MeshData, count: number): (v: number) => number {
  const up = Int32Array.from({ length: count }, (_, v) => v);
  const top = (v: number): number => {
    let at = v;
    while (up[at] !== at) {
      up[at] = up[up[at] as number] as number;
      at = up[at] as number;
    }
    return at;
  };
  const join = (a: number, b: number): void => {
    const [p, q] = [top(a), top(b)];
    if (p !== q) up[Math.max(p, q)] = Math.min(p, q);
  };
  const places = new Map<string, number>();
  for (let v = 0; v < count; v += 1) {
    const key = `${positions[v * 3]} ${positions[v * 3 + 1]} ${positions[v * 3 + 2]}`;
    const there = places.get(key);
    if (there === undefined) places.set(key, v);
    else join(there, v);
  }
  for (let i = 0; i + 2 < indices.length; i += 3) {
    join(indices[i] as number, indices[i + 1] as number);
    join(indices[i] as number, indices[i + 2] as number);
  }
  return top;
}
