import { describe, expect, it } from 'vitest';

import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import {
  DEG,
  FRAME,
  JOINTS,
  PARTS,
  about,
  at,
  copy,
  of,
  seenAt,
  standing,
  turnOf,
  turned,
} from './fixture.ts';
import type { V } from './fixture.ts';
import type { Pose } from '../pose.ts';
import { standIn, turnInto, turns } from './standing.ts';
import { UnevenGround } from './unevenGround.ts';
import type { GroundAt } from './unevenGround.ts';

const flat: GroundAt = () => 0;
/** Up ahead by so much for each metre. */
const slope =
  (rise: number): GroundAt =>
  (_, z) =>
    z * rise;
/** A step of 17 cm, whose edge is at `edge` ahead. */
const step =
  (edge: number, high = 0.17): GroundAt =>
  (_, z) =>
    z > edge ? high : 0;

const feet = (): UnevenGround => new UnevenGround(JOINTS, PARTS, standing());
/** So many pictures of the same pose, on the same ground, and what is drawn in the end. */
function after(
  ground: GroundAt,
  pose = standing(),
  m = at(0, 0, 0),
  pictures = 90,
  on = true,
): Pose {
  const uneven = feet();
  let shown = pose;
  for (let k = 0; k < pictures; k += 1) {
    shown = copy(pose);
    uneven.lay(shown, m, FRAME, { on, ground });
  }
  return shown;
}
/** Which way is up from a sole, as it was built flat on the ground. */
function up(pose: Pose, foot: string): V {
  standIn(JOINTS, pose);
  const out = new Float64Array(3);
  turnInto(out, 0, turns, of(foot) * 4, 0, 1, 0);
  return [out[0]!, out[1]!, out[2]!];
}
const [BALL, ANKLE] = [0.025, 0.08];

