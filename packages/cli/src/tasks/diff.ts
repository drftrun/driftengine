import path from 'node:path';
import { compareModels } from '../bake/diff.ts';
import { Refusal, defineTask } from '../task.ts';

export const diff = defineTask({
  name: 'diff',
  about: 'What two models have, side by side: whether anything was lost',
  takes: '<a> <b>',
  examples: ['driftengine diff old.glb new.drft', 'driftengine diff before.drft after.drft'],
  notes: [
    'Either may be of any format the bake reads. It ends with 1 where triangles, joints, movements, face shapes or size are not the same.',
  ],
  options: {},
  async run({ given, root }) {
    const [a, b] = given;
    if (a === undefined || b === undefined)
      throw new Refusal('Two files are needed', { fix: 'driftengine diff before.drft after.drft' });
    const { same, ...more } = await compareModels(path.resolve(root, a), path.resolve(root, b));
    return { ok: same, ...more };
  },
});
