import path from 'node:path';
import { freeze as keep } from '../game/frozen.ts';
import { type Shot, buildOf, shotsIn, taken } from '../game/shots.ts';
import { onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const freeze = defineTask({
  name: 'freeze',
  about: 'Pictures of the game as it is now, kept under a name to compare with later',
  takes: '<name>',
  examples: ['driftengine freeze before', 'driftengine freeze before --shots shots.json'],
  notes: [
    'Then: driftengine compare before now. They are kept in .driftengine/frozen, each with the commit it was taken of.  That folder keeps itself out of git.',
  ],
  options: {
    shots: {
      kind: 'text',
      about: 'A file with a list of shots. Every place the game has, where left out',
    },
    ...STAGE_OPTIONS,
  },
  async run({ given, options, root }) {
    const [name] = given;
    if (name === undefined || name === 'now')
      throw new Refusal(
        name === undefined ? 'It needs a name to be kept under' : '"now" is what is there now',
        { fix: 'driftengine freeze before' },
      );
    const build = buildOf(root);
    const stage = stageOf(options, root);
    const count = await onStage(stage, async (on) => {
      const list: Shot[] =
        options.shots === undefined
          ? on.told.places.length > 0
            ? on.told.places.map((at) => ({ at }))
            : [{}]
          : shotsIn(path.resolve(root, options.shots), options.shots);
      const shots = [];
      for (const shot of list)
        shots.push({ shot, pictures: (await taken(on, shot)).map(({ picture }) => picture) });
      await keep(
        root,
        name,
        {
          build,
          backend: options.backend ?? 'webgpu',
          gpu: on.gpu,
          size: `${stage.width}x${stage.height}`,
        },
        shots,
      );
      return shots.reduce((sum, { pictures }) => sum + pictures.length, 0);
    });
    say(`${count} ${count === 1 ? 'picture' : 'pictures'} of ${build} kept as "${name}"`);
    return { name, pictures: count, build };
  },
});
