/**
 * A morph target that goes round something, where it would have gone through it.
 *
 * A target takes every point in a straight line from where it is to where it goes, and half way along the edge of an eyelid is inside the eye.
 * How far out of that line each point has to go half way is a target of its own, worn by however much of the way is left and is done at once
 * (`arcWeight`): at rest and when it is there it is nothing, and between the two it is a way round to less than a hundredth of what it goes round.
 */
import type { MeshData } from '@driftengine/drft';
import { morphNormals } from './morphNormals.ts';

type Middle = readonly [x: number, y: number, z: number];

/**
 * What goes round what: a target by its number or its name, and the middle of it, where the mesh was built. Several where one target goes
 * round several things, as a blink that shuts both eyes does: each point goes round the one it is nearest to.
 */
export interface MorphArc {
  readonly target: number | string;
  readonly about: Middle | readonly Middle[];
}

/**
 * The mesh with that target going round. It has one more target than it had, which nobody weighs: weights are given as before.
 *
 * Every point stays as far from the middle as it is at both ends, and where those differ it goes evenly from one to the other. Measured on a
 * quarter turn round an eye of twelve millimetres, a point is a tenth of one inside of its way at most, and the straight one is three and a half.
 */
export function withMorphArc(mesh: MeshData, { target, about }: MorphArc): MeshData {
  const { morphTargets, morphTargetCount: count = 0, morphNames = [], morphArcs = [] } = mesh;
  const own = count - morphArcs.length;
  const which = typeof target === 'number' ? target : morphNames.indexOf(target);
  if (morphTargets === undefined || !(which >= 0 && which < own))
    throw new Error(
      `withMorphArc: no target ${JSON.stringify(target)}; there are ${own}: ${morphNames.join(', ') || 'none with a name'}`,
    );
  const vertices = mesh.positions.length / 3;
  const middles = (typeof about[0] === 'number' ? [about] : about) as readonly Middle[];
  if (middles.length === 0) throw new Error('withMorphArc: nothing to go round was said');
  const targets = widened(morphTargets, vertices, count);
  const from = [0, 0, 0];
  const to = [0, 0, 0];
  for (let v = 0; v < vertices; v += 1) {
    const [at, end] = [(v * (count + 1) + which) * 3, (v * (count + 1) + count) * 3];
    if (![0, 1, 2].some((c) => targets[at + c] !== 0)) continue;
    const middle = nearest(middles, mesh.positions, v * 3);
    for (let c = 0; c < 3; c += 1) {
      from[c] = (mesh.positions[v * 3 + c] as number) - (middle[c] as number);
      to[c] = (from[c] as number) + (targets[at + c] as number);
    }
    const mid = from.map((each, c) => (each + (to[c] as number)) / 2);
    const long = Math.hypot(...mid);
    /* Straight across the middle there is no telling which way round. */
    if (!(long > 1e-9)) continue;
    const out = (Math.hypot(...from) + Math.hypot(...to)) / 2 / long - 1;
    for (let c = 0; c < 3; c += 1) targets[end + c] = (mid[c] as number) * out;
  }
  const made: MeshData = {
    ...mesh,
    morphTargets: targets,
    morphTargetCount: count + 1,
    morphArcs: [...morphArcs, which],
  };
  if (mesh.morphNormals == null) return made;
  /* The file's own for every target it had, and the way round worked out. */
  const normals = widened(mesh.morphNormals, vertices, count);
  const [worked] = morphNormals([made]) as [Float32Array];
  for (let v = 0; v < vertices; v += 1)
    for (let c = 0; c < 3; c += 1) {
      const at = (v * (count + 1) + count) * 3 + c;
      normals[at] = worked[at] as number;
    }
  return { ...made, morphNormals: normals };
}

function nearest(middles: readonly Middle[], at: Float32Array, o: number): Middle {
  const far = ([x, y, z]: Middle): number =>
    Math.hypot((at[o] as number) - x, (at[o + 1] as number) - y, (at[o + 2] as number) - z);
  return middles.reduce((best, one) => (far(one) < far(best) ? one : best));
}

/** Room for one more target after the others of each vertex. */
function widened(each: Float32Array, vertices: number, count: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(vertices * (count + 1) * 3);
  for (let v = 0; v < vertices; v += 1)
    out.set(each.subarray(v * count * 3, (v + 1) * count * 3), v * (count + 1) * 3);
  return out;
}
