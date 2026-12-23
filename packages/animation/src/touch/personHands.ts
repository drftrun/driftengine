import type { Joint } from '@driftengine/drft';
import { vec3 } from 'gl-matrix';

import type { JointRef, PersonJoints } from '../alive/standing.ts';
import { jointOf } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import type { TouchLimb } from './bodyTouch.ts';

/**
 * Both hands of a person, for `BodyTouch`, from which joint is which part of them, as `personLimits` works out how far those go: where an arm
 * begins, which way its palm looks as they were built, and whatever fingers hang from it. `rest` is how they were built.
 */
export function personHands(
  joints: readonly Joint[],
  rest: Pose,
  parts: PersonJoints,
): Record<'left' | 'right', TouchLimb> {
  const at = (ref: JointRef): number => jointOf(joints, ref);
  const places = placesOf(joints, rest);
  const from = (a: number, b: number): vec3 =>
    vec3.subtract(vec3.create(), places[b] as vec3, places[a] as vec3);
  const left = from(at(parts.right.upperArm), at(parts.left.upperArm));
  const up = from(at(parts.left.thigh), at(parts.neck));
  const ahead = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), left, up));
  const hangs = (joint: number, above: number): boolean => {
    for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) if (j === above) return true;
    return false;
  };
  const hand = (side: 'left' | 'right'): TouchLimb => {
    const [root, mid, tip] = [parts[side].upperArm, parts[side].forearm, parts[side].hand].map(
      at,
    ) as [number, number, number];
    const other = at(parts[side === 'left' ? 'right' : 'left'].upperArm);
    /* A collarbone is their arm's own, and a chest that both arms hang from is not. */
    const above = joints[root]?.parent ?? -1;
    const own = above >= 0 && !hangs(other, above) ? above : root;
    /* An arm that hangs has its palm to them, and one held out has it down: square to it and to the way they look. */
    const palm = vec3.cross(vec3.create(), from(mid, tip), ahead);
    if (side === 'right') vec3.negate(palm, palm);
    const fingers = joints.flatMap((joint, j) => {
      if (joint.parent !== tip) return [];
      const chain = [j];
      for (let next = j; next >= 0;) {
        next = joints.findIndex(({ parent }) => parent === next);
        if (next >= 0) chain.push(next);
      }
      return [chain.slice(0, 3)];
    });
    return {
      root,
      mid,
      tip,
      own,
      pole: [...vec3.negate(vec3.create(), ahead)],
      palm: [...vec3.normalize(palm, palm)],
      fingers,
    };
  };
  return { left: hand('left'), right: hand('right') };
}

/** Where each joint is as they were built. */
function placesOf(joints: readonly Joint[], rest: Pose): vec3[] {
  const turns: [number, number, number, number][] = [];
  const out: vec3[] = [];
  joints.forEach(({ parent }, j) => {
    const [x, y, z] = [0, 1, 2].map((c) => rest.translation[j * 3 + c] ?? 0) as [
      number,
      number,
      number,
    ];
    const own = [0, 1, 2, 3].map((c) => rest.rotation[j * 4 + c] ?? 0) as [
      number,
      number,
      number,
      number,
    ];
    const over = turns[parent];
    const place = vec3.fromValues(x, y, z);
    if (over !== undefined)
      vec3.add(place, vec3.transformQuat(place, place, over), out[parent] as vec3);
    out.push(place);
    turns.push(over === undefined ? own : after(over, own));
  });
  return out;
}
const after = (
  [ax, ay, az, aw]: readonly [number, number, number, number],
  [bx, by, bz, bw]: readonly [number, number, number, number],
): [number, number, number, number] => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
