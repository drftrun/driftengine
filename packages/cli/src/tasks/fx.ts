import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import { writeWhole } from '../cache.ts';
import type { Film, film } from '../fx/film.ts';
import { FX, FX_KINDS } from '../fx/kinds.ts';
import type { FxKind } from '../fx/kinds.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const fx = defineTask({
  name: 'fx',
  about: 'Fire, dust, steam and a blast, baked as pictures that lamps can light',
  takes: '[bake] [fire | puff | jet | blast ...]',
  examples: [
    'driftengine fx -o public/effects',
    'driftengine fx bake blast -o public/effects --seed 4 --cell 192',
  ],
  notes: [
    ...FX_KINDS.map((kind) => `${kind}: ${FX[kind].about}`),
    'Each is a PNG of three sheets, one under the other: its colour, how bright it is with a light from each of six sides, and its glow; and a JSON beside it with its cells and its seconds. Without a name, all four.',
    'loadPuff("effects/blast.fx.json") of @driftengine/assets gives a material for renderer.createParticles, and Bursts of @driftengine/core says where its pieces are at any moment.',
  ],
  options: {
    out: { kind: 'text', short: 'o', about: 'The folder to write them to: effects where left out' },
    cell: {
      kind: 'number',
      least: 32,
      most: 512,
      about: 'Texels a side of one picture: 128 where left out',
    },
    frames: {
      kind: 'number',
      least: 4,
      most: 144,
      about: 'How many pictures: 36 where left out, and always a square of some number',
    },
    seed: { kind: 'number', about: 'Another number is another one of its kind' },
    grid: {
      kind: 'number',
      least: 24,
      most: 128,
      about:
        'Cells a side of the air it is worked out in: 56 where left out, and 96 takes eight times as long',
    },
  },
  async run({ given, options, root }) {
    const { out = 'effects', cell = 128, frames = 36, seed = 1, grid = 56 } = options;
    const named = given[0] === 'bake' ? given.slice(1) : given;
    const kinds = (named.length === 0 ? FX_KINDS : named) as readonly FxKind[];
    for (const one of kinds)
      if (!FX_KINDS.includes(one))
        throw new Refusal(`there is no effect "${one}"`, {
          fix: `There are ${FX_KINDS.join(', ')}`,
        });
    const asked: Parameters<typeof film>[1] = {
      cell: Math.round(cell),
      across: Math.max(2, Math.round(Math.sqrt(frames))),
      seed,
      grid: Math.round(grid),
    };
    const made = await Promise.all(
      kinds.map(async (kind) => {
        const worker = new Worker(new URL('../fx/fxWorker.ts', import.meta.url));
        try {
          const shot = await new Promise<Film>((resolve, reject) => {
            worker.once('message', resolve);
            worker.once('error', reject);
            worker.postMessage({ kind, options: asked });
          });
          const file = path.join(path.resolve(root, out), `${kind}.fx`);
          const png = encodePng(shot.width, shot.height * 3, Buffer.from(shot.rgba));
          writeWhole(`${file}.png`, png);
          const says = {
            kind,
            picture: `${kind}.fx.png`,
            cells: shot.cells,
            frames: shot.cells[0] * shot.cells[1],
            seconds: shot.seconds,
            loops: shot.isLoop,
          };
          writeWhole(`${file}.json`, Buffer.from(`${JSON.stringify(says, null, 2)}\n`));
          return { ...says, file: path.relative(root, `${file}.json`), bytes: png.length };
        } finally {
          await worker.terminate();
        }
      }),
    );
    for (const { file, frames: many, seconds, loops, bytes } of made)
      say(
        `  ${file}  ${many} pictures, ${seconds} s${loops ? ', goes round' : ''}  ${(bytes / 1024 / 1024).toFixed(2)} MB`,
      );
    return { effects: made };
  },
});
