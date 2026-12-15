import type { AnimationData } from '@driftengine/game';
import { describe, expect, it } from 'vitest';
import {
  cutAfter,
  cutBefore,
  mixed,
  morphNow,
  movedKey,
  withMorphKey,
  withoutMorphKey,
  turnsNow,
  withEase,
  withKey,
  withPose,
  withoutKey,
} from './keys.ts';

const empty: AnimationData = { name: 'Wave', length: 2, skeleton: 'person', bones: {} };

describe('the keys of an animation', () => {
  it('PUTS A KEY WHERE NONE IS, AND CHANGES THE ONE THAT IS THERE, in order of time', () => {
    const one = withKey(
      withKey(empty, 'head', 'turn', 1, [0, 30, 0]),
      'head',
      'turn',
      0.5,
      [0, 10, 0],
    );
    expect(one.bones['head']?.turn?.map((key) => key.at)).toEqual([0.5, 1]);
    const two = withKey(
      withEase(one, 'head', 'turn', 1, 'out'),
      'head',
      'turn',
      1.001,
      [0, 45.04, 0],
    );
    expect(two.bones['head']?.turn).toEqual([
      { at: 0.5, value: [0, 10, 0] },
      { at: 1.001, value: [0, 45, 0], ease: 'out' },
    ]);
    expect(empty.bones).toEqual({});
  });

  it('TAKES A BONE OUT OF THE FILE WITH ITS LAST KEY', () => {
    const one = withKey(empty, 'head', 'turn', 0, [0, 30, 0]);
    expect(withoutKey(one, 'head', 'turn', 0).bones).toEqual({});
  });

  it('READS BACK THE TURNS IT WAS GIVEN, at a key and between two', () => {
    const posed = withPose(withPose(empty, 0, { head: [0, 0, 0] }), 1, { head: [0, 60, 0] });
    expect(turnsNow(posed, 1, ['head'])['head']).toEqual([0, 60, 0]);
    expect(turnsNow(posed, 0.5, ['head'])['head']).toEqual([0, 30, 0]);
  });

  it('MOVES A KEY IN TIME, OR COPIES IT, kept in order and taking the place of one already there', () => {
    const three = withPose(
      withPose(withPose(empty, 0, { head: [0, 0, 0] }), 1, { head: [0, 30, 0] }),
      1.5,
      {
        head: [0, 60, 0],
      },
    );
    const later = movedKey(three, 'head', 'turn', 0, 1.2);
    expect(later.data.bones['head']?.turn?.map((key) => key.at)).toEqual([1, 1.2, 1.5]);
    expect(later.index).toBe(1);
    const onto = movedKey(three, 'head', 'turn', 0, 1.5);
    expect(onto.data.bones['head']?.turn?.map((key) => [key.at, key.value[1]])).toEqual([
      [1, 30],
      [1.5, 0],
    ]);
    const copied = movedKey(three, 'head', 'turn', 1, 2, true);
    expect(copied.data.bones['head']?.turn?.map((key) => [key.at, key.value[1]])).toEqual([
      [0, 0],
      [1, 30],
      [1.5, 60],
      [2, 30],
    ]);
  });

  it('CUTS BEFORE OR AFTER A MOMENT AND CHANGES NOTHING ON THE SIDE IT KEEPS', () => {
    const posed = withPose(withPose(empty, 0, { head: [0, 0, 0] }), 2, { head: [0, 80, 0] });
    const late = cutBefore(posed, 0.5);
    expect(late.length).toBe(1.5);
    expect(turnsNow(late, 0, ['head'])['head']).toEqual([0, 20, 0]);
    expect(turnsNow(late, 1.5, ['head'])['head']).toEqual([0, 80, 0]);
    const early = cutAfter(posed, 1.5);
    expect(early.length).toBe(1.5);
    expect(turnsNow(early, 1.5, ['head'])['head']).toEqual([0, 60, 0]);
    expect(turnsNow(early, 0.75, ['head'])['head']).toEqual([0, 30, 0]);
  });

  it('MIXES ONE ANIMATION INTO ANOTHER BY AS MUCH AS IT IS ASKED', () => {
    const left = withPose(withPose(empty, 0, { head: [0, 0, 0] }), 2, { head: [0, 0, 0] });
    const right = withPose(withPose(empty, 0, { head: [0, 60, 0] }), 2, { head: [0, 60, 0] });
    const both = mixed(left, right, 0.25, ['head'], 'Both');
    expect(turnsNow(both, 1, ['head'])['head']).toEqual([0, 15, 0]);
    expect(both.name).toBe('Both');
  });

  it('KEYS A FACE’S SHAPE BY ITS NAME, and reads it back between two keys', () => {
    const smiling = withMorphKey(withMorphKey(empty, 'smile', 0, 0), 'smile', 1, 0.8);
    expect(morphNow(smiling, 'smile', 0.5)).toBeCloseTo(0.4, 6);
    expect(
      withoutMorphKey(withoutMorphKey(smiling, 'smile', 1), 'smile', 0).morphs,
    ).toBeUndefined();
  });
});
