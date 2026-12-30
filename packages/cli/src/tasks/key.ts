import { KEYS, keysOf, makeKey } from '../seal/keys.ts';
import { defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const key = defineTask({
  name: 'key',
  about: 'A key to seal files with, kept where git leaves it out',
  takes: '[name]',
  examples: ['driftengine key chapter-2', 'driftengine key'],
  notes: [
    'Without a name it lists those there are, by name only. A key that is lost takes its files with it: keep a copy of the file somewhere safe.',
  ],
  options: {},
  run({ given, root }) {
    const [name] = given;
    if (name !== undefined) {
      makeKey(root, name);
      say(`The key "${name}" is in ${KEYS}, which git leaves out`);
      warn(
        `keep a copy of ${KEYS} somewhere else: without it nothing that is sealed with it ever opens again`,
      );
    }
    const names = Object.keys(keysOf(root));
    if (name === undefined)
      say(
        names.length === 0
          ? 'There are no keys. Make one: driftengine key chapter-2'
          : names.join('\n'),
      );
    return { keys: names };
  },
});
