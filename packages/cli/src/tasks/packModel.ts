import path from 'node:path';
import * as assets from '@driftengine/assets';
import { main } from '@driftengine/assets/bin/packCommand.mjs';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

const VALUES = [
  'position-error',
  'uv-error',
  'normal-bits',
  'tangent-bits',
  'max-texture',
] as const;
const SWITCHES = ['drop-unplaced', 'keep-unread', 'keep-order', 'exact'] as const;

export const packModel = defineTask({
  name: 'pack-model',
  about: 'A .glb made small and left a .glb, for whoever has to have one',
  takes: '<model.glb> [more models]',
  examples: ['driftengine pack-model hero.glb -o public/hero.glb --max-texture 1024'],
  notes: ['What a game ships is better a .drft: see driftengine bake.'],
  options: {
    out: { kind: 'text', short: 'o', about: 'The file, or a folder ending in / for several' },
    'position-error': {
      kind: 'number',
      about: "The furthest a point may move, in the model's units",
    },
    'uv-error': { kind: 'number', about: 'The furthest a texture coordinate may move (0.000015)' },
    'normal-bits': {
      kind: 'number',
      least: 8,
      most: 16,
      about: 'Bits in each half of a normal (12)',
    },
    'tangent-bits': {
      kind: 'number',
      least: 8,
      most: 16,
      about: 'Bits in each half of a tangent (12)',
    },
    'max-texture': {
      kind: 'number',
      least: 1,
      about: 'No picture longer than this on its longer side',
    },
    'keep-unread': { kind: 'flag', about: "Keep what the engine's reader never looks at" },
    'drop-unplaced': {
      kind: 'flag',
      about: "Leave out coordinates no picture lies by, a lightmap's among them",
    },
    'keep-order': { kind: 'flag', about: 'Leave triangles in the order they are in' },
    exact: { kind: 'flag', about: 'No rounding, no joining, no new order: only packed' },
  },
  async run({ given, options, root }) {
    if (given.length === 0) throw new Refusal('No model was named');
    const errors: string[] = [];
    const code = await main(
      [
        ...given.map((file) => path.resolve(root, file)),
        ...(options.out === undefined
          ? []
          : ['-o', path.resolve(root, options.out) + (options.out.endsWith('/') ? '/' : '')]),
        ...VALUES.flatMap((name) =>
          options[name] === undefined ? [] : [`--${name}`, String(options[name])],
        ),
        ...SWITCHES.flatMap((name) => (options[name] === true ? [`--${name}`] : [])),
      ],
      assets,
      { log: say, error: (line) => void errors.push(line) },
    );
    if (code !== 0) throw new Refusal(errors.join(' '));
  },
});
