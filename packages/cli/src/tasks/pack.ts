import { packGame } from '../release/pack.ts';
import { defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const pack = defineTask({
  name: 'pack',
  about: 'A game with code of its own, made into the folder DriftEngine Studio takes',
  takes: '[folder]',
  examples: ['driftengine pack', 'driftengine pack out/studio'],
  notes: [
    'driftengine.json at the top of the project says what it is called and what is in it:',
    '  { "name": "Lighthouse", "entry": "src/studio.ts", "cover": "docs/cover.webp", "content": { "chapter3": false } }',
    'Files go in as the code asks for them with ?url. Send it with: npx @driftengine/editor publish studio',
  ],
  options: {},
  async run({ given, root }) {
    const packed = await packGame(root, given[0] ?? 'studio', say);
    say(
      `${packed.folder}: version ${packed.version}, ${packed.files} files, ${(packed.bytes / 1048576).toFixed(1)} MB, ${(packed.codeLetters / 1e6).toFixed(2)} million letters of code`,
    );
    return { ...packed };
  },
});
