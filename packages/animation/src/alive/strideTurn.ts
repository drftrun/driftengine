/**
 * Walking one way and facing another, out of one walk that goes ahead: circling somebody, backing off with a gun up, stepping aside.
 *
 * The legs go where the body goes, the hips half of the way round to there, and the back brings the chest round again to where it looks. **Past square to that they walk backwards**, which is
 * the same steps the other way about: `pace` is −1 then, for the clock of the clip.
 *
 * What it gives up is a crossing of the feet that is made for it: stepping square aside the thighs pass close by each other. What would make it wrong is a clip that was made for going aside,
 * which is turned a second time by this.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { Settling } from '../settling.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  standIn,
  trunkOf,
  turns,
  withinInto,
  within,
  wrapped,
} from './standing.ts';

/** How much of the way the hips go, the thighs making up what is left. */
const HIPS = 0.5;
/** Past the first of these, in radians, they begin to walk backwards, and under the second they begin to walk ahead again. */
const [BACK, AHEAD] = [1.75, 1.45];
/** How soon the legs are round, a second. */
const ROUND = 19;
const NOTHING = 1e-6;

const turn = new Float64Array(4);
const all = new Float64Array(4);
const above = new Float64Array(4);
const now = new Float64Array(4);

/** Walking one way and facing another, out of one walk that goes ahead. */
export class StrideTurn {
  /** Which way about the steps go: 1, or −1 backwards. What a clip's seconds are gone on by is times this. */
  pace: 1 | -1 = 1;
  private readonly hips: number;
  private readonly trunk: readonly number[];
  private readonly thighs: readonly [number, number];
  private readonly rounds = new Settling();

  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
  ) {
    const { hips, trunk } = trunkOf(joints, person);
    this.hips = hips;
    this.trunk = trunk;
    this.thighs = [jointOf(joints, person.left.thigh), jointOf(joints, person.right.thigh)];
  }

  /**
   * Turns the legs of a pose for going `way` round from where the body faces, to its left, in radians: the angle of how it goes less its own. `weight` is how much of a gait there is, since
   * whoever stands goes nowhere.
   */
  step(pose: Pose, way: number, dtSec: number, weight = 1): void {
    const { hips, trunk, joints } = this;
    const to = wrapped(way);
    this.pace = Math.abs(to) > (this.pace < 0 ? AHEAD : BACK) ? -1 : 1;
    const goes = this.pace < 0 ? to - Math.sign(to) * Math.PI : to;
    this.rounds.comes(goes, ROUND, dtSec);
    const by = this.rounds.one * within(weight, 0, 1);
    if (Math.abs(by) < NOTHING) return;
    standIn(joints, pose);
    this.turned(pose, hips, by * HIPS, 0);
    for (const thigh of this.thighs) this.turned(pose, thigh, by * (1 - HIPS), by * HIPS);
    /* Round again, a joint after the other. */
    for (let i = 0; i < trunk.length; i += 1)
      this.turned(
        pose,
        trunk[i] as number,
        (-by * HIPS) / trunk.length,
        by * HIPS * (1 - i / trunk.length),
      );
  }

  /** One joint turned about the vertical by so much, on what it hangs from, which has been turned by `before` already. */
  private turned(pose: Pose, j: number, by: number, before: number): void {
    const { parent } = this.joints[j] as Joint;
    aboutInto(all, 0, 0, 1, 0, before);
    aboutInto(turn, 0, 0, 1, 0, by + before);
    joinInto(now, 0, turn, 0, turns, j * 4);
    if (parent < 0) {
      for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = now[c] as number;
      return;
    }
    joinInto(above, 0, all, 0, turns, parent * 4);
    withinInto(pose.rotation, j * 4, above, 0, now, 0);
  }
}
