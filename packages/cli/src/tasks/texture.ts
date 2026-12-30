import path from 'node:path';
import { PATTERNS, type PatternName, surfacePattern } from '@driftengine/assets';
import { writeWhole } from '../cache.ts';
import { encoded, sheetOf } from '../game/sheet.ts';
import { colourOf } from '../model/step.ts';
import { Refusal, defineTask } from '../task.ts';
import { coloured, makeTexture } from '../texture/make.ts';
import { fetchTexture } from '../texture/fetch.ts';
import { say } from '../voice.ts';

export const texture = defineTask({
  name: 'texture',
  about: 'A surface as pictures, made from a name and a seed, or fetched with its licence',
  takes: '[name]',
  examples: [
    'driftengine texture bricks -o public/surfaces --seed 3 --wear 0.5 --colour "#a2583f"',
    'driftengine texture "mossy cobblestone" --from polyhaven -o public/surfaces',
    'driftengine texture -o all.png',
  ],
  notes: [
    `Made here: ${Object.keys(PATTERNS).join(', ')}. They need no licence. A game draws the same itself with surfacePattern(), and downloads nothing.`,
    'Fetched ones are CC0; who made them is kept in sources.json beside them, for the credits.',
    'Of the pictures, orm has shade in red, roughness in green and metal in blue, as setMaterial takes it.',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'The folder to write them to; without a name, a picture of all there are',
    },
    size: { kind: 'number', least: 16, most: 8192, about: 'Texels a side: 1024 where left out' },
    seed: { kind: 'number', about: 'Another number is another wall of the same bricks' },
    wear: { kind: 'number', least: 0, most: 1, about: 'What years have done to it' },
    colour: { kind: 'text', about: 'The colour it is a pattern of, as "#a2583f"' },
    from: {
      kind: 'choice',
      of: ['polyhaven', 'ambientcg'],
      about: 'Fetch one that was photographed, by name or by words',
    },
  },
  async run({ given, options, root }) {
    const [name] = given;
    const { out, size = 1024, seed = 0, wear = 0, colour = '#c8c0b4', from } = options;
    const own = colourOf(colour);
    if (own === null) throw new Refusal(`${colour} is no colour`, { fix: 'As "#a2583f"' });
    if (name === undefined) {
      if (out === undefined) {
        say(
          Object.entries(PATTERNS)
            .map(([key, label]) => `  ${key.padEnd(11)} ${label}`)
            .join('\n'),
        );
        return { patterns: Object.keys(PATTERNS) };
      }
      const pictures = (Object.keys(PATTERNS) as PatternName[]).map((one) => {
        const made = surfacePattern(one, { size: 256, seed, wear });
        return { says: one, picture: { rgba: coloured(made, own), width: 256, height: 256 } };
      });
      writeWhole(path.resolve(root, out), await encoded(sheetOf(pictures, 6, 256), out));
      say(`${out}: ${pictures.length} surfaces`);
      return { picture: out, patterns: Object.keys(PATTERNS) };
    }
    const folder = out ?? 'surfaces';
    if (from !== undefined) {
      const got = await fetchTexture(name, { from, size, out: folder }, root);
      say(`${got.source.what} by ${got.source.by}, ${got.source.licence}, ${got.source.address}`);
      for (const [what, file] of Object.entries(got.files)) say(`  ${what.padEnd(9)} ${file}`);
      return { ...got };
    }
    const made = makeTexture(name, { out: folder, size, seed, wear, colour: own }, root);
    for (const [what, file] of Object.entries(made.files)) say(`  ${what.padEnd(9)} ${file}`);
    say(`${name}: ${size} × ${size}, one of it covers ${made.metres.join(' × ')} m`);
    return { ...made };
  },
});
