/** Fades of a mix rendered offline, by a real audio engine: what is heard at each moment, and not what was written. */
import { MixConsole } from '@driftengine/audio';
import { describe, expect, test } from 'vitest';
import { hostAudioContexts } from './audio.ts';

const { OfflineAudioContext } = hostAudioContexts({ sink: 'none' });
const RATE = 8000;

/** A steady tone of one through a bus, and how loud it comes out at each time asked for. */
async function heard(
  write: (console: MixConsole) => void,
  at: readonly number[],
): Promise<number[]> {
  const context = new OfflineAudioContext(1, RATE * 6, RATE);
  const mix = new MixConsole(context);
  mix.at(0);
  const bus = mix.bus('music');
  const steady = context.createConstantSource();
  steady.connect(bus.input);
  steady.start(0);
  write(mix);
  const samples = (await context.startRendering()).getChannelData(0);
  return at.map((time) => Math.round((samples[Math.round(time * RATE)] as number) * 100) / 100);
}

describe('a bus that steps back, in a film', () => {
  test('GOES FROM WHERE IT IS AND NOT FROM WHERE IT BEGAN, down and up again', async () => {
    const music = (mix: MixConsole): ReturnType<MixConsole['bus']> => mix.bus('music');
    const loud = await heard(
      (mix) => {
        mix.at(1);
        music(mix).duck(0.2, 1);
        mix.at(3);
        music(mix).duck(1, 1);
      },
      [0.5, 1.5, 2.5, 3.01, 3.5, 4.5],
    );
    expect(loud).toEqual([1, 0.6, 0.2, 0.21, 0.6, 1]);
  });

  test('A SECOND FADE BEFORE THE FIRST IS OVER begins half way, whichever kind it is', async () => {
    const turned = await heard(
      (mix) => {
        mix.at(1);
        mix.bus('music').duck(0, 2);
        mix.at(2);
        mix.bus('music').duck(1, 1);
      },
      [1.5, 1.98, 2.02, 2.5, 3.2],
    );
    expect(turned).toEqual([0.75, 0.51, 0.51, 0.75, 1]);
    const eased = await heard(
      (mix) => {
        mix.at(1);
        mix.bus('music').duck(0, 2);
        mix.at(2);
        mix.bus('music').fadeLevel(1, 0.3);
      },
      [1.98, 2.02, 2.6],
    );
    /* Still ducked to nothing: the fader's move lands under the duck, and goes on from half way. */
    expect(eased).toEqual([0.51, 0.41, 0]);
  });
});
