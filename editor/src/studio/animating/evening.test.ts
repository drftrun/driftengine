/** The time of an animation made even: its poses stay, and so does what is told by time beside them. */
import { describe, expect, it } from 'vitest';
import type { AnimationData } from '@driftengine/game';

import { jerksIn, makeMotion, needsPeople } from './animator.ts';

/** Somebody who all but stands for half a second and is bent right over a tenth of a second later. */
const hangs = (more: Partial<AnimationData> = {}): AnimationData => ({
  name: 'Bow',
  length: 1.2,
  skeleton: 'person',
  bones: {
    hips: {
      turn: [
        { at: 0, value: [0, 0, 0] },
        { at: 0.5, value: [2, 0, 0] },
        { at: 0.6, value: [60, 0, 0] },
        { at: 1.2, value: [62, 0, 0] },
      ],
    },
  },
  ...more,
});

describe('an animation that is off all at once', () => {
  it('IS SAID WHERE IT IS, and one that takes its time is not', () => {
    const jerks = jerksIn(hangs());
    expect(jerks?.at).toBeGreaterThan(0.45);
    expect(jerks?.at).toBeLessThan(0.65);
    const slow = hangs();
    slow.bones['hips'] = {
      turn: [
        { at: 0, value: [0, 0, 0] },
        { at: 1.2, value: [62, 0, 0] },
      ],
    };
    expect(jerksIn(slow)).toBeNull();
    /* A blow is off at once, and so is whoever takes one: neither is wrong with it. */
    expect(jerksIn(hangs({ lands: 0.55 }))).toBeNull();
    expect(jerksIn({ ...slow, skeleton: 'assets/dog.glb' })).toBeNull();
  });

  it('IS EVENED WITH ALL THAT IS TOLD BY TIME GONE ALONG: what it says and where a hand rests', () => {
    const was = hangs({
      loop: false,
      free: ['leftLowerArm'],
      events: [{ at: 0.55, message: 'bent' }],
      rests: [{ hand: 'left', on: ['hips'], from: 0.1, to: 0.6 }],
    });
    const { data } = makeMotion({ name: 'Bow', from: was, even: true });
    expect(jerksIn(data)).toBeNull();
    expect(data.length).toBeCloseTo(was.length, 3);
    expect(data.free).toEqual(['leftLowerArm']);
    /* What is said as they are half way down is said as they are half way down. */
    const bent = (one: AnimationData, at: number): number => {
      const keys = one.bones['hips']?.turn ?? [];
      const i = Math.max(
        1,
        keys.findIndex((key) => key.at >= at),
      );
      const [a, b] = [keys[i - 1], keys[i]] as [(typeof keys)[number], (typeof keys)[number]];
      return a.value[0] + ((b.value[0] - a.value[0]) * (at - a.at)) / (b.at - a.at);
    };
    const said = data.events?.[0]?.at as number;
    expect(Math.abs(bent(data, said) - bent(was, 0.55))).toBeLessThan(3);
    const rest = data.rests?.[0];
    expect(Math.abs(bent(data, rest?.to as number) - bent(was, 0.6))).toBeLessThan(3);
    expect(rest?.from).toBeLessThan(0.2);
  });

  it('asks nobody who was recorded for it', () => {
    expect(needsPeople({ name: 'Bow', from: hangs(), even: true })).toBe(false);
    expect(needsPeople({ name: 'Bow', from: hangs() })).toBe(true);
    expect(needsPeople({ name: 'Bow', from: hangs(), even: true, natural: 0.5 })).toBe(true);
    expect(needsPeople({ name: 'Bow', poses: [], natural: 0 })).toBe(false);
  });

  it('and a movement that is told in poses may be made even as it is made', () => {
    const poses = [
      { at: 0, pose: {} },
      { at: 30, pose: { chest: [0, 4, 0] } },
      { at: 36, pose: { hips: [0, 0.62, -0.25], pelvis: [0, 45, 0], chest: [30, 95, 0] } },
      { at: 70, pose: {} },
    ] as const;
    const made = makeMotion({ name: 'Bow', poses, natural: 0 });
    expect(made.findings.map(({ wrong }) => wrong)).toContain('snaps');
    const even = makeMotion({ name: 'Bow', poses, natural: 0, even: true });
    expect(even.findings.map(({ wrong }) => wrong)).not.toContain('snaps');
    expect(even.frames).toBe(made.frames);
  });
});
