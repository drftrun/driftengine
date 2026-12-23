import type { AnimationData } from '@driftengine/game';
import { describe, expect, it } from 'vitest';

import { placeOf, restAt, withRest, withRestAs } from './rests.ts';

const STAND: AnimationData = { name: 'Stand', length: 3, skeleton: 'person', bones: {} };

describe('what a hand is said to rest on', () => {
  it('IS SAID FROM WHERE THE TIME STANDS TO THE END, and changed and taken away there and nowhere else', () => {
    const on = withRest(STAND, 'left', 1, 'hip');
    expect(on.rests).toEqual([
      { hand: 'left', on: ['hips', 'leftUpperLeg', 'spine'], from: 1, to: 3 },
    ]);
    expect(restAt(on, 'left', 0.5)).toBeNull();
    expect(restAt(on, 'right', 2)).toBeNull();
    expect(restAt(on, 'left', 0.8)?.index).toBe(0);
    const both = withRest(withRestAs(on, 0, { to: 1.5 }), 'left', 2.5, 'chest');
    expect(both.rests?.map((rest) => [placeOf(rest), rest.from, rest.to])).toEqual([
      ['hip', 1, 1.5],
      ['chest', 2.5, 3],
    ]);
    expect(withRest(both, 'left', 1.2, 'arm').rests?.map(placeOf)).toEqual(['arm', 'chest']);
    expect(withRest(both, 'left', 1.2, null).rests?.map(placeOf)).toEqual(['chest']);
  });

  it('leaves nothing behind where none is left', () => {
    expect(withRest(withRest(STAND, 'right', 0, 'arm'), 'right', 1, null)).toEqual(STAND);
    expect('rests' in withRest(STAND, 'right', 1, null)).toBe(false);
  });

  it('knows a place by the bone it is meant for, however the rest of it was written', () => {
    expect(placeOf({ hand: 'left', on: ['rightLowerArm'], from: 0, to: 1 })).toBe('arm');
    expect(placeOf({ hand: 'left', on: ['leftFoot'], from: 0, to: 1 })).toBeNull();
  });
});
