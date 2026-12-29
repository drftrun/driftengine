/**
 * What of a person a braid, a belt's end or a strap lies on, as lines with a thickness: for `HangingChain`, out of `bodyOutline`, so it is as thick as they
 * are with what they wear.
 *
 * A trunk is wider than it is deep. As one line it is either too thin at its sides or holds a tail off the back, so it is two, side by side, each as thick as
 * it is deep.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import type { Bar } from './hangingChain.ts';
import type { Outline } from './overGround.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, places, standIn, trunkOf, turnInto, turns } from './standing.ts';
import { cross, inFrame, placed, unit } from './threes.ts';

/** `rest` is the skeleton standing as it was built, and `outline` what it has about its joints. A joint with nothing about it is left out. */
export function personBars(
  joints: readonly Joint[],
  person: PersonJoints,
  rest: Pose,
  outline: Outline,
): Bar[] {
  standIn(joints, rest);
  const of = (ref: string | number): number => jointOf(joints, ref);
  const out = new Float64Array(3);
  const other = new Float64Array(3);
  placed(of(person.left.upperArm), out);
  placed(of(person.right.upperArm), other);
  for (let c = 0; c < 3; c += 1) out[c] = (out[c] as number) - (other[c] as number);
  out[1] = 0;
  unit(out);
  const ahead = new Float64Array(3);
  cross(out, new Float64Array([0, 1, 0]), ahead);

  const bars: Bar[] = [];
  const point = new Float64Array(3);
  /** How far a joint's outline goes along a direction, least and most, from the joint. */
  const goes = (j: number, along: Float64Array): readonly [number, number] => {
    const points = outline[j] ?? [];
    let least = Infinity;
    let most = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      turnInto(
        point,
        0,
        turns,
        j * 4,
        points[i] as number,
        points[i + 1] as number,
        points[i + 2] as number,
      );
      const d = [0, 1, 2].reduce((sum, c) => sum + (point[c] as number) * (along[c] as number), 0);
      least = Math.min(least, d);
      most = Math.max(most, d);
    }
    return [least, most];
  };
  const has = (j: number): boolean => (outline[j]?.length ?? 0) > 0;
  const told = (j: number, side: number, front: number): Float64Array =>
    inFrame(
      j,
      ...([0, 1, 2].map((c) => (out[c] as number) * side + (ahead[c] as number) * front) as [
        number,
        number,
        number,
      ]),
    );

  const { hips, trunk } = trunkOf(joints, person);
  const neck = of(person.neck);
  const head = of(person.head);
  const up = [hips, ...trunk, neck, head];
  up.forEach((j, i) => {
    if (!has(j)) return;
    const [right, left] = goes(j, out);
    const [behind, before] = goes(j, ahead);
    const deep = (before - behind) / 2;
    const middle = (before + behind) / 2;
    const beside = j === head || j === neck ? 0 : Math.max(0, (left - right) / 2 - deep);
    const to = up[i + 1] ?? j;
    /* A head goes on up from its joint by as much as it has over it, less what the end of a line is round. */
    const high = to === j ? Math.max(0, goes(j, new Float64Array([0, 1, 0]))[1] - deep) : 0;
    for (const side of beside > 0.01 ? [beside, -beside] : [0]) {
      const ends = told(to, side, middle);
      if (high > 0) {
        const over = inFrame(to, 0, high, 0);
        for (let c = 0; c < 3; c += 1) ends[c] = (ends[c] as number) + (over[c] as number);
      }
      bars.push({ from: j, to, thick: deep, begins: told(j, side, middle), ends });
    }
  });
  for (const side of [person.left, person.right])
    for (const [from, to] of [
      [side.upperArm, side.forearm],
      [side.forearm, side.hand],
      [side.thigh, side.shin],
      [side.shin, side.foot],
    ] as const)
      if (has(of(from))) bars.push({ from: of(from), to: of(to), thick: about(of(from), of(to)) });
  return bars;

  /** How thick a limb is: the middle one of how far its outline is from its line, since a sleeve has a hem and an elbow sticks out. */
  function about(j: number, to: number): number {
    const line = new Float64Array(3);
    for (let c = 0; c < 3; c += 1)
      line[c] = (places[to * 3 + c] as number) - (places[j * 3 + c] as number);
    unit(line);
    const points = outline[j] ?? [];
    const far: number[] = [];
    for (let i = 0; i < points.length; i += 3) {
      turnInto(
        point,
        0,
        turns,
        j * 4,
        points[i] as number,
        points[i + 1] as number,
        points[i + 2] as number,
      );
      const along = [0, 1, 2].reduce(
        (sum, c) => sum + (point[c] as number) * (line[c] as number),
        0,
      );
      far.push(
        Math.hypot(...[0, 1, 2].map((c) => (point[c] as number) - along * (line[c] as number))),
      );
    }
    return far.sort((a, b) => a - b)[far.length >> 1] ?? 0;
  }
}
