/** A step that gives a model what it does: scripts in words, kept in its own file. See `@driftengine/game`, `flow/behaviour.ts`. */
import { Refusal } from '../task.ts';
import { defineStep } from './step.ts';
import type { Step } from './step.ts';

const behave = defineStep({
  name: 'behave',
  group: 'use',
  title: 'What it does',
  about:
    'Puts DriftScript in the file: a door that opens, a lamp that flickers. A game that takes the model in is asked, and it runs only where it was let in',
  fields: {
    scripts: {
      kind: 'any',
      about:
        'Files of DriftScript, or their words by the path they are to have: ["door.drs"], or { "scripts/door.drs": "component Door { … }" }',
    },
    wears: {
      kind: 'any',
      about:
        'The components of theirs the model has, with what they are set to: { "Door": { "open": 0.5 } }. Every one they declare, as it is declared, where left out',
    },
    none: { kind: 'flag', about: 'Takes out what is in it' },
  },
  example: { scripts: ['door.drs'], wears: { Door: { speed: 2 } } },
  async run(model, { scripts, wears, none }, hands) {
    const { BEHAVIOUR, behaviourFrom, behaviourText, compileScripts } =
      await import('@driftengine/game');
    const others = (model.data ?? []).filter((block) => block.name !== BEHAVIOUR);
    if (none === true) {
      const { data: _data, ...rest } = model;
      return others.length === 0 ? rest : { ...rest, data: others };
    }
    const sources: Record<string, string> = {};
    if (Array.isArray(scripts))
      for (const file of scripts as readonly unknown[]) {
        if (typeof file !== 'string')
          throw new Refusal('A script is named by its file', { fix: '"scripts": ["door.drs"]' });
        if (hands.read === undefined)
          throw new Refusal('Files cannot be read here', {
            fix: 'Give the script\'s words: "scripts": { "scripts/door.drs": "…" }',
          });
        sources[`scripts/${file.replace(/\\/g, '/').split('/').at(-1)}`] = new TextDecoder().decode(
          await hands.read(file),
        );
      }
    else if (scripts !== null && typeof scripts === 'object')
      for (const [path, words] of Object.entries(scripts)) sources[path] = String(words);
    if (Object.keys(sources).length === 0)
      throw new Refusal('There is no script to put in it', { fix: '"scripts": ["door.drs"]' });
    const compiled = await compileScripts(sources);
    const [wrong] = compiled.diagnostics.filter((one) => one.severity === 'error');
    if (wrong !== undefined)
      throw new Refusal(wrong.message, {
        where: `${wrong.path}:${wrong.line}`,
        fix: 'A script is put in a file once it compiles',
      });
    const worn = (wears ??
      Object.fromEntries(compiled.components.map((one) => [one.name, {}]))) as Record<
      string,
      Record<string, never>
    >;
    for (const name of Object.keys(worn))
      if (!compiled.components.some((one) => one.name === name))
        throw new Refusal(`No script here declares a component called ${name}`, {
          fix:
            compiled.components.length === 0
              ? 'A script that is put on a thing declares a component'
              : `They declare ${compiled.components.map((one) => one.name).join(', ')}`,
        });
    const text = behaviourText({ scripts: sources, wears: worn });
    if (behaviourFrom(text) === null)
      throw new Refusal('A script is kept as scripts/<name>.drs', {
        fix: 'Letters, digits, - and _ in its name',
      });
    return { ...model, data: [...others, { name: BEHAVIOUR, values: text }] };
  },
});

export const BEHAVE_STEPS: readonly Step[] = [behave];
