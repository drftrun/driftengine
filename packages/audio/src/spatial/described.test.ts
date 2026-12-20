import { expect, test } from 'vitest';
import { stubContext, type StubNode } from '../audioHarness.ts';
import { MixConsole } from '../mix/console.ts';
import { createAmbisonicSoundfield } from './ambisonic.ts';
import { createListener } from './listener.ts';
import { createSpatialSource } from './source.ts';

/*
 * A mix that is rendered is described from end to end before any of it is heard. A place that is assigned and not scheduled
 * is then the place of the whole clip: whatever moved is heard from where it ended up, from the first sample.
 */

test('WHAT MOVES IN A MIX THAT IS RENDERED IS HEARD WHERE IT WAS AT EACH MOMENT, and so are the ears', () => {
  const context = stubContext();
  const mix = new MixConsole(context as unknown as BaseAudioContext);
  const listener = createListener(mix);
  const buffer = context.createBuffer(1, 128) as unknown as AudioBuffer;
  const source = createSpatialSource(listener, buffer, { doppler: true, occlusionRate: 1000 });
  const field = createAmbisonicSoundfield(
    listener,
    context.createBuffer(4, 128) as unknown as AudioBuffer,
  );
  const panner = context.panners[0] as StubNode;
  const speaker = context.panners[1] as StubNode;

  for (const [at, x] of [
    [0, -3],
    [1, 0],
    [2, 4],
  ] as const) {
    mix.at(at);
    listener.set(x * 10, 0, 0, 0, 0, 1);
    source.setOcclusion(at === 1 ? 1 : 0);
    source.place(x, 0, 0, 1);
    field.follow();
  }

  const during = [0.5, 1.5, 2.5];
  expect(during.map((t) => panner.positionX.valueAt(t))).toEqual([-3, 0, 4]);
  expect(during.map((t) => context.listener.positionX.valueAt(t))).toEqual([-30, 0, 40]);
  const ears = during.map((t) => speaker.positionX.valueAt(t));
  expect(ears.map((one) => one - (ears[0] as number))).toEqual([0, 30, 70]);
  /* And a wall was between them for the second of the three, and not for the others. */
  const level = context.made.find((one) => one.inputs.some((from) => from.type === 'lowpass'));
  const [before, behind, after] = during.map((t) => level?.gain.valueAt(t) ?? 0);
  expect(behind).toBeLessThan(0.5);
  expect([before, after]).toEqual([1, 1]);
});

test('a placed sound and a soundfield begin and end at the instant being described', () => {
  const context = stubContext();
  const mix = new MixConsole(context as unknown as BaseAudioContext);
  const listener = createListener(mix);
  const sound = createSpatialSource(
    listener,
    context.createBuffer(1, 128) as unknown as AudioBuffer,
  );
  const field = createAmbisonicSoundfield(
    listener,
    context.createBuffer(4, 128) as unknown as AudioBuffer,
  );
  mix.at(3);
  sound.start();
  field.start();
  mix.at(5);
  field.stop();
  expect(context.sources.map((one) => one.starts)).toEqual([[3], [3]]);
  expect(context.sources[1]?.stops).toEqual([5]);
});
