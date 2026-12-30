import { bakeAll } from '../bake/all.ts';
import { BAKE_OPTIONS, bakeFile } from '../bake/bake.ts';
import { Refusal, defineTask } from '../task.ts';

export const bake = defineTask({
  name: 'bake',
  about: 'A model file, or a folder with one in it, made into a .drft',
  takes: '<model or folder>',
  examples: [
    'driftengine bake models/hero.glb -o public/hero.drft --pack',
    'driftengine bake bought/props -o public/props.drft --max-texture 1024 --collider hull',
    'driftengine bake hero.glb -o hero.drft --limits body.json',
    'driftengine bake public --all --dry',
  ],
  options: {
    ...BAKE_OPTIONS,
    all: { kind: 'flag', about: 'Every model in the folder, each as a .drft beside it' },
    dry: { kind: 'flag', about: 'With --all: say what each would weigh, and write nothing' },
  },
  async run({ given, options, root }) {
    const [model] = given;
    const { all = false, dry = false, ...baking } = options;
    if (all) return { ...(await bakeAll(root, model ?? '.', baking, dry)) };
    if (model === undefined)
      throw new Refusal('No model was named', { fix: 'driftengine bake hero.glb -o hero.drft' });
    return { ...(await bakeFile(model, baking, root)) };
  },
});
