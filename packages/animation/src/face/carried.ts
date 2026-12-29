/**
 * What goes along with a skin whose points went elsewhere: the shapes of its face, and the teeth behind its lips.
 *
 * A smile takes the corner of a mouth so far out and up. On a mouth that is a fifth wider it has to take it a fifth farther out, or a broad face smiles
 * like a narrow one. So each shape is made larger or smaller as the part of the face it moves was, along the eyes, up and ahead, each by itself. It is one
 * size for all of a shape and not one for each point, since only then does what fitted together before still fit.
 *
 * What it gives up is a shape that does two things in two places, whose two sizes are taken as one.
 */
import type { MeshData } from '@driftengine/drft';

import type { FaceFrame, Place } from './head.ts';
import { dot, placeAt } from './head.ts';

/** A part this small says little of how much larger it became, of the eyes' distance. */
const SMALL = 0.06;
/** Teeth are bone: no larger or smaller than this, however wide a mouth is. */
const BONE = 0.08;
/** A tooth this near behind a lip is near enough, of the eyes' distance: three millimetres. */
const ENOUGH = 0.033;

/** How much larger a part of the head became, along each of its ways, and where its middle was and is, all in its own measure. */
interface Grown {
  readonly by: Place;
  readonly was: Place;
  readonly moved: Place;
}

/** `counts` is how much of the part each point is. */
function grown(
  own: readonly Place[],
  moved: readonly Place[],
  counts: (v: number) => number,
): Grown {
  let all = 0;
  const [was, by, spread, goes] = [0, 1, 2, 3].map(() => [0, 0, 0]) as [
    number[],
    number[],
    number[],
    number[],
  ];
  const each = own.map((_, v) => counts(v));
  own.forEach((p, v) => {
    const much = each[v] as number;
    if (much === 0) return;
    all += much;
    for (let k = 0; k < 3; k += 1) {
      was[k] = (was[k] as number) + much * (p[k] as number);
      by[k] = (by[k] as number) + much * (moved[v]?.[k] as number);
    }
  });
  if (all === 0) return { by: [1, 1, 1], was: [0, 0, 0], moved: [0, 0, 0] };
  for (let k = 0; k < 3; k += 1) {
    was[k] = (was[k] as number) / all;
    by[k] = (by[k] as number) / all;
  }
  own.forEach((p, v) => {
    const much = each[v] as number;
    if (much === 0) return;
    for (let k = 0; k < 3; k += 1) {
      const off = (p[k] as number) - (was[k] as number);
      spread[k] = (spread[k] as number) + (much / all) * off * off;
      goes[k] =
        (goes[k] as number) + (much / all) * off * ((moved[v]?.[k] as number) - (by[k] as number));
    }
  });
  const size = (k: number): number =>
    1 + (goes[k] as number) / ((spread[k] as number) + SMALL * SMALL * 0.1);
  return {
    by: [size(0), size(1), size(2)],
    was: was as unknown as Place,
    moved: by as unknown as Place,
  };
}

/** A head's points as they were and how far each went, both in its own measure. */
export class Carried {
  private readonly own: readonly Place[];

  constructor(
    private readonly skin: MeshData,
    private readonly frame: FaceFrame,
    private readonly teeth?: ArrayLike<number>,
  ) {
    const { positions } = skin;
    this.own = Array.from({ length: positions.length / 3 }, (_, v) =>
      frame.toOwn(placeAt(positions, v)),
    );
  }

  /** How far each point went, in the head's own measure. */
  private went(at: ArrayLike<number>): Place[] {
    return this.own.map((p, v) => {
      const [x, y, z] = this.frame.toOwn(placeAt(at, v));
      return [x - p[0], y - p[1], z - p[2]];
    });
  }

  /** Every shape of the skin as it is where the points went. */
  shapes(at: ArrayLike<number>): Float32Array | undefined {
    const { morphTargets, morphTargetCount: count = 0, morphArcs = [] } = this.skin;
    if (morphTargets === undefined) return undefined;
    const moved = this.went(at);
    const { ways } = this.frame;
    const out = new Float32Array(morphTargets.length);
    for (let t = 0; t < count; t += 1) {
      /* A way round is as large as what goes round. */
      const as = morphArcs[t - (count - morphArcs.length)] ?? t;
      const { by } = grown(this.own, moved, (v) => {
        const o = (v * count + as) * 3;
        return (
          (morphTargets[o] as number) ** 2 +
          (morphTargets[o + 1] as number) ** 2 +
          (morphTargets[o + 2] as number) ** 2
        );
      });
      for (let v = 0; v < moved.length; v += 1) {
        const o = (v * count + t) * 3;
        const d = [morphTargets[o], morphTargets[o + 1], morphTargets[o + 2]] as unknown as Place;
        for (let k = 0; k < 3; k += 1)
          out[o + k] =
            (d[k] as number) +
            ways.reduce(
              (sum, way, w) => sum + (way[k] as number) * dot(d, way) * ((by[w] as number) - 1),
              0,
            );
      }
    }
    return out;
  }

  /**
   * What takes the teeth of the head behind the lips of that one: a matrix for the mesh they are drawn with, column by column.
   *
   * They go where the mouth goes and are as much broader, within what bone does. Then they are put back by as much as a lip came nearer to any of them, so that
   * none comes through a lip that was thinner.
   */
  teethTo(at: ArrayLike<number>): Float32Array {
    const { frame, own, teeth } = this;
    const { lips, mouthCorners } = frame.marks;
    const wide = Math.abs(mouthCorners[0][0] - mouthCorners[1][0]) / 2;
    const moved = this.went(at);
    const mouth = grown(own, moved, (v) => {
      const [x, y, z] = own[v] as Place;
      const far = Math.hypot(x - lips[0], y - lips[1], z - lips[2]) / wide;
      return far < 3 ? Math.exp(-0.5 * far * far) : 0;
    });
    const size = Math.max(1 - BONE, Math.min(1 + BONE, mouth.by[0]));
    /** Where a tooth is, in the head's own measure. */
    const goes = ([x, y, z]: Place): Place => [
      mouth.was[0] + mouth.moved[0] + size * (x - mouth.was[0]),
      mouth.was[1] + mouth.moved[1] + size * (y - mouth.was[1]),
      mouth.was[2] + mouth.moved[2] + size * (z - mouth.was[2]),
    ];
    let back = 0;
    for (let i = 0; i * 3 < (teeth?.length ?? 0); i += 1) {
      const tooth = frame.toOwn(placeAt(teeth as ArrayLike<number>, i));
      const deep = goes(tooth)[2];
      let [was, is] = [Infinity, Infinity];
      own.forEach(([x, y, z], v) => {
        if (z <= tooth[2] || Math.abs(x - tooth[0]) > 0.05 || Math.abs(y - tooth[1]) > 0.05) return;
        was = Math.min(was, z - tooth[2]);
        is = Math.min(is, z + (moved[v] as Place)[2] - deep);
      });
      if (was < Infinity) back = Math.max(back, Math.min(was, ENOUGH) - is);
    }
    const middle = goes([0, 0, 0]);
    const to = frame.outward([middle[0], middle[1], middle[2] - back]);
    const from = frame.middle;
    return matrixOf(size, from, [from[0] + to[0], from[1] + to[1], from[2] + to[2]]);
  }
}

/** What makes a mesh so much larger round one place and takes that place to another. */
export function matrixOf(size: number, from: Place, to: Place): Float32Array {
  const at = (k: 0 | 1 | 2): number => to[k] - size * from[k];
  return Float32Array.from([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, at(0), at(1), at(2), 1]);
}
