import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { DEG, JOINTS, PARTS, at, far, of, seenAt, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import type { Pose } from '../pose.ts';
import { carryCollars } from './carryCollars.ts';
import { REST, bent, clipOf } from './fixture.ts';
import { sampled } from './search.ts';

const HERE = at(0, 0, 0);
const X: [number, number, number] = [1, 0, 0];
const Z: [number, number, number] = [0, 0, 1];
const seen = (clip: AnimationClip, seconds: number, name: string): V =>
  seenAt(sampled(clip, seconds, REST), HERE, name);
/** A second in which both arms go from hanging to so many degrees up, to the side or ahead of them; what else there is of the pose is up to the test. */
const lifts = (
  degrees: number,
  way: 'aside' | 'ahead',
  more: (pose: Pose, t: number) => void = () => undefined,
): AnimationClip =>
  clipOf(1, (t) => {
    const pose = standing();
    /* An upper arm of theirs hangs 19 degrees out from straight down, which is where it is counted from. */
    const from = Math.atan2(0.08, 0.23) * DEG;
    for (const [side, s] of [
      ['left', 1],
      ['right', -1],
    ] as const) {
      bent(pose, `${side}UpperArm`, Z, -from * s);
      if (way === 'aside') turnedOver(pose, `${side}UpperArm`, Z, degrees * t * s);
      else turnedOver(pose, `${side}UpperArm`, X, -degrees * t);
    }
    more(pose, t);
    return pose;
  });
/** Turned as whatever it hangs from has it, on top of how it is turned. */
function turnedOver(
  pose: Pose,
  name: string,
  axis: [number, number, number],
  degrees: number,
): void {
  const own = [...pose.rotation.subarray(of(name) * 4, of(name) * 4 + 4)];
  pose.rotation.set([0, 0, 0, 1], of(name) * 4);
  bent(pose, name, axis, degrees);
  const [ax, ay, az, aw] = pose.rotation.subarray(of(name) * 4, of(name) * 4 + 4) as unknown as [
    number,
    number,
    number,
    number,
  ];
  const [bx, by, bz, bw] = own as [number, number, number, number];
  pose.rotation.set(
    [
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    ],
    of(name) * 4,
  );
}
const carried = (clip: AnimationClip, more = {}): AnimationClip =>
  carryCollars(clip, JOINTS, { person: PARTS, rest: REST, ...more });
/** How far one joint is from another, as three numbers. */
const from = (clip: AnimationClip, t: number, a: string, b: string): V => {
  const [p, q] = [seen(clip, t, a), seen(clip, t, b)];
  return [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
};
/** By how much a shoulder is higher, further out and further ahead than it was, in metres. */
const went = (was: AnimationClip, is: AnimationClip, t: number, side: string): V => {
  const [p, q] = [seen(was, t, `${side}UpperArm`), seen(is, t, `${side}UpperArm`)];
  return [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
};

describe('collar bones that go with the arms', () => {
  it('AN ARM THAT GOES UP TAKES ITS SHOULDER ALONG by a third of the way past the first of it, and points where it pointed', () => {
    const clip = lifts(150, 'aside');
    const is = carried(clip);
    for (const side of ['left', 'right']) {
      /* The first thirty degrees are the arm's own. */
      expect(Math.hypot(...went(clip, is, 0.18, side))).toBeLessThan(0.0005);
      /* At ninety: a third of sixty, less what it begins softly by, of a collar bone of fourteen centimetres. */
      expect(went(clip, is, 0.6, side)[1]).toBeGreaterThan(0.036);
      expect(went(clip, is, 0.6, side)[1]).toBeLessThan(0.05);
      /* And all the way up the five to seven centimetres that are measured on people. */
      expect(went(clip, is, 1, side)[1]).toBeGreaterThan(0.05);
      expect(went(clip, is, 1, side)[1]).toBeLessThan(0.07);
      for (const t of [0.4, 0.6, 1])
        expect(
          far(
            from(clip, t, `${side}UpperArm`, `${side}Hand`),
            from(is, t, `${side}UpperArm`, `${side}Hand`),
          ),
        ).toBeLessThan(1e-5);
    }
    /* The left as the right, and nobody else at all. */
    const [l, r] = [went(clip, is, 0.7, 'left'), went(clip, is, 0.7, 'right')];
    expect(far(l, [-r[0], r[1], r[2]])).toBeLessThan(1e-5);
    expect(seen(is, 0.7, 'head')).toEqual(seen(clip, 0.7, 'head'));
    /* As much of it as is asked for. */
    expect(went(clip, carried(clip, { share: 1 / 6 }), 0.6, 'left')[1]).toBeLessThan(0.025);
    expect(carried(clip, { share: 0, ahead: 0 })).toBe(clip);
  });

  it('ONE THAT REACHES AHEAD TAKES IT AHEAD, however the chest is turned', () => {
    const clip = lifts(90, 'ahead');
    const is = carried(clip);
    /* Seventeen degrees of a collar bone of fourteen centimetres. */
    expect(went(clip, is, 1, 'left')[2]).toBeGreaterThan(0.035);
    expect(went(clip, is, 1, 'left')[2]).toBeLessThan(0.045);
    /* Lying on their back it is the same: every joint turned as it was in what it hangs from. */
    const lies = carried(lifts(90, 'ahead', (pose) => bent(pose, 'hips', X, -90)));
    for (const name of ['leftCollar', 'rightUpperArm'])
      sampled(lies, 0.8, REST)
        .rotation.subarray(of(name) * 4, of(name) * 4 + 4)
        .forEach((x, c) =>
          expect(x).toBeCloseTo(sampled(is, 0.8, REST).rotation[of(name) * 4 + c] ?? NaN, 5),
        );
  });

  it('ADDS NOTHING TO WHAT A RECORDING KNOWS: a shoulder that is up already goes no further, and a shrug is left alone', () => {
    const up = (degrees: number) => (pose: Pose) => {
      bent(pose, 'leftCollar', Z, degrees);
      /* The arm points as it did. */
      turnedOver(pose, 'leftUpperArm', Z, -degrees);
    };
    const [bare, known] = [lifts(120, 'aside'), lifts(120, 'aside', up(20))];
    const [a, b] = [carried(bare), carried(known)];
    expect(far(seen(a, 1, 'leftUpperArm'), seen(b, 1, 'leftUpperArm'))).toBeLessThan(0.001);
    expect(far(seen(known, 0.6, 'leftUpperArm'), seen(b, 0.6, 'leftUpperArm'))).toBeLessThan(1e-6);
    const shrug = clipOf(1, (t) => {
      const pose = standing();
      up(-10 + 30 * t)(pose);
      return pose;
    });
    expect(carried(shrug)).toBe(shrug);
  });

  it('BRINGS NO SHOULDER AHEAD THAT ITS OWN RECORDING MOVES: whoever wore a marker on it knew how far it came', () => {
    /* An arm that reaches ahead, once with a collar bone nobody recorded and once with one that is up by 15 of the 20 it would be. */
    const own = (pose: Pose, t: number): void => {
      bent(pose, 'leftCollar', Z, 15 * t);
      turnedOver(pose, 'leftUpperArm', Z, -15 * t);
    };
    const [bare, known] = [lifts(90, 'ahead'), lifts(90, 'ahead', own)];
    /* Seventeen degrees ahead of 14 centimetres where nothing is known, and less than a fifth of that where something is. */
    expect(went(bare, carried(bare), 1, 'left')[2]).toBeGreaterThan(0.035);
    expect(went(known, carried(known), 1, 'left')[2]).toBeLessThan(0.007);
    /* The right one nobody recorded either. */
    expect(went(known, carried(known), 1, 'right')[2]).toBeGreaterThan(0.035);
  });

  it('CLIPS THAT MEET IN ONE POSE STILL DO, whatever comes before it, and joints may be told by their places', () => {
    const quick = lifts(110, 'aside');
    const slow = clipOf(0.5, () => sampled(quick, 1, REST));
    const [a, b] = [sampled(carried(quick), 1, REST), sampled(carried(slow), 0, REST)];
    a.rotation.forEach((x, i) => expect(x).toBeCloseTo(b.rotation[i] ?? NaN, 6));
    const told = (side: 'left' | 'right') => ({
      ...PARTS[side],
      upperArm: of(`${side}UpperArm`),
      forearm: of(`${side}Forearm`),
    });
    const byPlace = carried(quick, {
      person: { ...PARTS, left: told('left'), right: told('right') },
      collars: { left: of('leftCollar'), right: 'rightCollar' },
    });
    expect(byPlace).toEqual(carried(quick));
  });
});
