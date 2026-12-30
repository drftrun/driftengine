import path from 'node:path';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { onStage } from '../game/stage.ts';
import { writeWhole } from '../cache.ts';
import { measured } from '../sound/level.ts';
import { type Begun, LISTENS, buried, repeated } from '../sound/listen.ts';
import { wavOf } from '../sound/wav.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const listen = defineTask({
  name: 'listen',
  about: 'The game’s own mix measured: how loud, what clips, what nobody hears',
  takes: '[things it can do]',
  examples: [
    'driftengine listen --seconds 30',
    'driftengine listen walk fire --seconds 20 -o mix.wav',
  ],
  notes: [
    'It plays in its own time, and does what is named of `acts` in the game’s contract, one after another. A game that wants a press before it sounds gets one.',
  ],
  options: {
    ...STAGE_OPTIONS,
    seconds: {
      kind: 'number',
      least: 1,
      most: 600,
      about: 'How long to listen: 20 where left out',
    },
    out: { kind: 'text', short: 'o', about: 'Keep what was heard, as a .wav' },
  },
  async run({ given, options, root }) {
    const { seconds = 20, out } = options;
    return await onStage(
      {
        ...stageOf(options, root),
        isFree: true,
        beforeLoad: LISTENS,
        flags: ['--autoplay-policy=no-user-gesture-required'],
      },
      async (stage) => {
        const { page } = stage;
        /* Somebody pressed something: what most games wait for before the first sound. */
        await page.call('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: 5,
          y: 5,
          button: 'left',
          clickCount: 1,
        });
        await page.call('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: 5,
          y: 5,
          button: 'left',
          clickCount: 1,
        });
        await page.eval(
          '__driftengineHeard.blocks.length = 0; __driftengineHeard.begun.length = 0; __driftengineHeard.from = performance.now(); 0',
        );
        const each = given.length === 0 ? seconds : seconds / given.length;
        for (const name of given.length === 0 ? [null] : given) {
          const end = name === null ? null : await stage.act(name);
          await new Promise((resolve) => setTimeout(resolve, each * 1000));
          await end?.();
        }
        const said = (await page.eval(
          `(() => { const { blocks, begun, rate } = __driftengineHeard; const all = new Int16Array(blocks.reduce((n, b) => n + b.length, 0)); let at = 0; for (const b of blocks) { all.set(b, at); at += b.length; } let text = ''; const bytes = new Uint8Array(all.buffer); for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); const first = begun.length === 0 ? 0 : 0; return { rate, begun: begun.map((b) => ({ ...b, at: b.at - first })), samples: btoa(text) }; })()`,
        )) as { readonly rate: number; readonly begun: Begun[]; readonly samples: string };
        const bytes = new Uint8Array(Buffer.from(said.samples, 'base64'));
        const raw = new Int16Array(bytes.buffer, 0, bytes.length >> 1);
        if (raw.length === 0)
          throw new Refusal('Nothing reached the speakers', {
            fix: 'The game made no sound, or no AudioContext. Name something it can do, or a page further in with --page',
          });
        const [left, right] = [0, 1].map((c) =>
          Float32Array.from({ length: raw.length / 2 }, (_, i) => raw[i * 2 + c]! / 16384),
        ) as [Float32Array, Float32Array];
        const heard = measured([left, right], said.rate);
        const tenth = Math.round(said.rate / 10);
        const loudAt = Array.from({ length: Math.floor(left.length / tenth) }, (_, i) => {
          let sum = 0;
          for (let k = i * tenth; k < (i + 1) * tenth; k++) sum += left[k]! ** 2 + right[k]! ** 2;
          return Math.sqrt(sum / tenth / 2);
        });
        /* What was begun is told on the audio clock, and what was heard begins somewhere on it: at the first of them, near enough for tenths. */
        const start = Math.max(0, Math.min(...said.begun.map(({ at }) => at)) - 0.1);
        const begun = said.begun.map((one) => ({
          ...one,
          at: one.at - (Number.isFinite(start) ? start : 0),
        }));
        const over = [left, right].reduce(
          (sum, one) => sum + one.filter((x) => Math.abs(x) >= 1).length,
          0,
        );
        const quiet = loudAt.filter((x) => x < 0.0005).length / Math.max(1, loudAt.length);
        const [lost, again] = [buried({ begun, loudAt }), repeated(begun)];
        const db = (x: number): string => (20 * Math.log10(Math.max(1e-6, x))).toFixed(1);
        say(
          `${(left.length / said.rate).toFixed(1)} s: ${heard.loudness.toFixed(1)} LUFS, the loudest moment ${heard.loudest.toFixed(1)}, the highest peak ${db(heard.peak)} dB; ${begun.length} sounds begun`,
        );
        const wrong =
          heard.loudest < -60
            ? [
                'nothing was heard in all that time: name something it can do, or a page where it sounds',
              ]
            : [
                ...(over > 0
                  ? [
                      `it goes over the top ${over} times, which is heard as a crackle: turn the master down, or put a limiter on it`,
                    ]
                  : []),
                ...(heard.loudness > -12
                  ? [
                      'it is louder than anything else somebody plays: -16 to -20 LUFS is usual for a game',
                    ]
                  : heard.loudness < -32
                    ? [
                        'it is quieter than anything else somebody plays: -16 to -20 LUFS is usual for a game',
                      ]
                    : []),
                ...(heard.clicks.length > 0
                  ? [
                      `it clicks at ${heard.clicks
                        .slice(0, 8)
                        .map((at) => at.toFixed(2))
                        .join(', ')} s: a sound that is cut off, or a level that jumps`,
                    ]
                  : []),
                ...(lost.length > 0
                  ? [
                      `${lost.length} of ${begun.length} sounds are under the rest by 26 dB for as long as they last, and nobody hears them: the first at ${lost[0]!.at.toFixed(1)} s`,
                    ]
                  : []),
                ...again
                  .slice(0, 4)
                  .map(
                    ({ which, times }) =>
                      `one recording (${which.split('@')[0]!.split(':')[1]} s long) came again within a second and a half ${times} times: give it more takes`,
                  ),
              ];
        wrong.forEach((one) => warn(one));
        if (quiet > 0.3) say(`  ${Math.round(quiet * 100)}% of the time there is nothing to hear`);
        if (out !== undefined) {
          writeWhole(path.resolve(root, out), wavOf([left, right], said.rate));
          say(`  kept as ${out}`);
        }
        return {
          ok: true,
          seconds: left.length / said.rate,
          loudness: heard.loudness,
          loudest: heard.loudest,
          peak: heard.peak,
          over,
          clicks: heard.clicks,
          silent: quiet,
          begun: begun.length,
          unheard: lost.length,
          repeated: again,
          wrong,
        };
      },
    );
  },
});
