/**
 * The ways people differ from each other, as the form both kinds have: how far each point of the skin goes where somebody has one more of it.
 *
 * A game may bring them, as a model that was made from many scanned heads has them, or have them made out of its own head (`faceWays`). Both can be used at
 * once. Added up they are a head, so nothing here is looked for or solved.
 */
import type { MeshData } from '@driftengine/drft';

import type { FaceFrame } from './head.ts';
import { eased } from './head.ts';

/** One way people differ, over the whole head. */
export interface FaceWay {
  readonly name?: string;
  /** How far each point goes for one of it, three numbers a point, in the measure of the mesh. */
  readonly offsets: ArrayLike<number>;
  /** How much of it people have more or less than the head as it was brought: its standard deviation, in so many of `offsets`. 1 where nothing is said. */
  readonly spread?: number;
}

/**
 * Those ways as they are used: for one spread each, and with the neck left as it is.
 *
 * Between the chin and the mark at the neck a way comes to nothing, so that whoever is made still fits the body, the collar and the seam. What that gives up
 * is thick necks and thin ones: those are the body's.
 */
export function onHead(skin: MeshData, frame: FaceFrame, ways: readonly FaceWay[]): Float32Array[] {
  const { positions } = skin;
  const { chin, neck } = frame.marks;
  const stays = new Float32Array(positions.length / 3);
  for (let v = 0; v < stays.length; v += 1) {
    const y = frame.toOwn([positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]] as [
      number,
      number,
      number,
    ])[1];
    stays[v] = neck[1] < chin[1] - 1e-3 ? eased((y - neck[1]) / (chin[1] - neck[1])) : 1;
  }
  return ways.map(({ name, offsets, spread = 1 }, i) => {
    if (offsets.length !== positions.length)
      throw new Error(
        `Faces: the way ${name ?? i} has ${offsets.length} numbers, and the skin ${positions.length / 3} points; three to a point`,
      );
    return Float32Array.from(
      { length: positions.length },
      (_, k) => (offsets[k] as number) * spread * (stays[(k - (k % 3)) / 3] as number),
    );
  });
}

/** How far each point goes for so much of each way. */
export function together(ways: readonly Float32Array[], weights: ArrayLike<number>): Float64Array {
  const out = new Float64Array(ways[0]?.length ?? 0);
  ways.forEach((way, w) => {
    const much = weights[w] as number;
    if (much === 0) return;
    for (let k = 0; k < out.length; k += 1) out[k] = (out[k] as number) + much * (way[k] as number);
  });
  return out;
}
