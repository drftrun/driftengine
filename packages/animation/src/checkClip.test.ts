import type { AnimationClip, Joint, JointLimit } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { checkClip, refuseClips } from './checkClip.ts';
import { JointLimits } from './limits.ts';
import { createPose } from './pose.ts';

const JOINTS: readonly Joint[] = [
  { name: 'thigh', parent: -1 },
  { name: 'shin', parent: 0 },
];
const KNEE: JointLimit = { joint: 1, kind: 'hinge', axis: [1, 0, 0], from: -5, to: 140 };
const HIP: JointLimit = { joint: 0, kind: 'hinge', axis: [1, 0, 0], from: -90, to: 30 };
const about = (degrees: number): number[] => [
  Math.sin((degrees * Math.PI) / 360),
  0,
  0,
  Math.cos((degrees * Math.PI) / 360),
];
/** A second of a knee that goes from nothing to `far` and back, the farthest in its middle, and a hip that stays at `hip`. */
const kick = (far: number, hip = 0): AnimationClip => ({
  name: 'kick',
  durationSec: 1,
  tracks: [
    {
      joint: 1,
      path: 'rotation',
      times: Float32Array.of(0, 0.5, 1),
      values: Float32Array.from([...about(0), ...about(far), ...about(0)]),
    },
    {
      joint: 0,
      path: 'rotation',
      times: Float32Array.of(0),
      values: Float32Array.from(about(hip)),
    },
  ],
});
const limits = (): JointLimits => new JointLimits(JOINTS, createPose(2), [KNEE, HIP]);

describe('checking a clip against how far its joints go', () => {
  it('SAYS THE CLIP, THE JOINT, THE MOMENT AND BY HOW MUCH, once a joint and at its worst', () => {
    const found = checkClip(kick(170), limits());
    expect(found).toHaveLength(1);
    const [one] = found;
    expect(one).toMatchObject({ clip: 'kick', joint: 1, name: 'shin', frame: 30 });
    expect(one?.seconds).toBeCloseTo(0.5, 6);
    expect(one?.past).toBeCloseTo(30, 1);
    /* Over 140 from 140/170 of the way there to as much after: 24.7 to 35.3 of 60 frames. */
    expect(one?.frames).toBe(11);
    expect(one?.says).toMatch(/kick.*shin.*30 degrees.*frame 30.*0\.50 s.*11 frames/);
    expect(checkClip(kick(120), limits())).toEqual([]);
  });

  it('looks at its last pose as well, where somebody who fell is left lying', () => {
    const fall: AnimationClip = {
      name: 'fall',
      durationSec: 1,
      tracks: [
        {
          joint: 1,
          path: 'rotation',
          times: Float32Array.of(0, 0.99, 1),
          values: Float32Array.from([...about(0), ...about(0), ...about(165)]),
        },
      ],
    };
    expect(checkClip(fall, limits())[0]).toMatchObject({ frame: 60, frames: 1 });
    expect(checkClip(fall, limits())[0]?.past).toBeCloseTo(25, 1);
  });

  it('lets by what is a blur, what is hardly anything, and a joint that is broken on purpose', () => {
    expect(checkClip(kick(170), limits(), { slack: 31 })).toEqual([]);
    expect(checkClip(kick(170), limits(), { frames: 12 })).toEqual([]);
    expect(checkClip(kick(170), limits(), { frames: 11 })).toHaveLength(1);
    expect(checkClip(kick(170), limits(), { except: ['shin'] })).toEqual([]);
    const off = limits();
    off.setMode('off', 'shin');
    expect(checkClip(kick(170), off)).toEqual([]);
  });

  it('looks whatever the mode and changes none, from how the skeleton rests where the clip says nothing', () => {
    const own = limits();
    own.setMode('hard');
    const rest = createPose(2);
    rest.rotation.set(about(60), 0);
    /* No track for the hip, which rests past its end. */
    const still: AnimationClip = { name: 'still', durationSec: 0, tracks: [] };
    expect(checkClip(still, own, { rest })[0]).toMatchObject({
      name: 'thigh',
      frame: 0,
      frames: 1,
    });
    expect(own.modeOf('shin')).toBe('hard');
  });

  it('AND FAILS WHAT ASKED, WITH ALL OF THEM, worst first, where there is any', () => {
    const found = [...checkClip(kick(150), limits()), ...checkClip(kick(170, 45), limits())];
    expect(found).toHaveLength(3);
    expect(() => refuseClips(found)).toThrow(
      /3 things.*\n.*30 degrees[^]*15 degrees[^]*10 degrees/,
    );
    expect(() => refuseClips([])).not.toThrow();
  });
});
