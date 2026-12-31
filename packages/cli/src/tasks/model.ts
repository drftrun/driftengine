import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { describe, inWords } from '../model/describe.ts';
import { fileOf, handsAt, openModel } from '../model/disk.ts';
import type { Told } from '../model/step.ts';
import { EMPTY, STEPS, allDone, schemaOf, stepNamed } from '../model/steps.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

interface Recipe {
  readonly from?: string;
  readonly name?: string;
  readonly steps: readonly Told[];
}

function recipeOf(file: string, named: string): Recipe {
  let said: unknown;
  try {
    said = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Refusal((error as Error).message, { where: named });
  }
  if (Array.isArray(said)) return { steps: said as Told[] };
  const { from, name, steps } = said as Partial<Recipe>;
  if (!Array.isArray(steps))
    throw new Refusal('It has no steps', {
      where: named,
      fix: 'As { "from": "hall.glb", "steps": [ { "do": "remove", "what": "helper*" } ] }',
    });
  return {
    ...(from === undefined ? {} : { from }),
    ...(name === undefined ? {} : { name }),
    steps,
  };
}

/** One that nobody knows is said by whoever goes through them. */
const isSlow = ({ do: name }: Told): boolean =>
  STEPS.find((step) => step.name === name)?.isSlow === true;

export const model = defineTask({
  name: 'model',
  about: 'A model made or changed by steps: shapes, cuts, surfaces, collision, light',
  takes: '<model or recipe.json>',
  examples: [
    'driftengine model table.json -o public/table.drft',
    `driftengine model hall.glb --do '{"do":"remove","what":"helper*"}' -o hall.drft`,
    'driftengine model --steps',
    'driftengine model --about cut',
  ],
  notes: [
    'A recipe is { "from": "hall.glb", "steps": [ … ] }, and "from" is left out to begin with nothing. Gone through again, it does the same to a model that was exported anew.',
    'A part is named by its object: "door", "door*", "material:oak", "under:crane", "#3".',
  ],
  options: {
    out: { kind: 'text', short: 'o', about: 'The .drft or .glb to write' },
    do: { kind: 'many', about: 'Steps as JSON, after those of a recipe' },
    plain: {
      kind: 'flag',
      about: 'Every number in full and nothing packed, for a model that is worked on further',
    },
    quick: {
      kind: 'flag',
      about:
        'Without the steps that take long and change no shape, to look at the rest: folds, baked light',
    },
    steps: { kind: 'flag', about: 'Say what steps there are' },
    about: { kind: 'text', about: 'Say what one of them takes' },
  },
  async run({ given, options, root }) {
    const {
      out,
      do: more = [],
      plain = false,
      quick = false,
      steps: isAsking = false,
      about,
    } = options;
    if (about !== undefined) {
      const step = stepNamed(about);
      say(`${step.name}: ${step.about}`);
      for (const [name, field] of Object.entries(step.fields))
        say(
          `  ${name.padEnd(12)} ${field.about}${field.kind === 'choice' ? ` (${field.of.join(', ')})` : ''}${'unit' in field && field.unit !== undefined ? ` (${field.unit})` : ''}${field.needed === true ? ', needed' : field.otherwise === undefined ? '' : `, ${JSON.stringify(field.otherwise)} where left out`}`,
        );
      say(`  as ${JSON.stringify({ do: step.name, ...step.example })}`);
      return { step: schemaOf(step), example: { do: step.name, ...step.example } };
    }
    if (isAsking) {
      for (const { name, about: does } of STEPS) say(`  ${name.padEnd(10)} ${does}`);
      return {
        steps: STEPS.map(({ name, group, about: does, example }) => ({
          name,
          group,
          about: does,
          example: { do: name, ...example },
        })),
      };
    }
    const [named] = given;
    if (named === undefined && more.length === 0)
      throw new Refusal('No model was named', {
        fix: 'driftengine model table.json -o table.drft, or --steps for what can be done',
      });
    if (out === undefined)
      throw new Refusal('Where to?', { fix: 'Name a .drft or a .glb with -o' });
    const file = named === undefined ? null : path.resolve(root, named);
    if (file !== null && !existsSync(file)) throw new Refusal(`${named} is not there`);
    const recipe: Recipe =
      file === null
        ? { steps: [] }
        : /\.json$/i.test(file)
          ? recipeOf(file, named!)
          : { from: path.basename(file), steps: [] };
    const folder = file === null ? root : path.dirname(file);
    const begun =
      recipe.from === undefined
        ? { model: EMPTY }
        : await openModel(path.resolve(folder, recipe.from), root);
    const asked = more.map((one): Told => {
      try {
        return JSON.parse(one) as Told;
      } catch {
        throw new Refusal(`${one.slice(0, 80)} is no JSON`, {
          fix: `As --do '{"do":"turn","what":"door","by":[0,90,0]}'`,
        });
      }
    });
    const all = [...recipe.steps, ...asked];
    const slow = quick ? all.filter((told) => isSlow(told)) : [];
    if (slow.length > 0) say(`  without ${slow.map((told) => told.do).join(', ')}, to be quick`);
    const made = await allDone(
      begun.model,
      all.filter((told) => !slow.includes(told)),
      handsAt(folder, root, (line) => say(`  ${line}`)),
    );
    const called =
      recipe.name === undefined ? made : { ...made, head: { ...made.head, name: recipe.name } };
    const { bytes, warnings } = fileOf(called, out, plain);
    warnings.forEach((one) => warn(one));
    writeWhole(path.resolve(root, out), bytes);
    const said = describe(called);
    for (const line of inWords(said, out, bytes.length)) say(line);
    return { file: out, bytes: bytes.length, ...said };
  },
});
