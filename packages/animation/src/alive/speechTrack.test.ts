import { describe, expect, it } from 'vitest';

import { MOUTH, mouthAt, speechTrack } from './speechTrack.ts';
import type { SpeechTrack } from './speechTrack.ts';

/** Three moments: a jaw all open, a fifth of a smile with lips shut, two fifths open and all round. */
const THREE = [1, 0, 0, 0, 0, 0, 0.2, 0, 0, 1, 0.4, 0, 1, 0, 0];
/** The same as any tool writes it: fifteen bytes, `ff 00 00 00 00 00 33 00 00 ff 66 00 ff 00 00`, as base64. */
const AS_TEXT = '/wAAAAAAMwAA/2YA/wAA';
const read = (track: SpeechTrack, seconds: number): number[] => {
  const out = Array<number>(MOUTH.length).fill(9);
  mouthAt(track, seconds, out);
  return out;
};
const near = (got: readonly number[], wanted: readonly number[]): void =>
  wanted.forEach((each, k) => expect(got[k], MOUTH[k]).toBeCloseTo(each, 6));

describe('what a mouth does beside a sound', () => {
  it('IS BYTES IN BASE64 THAT ANY TOOL CAN WRITE, and the same after it has been in a file', () => {
    const made = speechTrack({ rate: 10, mouth: THREE });
    expect(made).toEqual({ rate: 10, mouth: AS_TEXT });
    const back = speechTrack(JSON.parse(JSON.stringify(made)) as SpeechTrack);
    expect(back).toEqual(made);
    [0, 0.1, 0.2].forEach((at, i) => near(read(back, at), THREE.slice(i * 5, i * 5 + 5)));
    /* One moment is five bytes, which base64 ends with a mark that is none of them. */
    expect(speechTrack({ rate: 10, mouth: [1, 0, 0, 0, 0] }).mouth).toBe('/wAAAAA=');
    near(read({ rate: 10, mouth: '/wAAAAA=' }, 0), [1, 0, 0, 0, 0]);
  });

  it('GOES EVENLY FROM ONE MOMENT TO THE NEXT, and is nothing before it begins and after it ends', () => {
    const track = { rate: 10, mouth: AS_TEXT };
    near(read(track, 0.025), [0.75, 0.05, 0, 0, 0.25]);
    near(read(track, 0.15), [0.2, 0.1, 0.5, 0, 0.5]);
    for (const at of [-5, -0.001, 0.201, 80, Number.NaN])
      expect(read(track, at)).toEqual([0, 0, 0, 0, 0]);
  });

  it('SAYS WHAT IS WRONG WITH ONE AS IT IS LOADED, and not by a mouth that stays shut', () => {
    const says = (rate: number, mouth: string | number[]) => (): SpeechTrack =>
      speechTrack({ rate, mouth });
    expect(says(0, THREE)).toThrow('rate');
    expect(says(50, THREE.slice(1))).toThrow('14 numbers');
    expect(says(50, [])).toThrow('0 numbers');
    expect(says(50, [0, 0, 204, 0, 0])).toThrow('204');
    expect(says(50, AS_TEXT.slice(4))).toThrow('12 numbers');
    expect(says(50, AS_TEXT.replace('/', '_'))).toThrow('base64');
    expect(() => speechTrack({ rate: 50, mouth: THREE, lead: -1 })).toThrow('lead');
  });
});
