import { packSounds } from '../sound/pack.ts';
import { Refusal, defineTask } from '../task.ts';

export const sound = defineTask({
  name: 'sound',
  about: 'A folder of recordings made into a bank of sounds, evened, cut and encoded',
  takes: '<folder>',
  examples: [
    'driftengine sound recordings -o public/sounds',
    'driftengine sound recordings --check --uses src',
  ],
  notes: [
    'A folder is a sound and its files are its takes: recordings/step/stone/1.wav, 2.wav and 3.wav are "step/stone". So are door-1.wav and door-2.wav.',
    'recordings/sounds.json says how each is played: { "step/*": { "volume": 0.4, "vary": 0.06, "again": 0.1 }, "wind": { "loop": true, "stereo": true, "bus": "ambience" } }',
    'In the game: const sounds = await SoundBank.load(mix, "sounds/sounds.json"); sounds.play("step/stone").',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'The folder to write: its name and .sounds where left out',
    },
    loudness: {
      kind: 'number',
      least: -60,
      most: -5,
      about: 'How loud each is made to an ear, in LUFS: -20 where left out',
    },
    bitrate: {
      kind: 'number',
      least: 12,
      most: 256,
      about: 'Kilobits a second for one channel: 64 where left out',
    },
    check: {
      kind: 'flag',
      about: 'Write nothing: say what is wrong. Ends with 1 where something is',
    },
    uses: {
      kind: 'many',
      about: 'Where the game’s code is: what it asks for and is not there is told',
    },
  },
  async run({ given, options, root }) {
    const [folder] = given;
    if (folder === undefined)
      throw new Refusal('No folder was named', {
        fix: 'driftengine sound recordings -o public/sounds',
      });
    const packed = await packSounds(folder, options, root);
    return { ...packed, ok: options.check === true ? packed.ok : true };
  },
});
