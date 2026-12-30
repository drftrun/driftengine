import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import {
  DEG,
  PARTS,
  apart,
  at,
  far,
  of,
  over,
  seenAt,
  standing,
  turnOf,
} from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { sampleHeld } from '../clip.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { checkTouch } from '../touch/checkTouch.ts';
import { REST, bent, body, clipOf } from './fixture.ts';
import { fitClip } from './fitClip.ts';
import { restsOf } from './restsOf.ts';

const HERE = at(0, 0, 0);
const X: [number, number, number] = [1, 0, 0];
const Z: [number, number, number] = [0, 0, 1];
const poseOf = (clip: AnimationClip, seconds: number): Pose => {
  const pose = createPose(REST.translation.length / 3);
  pose.translation.set(REST.translation);
  pose.rotation.set(REST.rotation);
  pose.scale.set(REST.scale);
  sampleHeld(clip, seconds, pose);
  return pose;
};
const frames = (clip: AnimationClip): Pose[] =>
  Array.from({ length: Math.round(clip.durationSec * 60) + 1 }, (_, f) => poseOf(clip, f / 60));
const seen = (pose: Pose, name: string): V => seenAt(pose, HERE, name);

/** A second of walking on the spot, once round, its arms close by and swinging: the hips from side to side by so much. */
const walk = (sway = 0.02, arms = 0): AnimationClip =>
  clipOf(1, (t) => {
    const pose = standing();
    const swing = Math.sin(t * 2 * Math.PI);
    pose.translation[0] = swing * sway;
    for (const [side, s] of [
      ['left', 1],
      ['right', -1],
    ] as const) {
      bent(pose, `${side}Thigh`, X, -swing * s * 22);
      bent(pose, `${side}Shin`, X, 8 + Math.max(0, -swing * s) * 30);
      bent(pose, `${side}UpperArm`, X, swing * s * 14);
      bent(pose, `${side}UpperArm`, Z, -arms * s);
    }
    return pose;
  });
const worst = (clip: AnimationClip, touch: ReturnType<typeof body>['touch']): number =>
  Math.max(
    0,
    ...checkTouch(clip, touch, { rest: REST, deep: 0.002, frames: 1 }).map((one) =>
      one.kind === 'inside' ? one.past : 0,
    ),
  );

