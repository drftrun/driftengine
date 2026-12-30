import type { AnimationClip, ClipRest } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { refuseClips } from '../checkClip.ts';
import { sampleClip } from '../clip.ts';
import { createPose } from '../pose.ts';
import { restWeight } from './bodyTouch.ts';
import { checkTouch, settleClip } from './checkTouch.ts';
import { REST, at, posed, somebody } from './fixture.ts';
import type { Name } from './fixture.ts';

type Turns = Partial<Record<Name, readonly [axis: readonly number[], degrees: number]>>;
/** A clip of a few poses, a moment each, of every joint that any of them turns. */
function clipOf(
  poses: readonly (readonly [seconds: number, turns: Turns])[],
  rests?: readonly ClipRest[],
): AnimationClip {
  const turned = [...new Set(poses.flatMap(([, turns]) => Object.keys(turns)))] as Name[];
  return {
    name: 'stand',
    durationSec: poses[poses.length - 1]?.[0] ?? 0,
    tracks: turned.map((name) => ({
      joint: at(name),
      path: 'rotation',
      times: Float32Array.from(poses, ([seconds]) => seconds),
      values: new Float32Array(
        poses.flatMap(([, turns]) => [
          ...posed(turns).rotation.subarray(at(name) * 4, at(name) * 4 + 4),
        ]),
      ),
    })),
    ...(rests === undefined ? {} : { rests }),
  };
}
const OUT: Turns = { upperArm: [[0, 0, 1], 25], forearm: [[1, 0, 0], -8] };
const IN: Turns = { upperArm: [[0, 0, 1], -20], forearm: [[1, 0, 0], -8] };

describe('what is wrong with the hands of a clip', () => {
  it('SAYS WHICH HAND IS INSIDE OF WHAT, how deep, when and for how long, and lets a blur by', () => {
    const { touch } = somebody();
    const checked = { rest: REST };
    expect(
      checkTouch(
        clipOf([
          [0, OUT],
          [1, OUT],
        ]),
        touch,
        checked,
      ),
    ).toEqual([]);
    const [found, ...more] = checkTouch(
      clipOf([
        [0, OUT],
        [0.5, IN],
        [1, OUT],
      ]),
      touch,
      checked,
    );
    expect(more).toEqual([]);
    expect(found).toMatchObject({ clip: 'stand', limb: 'arm', kind: 'inside', frame: 30 });
    expect(found?.past).toBeGreaterThan(80);
    expect(found?.says).toMatch(
      /^stand: "hand" is \d+ mm inside of "hips" at frame 30 \(0\.50 s\), for \d+ frames$/,
    );
    expect(() => refuseClips(found === undefined ? [] : [found])).toThrow(/inside of "hips"/);
    /* There and out again in two frames of a sixtieth. */
    const blur = clipOf([
      [0, OUT],
      [0.49, OUT],
      [0.5, IN],
      [0.51, OUT],
      [1, OUT],
    ]);
    expect(checkTouch(blur, touch, { ...checked, jump: 9 })).toEqual([]);
  });

  it('BEGINS WITH THEM AS THEY WERE BUILT WHERE NOBODY SAYS HOW THEY STAND, and not with every joint in one place', () => {
    const { touch } = somebody();
    /* It turns an arm, and says nothing of where any joint is: all of them at nought, a hand was in the chest. */
    const out = clipOf([
      [0, OUT],
      [0.5, OUT],
    ]);
    expect(out.tracks.every(({ path }) => path === 'rotation')).toBe(true);
    expect(checkTouch(out, touch)).toEqual([]);
    expect(checkTouch(out, touch)).toEqual(checkTouch(out, touch, { rest: REST }));
    const into = clipOf([
      [0, IN],
      [0.5, IN],
    ]);
    expect(checkTouch(into, touch)).toEqual(checkTouch(into, touch, { rest: REST }));
    expect(checkTouch(settleClip(into, touch), touch)).toEqual([]);
  });

  it('AND A HAND THAT IS SAID TO REST AND IS IN THE AIR, though a finger of it touches', () => {
    const { touch } = somebody();
    const rests = [{ joint: at('hand'), on: [at('hips')], from: 0.2, to: 0.8 }];
    const [found] = checkTouch(
      clipOf(
        [
          [0, OUT],
          [1, OUT],
        ],
        rests,
      ),
      touch,
      { rest: REST },
    );
    expect(found).toMatchObject({ kind: 'hovers', limb: 'arm', past: 0 });
    expect(found?.says).toMatch(/said to rest on "hips", and 0 % of its palm touches/);
  });

  it('and one that jumps from the way it was going', () => {
    const { touch } = somebody();
    const up: Turns = { upperArm: [[1, 0, 0], -120] };
    const clip = clipOf([
      [0, OUT],
      [0.5, OUT],
      [0.51, up],
      [1, up],
    ]);
    expect(checkTouch(clip, touch, { rest: REST }).map(({ kind }) => kind)).toEqual(['jumps']);
    expect(
      checkTouch(
        clipOf([
          [0, OUT],
          [1, up],
        ]),
        touch,
        { rest: REST },
      ),
    ).toEqual([]);
  });

  it('MENDS A CLIP ONCE AND FOR ALL: played with nobody watching, its hand is out of them and on what it is said to be on', () => {
    const { touch, skeleton } = somebody();
    const rests = [{ joint: at('hand'), on: [at('hips')], from: 1, to: 1.6 }];
    const clip = clipOf(
      [
        [0, OUT],
        [0.4, IN],
        [0.8, OUT],
        [2, OUT],
      ],
      rests,
    );
    expect(
      checkTouch(clip, touch, { rest: REST })
        .map(({ kind }) => kind)
        .sort(),
    ).toEqual(['hovers', 'inside']);
    const mended = settleClip(clip, touch, { rest: REST });
    expect(checkTouch(mended, touch, { rest: REST })).toEqual([]);
    expect(mended.rests).toBe(rests);
    const pose = createPose(skeleton.jointCount);
    pose.translation.set(REST.translation);
    pose.scale.set(REST.scale);
    sampleClip(mended, 1.3, pose);
    skeleton.applyPose(pose);
    expect(touch.share('arm', ['hips'])).toBeGreaterThan(0.55);
    /* Where nothing was wrong it is what it was. */
    const as = createPose(skeleton.jointCount);
    sampleClip(clip, 0.02, as);
    sampleClip(mended, 0.02, pose);
    for (let c = 0; c < 4; c += 1) {
      const o = at('upperArm') * 4 + c;
      expect(pose.rotation[o]).toBeCloseTo(as.rotation[o] as number, 2);
    }
  });

  it('gives back the very clip that nothing is wrong with', () => {
    const { touch } = somebody();
    const clip = clipOf([
      [0, OUT],
      [1, OUT],
    ]);
    expect(settleClip(clip, touch, { rest: REST })).toBe(clip);
  });

  it('lets a rest come on and go over a quarter of a second, and be all there in between', () => {
    expect(
      [0, 0.7, 0.87, 1, 1.5, 2, 2.13, 2.4].map((t) => Math.round(restWeight(1, 2, t) * 100) / 100),
    ).toEqual([0, 0, 0.5, 1, 1, 1, 0.5, 0]);
  });
});
