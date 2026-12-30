/**
 * Which ways of which joints nobody limited, by name: for a build, or a test of a character, since a limit that was forgotten says nothing.
 *
 * A joint turns about three lines, and each is a thing of its own to forget: an ankle that is kept from rolling and from turning nods right through its shin. A joint with no limit has all three free, and one that has a limit may have one free still, for it was told as all the way round.
 *
 * What it gives up is to know which of them were meant: a hip that carries all of a body goes where the body goes, a helper goes along with its bone, and those are named in `leaves`.
 */
import type { Joint, JointLimit } from '@driftengine/drft';

import { jointOf } from './alive/standing.ts';
import type { JointRef } from './alive/standing.ts';

/** A way a joint turns that nothing keeps. */
export interface FreeAxis {
  readonly joint: number;
  readonly name: string;
  /** `folds`: about the line across its bone it bends about. `leans`: its bone out of the plane of that. `turns`: about its bone's own length. */
  readonly axis: 'folds' | 'leans' | 'turns';
  /** The same in a sentence. */
  readonly says: string;
}

/** As far as this and more, both ways together, in degrees, is all the way round. */
const ROUND = 355;
const SAYS = {
  folds: 'bends any way it likes, to and fro',
  leans: 'leans any way it likes, to either side',
  turns: 'turns right round about its own length',
} as const;

/** Every way of every joint that has no limit, joint after joint. `leaves` are those that are free on purpose; what nothing hangs from is asked as the rest are. */
export function freeAxes(
  joints: readonly Joint[],
  limits: readonly JointLimit[],
  { leaves = [] }: { readonly leaves?: readonly JointRef[] } = {},
): readonly FreeAxis[] {
  const left = new Set(leaves.map((ref) => jointOf(joints, ref)));
  const known = new Map(limits.map((one) => [one.joint, one]));
  return joints.flatMap(({ name }, joint) => {
    if (left.has(joint)) return [];
    const limit = known.get(joint);
    const free = (axis: FreeAxis['axis']): FreeAxis => ({
      joint,
      name,
      axis,
      says: `"${name}" ${SAYS[axis]}: ${limit === undefined ? 'it has no limit' : 'its limit is all the way round there'}`,
    });
    if (limit === undefined) return [free('folds'), free('leans'), free('turns')];
    /* A hinge is kept to its line by its play, which is nought where it is not said. */
    if (limit.kind === 'hinge') return limit.to - limit.from >= ROUND ? [free('folds')] : [];
    const [toward, away, aside, other] = limit.swing;
    const { twists } = limit;
    const [from, to] =
      twists === undefined ? limit.twist : [Math.max(...twists.from), Math.min(...twists.to)];
    return [
      ...(toward + away >= ROUND ? [free('folds')] : []),
      ...(aside + other >= ROUND ? [free('leans')] : []),
      ...(to - from >= ROUND ? [free('turns')] : []),
    ];
  });
}
