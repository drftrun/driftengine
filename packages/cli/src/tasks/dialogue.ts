import { hearDialogue } from '../speech/listen.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const dialogue = defineTask({
  name: 'dialogue',
  about: 'A dialogue file and its recordings: missing, clipped, too fast, other words',
  takes: '<dialogue.json>',
  examples: ['driftengine dialogue src/dialogue.json --in public'],
  notes: [
    'Every recording is laid along its words. One that fits another line better is told with that line’s name: two takes that were swapped, or a file with the wrong name.',
    'What it cannot tell is one word for another that a mouth says the same way: it hears lips, hisses and vowels and is no ear for meaning.',
    'Ends with 1 where something is wrong. A line nobody has to record says so in the file: "recording": false.',
  ],
  options: {
    in: { kind: 'many', about: 'Where the recordings are, beside the file’s own folder' },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('No dialogue file was named', {
        fix: 'driftengine dialogue src/dialogue.json',
      });
    const { wrong, lines, recordings } = await hearDialogue(named, root, options.in);
    const kinds = [...new Set(wrong.map(({ kind }) => kind))];
    for (const kind of kinds) {
      say(`${kind}:`);
      for (const one of wrong) if (one.kind === kind) say(`  ${one.says}`);
    }
    say(
      `${lines} lines, ${recordings} recordings${wrong.length === 0 ? ', and nothing is wrong with them' : `, ${wrong.length} to look at`}`,
    );
    return { lines, recordings, wrong, ok: wrong.length === 0 };
  },
});
