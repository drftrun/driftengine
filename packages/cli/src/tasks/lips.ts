import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { hearDialogue, listenAll } from '../speech/listen.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const lips = defineTask({
  name: 'lips',
  about: 'What a mouth does beside a recording, for a face that speaks',
  takes: '<recording | dialogue.json>',
  examples: [
    'driftengine lips voices/en/hello.wav --text "Who is there?" -o hello.lips.json',
    'driftengine lips src/dialogue.json --in public',
  ],
  notes: [
    'Say what is said: with the words lips are shut in every M, B and P. Without them they are shut by ear, which finds a third of those and shuts them now and then for nothing.',
    'A dialogue file has its words, and what comes of it is written beside it as dialogue.heard.json: how long each recording is, and its mouth. In the game: new Dialogue(file, { heard }).',
    'A mouth is played by Speaking of @driftengine/animation on a face with the shapes of AwakeFace. Every language with an alphabet is read; Chinese is laid along the recording by its syllables.',
  ],
  options: {
    text: { kind: 'text', about: 'What is said in the recording' },
    language: { kind: 'text', about: 'The language it is in: en where left out' },
    in: { kind: 'many', about: 'Where a dialogue file’s recordings are, beside its own folder' },
    out: { kind: 'text', short: 'o', about: 'The .json to write' },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('No recording was named', {
        fix: 'driftengine lips hello.wav --text "Who is there?"',
      });
    const at = path.resolve(root, named);
    if (!existsSync(at)) throw new Refusal(`There is no ${named}`);
    const { text, language = 'en', in: folders = [], out } = options;
    const write = (to: string, what: unknown): void =>
      writeWhole(path.resolve(root, to), new TextEncoder().encode(`${JSON.stringify(what)}\n`));
    if (/\.json$/i.test(named)) {
      const { heard, wrong, recordings } = await hearDialogue(named, root, folders, (done, all) => {
        if (done % 25 === 0) say(`  ${done} of ${all}`);
      });
      const to = out ?? named.replace(/\.json$/i, '.heard.json');
      write(to, heard);
      wrong.slice(0, 12).forEach(({ says }) => warn(says));
      if (wrong.length > 12) warn(`and ${wrong.length - 12} more: driftengine dialogue ${named}`);
      say(
        `${to}: ${recordings} recordings, ${(readFileSync(path.resolve(root, to)).length / 1024).toFixed(0)} KB`,
      );
      return { out: to, recordings, wrong: wrong.length };
    }
    if (text === undefined)
      warn(
        'Nobody said what is said: lips are shut by ear, and only some of them. --text "…" has them all',
      );
    const [heard] = await listenAll(root, [
      { file: at, language, ...(text === undefined ? {} : { text }) },
    ]);
    const { seconds, mouth, misfit } = heard!;
    if (misfit > 1.4) warn('These words do not sound like the recording');
    const to = out ?? named.replace(/\.[^.]+$/, '.lips.json');
    write(to, mouth);
    say(`${to}: ${seconds.toFixed(2)} s`);
    return { out: to, seconds, misfit: Number(misfit.toFixed(2)) };
  },
});
