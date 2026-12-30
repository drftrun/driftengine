/** Every step in words, for an agent that is to write them: what each takes, what it has by itself, and one as it is written. */
import type { Step } from './step.ts';
import { STEPS } from './steps.ts';

const GROUPS: Readonly<Record<Step['group'], string>> = {
  add: 'Shapes, which come from nothing',
  parts: 'Parts: where they stand and which there are',
  shape: 'What parts are made of',
  surface: 'What parts look like',
  whole: 'The whole model',
  people: 'People: who they are and what they wear',
  use: 'What it is for in a game',
  movement: 'Its movements',
};

/** All of them in a line each, or `only` those named with everything they take: `cut`, or `cut, bevel`. There are some fifty, and whoever makes a table needs six. */
export function guideOf(only?: string): string {
  const one = ({ name, about, fields, example }: Step): string =>
    [
      `### ${name}`,
      `${about}.`,
      ...Object.entries(fields)
        .filter(([, field]) => !(field.kind === 'parts' && field.needed !== true))
        .map(
          ([field, { about: says, kind, needed, otherwise, ...more }]) =>
            `- ${field} (${'of' in more ? (more.of as readonly string[]).join(' | ') : kind}${'unit' in more && more.unit !== undefined ? `, ${String(more.unit)}` : ''}${needed === true ? ', needed' : otherwise === undefined ? '' : `, ${JSON.stringify(otherwise)} unless said`}): ${says}`,
        ),
      JSON.stringify({ do: name, ...example }),
    ].join('\n');
  if (only !== undefined) {
    return only
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((asked) => {
        const found = STEPS.find(({ name }) => name === asked);
        return found === undefined
          ? `There is no step "${asked}". There are ${STEPS.map(({ name }) => name).join(', ')}.`
          : one(found);
      })
      .join('\n\n');
  }
  return [
    '# Models by steps',
    '',
    'A model is made, or changed, by steps in turn, each `{ "do": "…", … }`. Metres, y up, z towards you. A shape stands with the middle of its foot at `at`.',
    'Every shape becomes a part with a name; give it one with `name`. Most steps take `what`: a part by name, `"leg*"` for all that begin so, `"material:oak"`, `"under:crane"` for all that hang on it, or several in a list. Without it they are for the whole model.',
    'Build like a carpenter: real sizes, parts that touch, edges a little rounded (`round`), one colour and roughness for each material. Cut holes with `cut`, make one side and `mirror` it, make one post and `copy` it. `join` what wears the same at the end, so that it is drawn at once.',
    'Below is each step with the names of what it takes, `!` where it has to be said. Read those you are going to use in full first: their names together, `cut, bevel`.',
    '',
    ...(Object.keys(GROUPS) as Step['group'][]).flatMap((group) => [
      `## ${GROUPS[group]}`,
      '',
      ...STEPS.filter((step) => step.group === group).map(
        ({ name, about, fields }) =>
          `- **${name}** (${Object.entries(fields)
            .map(([field, { needed }]) => (needed === true ? `${field}!` : field))
            .join(', ')}): ${about}.`,
      ),
      '',
    ]),
  ].join('\n');
}
