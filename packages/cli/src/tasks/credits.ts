import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { creditsOf, creditsText } from '../release/credits.ts';
import { defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const credits = defineTask({
  name: 'credits',
  about: 'Who made what is in the game, and under what terms, in one file',
  takes: '',
  examples: ['driftengine credits', 'driftengine credits -o public/CREDITS.md'],
  notes: [
    'Read out of the sources.json that fetching writes beside a file, out of the notices models carry, and out of the packages the game is built with. A file you brought yourself gets into it with a line in a sources.json of your own: [{ "what", "by", "licence", "address", "from", "files" }].',
  ],
  options: { out: { kind: 'text', short: 'o', about: 'The file: CREDITS.md where left out' } },
  run({ options, root }) {
    const { out = 'CREDITS.md' } = options;
    const found = creditsOf(root);
    writeWhole(path.resolve(root, out), creditsText(found));
    const { files, notices, packages, strict } = found;
    say(
      `${out}: ${files.length} ${files.length === 1 ? 'file' : 'files'} by others, ${packages.length} packages, ${notices.length} ${notices.length === 1 ? 'notice' : 'notices'}`,
    );
    if (strict.length > 0)
      warn(`These ask for more than being named, so read their terms: ${strict.join(', ')}`);
    return { file: out, files, packages, strict, notices: notices.map(({ file }) => file) };
  },
});
