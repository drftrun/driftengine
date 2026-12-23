/**
 * What a mesh's morph targets have besides where they go, in chunks of their own beside `MORP`: how far each turns the surface (`MNRM`), and
 * which of them go round something and how (`MARC`). Added in 1.30.
 *
 * Apart from `MORP`, whose readers take every float after its header for a delta. A reader of 1.29 skips both by their length and has the same
 * targets under the same weights, going straight and lit as it always lit them; so a target's way round is not among `MORP`'s, where such a
 * reader would ask for a weight for it.
 */
import { DrftError, align } from './drftFormat.ts';
import type { MeshData } from './meshData.ts';

/** How far one mesh's targets turn its normals, ways round among them. */
export interface DrftMorphTurns {
  readonly mesh: number;
  /** Laid out as `MeshData.morphNormals`, or null for a mesh whose targets turn nothing and which says so. */
  readonly turns: Float32Array | null;
}
/** The ways round of one mesh's targets: which each is of, and where it goes, three floats a vertex a way, by vertex. */
export interface DrftMorphArcs {
  readonly mesh: number;
  readonly of: readonly number[];
  readonly deltas: Float32Array;
}

/** The most a way is counted in, either side of nought. */
const STEPS = 511;

/**
 * `MNRM`: the mesh's ordinal and the widest of its turns, then ten bits for each way of each, over that. A third of what they are as floats
 * and as fine as a device draws them, which counts them in the same steps (`morphTexels.ts` of the engine's core), so a bake loses nothing.
 */
export function buildMorphTurns({ mesh, turns }: DrftMorphTurns): Uint8Array {
  const count = turns === null ? 0 : turns.length / 3;
  const bytes = new Uint8Array(align(8 + count * 4));
  const view = new DataView(bytes.buffer);
  let widest = 0;
  for (const each of turns ?? []) widest = Math.max(widest, Math.abs(each));
  view.setUint32(0, mesh, true);
  view.setFloat32(4, widest, true);
  for (let i = 0; i < count && widest > 0; i += 1) {
    let word = 0;
    for (let c = 2; c >= 0; c -= 1)
      word =
        word * 1024 + Math.round((((turns?.[i * 3 + c] ?? 0) as number) / widest) * STEPS) + STEPS;
    view.setUint32(8 + i * 4, word, true);
  }
  return bytes;
}

/** `MNRM` read back. Refuses one too short for its header, or whose widest is no number. */
export function readMorphTurns(
  buffer: ArrayBuffer,
  offset: number,
  byteLength: number,
): DrftMorphTurns {
  if (byteLength < 8) throw new DrftError('MNRM is too short to hold its header');
  const view = new DataView(buffer, offset, byteLength);
  const mesh = view.getUint32(0, true);
  const widest = view.getFloat32(4, true);
  const count = (byteLength - 8) >> 2;
  if (count === 0) return { mesh, turns: null };
  if (!Number.isFinite(widest)) throw new DrftError(`MNRM of mesh ${mesh} turns no way there is`);
  const turns = new Float32Array(count * 3);
  if (widest > 0)
    for (let i = 0; i < count; i += 1) {
      const word = view.getUint32(8 + i * 4, true);
      for (let c = 0; c < 3; c += 1)
        turns[i * 3 + c] = ((((word >>> (c * 10)) & 1023) - STEPS) / STEPS) * widest;
    }
  return { mesh, turns };
}

/** `MARC`: the mesh's ordinal, how many ways round there are, the target each is of, and then where each goes. */
export function buildMorphArcs({ mesh, of, deltas }: DrftMorphArcs): Uint8Array {
  const bytes = new Uint8Array(align(8 + of.length * 4 + deltas.length * 4));
  const view = new DataView(bytes.buffer);
  view.setUint32(0, mesh, true);
  view.setUint32(4, of.length, true);
  of.forEach((target, i) => view.setUint32(8 + i * 4, target, true));
  const from = 8 + of.length * 4;
  for (let f = 0; f < deltas.length; f += 1)
    view.setFloat32(from + f * 4, deltas[f] as number, true);
  return bytes;
}

/** `MARC` read back. Refuses one that has not as many ways round as it says. */
export function readMorphArcs(
  buffer: ArrayBuffer,
  offset: number,
  byteLength: number,
): DrftMorphArcs {
  if (byteLength < 8) throw new DrftError('MARC is too short to hold its header');
  const view = new DataView(buffer, offset, byteLength);
  const mesh = view.getUint32(0, true);
  const count = view.getUint32(4, true);
  const from = 8 + count * 4;
  if (count < 1 || from > byteLength)
    throw new DrftError(`MARC of mesh ${mesh} declares ${count} ways round and has not that many`);
  const of = Array.from({ length: count }, (_, i) => view.getUint32(8 + i * 4, true));
  const deltas = new Float32Array((byteLength - from) >> 2);
  for (let f = 0; f < deltas.length; f += 1) deltas[f] = view.getFloat32(from + f * 4, true);
  return { mesh, of, deltas };
}

/** A mesh's targets as `MORP` has them, and its ways round as `MARC` does: null where it has none. */
export function partedMorphs(mesh: MeshData): {
  readonly own: Float32Array;
  readonly count: number;
  readonly round: Float32Array | null;
} {
  const { morphTargets = new Float32Array(0), morphTargetCount = 0, morphArcs = [] } = mesh;
  const count = morphTargetCount - morphArcs.length;
  if (morphArcs.length === 0) return { own: morphTargets, count, round: null };
  const vertices = mesh.positions.length / 3;
  const own = new Float32Array(vertices * count * 3);
  const round = new Float32Array(vertices * morphArcs.length * 3);
  for (let v = 0; v < vertices; v += 1) {
    const row = morphTargets.subarray(v * morphTargetCount * 3, (v + 1) * morphTargetCount * 3);
    own.set(row.subarray(0, count * 3), v * count * 3);
    round.set(row.subarray(count * 3), v * morphArcs.length * 3);
  }
  return { own, count, round };
}

/** And a mesh with both of them put to it again, where its file has either. */
export function withMorphParts(
  mesh: MeshData,
  arcs: DrftMorphArcs | undefined,
  turns: DrftMorphTurns | undefined,
): MeshData {
  const { morphTargets, morphTargetCount: count } = mesh;
  if (morphTargets === undefined || count === undefined) return mesh;
  let made = mesh;
  if (arcs !== undefined) {
    const more = arcs.of.length;
    const vertices = mesh.positions.length / 3;
    if (arcs.deltas.length < vertices * more * 3)
      throw new DrftError(`MARC of mesh ${arcs.mesh} ends before its ${vertices} vertices do`);
    const all = new Float32Array(vertices * (count + more) * 3);
    for (let v = 0; v < vertices; v += 1) {
      const at = v * (count + more) * 3;
      all.set(morphTargets.subarray(v * count * 3, (v + 1) * count * 3), at);
      all.set(arcs.deltas.subarray(v * more * 3, (v + 1) * more * 3), at + count * 3);
    }
    made = { ...made, morphTargets: all, morphTargetCount: count + more, morphArcs: arcs.of };
  }
  if (turns === undefined) return made;
  /* Told for other targets than the mesh has, they are nobody's, and it works out its own. */
  const isWhole = turns.turns === null || turns.turns.length === made.morphTargets?.length;
  return isWhole ? { ...made, morphNormals: turns.turns } : made;
}