describe('a whole clip on a body it was not recorded on', () => {
  it('BRINGS THE ARMS OUT OF BROADER HIPS, and leaves everything else as it was', () => {
    const { touch } = body({ hips: 0.29 });
    const clip = walk();
    expect(worst(clip, touch)).toBeGreaterThan(25);
    const { clip: fitted, before, after } = fitClip(clip, touch, { person: PARTS, rest: REST });
    expect(worst(fitted, touch)).toBeLessThan(1);
    expect(before).toBeGreaterThan(0.025);
    expect(after).toBeLessThan(0.009);
    const [a, b] = [frames(clip), frames(fitted)];
    a.forEach((was, f) => {
      const now = b[f] as Pose;
      for (const foot of ['leftFoot', 'rightFoot'])
        expect(far(seen(was, foot), seen(now, foot))).toBeLessThan(0.006);
      expect(far(seen(was, 'head'), seen(now, 'head'))).toBeLessThan(0.02);
      /* Out a little, and the way it swung: not up like a wing, and not turned over. */
      for (const hand of ['leftHand', 'rightHand']) {
        expect(far(seen(was, hand), seen(now, hand))).toBeLessThan(0.12);
        expect(seen(now, hand)[1] - seen(was, hand)[1]).toBeLessThan(0.03);
      }
    });
  });

  it('ONLY THE ARMS GIVE unless more is asked for: head, back, hips and legs are as they were recorded, to the last bit', () => {
    const { touch } = body({ hips: 0.29 });
    const clip = walk();
    const { clip: fitted, gave } = fitClip(clip, touch, { person: PARTS, rest: REST });
    expect(gave.length).toBeGreaterThan(0);
    for (const { name } of gave) expect(name).toMatch(/Collar|UpperArm|Forearm|Hand/);
    const [a, b] = [frames(clip), frames(fitted)];
    a.forEach((was, f) => {
      const now = b[f] as Pose;
      expect(now.translation).toEqual(was.translation);
      for (const name of ['hips', 'spine', 'chest', 'neck', 'head', 'leftThigh', 'rightShin'])
        expect(seen(now, name)).toEqual(seen(was, name));
    });
  });

  it('SAYS WHICH JOINT IS PAST WHERE IT GOES, before and after, and not only how deep an arm is', () => {
    const { touch, limits } = body({ hips: 0.29 });
    /* The left elbow 50 the wrong way of how it was built, all along: a recording's own fault, and nothing that touches. */
    const clip = clipOf(1, (t) => {
      const pose = frames(walk())[Math.round(t * 29)] as Pose;
      return bent(pose, 'leftForearm', X, 50);
    });
    const how = { person: PARTS, rest: REST } as const;
    const { past, gave } = fitClip(clip, touch, { ...how, limits });
    expect(past.joint).toBe('leftForearm');
    const elbow = of('leftForearm');
    const own = bent(standing(), 'leftForearm', X, 50).rotation;
    expect(own.slice(elbow * 4, elbow * 4 + 4)).toEqual(
      (frames(clip)[9] as Pose).rotation.slice(elbow * 4, elbow * 4 + 4),
    );
    expect(past.before).toBeGreaterThan(20);
    expect(past.before).toBeCloseTo(limits.pastOf(elbow, own, elbow * 4), 3);
    /* Asked to keep joints to how far they go it brings it most of the way back. */
    expect(past.after).toBeLessThan(past.before / 3);
    expect(gave.some(({ name }) => name === 'leftForearm')).toBe(true);
    /* And without limits nobody can say. */
    expect(fitClip(clip, touch, how).past).toEqual({ before: 0, after: 0, joint: '' });
  });

  it('GIVES LEAST: what nothing touches is not turned at all, and a clip with nothing wrong is given back', () => {
    const { touch } = body();
    const clip = walk(0.02, 8);
    expect(worst(clip, touch)).toBe(0);
    const fit = fitClip(clip, touch, { person: PARTS, rest: REST });
    expect(fit.clip).toBe(clip);
    expect(fit.gave).toEqual([]);
    /* And of one that has an arm in it, that arm gives most. */
    const broad = body({ hips: 0.29 });
    const [most] = fitClip(walk(), broad.touch, { person: PARTS, rest: REST }).gave;
    expect(most?.name).toMatch(/UpperArm|Forearm/);
    expect(most?.degrees).toBeLessThan(20);
  });

  it('LETS THIGHS BRUSH: a leg as deep in the other as it was recorded stays there, and the hips do not begin to sway', () => {
    const { touch } = body({ hips: 0.29 });
    const clip = clipOf(1, (t) => {
      const pose = walkPose(t);
      for (const [side, s] of [
        ['left', 1],
        ['right', -1],
      ] as const)
        bent(pose, `${side}Thigh`, Z, -s * 7);
      return pose;
    });
    const { clip: fitted } = fitClip(clip, touch, { person: PARTS, rest: REST, gives: 'all' });
    const [a, b] = [frames(clip), frames(fitted)];
    /* They are in each other, by more than cloth, and it is no fault. */
    expect(
      fitClip(clip, touch, { person: PARTS, rest: REST, brush: 0, rounds: 1 }).before,
    ).toBeGreaterThan(0.02);
    let parted = 0;
    a.forEach((was, f) => {
      const now = b[f] as Pose;
      expect(over(seen(was, 'hips'), seen(now, 'hips'))).toBeLessThan(0.01);
      expect(over(seen(was, 'leftFoot'), seen(now, 'leftFoot'))).toBeLessThan(0.008);
      expect(over(seen(was, 'rightFoot'), seen(now, 'rightFoot'))).toBeLessThan(0.008);
      /* The knees say it first: kept apart with both feet held, they bow out. */
      for (const knee of ['leftShin', 'rightShin'])
        parted = Math.max(parted, over(seen(was, knee), seen(now, knee)));
    });
    expect(parted).toBeLessThan(0.006);
  });

  it('LETS BY WHAT WAS BUILT IN EACH OTHER: thighs of somebody heavy, deeper than any that brush, which no turn of a leg can mend', () => {
    /* Each of them four and a half centimetres over the middle: nine in the other as they stand. */
    const { touch } = body({ hips: 0.2, apart: -0.045 });
    const clip = walk(0.03, 9);
    const { clip: fitted } = fitClip(clip, touch, { person: PARTS, rest: REST, gives: 'all' });
    const [a, b] = [frames(clip), frames(fitted)];
    let parted = 0;
    a.forEach((was, f) => {
      for (const joint of ['leftShin', 'rightShin', 'leftFoot', 'rightFoot', 'hips'])
        parted = Math.max(parted, over(seen(was, joint), seen(b[f] as Pose, joint)));
    });
    expect(parted).toBeLessThan(0.006);
  });

  it('THE TRUNK GIVES TOO, where it is asked to: a bow that folds a belly into both thighs comes up as far as it has to', () => {
    const { touch } = body({ belly: 0.24 });
    const clip = clipOf(1.5, (t) => {
      const pose = standing();
      const down = Math.sin(Math.min(1, t / 0.75) * (Math.PI / 2)) ** 2;
      /* Sitting, both thighs ahead, and bent over them. */
      for (const side of ['left', 'right']) {
        bent(pose, `${side}Thigh`, X, -85);
        bent(pose, `${side}Shin`, X, 85);
        bent(pose, `${side}UpperArm`, X, -40);
      }
      bent(pose, 'spine', X, 32 * down);
      bent(pose, 'chest', X, 12 * down);
      return pose;
    });
    const {
      clip: fitted,
      before,
      after,
      gave,
    } = fitClip(clip, touch, { person: PARTS, rest: REST, gives: 'all' });
    expect(before).toBeGreaterThan(0.03);
    /* Arms alone can do nothing about it, and it is said that it is still there. */
    expect(fitClip(clip, touch, { person: PARTS, rest: REST }).after).toBeGreaterThan(0.03);
    expect(after).toBeLessThan(0.012);
    expect(gave.map(({ name }) => name)).toEqual(expect.arrayContaining(['spine']));
    /* The head still looks where it looked. */
    const [was, now] = [poseOf(clip, 1.4), poseOf(fitted, 1.4)];
    const looks = (pose: Pose): number => {
      let turn = 0;
      for (const name of ['hips', 'spine', 'chest', 'neck', 'head']) turn += turnAboutX(pose, name);
      return turn;
    };
    expect(Math.abs(looks(was) - looks(now))).toBeLessThan(1);
  });

  it('NEVER TREMBLES, and one that goes round still does', () => {
    const { touch } = body({ hips: 0.29 });
    const clip = walk();
    const { clip: fitted } = fitClip(clip, touch, { person: PARTS, rest: REST });
    const all = frames(fitted);
    const told = frames(clip);
    const shakes = (list: Pose[], name: string): number => {
      let most = 0;
      for (let f = 1; f + 1 < list.length; f += 1) {
        const [p, q, r] = [f - 1, f, f + 1].map((k) => seen(list[k] as Pose, name)) as [V, V, V];
        most = Math.max(
          most,
          Math.hypot(
            ...[0, 1, 2].map((c) => (p[c] as number) - 2 * (q[c] as number) + (r[c] as number)),
          ),
        );
      }
      return most;
    };
    for (const name of ['leftHand', 'rightHand', 'leftForearm', 'hips', 'head'])
      expect(shakes(all, name) - shakes(told, name)).toBeLessThan(0.0015);
    const [first, last] = [all[0] as Pose, all[all.length - 1] as Pose];
    for (const name of ['leftUpperArm', 'rightUpperArm', 'spine', 'leftHand'])
      expect(apart(turnOf(first, name), turnOf(last, name))).toBeLessThan(0.2);
  });

  it('A HAND THAT HAS HOLD OF SOMETHING STAYS ON IT, to the millimetre, and the rest finds a way', () => {
    const { touch } = body({ hips: 0.29 });
    const clip = walk();
    const { clip: fitted } = fitClip(clip, touch, {
      person: PARTS,
      rest: REST,
      gives: 'all',
      keeps: [{ joint: 'head' }, { joint: 'leftFoot' }, { joint: 'rightFoot', from: 0.2, to: 0.6 }],
    });
    const [a, b] = [frames(clip), frames(fitted)];
    a.forEach((was, f) => {
      expect(far(seen(was, 'head'), seen(b[f] as Pose, 'head'))).toBeLessThan(0.002);
      expect(far(seen(was, 'leftFoot'), seen(b[f] as Pose, 'leftFoot'))).toBeLessThan(0.002);
    });
  });

  it('BRINGS A HAND ON TO WHAT IT IS SAID TO REST ON, on a body it was not recorded on', () => {
    const { touch } = body({ hips: 0.2 });
    /* A hand by a hip, a hand's breadth out from where these hips are. */
    const clip = clipOf(
      0.5,
      () => {
        const pose = standing();
        bent(pose, 'leftUpperArm', Z, 22);
        bent(pose, 'leftForearm', X, -20);
        return pose;
      },
      { rests: [{ joint: of('leftHand'), on: [of('hips'), of('leftThigh')], from: 0, to: 0.5 }] },
    );
    const { clip: fitted } = fitClip(clip, touch, { person: PARTS, rest: REST });
    const found = checkTouch(fitted, touch, { rest: REST });
    expect(found.map(({ says }) => says)).toEqual([]);
    /* And no part of the arm was wrung for it. */
    expect(
      apart(turnOf(poseOf(clip, 0.3), 'leftHand'), turnOf(poseOf(fitted, 0.3), 'leftHand')),
    ).toBeLessThan(75);
  });
});

