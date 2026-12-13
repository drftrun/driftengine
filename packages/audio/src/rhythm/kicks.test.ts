import { describe, expect, it } from 'vitest';

import { judge, play, type Beat } from './drumMachine.ts';
import { detectKicks } from './kicks.ts';

describe('the kicks of a mix', () => {
  it('ARE FOUND AND TIMED IN MUSIC WITH NO BASS UNDER THEM, every one and nothing else', () => {
    const beats: Record<string, Beat> = {
      rock: { bpm: 110, parts: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.' } },
      breakbeat: {
        bpm: 128,
        parts: { kick: 'X.X.......X.....', snare: '....X..o.X..X..o', hat: 'x.' },
      },
      slow: {
        bpm: 84,
        parts: { kick: 'X.....x...X.....', snare: '....X.......X...', hat: 'o.x.' },
      },
    };
    for (const [name, beat] of Object.entries(beats)) {
      const { samples, kicks } = play(beat, 12);
      const { found, invented, worst } = judge(detectKicks(samples, 22050).beats, kicks);
      expect([found, invented], name).toEqual([1, 0]);
      expect(worst, `${name}: the furthest from its hit`).toBeLessThan(0.006);
    }
  });

  it('START WHERE THEY ARE STRUCK even over the tail of the one before', () => {
    /*
     * Two drums a sixteenth apart: where their tails cancel the loudness dips, and the attack was read
     * at the far side of the dip, 40 ms late. That is a kick missed and a kick invented.
     */
    for (const bpm of [100, 120, 140]) {
      const { samples, kicks } = play({ bpm, parts: { kick: 'XX..X.X.' } }, 8);
      const { found, worst } = judge(detectKicks(samples, 22050).beats, kicks);
      expect(found, `${bpm}`).toBe(1);
      expect(worst, `${bpm}`).toBeLessThan(0.006);
    }
  });

  it('ARE TOLD FROM AN 808 AND A CLAP, which an ear for loud low end takes for them', () => {
    const { samples, kicks } = play(
      {
        bpm: 130,
        parts: { kick: 'X...X...X...X...', bass: '..X.......X.....', clap: '....X.......X...' },
      },
      15,
    );
    const { found, invented } = judge(detectKicks(samples, 22050).beats, kicks);
    expect(found).toBeGreaterThan(0.9);
    expect(invented).toBeLessThanOrEqual(kicks.length * 0.15);
  });

  it('are not a clap, a snare or a hat on its own', () => {
    for (const parts of [
      { clap: '....X.......X...' },
      { snare: '..X...X...X...X.' },
      { hat: 'xoxo' },
    ]) {
      const { samples } = play({ bpm: 120, parts }, 8);
      expect(detectKicks(samples, 22050).beats, Object.keys(parts)[0]).toEqual([]);
    }
  });

  it('ARE THE SAME KICKS AT ANY SAMPLE RATE AND ANY LOUDNESS', () => {
    const beat: Beat = { bpm: 125, parts: { kick: 'X...X..xX...X...', snare: '....X.......X...' } };
    for (const [rate, gain] of [
      [22050, 1],
      [44100, 1],
      [48000, 1],
      [22050, 0.05],
    ] as const) {
      const { samples, kicks } = play(beat, 8, rate);
      const heard = detectKicks(
        samples.map((value) => value * gain),
        rate,
      );
      const { found, invented, worst } = judge(heard.beats, kicks);
      /* All but one, at most: a soft one into a loud one is as near as any to not being sure. */
      expect(found, `${rate} at ${gain}`).toBeGreaterThan(1 - 1.5 / kicks.length);
      expect(invented).toBeLessThanOrEqual(1);
      expect(worst).toBeLessThan(0.006);
    }
  });

  it('are none in a track too short to have any, and the first may be at its first sample', () => {
    expect(detectKicks(new Float32Array(0), 44100).beats).toEqual([]);
    expect(detectKicks(new Float32Array(500), 44100).beats).toEqual([]);
    const { samples } = play({ bpm: 120, parts: { kick: 'X...' } }, 4);
    expect(detectKicks(samples, 22050).beats[0]).toBeLessThan(0.006);
  });
});
