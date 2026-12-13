import { describe, expect, it } from 'vitest';

import { judge, play, type Beat } from './drumMachine.ts';
import { KickDetector } from './kickDetector.ts';
import { LiveKicks } from './liveKicks.ts';

/** When each kick was heard and when it says it was struck, the music arriving `block` samples at a time. */
function listen(samples: Float32Array, rate: number, block: number) {
  const live = new LiveKicks(rate);
  const heard: number[] = [];
  const struck: number[] = [];
  for (let from = 0; from < samples.length; from += block) {
    const to = Math.min(samples.length, from + block);
    if (!live.push(samples, from, to)) continue;
    heard.push(to / rate);
    struck.push(to / rate - live.ago);
  }
  return { heard, struck };
}

const ROCK: Beat = {
  bpm: 110,
  parts: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.' },
};
const HEAVY: Beat = {
  bpm: 130,
  parts: { kick: 'X...X...X...X...', bass: '..X.......X.....', clap: '....X.......X...' },
};

describe('kicks heard as they are played', () => {
  it('ARE HEARD WITHIN 35 MS OF BEING STRUCK, and it says when that was', () => {
    const { samples, kicks } = play(ROCK, 12);
    const { heard, struck } = listen(samples, 22050, 128);
    const { found, invented, worst } = judge(struck, kicks);
    expect([found, invented]).toEqual([1, 0]);
    expect(worst, 'when it says it was').toBeLessThan(0.006);
    kicks.forEach((kick, i) => {
      const after = (heard[i] as number) - kick;
      expect(after).toBeGreaterThan(0);
      expect(after, `kick ${i}`).toBeLessThan(0.035);
    });
  });

  it('ARE TOLD FROM THE BASS AND THE CLAP, most of them, with so little heard of each', () => {
    const { samples, kicks } = play(HEAVY, 15);
    const { found, invented } = judge(listen(samples, 22050, 256).struck, kicks);
    expect(found).toBeGreaterThan(0.85);
    expect(invented).toBeLessThan(kicks.length * 0.35);
  });

  it('ARE THE SAME KICKS HOWEVER THE MUSIC IS CUT UP, which is what a frame rate does to it', () => {
    const { samples } = play(HEAVY, 10);
    const reference = listen(samples, 22050, 1).struck;
    expect(reference.length).toBeGreaterThan(10);
    for (const block of [92, 153, 367, 735, 2205]) {
      const { struck } = listen(samples, 22050, block);
      expect(struck.length, `${block} at a time`).toBe(reference.length);
      /* To a sample of the low end, which is as finely as it knows when the last one was. */
      struck.forEach((at, i) => {
        expect(Math.abs(at - (reference[i] as number))).toBeLessThan(0.0004);
      });
    }
  });

  it('are none in silence, and what follows a gap is not judged by what came before it', () => {
    const live = new LiveKicks(44100);
    expect(live.push(new Float32Array(44100))).toBe(false);
    const { samples } = play(ROCK, 4);
    live.push(samples);
    live.clear();
    expect(live.ago).toBe(Infinity);
    expect(live.push(new Float32Array(44100)), 'nothing left of the music').toBe(false);
  });
});

describe('the detector a game follows', () => {
  /** Nodes over a finished track, at `time`, as an audio context would have them. */
  function over(samples: Float32Array, rate: number) {
    const at = { currentTime: 0 };
    const silent = {
      frequencyBinCount: 512,
      getFloatFrequencyData: (out: Float32Array) => out.fill(-Infinity),
    } as unknown as AnalyserNode;
    const heard = {
      fftSize: 4096,
      getFloatTimeDomainData: (out: Float32Array) => {
        const end = Math.round(at.currentTime * rate);
        for (let i = 0; i < out.length; i++) out[i] = samples[end - out.length + i] ?? 0;
      },
    } as unknown as AnalyserNode;
    const detector = new KickDetector({
      wide: silent,
      kick: silent,
      heard,
      bandpass: { frequency: { setTargetAtTime: () => {} } } as unknown as BiquadFilterNode,
      context: Object.assign(at, { sampleRate: rate }) as unknown as BaseAudioContext,
    });
    return { detector, at };
  }

  it('PULSES ON EACH KICK AND RESTS BETWEEN THEM, at 30 frames a second as at 144', () => {
    const { samples, kicks } = play(ROCK, 8);
    for (const hz of [30, 60, 144]) {
      const { detector, at } = over(samples, 22050);
      /* Running before the music is, as a game's is. */
      detector.update(0);
      const pulses: number[] = [];
      let was = 0;
      for (let frame = 1; frame < 8 * hz; frame++) {
        at.currentTime = frame / hz;
        detector.update((frame * 1000) / hz);
        if (detector.pulse > was) pulses.push(frame / hz);
        was = detector.pulse;
      }
      expect(pulses.length, `${hz}`).toBe(kicks.length);
      pulses.forEach((pulse, i) => {
        expect(pulse - (kicks[i] as number), `${hz}, kick ${i}`).toBeLessThan(0.035 + 1 / hz);
      });
    }
  });

  /*
   * A page that acted on a kick watched for the pulse to jump and undid the detector's own formula to
   * learn how sure it was. The third kick of each bar is struck softer than the two before it.
   */
  it('COUNTS EACH KICK AND SAYS HOW SURE IT IS, for a game that acts on one', () => {
    const { samples, kicks } = play(ROCK, 8);
    const { detector, at } = over(samples, 22050);
    detector.update(0);
    const strengths: number[] = [];
    for (let frame = 1; frame < 8 * 60; frame++) {
      at.currentTime = frame / 60;
      detector.update((frame * 1000) / 60);
      if (detector.hits > strengths.length) strengths.push(detector.strength);
    }
    expect(strengths.length).toBe(kicks.length);
    for (let i = 2; i < strengths.length; i += 3) {
      expect(strengths[i], `the soft kick of bar ${i / 3}`).toBeLessThan(
        strengths[i - 1] as number,
      );
    }
    for (const strength of strengths) expect(strength).toBeGreaterThan(0);
  });

  it('starts again after a tab was hidden, rather than hearing the jump as a kick', () => {
    const { samples } = play({ bpm: 60, parts: { bass: 'X...............' } }, 10);
    const { detector, at } = over(samples, 22050);
    for (let frame = 1; frame < 120; frame++) {
      at.currentTime = 1 + frame / 60;
      detector.update(at.currentTime * 1000);
    }
    const before = detector.pulse;
    at.currentTime = 9.1;
    detector.update(9100);
    expect(detector.pulse).toBeLessThanOrEqual(before);
  });
});