function walkPose(t: number): Pose {
  return poseOf(walk(), t);
}
function turnAboutX(pose: Pose, name: string): number {
  const o = of(name) * 4;
  return 2 * Math.atan2(pose.rotation[o] as number, pose.rotation[o + 3] as number) * DEG;
}

describe('what rests on what, read off a clip', () => {
  const sits = (t: number): Pose => {
    const pose = standing();
    for (const side of ['left', 'right']) {
      bent(pose, `${side}Thigh`, X, -85);
      bent(pose, `${side}Shin`, X, 85);
    }
    /* Both hands down on their thighs, and from the half on the right one is up and about. */
    const up = Math.max(0, Math.min(1, (t - 1) / 0.25));
    for (const [side, s, lifts] of [
      ['left', 1, 0],
      ['right', -1, up],
    ] as const) {
      bent(pose, `${side}UpperArm`, X, -10 - lifts * 45);
      bent(pose, `${side}Forearm`, X, -22 - lifts * 50);
      bent(pose, `${side}Forearm`, Z, -30 * s);
      /* The palm down, as a hand lies: on its edge it lies on nothing. */
      bent(pose, `${side}Hand`, Z, 20 * s);
    }
    return pose;
  };

  it('FINDS A HAND THAT LIES IN A LAP, for as long as it does, and lets it lie there on somebody broader', () => {
    const own = body();
    const clip = clipOf(2, sits);
    const rests = restsOf(clip, own.touch, { person: PARTS, rest: REST });
    const [left, right] = ['leftHand', 'rightHand'].map((hand) =>
      rests.filter(({ joint }) => joint === of(hand)),
    ) as [typeof rests, typeof rests];
    expect(left).toHaveLength(1);
    expect(left[0]?.on).toContain(of('leftThigh'));
    expect(left[0]?.from).toBeLessThan(0.1);
    expect(left[0]?.to).toBeGreaterThan(1.9);
    expect(right).toHaveLength(1);
    expect(right[0]?.to).toBeGreaterThan(0.85);
    expect(right[0]?.to).toBeLessThan(1.25);
  });

  it('AND BOTH LIE IN A BROADER LAP, one of them until it is lifted, with nothing in the leg on the way up', () => {
    const { touch } = body({ hips: 0.26 });
    const clip = clipOf(0.9, (t) => sits(t + 0.6));
    const rests = ['left', 'right'].map((side) => ({
      joint: of(`${side}Hand`),
      on: [of(`${side}Thigh`)],
      from: 0,
      to: side === 'left' ? 0.9 : 0.4,
    }));
    const { clip: fitted } = fitClip({ ...clip, rests }, touch, { person: PARTS, rest: REST });
    expect(checkTouch(fitted, touch, { rest: REST }).map((one) => one.says)).toEqual([]);
    /* It is up by forty centimetres, and was not held down for it: a line that is smooth has let go of most of that by then. */
    expect(seen(poseOf(fitted, 0.88), 'rightHand')[1]).toBeGreaterThan(
      seen(poseOf(clip, 0.88), 'rightHand')[1] - 0.05,
    );
  });

  it('AN ARM THAT HANGS BESIDE A LEG RESTS ON NOTHING, however near it is, standing or walking', () => {
    const { touch } = body({ hips: 0.27 });
    expect(restsOf(walk(), touch, { person: PARTS, rest: REST })).toEqual([]);
    expect(
      restsOf(
        clipOf(1, () => standing()),
        touch,
        { person: PARTS, rest: REST },
      ),
    ).toEqual([]);
    /* Nor does one that is drawn along a leg, though it touches it all the way. */
    const drawn = clipOf(1, (t) => {
      const pose = sits(0);
      bent(pose, 'leftUpperArm', X, 9 * Math.sin(t * 4 * Math.PI));
      bent(pose, 'leftForearm', X, -9 * Math.sin(t * 4 * Math.PI));
      return pose;
    });
    const found = restsOf(drawn, body().touch, { person: PARTS, rest: REST });
    expect(found.filter(({ joint }) => joint === of('leftHand'))).toEqual([]);
    expect(found.filter(({ joint }) => joint === of('rightHand'))).toHaveLength(1);
  });
});
