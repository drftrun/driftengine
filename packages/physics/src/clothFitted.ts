/**
 * A garment cut to who wears it: no thread of it shorter than it takes to go round them.
 *
 * What it is kept out of is round and whoever it is modelled on is not, so a tight skirt lies a centimetre or two inside a thigh before anybody
 * moves. Its threads do not give, so it stood there like the skin of a drum, and as a leg went up it went through it. A thread is as long as it was
 * modelled or as far as its ends are from each other once both are out of the way, whichever is more; and so is what holds a point to its seam.
 *
 * What it gives up is a little of a tight fit. Where it is wrong is a garment that is meant to be stretched over somebody, such as tights.
 */
import { applyColliders } from './clothLimits.ts';
import { placeColliders } from './clothPose.ts';
import { lengthOf } from './lengthOf.ts';
import { BOX_RADIUS, PLANE_RADIUS } from './skinnedClothSetup.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/** The set-up as it was but for how long its threads and tethers are, at the pose its inverse binds undo. */
export function clothFitted(setup: SkinnedClothSetup): SkinnedClothSetup {
  const { colliders = [], inverseBind, positions, inverseMass, limits, distance, tethers } = setup;
  if (colliders.length === 0) return setup;
  const count = colliders.length;
  const ends = new Float32Array(count * 6);
  const turn = new Float32Array(count * 4);
  const radii = new Float32Array(count * 2);
  colliders.forEach(({ plane, box, radius = 0, radius2 = radius }, k) => {
    radii[k * 2] = plane === true ? PLANE_RADIUS : box !== undefined ? BOX_RADIUS : radius;
    radii[k * 2 + 1] = radius2;
  });
  const model = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  placeColliders(colliders, atRest(inverseBind), model, new Float32Array(32), ends, turn);
  const out = positions.slice();
  const margin = setup.parameters?.margin ?? 0;
  applyColliders(
    out,
    inverseMass,
    limits?.thickness ?? null,
    margin,
    ends,
    radii,
    turn,
    count,
    null,
  );
  const apart = (a: number, b: number): number =>
    lengthOf(
      (out[a * 3] as number) - (out[b * 3] as number),
      (out[a * 3 + 1] as number) - (out[b * 3 + 1] as number),
      (out[a * 3 + 2] as number) - (out[b * 3 + 2] as number),
    );
  const { pairs, rest } = distance;
  return {
    ...setup,
    distance: {
      ...distance,
      rest: Float32Array.from(rest, (long, k) =>
        Math.max(long, apart(pairs[k * 2] as number, pairs[k * 2 + 1] as number)),
      ),
    },
    ...(tethers === undefined
      ? {}
      : {
          tethers: {
            ...tethers,
            lengths: Float32Array.from(tethers.lengths, (long, k) =>
              Math.max(long, apart(tethers.particles[k] as number, tethers.anchors[k] as number)),
            ),
          },
        }),
  };
}

/** Where each joint is on the body as it was modelled: what its inverse bind undoes, which is a turn and a place. */
function atRest(inverseBind: Float32Array | undefined): Float32Array {
  const out = new Float32Array(inverseBind?.length ?? 16);
  if (inverseBind === undefined) return out;
  for (let j = 0; j < out.length; j += 16) {
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) out[j + c * 4 + r] = inverseBind[j + r * 4 + c] as number;
      out[j + 12 + r] = -(
        (inverseBind[j + r * 4] as number) * (inverseBind[j + 12] as number) +
        (inverseBind[j + r * 4 + 1] as number) * (inverseBind[j + 13] as number) +
        (inverseBind[j + r * 4 + 2] as number) * (inverseBind[j + 14] as number)
      );
    }
    out[j + 15] = 1;
  }
  return out;
}
