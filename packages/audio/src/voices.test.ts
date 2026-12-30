import { expect, test } from 'vitest';
import { stubContext } from './audioHarness';
import { MixConsole } from './mix/console';
import { Voices } from './voices';
import type { Speakable, VoicesOptions } from './voices';

/** A mix whose clock is turned by hand, and voices whose recordings are as long as they are told to be. */
function stage(options: Partial<VoicesOptions<Speakable>> = {}) {
  let now = 10;
  const mix = new MixConsole(stubContext() as unknown as BaseAudioContext, {
    scheduleAt: () => now,
  });
  mix.bus('music');
  const said: string[] = [];
  const voices = new Voices(mix, {
    load: async (recording) => {
      if (recording === 'gone') throw new Error('404');
      const duration = Number(recording);
      return {
        duration,
        length: duration * 100,
        sampleRate: 100,
        numberOfChannels: 1,
        getChannelData: () => new Float32Array(duration * 100).fill(0.5),
      } as unknown as AudioBuffer;
    },
    onBegin: ({ said: { line } }) => said.push(line),
    onEnd: ({ said: { line } }, wasCut) => said.push(`${wasCut ? 'cut' : 'end'} ${line}`),
    ...options,
  });
  const go = async (seconds: number): Promise<void> => {
    await Promise.resolve();
    await Promise.resolve();
    for (let i = 0; i < Math.round(seconds * 50); i += 1) {
      now += 0.02;
      voices.step();
    }
  };
  const line = (name: string, who: string, recording: string | null, seconds = 1): Speakable => ({
    line: name,
    who,
    recording,
    seconds,
  });
  return { mix, voices, said, go, line };
}

test('ONE LINE AT A TIME FOR EACH SPEAKER, the next in its turn, and two speakers at once', async () => {
  const { voices, said, go, line } = stage();
  voices.say(line('a1', 'a', '2'));
  voices.say(line('a2', 'a', '1'));
  voices.say(line('b1', 'b', '3'));
  await go(0.5);
  expect(said).toEqual(['a1', 'b1']);
  await go(3.2);
  expect(said).toEqual(['a1', 'b1', 'end a1', 'a2', 'end b1', 'end a2']);
  expect(voices.isSpeaking).toBe(false);
});

test('A HIGHER LINE CUTS OFF A LOWER ONE AND NEVER THE OTHER WAY ABOUT, and one whose moment has gone is not said', async () => {
  const { voices, said, go, line } = stage();
  voices.say(line('guess', 'a', '4'));
  await go(1);
  voices.say(line('alarm', 'a', '2'), { rank: 2 });
  await go(0.5);
  expect(said).toEqual(['guess', 'cut guess', 'alarm']);
  const late = voices.say(line('late', 'a', '1'), { waits: 0.5 });
  voices.say(line('after', 'a', '1'), { waits: 9 });
  await go(3);
  expect(said).toEqual(['guess', 'cut guess', 'alarm', 'end alarm', 'after', 'end after']);
  expect(late.isOver).toBe(true);
});

test('the higher of two that wait is said first, and one floor for all is a stage where nobody talks over another', async () => {
  const { voices, said, go, line } = stage({ floorOf: () => 'stage', mayCut: () => false });
  voices.say(line('a', 'a', '1'));
  await go(0.2);
  voices.say(line('b', 'b', '1'));
  voices.say(line('c', 'c', '1'), { rank: 1 });
  voices.say(line('d', 'd', '1'), { rank: 1 });
  await go(5);
  expect(said).toEqual(['a', 'end a', 'c', 'end c', 'd', 'end d', 'b', 'end b']);
  expect(voices.now('stage')).toBeNull();
});

test('THE MUSIC STEPS BACK WHILE SOMEBODY SPEAKS, does not breathe between two lines, and comes again', async () => {
  const { mix, voices, go, line } = stage();
  const music = mix.bus('music');
  const seen: number[] = [];
  voices.say(line('a1', 'a', '1'));
  voices.say(line('a2', 'a', '1'));
  await go(0.02);
  for (let i = 0; i < 110; i += 1) {
    await go(0.02);
    seen.push(music.duckedTo);
  }
  expect(new Set(seen.slice(0, 100))).toEqual(new Set([0.4]));
  await go(0.6);
  expect(music.duckedTo).toBe(1);
});

test('a line without a recording is said for as long as it is read, and the music stays', async () => {
  const { mix, voices, said, go, line } = stage();
  const voice = voices.say(line('words', 'a', null, 1.5));
  await go(1);
  expect(voice.at).toBeCloseTo(1, 1);
  expect(voice.loudness).toBe(0);
  expect(mix.bus('music').duckedTo).toBe(1);
  await go(1);
  expect(said).toEqual(['words', 'end words']);
});

test('one that says nothing any more is hushed with all it had yet to say', async () => {
  const { voices, said, go, line } = stage();
  const voice = voices.say(line('a1', 'a', '5'));
  voices.say(line('a2', 'a', '5'));
  await go(0.5);
  expect(voice.loudness).toBeGreaterThan(0);
  voices.hush('a');
  await go(1);
  expect(said).toEqual(['a1', 'cut a1']);
  expect(voices.isSpeaking).toBe(false);
});
