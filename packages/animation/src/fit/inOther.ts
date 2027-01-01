/**
 * How far places on one of two people are from the other, in the poses both are in: what a hold is chosen by, and what is told of legs.
 *
 * What it gives up is what is farther off than a hand's breadth, which is told as that. What would make it wrong is a skeleton that was posed again without
 * `follows`.
 */
import { MAX_JOINTS } from '@driftengine/core';
import { mat4, vec3 } from 'gl-matrix';

import type { Skeleton } from '../skeleton.ts';
import { around, ask } from '../touch/ground.ts';
import type { Ground, Points } from '../touch/ground.ts';
import { FAR } from '../touch/solid.ts';

/** Somebody as they are in a picture, and where they stand as a matrix. */
export interface Stands {
  readonly skeleton: Skeleton;
  readonly at: Float32Array;
}

/** As many places as are asked at once at the most. */
export const MANY = 256;
/** What is near nothing of them is this far off, in metres. */
export const NOWHERE = 0.1;
const HIT = new Float64Array(5);
const AT = vec3.create();
const WHERE = new Float64Array(MANY * 3);
/** For each joint the way of its places from how they were built to where the other one is asked, twelve numbers, and by which question it was worked out. */
const GOES = new Float64Array(MAX_JOINTS * 12);
const TOLD = new Uint32Array(MAX_JOINTS);
let asked = 0;
const MIDDLE = vec3.create();

/** Have a body that is asked be where its skeleton is posed. */
export function follows(ground: Ground, { palette }: Skeleton): void {
  ground.into.forEach((into, k) => {
    const o = (ground.solid.joints[k] ?? 0) * 16;
    for (let i = 0; i < 16; i += 1) into[i] = palette[o + i] ?? 0;
    mat4.invert(into, into);
  });
}

/** How far each of some places on `mine` is from `other`, in metres and less than nought in them, into `out`. Only those of `parts` are asked that all of it could be near to. */
export function farsOf(
  { at, joints, count }: Points,
  mine: Stands,
  other: Stands,
  ground: Ground,
  parts: Uint8Array,
  out: Float64Array,
): void {
  const { palette } = mine.skeleton;
  /* Once for each joint and not for each place: they come spread over a limb and so mixed. */
  asked = (asked + 1) >>> 0 || 1;
  vec3.zero(MIDDLE);
  for (let i = 0; i < count; i += 1) {
    const joint = joints[i] as number;
    const o = joint * 12;
    if (TOLD[joint] !== asked) {
      /* From how it was built to how it is posed, into the world, and to where the other one stands. */
      for (let c = 0; c < 4; c += 1)
        for (let r = 0; r < 3; r += 1) {
          let sum = 0;
          for (let w = 0; w < 3; w += 1) {
            let x = c === 3 ? (mine.at[12 + w] as number) - (other.at[12 + w] as number) : 0;
            for (let k = 0; k < 3; k += 1)
              x += (mine.at[k * 4 + w] as number) * (palette[joint * 16 + c * 4 + k] as number);
            sum += x * (other.at[r * 4 + w] as number);
          }
          GOES[o + c * 3 + r] = sum;
        }
      TOLD[joint] = asked;
    }
    const [x, y, z] = [at[i * 3] as number, at[i * 3 + 1] as number, at[i * 3 + 2] as number];
    for (let c = 0; c < 3; c += 1) {
      const v =
        (GOES[o + c] as number) * x +
        (GOES[o + 3 + c] as number) * y +
        (GOES[o + 6 + c] as number) * z +
        (GOES[o + 9 + c] as number);
      WHERE[i * 3 + c] = v;
      MIDDLE[c] = (MIDDLE[c] as number) + v / count;
    }
  }
  let reach = 0;
  for (let i = 0; i < count; i += 1)
    reach = Math.max(
      reach,
      Math.hypot(
        (WHERE[i * 3] as number) - MIDDLE[0],
        (WHERE[i * 3 + 1] as number) - MIDDLE[1],
        (WHERE[i * 3 + 2] as number) - MIDDLE[2],
      ),
    );
  const near = around(ground, parts, MIDDLE, reach + 1e-3);
  if (!near.subarray(0, ground.into.length).includes(1)) {
    out.fill(NOWHERE, 0, count);
    return;
  }
  for (let i = 0; i < count; i += 1) {
    vec3.set(AT, WHERE[i * 3] as number, WHERE[i * 3 + 1] as number, WHERE[i * 3 + 2] as number);
    out[i] = ask(ground, near, AT, HIT) ? (HIT[FAR] as number) : NOWHERE;
  }
}
