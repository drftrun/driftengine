import path from 'node:path';
import { compareFiles } from '../bake/diff.ts';
import { Refusal, defineTask } from '../task.ts';

export const diff = defineTask({
  name: 'diff',
  about: 'What two .drft files have, side by side',
  takes: '<a.drft> <b.drft>',
  examples: ['driftengine diff before.drft after.drft'],
  notes: ['It ends with 1 where the two are not the same geometry.'],
  options: {},
  run({ given, root }) {
    const [a, b] = given;
    if (a === undefined || b === undefined)
      throw new Refusal('Two files are needed', { fix: 'driftengine diff before.drft after.drft' });
    const { same, ...more } = compareFiles(path.resolve(root, a), path.resolve(root, b));
    return { ok: same, ...more };
  },
});
