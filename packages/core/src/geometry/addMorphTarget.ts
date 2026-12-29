/**
 * One shape more for a mesh that has some: how far it takes each point and how far it turns the surface there, put in together.
 *
 * Both are laid out by point, every shape of one beside the others, so a shape more is every row of two arrays moved along. Where only one of the
 * two was, a mesh is refused as it is uploaded; where both were and one of them wrongly, a face is lit by another shape's turns, which nobody is told.
 *
 * What it costs is a copy of both, so many shapes for a large head are put in as it is made and not while a game runs. What would make it wrong is a
 * mesh cut in pieces that meet, given a shape a piece at a time: each knows only its own triangles, and the line between them shows. `morphNormals` of
 * all of them together says how far each turns, and its answer goes in here as `normals`.
 */
import type { MeshData } from '@driftengine/drft';
import { morphNormals } from './morphNormals.ts';

/**
 * The mesh with that shape, whose number is the next after its others: nothing that has a weight changes its own.
 *
 * `positions` is how far the shape takes each point at its full weight and not where to, three numbers a point, as `morphTargets` has it. `normals`
 * is the same for how far it turns the surface: worked out from the triangles where it is left out, and null for a shape that slides a surface along
 * itself. `name` is for whoever finds shapes by name.
 */
export function addMorphTarget(
  mesh: MeshData,
  positions: Float32Array,
  normals?: Float32Array | null,
  name?: string,
): MeshData {
  const { morphTargetCount: count = 0, morphArcs = [], morphNames } = mesh;
  fits('positions', positions, mesh);
  if (normals != null) fits('normals', normals, mesh);
  if (name !== undefined && morphNames?.includes(name) === true)
    throw new Error(`addMorphTarget: the mesh has a shape called ${JSON.stringify(name)} already`);
  /* The ways round are the last of them and have no weight, so a shape goes in before those. */
  const own = count - morphArcs.length;
  const points = mesh.positions.length / 3;
  const made: MeshData = {
    ...mesh,
    morphTargets: withOne(mesh.morphTargets, positions, points, count, own),
    morphTargetCount: count + 1,
  };
  if (name !== undefined || morphNames !== undefined)
    made.morphNames = [...Array.from({ length: own }, (_, i) => morphNames?.[i] ?? ''), name ?? ''];

  const was = mesh.morphNormals;
  if (normals === undefined && was == null) return made;
  if (normals === null && (was === null || count === 0)) return { ...made, morphNormals: null };
  const others = was === undefined && count > 0 ? morphNormals([mesh])[0] : was;
  const turns = normals === undefined ? turnsOf(mesh, positions) : normals;
  made.morphNormals = withOne(others, turns, points, count, own);
  return made;
}

/** How far one shape turns a mesh, by itself. */
function turnsOf({ positions, normals, indices }: MeshData, by: Float32Array): Float32Array | null {
  const alone = { positions, normals, indices, morphTargets: by, morphTargetCount: 1 };
  return morphNormals([alone])[0] ?? null;
}

/** Every point's row with one put in at `at`. Noughts for whichever of the two is not there. */
function withOne(
  all: Float32Array | null | undefined,
  one: Float32Array | null,
  points: number,
  count: number,
  at: number,
): Float32Array<ArrayBuffer> {
  const row = (count + 1) * 3;
  const out = new Float32Array(points * row);
  for (let v = 0; v < points; v += 1) {
    if (one !== null) out.set(one.subarray(v * 3, v * 3 + 3), v * row + at * 3);
    if (all == null) continue;
    const from = v * count * 3;
    out.set(all.subarray(from, from + at * 3), v * row);
    out.set(all.subarray(from + at * 3, from + count * 3), v * row + at * 3 + 3);
  }
  return out;
}

function fits(what: string, each: Float32Array, { positions }: MeshData): void {
  if (each.length === positions.length) return;
  throw new Error(
    `addMorphTarget: ${what} has ${each.length} numbers for ${positions.length / 3} points; ` +
      `expected ${positions.length}, three to a point, for this shape alone`,
  );
}
