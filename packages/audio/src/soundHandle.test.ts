import { expect, test } from 'vitest';
import { StubContext, type StubNode } from './audioHarness.ts';
import { AudioGraph } from './graph.ts';
import { MixConsole } from './mix/console.ts';
import type { SoundHandle } from './soundHandle.ts';
import { createListener } from './spatial/listener.ts';
import { createSpatialSource } from './spatial/source.ts';

/*
 * What a sound that was begun can be asked and told, and that it is the same of one through the mix and one placed in
 * the world. Every expected number is worked out by hand from the recording below.
 */

const RATE = 48_000;

/** Two seconds: half a second of nothing, a second at a quarter of full scale, and half a second at an eighth. */
function recording(): { buffer: AudioBuffer; readonly read: number } {
  const samples = new Float32Array(2 * RATE);
  for (let i = 0.5 * RATE; i < 2 * RATE; i += 1) {
    const level = i < 1.5 * RATE ? 0.25 : 0.125;
    samples[i] = i % 2 === 0 ? level : -level;
  }
  let read = 0;
  const buffer = {
    ...{ duration: 2, length: samples.length, sampleRate: RATE, numberOfChannels: 1 },
    getChannelData: () => {
      read += 1;
      return samples;
    },
  } as unknown as AudioBuffer;
  return {
    buffer,
    get read() {
      return read;
    },
  };
}

async function graphOn(context: StubContext): Promise<AudioGraph> {
  const graph = await AudioGraph.create({
    stemCount: 1,
    context: context as unknown as BaseAudioContext,
  });
  if (graph === null) throw new Error('the stub context did not build a graph');
  return graph;
}

const held = (sound: SoundHandle | null): SoundHandle => {
  if (sound === null) throw new Error('nothing was played');
  return sound;
};

/** The two ways there are of playing something once, each begun at second 10 with the same recording. */
const WAYS: Record<
  string,
  (context: StubContext, buffer: AudioBuffer) => Promise<{ sound: SoundHandle; level: StubNode }>
> = {
  'through the mix': async (context, buffer) => {
    const graph = await graphOn(context);
    context.currentTime = 10;
    const sound = held(graph.play(buffer, 0.8));
    return { sound, level: behind(context) };
  },
  'placed in the world': async (context, buffer) => {
    const mix = new MixConsole(context as unknown as BaseAudioContext);
    context.currentTime = 10;
    const sound = createSpatialSource(createListener(mix), buffer);
    sound.start();
    /* Its own level is the second node after it: the first is what a wall takes out of it. */
    return { sound, level: behind(context, 2) };
  },
};

/** The node `far` after the last source that was made, which is where its loudness is. */
function behind(context: StubContext, far = 1): StubNode {
  const made = context.made;
  let node = context.sources.at(-1) as StubNode;
  for (let i = 0; i < far; i += 1) node = made.find((one) => one.inputs.includes(node)) as StubNode;
  return node;
}

for (const [way, begin] of Object.entries(WAYS)) {
  test(`A SOUND ${way.toUpperCase()} SAYS WHEN IT BEGAN, HOW LOUD IT IS AND WHEN IT IS OVER`, async () => {
    const context = new StubContext();
    const { sound } = await begin(context, recording().buffer);
    expect(sound.startedAt).toBe(10);

    const heard: number[] = [];
    for (const at of [10.2, 11, 11.8]) {
      context.currentTime = at;
      expect(sound.over).toBe(false);
      heard.push(sound.loudness);
    }
    /* Against the loudest there is of it, so a quiet recording opens a mouth as far as a loud one. */
    expect(heard.map((one) => Number(one.toFixed(4)))).toEqual([0, 1, 0.5]);

    context.currentTime = 12;
    expect(sound.over).toBe(true);
    expect(sound.loudness).toBe(0);
  });

  test(`a sound ${way} goes away over the time it is given, and is over with it`, async () => {
    const context = new StubContext();
    const { sound, level } = await begin(context, recording().buffer);
    const source = context.sources.at(-1);

    const full = level.gain.value;
    expect(full).toBeGreaterThan(0);
    const left = (at: number): number => level.gain.valueAt(at) / full;

    context.currentTime = 11;
    sound.stop(0.4);
    expect([left(11), left(11.2), left(11.4)].map((one) => Number(one.toFixed(6)))).toEqual([
      1, 0.5, 0,
    ]);
    expect(source?.stops.at(-1)).toBeCloseTo(11.4, 9);

    context.currentTime = 11.3;
    expect(sound.over).toBe(false);
    expect(sound.loudness).toBeCloseTo(0.25, 6);

    /* Cut off as it goes: from where it had got to, or it is a click, and what was heard until then is as it was. */
    sound.stop();
    expect([left(11.2), left(11.3)].map((one) => Number(one.toFixed(6)))).toEqual([0.5, 0.25]);
    const ends = source?.stops.at(-1) ?? 0;
    expect(ends).toBeGreaterThan(11.3);
    expect(ends).toBeLessThan(11.32);
    expect(left(ends)).toBe(0);

    /* And asked to go slowly again, it does not come back. */
    sound.stop(5);
    expect(source?.stops.at(-1)).toBe(ends);
    context.currentTime = 11.32;
    expect(sound.over).toBe(true);
  });
}

test('A SOUND NOBODY HOLDS COSTS WHAT IT ALWAYS DID: no more nodes, and the recording is not read', async () => {
  const context = new StubContext();
  const graph = await graphOn(context);
  const kept = recording();
  const before = context.made.length;
  graph.play(kept.buffer);
  expect(context.made.length - before, 'a source and its level').toBe(2);
  expect(kept.read).toBe(0);
  expect(graph.play(undefined)).toBeNull();
  expect(graph.play(kept.buffer, 0)).toBeNull();
});

test('a mix that is being described and not heard answers for the instant it is at', async () => {
  const context = new StubContext();
  const graph = await graphOn(context);
  graph.at(4);
  const sound = held(graph.play(recording().buffer));
  expect([sound.startedAt, context.sources.at(-1)?.starts]).toEqual([4, [4]]);
  graph.at(5);
  expect([sound.over, Number(sound.loudness.toFixed(4))]).toEqual([false, 1]);
  graph.at(6);
  expect(sound.over).toBe(true);
});

test('a wall does not bring back a placed sound that was stopped', async () => {
  const context = new StubContext();
  const listener = createListener(new MixConsole(context as unknown as BaseAudioContext));
  const sound = createSpatialSource(listener, recording().buffer, { occlusionRate: 1000 });
  expect(sound.startedAt, 'a moment that has not come').toBe(Infinity);
  sound.start();
  const level = behind(context, 2);
  sound.stop(1);
  const left = level.gain.value;
  sound.setOcclusion(1);
  sound.place(0, 0, -5, 1 / 60);
  expect(sound.occlusion).toBeGreaterThan(0.9);
  expect(level.gain.value).toBe(left);
  /* Told again, it goes from what it was going down from and not from what the wall leaves of it. */
  context.currentTime = 0.5;
  sound.stop();
  expect(level.gain.valueAt(0.5)).toBeCloseTo(left / 2, 9);
});