describe('a body on ground that is not flat', () => {
  it('IS LEFT TO THE LAST BIT WHERE THE GROUND IS FLAT', () => {
    const shown = after(flat);
    expect([...shown.rotation]).toEqual([...standing().rotation]);
    expect([...shown.translation]).toEqual([...standing().translation]);
  });

  it('LAYS ITS SOLES ON A SLOPE, at the height it is there, and bends its legs for it', () => {
    for (const rise of [0.35, -0.35]) {
      const shown = after(slope(rise));
      for (const side of ['left', 'right']) {
        const ball = seenAt(shown, at(0, 0, 0), `${side}Toe`);
        const ankle = seenAt(shown, at(0, 0, 0), `${side}Foot`);
        /* From the slope, square to it, as far as either is from the ground they were built on. */
        const off = ([, y, z]: V): number => (y - z * rise) / Math.hypot(1, rise);
        expect(off(ball), `${side} ball, ${rise}`).toBeCloseTo(BALL, 2);
        expect(off(ankle), `${side} ankle, ${rise}`).toBeCloseTo(ANKLE, 2);
        const [, y, z] = up(shown, `${side}Foot`);
        expect(Math.atan2(-z, y) * DEG).toBeCloseTo(Math.atan(rise) * DEG, 0);
      }
    }
  });

  it('PUTS ONE FOOT ON A STEP WITH ITS SOLE FLAT, for a step is no slope, and leaves the other where it stands', () => {
    const pose = standing();
    /* The left leg a stride ahead. */
    turned(pose, 'leftThigh', about([1, 0, 0], -0.45));
    turned(pose, 'leftFoot', about([1, 0, 0], 0.45));
    pose.translation[of('hips') * 3 + 1] = 0.9 - 0.04;
    const plain = seenAt(pose, at(0, 0, 0), 'rightToe');
    const shown = after(step(0.2), pose);
    const foot = seenAt(shown, at(0, 0, 0), 'leftToe');
    expect(foot[1] - seenAt(pose, at(0, 0, 0), 'leftToe')[1]).toBeCloseTo(0.17, 2);
    expect(up(shown, 'leftFoot')[1]).toBeGreaterThan(0.995);
    expect(Math.abs(seenAt(shown, at(0, 0, 0), 'rightToe')[1] - plain[1])).toBeLessThan(0.005);
  });

  it('and keeps a sole flat that passes over an edge, half of it on the step, as somebody walks', () => {
    const uneven = feet();
    let shown = standing();
    for (let k = 0; k < 40; k += 1) {
      shown = standing();
      /* Ground and body go along together, so the edge stays under the middle of its feet, and nobody stands still. */
      const along = 1.4 * FRAME * k;
      const ground: GroundAt = (_, z) => (z - along > 0.06 ? 0.17 : 0);
      uneven.lay(shown, at(0, along, 0), FRAME, { on: true, ground });
    }
    expect(up(shown, 'leftFoot')[1]).toBeGreaterThan(0.995);
  });

  it('GOES DOWN AND UP WITH THE GROUND UNDER BOTH ITS FEET', () => {
    for (const high of [-0.35, 0.12]) {
      const shown = after(() => high);
      expect(seenAt(shown, at(0, 0, 0), 'hips')[1], `${high}`).toBeCloseTo(0.9 + high, 2);
      expect(seenAt(shown, at(0, 0, 0), 'leftToe')[1]).toBeCloseTo(BALL + high, 3);
    }
  });

  it('SINKS ITS HIPS WHERE THE LOWER FOOT WOULD NOT REACH', () => {
    /* It stands up on the step, and its right foot is over the ground beside it. */
    const beside: GroundAt = (x) => (x < 0 ? 0 : 0.17);
    const m = at(0, 0, 0, 0.17);
    const shown = after(beside, standing(), m);
    expect(seenAt(shown, m, 'rightToe')[1]).toBeCloseTo(BALL, 2);
    expect(seenAt(shown, m, 'leftToe')[1]).toBeCloseTo(0.17 + BALL, 2);
    expect(seenAt(shown, m, 'hips')[1]).toBeLessThan(0.9 + 0.03);
  });

  /*
   * A foot that swings low over the ground meets the edge of a step before it is over it. Lifted once it is, it is there in a single
   * picture, with its toes in the stone before that.
   */
  it('KEEPS THE HIPS AS HIGH OVER A SLOPE AS OVER A FLOOR, however fast somebody goes up or down it', () => {
    /* Of somebody who is carried along a slope, after a second and a half of it: how high the hips are over it, beside a floor. */
    const over = (rise: number, pace: number): number => {
      const uneven = feet();
      let high = 0;
      for (let k = 0; k < 90; k += 1) {
        const z = k * FRAME * pace;
        const pose = standing();
        const m = at(0, z, 0, z * rise);
        uneven.lay(pose, m, FRAME, { on: true, ground: slope(rise) });
        high = seenAt(pose, m, 'hips')[1] - z * rise;
      }
      return high;
    };
    const level = over(0, 1.6);
    for (const rise of [0.5, -0.5])
      for (const pace of [1.6, 4.85])
        /* The ground is asked a little ahead, where it is up to six centimetres higher or lower. */
        expect(Math.abs(over(rise, pace) - level), `${rise} at ${pace}`).toBeLessThan(0.09);
  });

  it('LIFTS A SWINGING FOOT BEFORE THE STEP IT COMES TO, and never has a sole in the stone', () => {
    const uneven = feet();
    const ground = step(0.35);
    let last = Number.NaN;
    for (let k = 0; k <= 50; k += 1) {
      /* The left foot goes a metre and a bit in half a second, five centimetres over the ground at most, as the body follows it. */
      const t = Math.min(1, k / 30);
      const pose = standing();
      const swing = Math.sin(Math.PI * t) * 0.35;
      turned(pose, 'leftThigh', about([1, 0, 0], 0.45 - 0.9 * t - swing * 0.4));
      turned(pose, 'leftShin', about([1, 0, 0], swing));
      turned(pose, 'leftFoot', about([1, 0, 0], -0.45 + 0.9 * t - swing * 0.6));
      const m = at(0, 0.6 * t - 0.15, 0);
      uneven.lay(pose, m, FRAME, { on: true, ground });
      const [, y, z] = seenAt(pose, m, 'leftToe');
      expect(y - ground(0, z, 1), `picture ${k}, at ${z.toFixed(2)}`).toBeGreaterThan(0.008);
      if (!Number.isNaN(last)) expect(Math.abs(y - last), `picture ${k}`).toBeLessThan(0.05);
      last = y;
    }
  });

  it('DOES NOT STAND WITH HALF A FOOT OVER AN EDGE', () => {
    /* The ground ends under the balls of its feet, and it is a long way down from there. */
    const shown = after((_, z) => (z > 0.1 ? Number.NaN : 0));
    for (const side of ['left', 'right']) {
      expect(seenAt(shown, at(0, 0, 0), `${side}Toe`)[2], side).toBeLessThan(0.1);
      expect(seenAt(shown, at(0, 0, 0), `${side}Toe`)[1]).toBeCloseTo(BALL, 2);
    }
  });

  it('LAYS A SOLE FLAT THAT A MOVEMENT HAS ON ITS EDGE WHILE IT STANDS, and leaves one in the air as it is', () => {
    const edged = turned(standing(), 'leftFoot', about([0, 0, 1], 0.35));
    /* It was over by twenty degrees; what is left is along the foot, and the movement's. */
    expect(Math.acos(up(after(flat, edged), 'leftFoot')[1]) * DEG).toBeLessThan(3);
    const raised = turned(copy(edged), 'leftShin', about([1, 0, 0], 0.9));
    const was = up(raised, 'leftFoot');
    const is = up(after(flat, raised), 'leftFoot');
    for (let c = 0; c < 3; c += 1) expect(is[c]).toBeCloseTo(was[c]!, 5);
  });

  it('LEAVES A LEG THAT IS UP AS IT IS, to the last bit on flat ground, whatever the foot that stands is laid flat for', () => {
    const kicks = turned(standing(), 'leftFoot', about([0, 0, 1], 0.2));
    turned(kicks, 'rightThigh', about([1, 0, 0], -2));
    turned(kicks, 'rightShin', about([1, 0, 0], 0.02));
    const shown = after(flat, kicks);
    expect(up(shown, 'leftFoot')[1]).toBeGreaterThan(0.998);
    for (const name of ['rightThigh', 'rightShin', 'rightFoot'])
      expect(turnOf(shown, name), name).toEqual(turnOf(kicks, name));
  });

  it('TURNS AN ANKLE NO FARTHER THAN ONE GOES to lay its sole flat, where it is told how far that is', () => {
    /* Of somebody with stiff ankles, on a slope that asks nineteen degrees of them. */
    const { ankle } = { ankle: { swing: [14, 14, 14, 14], twist: [-14, 14] } } as const;
    const limits = new JointLimits(
      JOINTS,
      standing(),
      personLimits(JOINTS, standing(), PARTS, { ankle }),
    );
    const uneven = feet();
    const loose = feet();
    let [shown, free] = [standing(), standing()];
    for (let k = 0; k < 90; k += 1) {
      uneven.lay((shown = standing()), at(0, 0, 0), FRAME, {
        on: true,
        ground: slope(0.35),
        limits,
      });
      loose.lay((free = standing()), at(0, 0, 0), FRAME, { on: true, ground: slope(0.35) });
    }
    const past = (pose: Pose): number =>
      limits.pastOf(of('leftFoot'), pose.rotation, of('leftFoot') * 4);
    expect(past(free)).toBeGreaterThan(5);
    expect(past(shown)).toBeLessThan(2.5);
    /* And stands on its ball where it stood: the sole gives, and not the place. */
    const [is, was] = [shown, free].map((pose) => seenAt(pose, at(0, 0, 0), 'leftToe')) as [V, V];
    expect(Math.hypot(is[0] - was[0], is[1] - was[1], is[2] - was[2])).toBeLessThan(0.004);
  });

  it('LETS GO OF THE GROUND ONCE THE BODY IS OFF IT, and not in one picture', () => {
    const uneven = feet();
    const ground = slope(0.35);
    let shown = standing();
    for (let k = 0; k < 60; k += 1) {
      shown = standing();
      uneven.lay(shown, at(0, 0, 0), FRAME, { on: true, ground });
    }
    let last = seenAt(shown, at(0, 0, 0), 'leftToe')[1];
    for (let k = 0; k < 60; k += 1) {
      shown = standing();
      uneven.lay(shown, at(0, 0, 0), FRAME, { on: false, ground });
      const y = seenAt(shown, at(0, 0, 0), 'leftToe')[1];
      expect(Math.abs(y - last)).toBeLessThan(0.03);
      last = y;
    }
    expect(last).toBeCloseTo(BALL, 3);
  });
});
