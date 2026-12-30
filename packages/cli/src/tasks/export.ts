import { exportFile } from '../bake/export.ts';
import { Refusal, defineTask } from '../task.ts';

export const exportTask = defineTask({
  name: 'export',
  about: 'A .drft written as a .glb, to open it in a modelling tool',
  takes: '<file.drft>',
  examples: ['driftengine export public/hero.drft -o hero.glb'],
  notes: ['Baking that .glb again gives the .drft it came from, byte for byte.'],
  options: { out: { kind: 'text', short: 'o', about: 'The .glb to write' } },
  run({ given, options, root }) {
    const [file] = given;
    if (file === undefined)
      throw new Refusal('No .drft was named', { fix: 'driftengine export hero.drft -o hero.glb' });
    return { ...exportFile(file, options.out, root) };
  },
});
