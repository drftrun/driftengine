/**
 * What a garment swings by, kept in the file with it: a coarser net of the same shape, what of it is held, and the bones it hangs from.
 *
 * A garment that is only skinned is right close to the body and wrong away from it: a skirt between two legs that run is pulled seven times as long as it was made. `clothNet` makes a cloth of this net and `bindToSheet` hangs
 * what is drawn on it. What would make it wrong is a mesh that was simplified after its net was made: the net is a shape beside it and knows nothing of its corners, so that goes on working.
 */
import type { DrftData } from '@driftengine/drft';

/** What of a garment is loose, and what holds it, for a cloth that swings on whoever wears it. */
export interface WornCloth {
  readonly positions: Float32Array;
  readonly triangles: Uint32Array;
  /** 1 where it goes with the bones and is not loose. */
  readonly held: Uint8Array;
  readonly joints: Float32Array;
  readonly weights: Float32Array;
}

const nameOf = (part: string, what: string): string => `cloth of ${part}: ${what}`;
const PARTS = ['places', 'triangles', 'held', 'joints', 'weights'] as const;

/** The blocks of one garment, by the name of the part that is drawn. */
export function packCloth(part: string, cloth: WornCloth): DrftData[] {
  return [
    { name: nameOf(part, 'places'), values: cloth.positions, width: 3 },
    { name: nameOf(part, 'triangles'), values: cloth.triangles, width: 3 },
    { name: nameOf(part, 'held'), values: cloth.held },
    { name: nameOf(part, 'joints'), values: Uint16Array.from(cloth.joints), width: 4 },
    { name: nameOf(part, 'weights'), values: cloth.weights, width: 4 },
  ];
}

/** The net of a part, or null for one that has none. */
export function clothIn(data: readonly DrftData[] | undefined, part: string): WornCloth | null {
  const [positions, triangles, held, joints, weights] = PARTS.map(
    (what) => data?.find(({ name }) => name === nameOf(part, what))?.values,
  );
  if (!(positions instanceof Float32Array) || !(triangles instanceof Uint32Array)) return null;
  if (!(held instanceof Uint8Array) || !(weights instanceof Float32Array)) return null;
  if (joints === undefined || typeof joints === 'string') return null;
  return { positions, triangles, held, joints: Float32Array.from(joints), weights };
}
