import { readdirSync, statSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { Refusal, defineTask } from '../task.ts';
import { isNumbers } from '../texture/packed.ts';
import type { PackJob, PackedFor, PackedPicture } from '../texture/packed.ts';
import { say } from '../voice.ts';

const PICTURE = /\.(png|jpe?g|webp)$/i;
const MB = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

export const pictures = defineTask({
  name: 'pictures',
  about: 'Pictures packed for desktop and phone cards, beside the ones they are of',
  takes: '<picture or folder ...>',
  examples: [
    'driftengine pictures public/surfaces',
    'driftengine pictures public/wall.png --for phone --most 1024 -o dist/surfaces',
  ],
  notes: [
    'wall.png gets wall.desktop.ktx2 (BC7) and wall.phone.ktx2 (ETC2) beside it. A game takes the right one with pictures.load("wall.png", { packed: true }), and the PNG where a card has neither.',
    'A picture packed while the game starts looks the same and costs its first seconds; one packed here is only downloaded.',
    'A name that says normal, rough, orm, height and the like is packed as numbers, every other as colour. --numbers and --colours say it for all that were given.',
  ],
  options: {
    out: { kind: 'text', short: 'o', about: 'Another folder to write them to' },
    for: { kind: 'choice', of: ['desktop', 'phone'], about: 'Only for one of the two' },
    most: {
      kind: 'number',
      least: 4,
      most: 16384,
      about: 'No side longer than this: 2048 where left out',
    },
    numbers: { kind: 'flag', about: 'What is in them are numbers, whatever they are called' },
    colours: { kind: 'flag', about: 'What is in them are colours, whatever they are called' },
  },
  async run({ given, options, root }) {
    const { out, for: only, most = 2048, numbers = false, colours = false } = options;
    const found: { readonly file: string; readonly under: string }[] = [];
    for (const one of given) {
      const at = path.resolve(root, one);
      const stat = statSync(at, { throwIfNoEntry: false });
      if (stat === undefined) throw new Refusal(`there is no ${one}`);
      if (!stat.isDirectory()) found.push({ file: at, under: path.dirname(at) });
      else
        for (const name of readdirSync(at, { recursive: true, encoding: 'utf8' }))
          if (PICTURE.test(name)) found.push({ file: path.join(at, name), under: at });
    }
    if (found.length === 0)
      throw new Refusal('no picture was given', {
        fix: 'Name a PNG, a JPEG or a WebP, or a folder with some in it',
      });
    const kinds: readonly PackedFor[] = only === undefined ? ['desktop', 'phone'] : [only];
    const jobs = found
      .sort((a, b) => (a.file < b.file ? -1 : 1))
      .flatMap(({ file, under }): PackJob[] =>
        kinds.map((kind) => {
          const folder =
            out === undefined
              ? path.dirname(file)
              : path.join(path.resolve(root, out), path.relative(under, path.dirname(file)));
          const isColour = colours || !(numbers || isNumbers(file));
          return {
            file,
            to: path.join(folder, `${path.basename(file).replace(PICTURE, '')}.${kind}.ktx2`),
            for: kind,
            isColour,
            mostSide: most,
          };
        }),
      );
    const done: (PackedPicture & {
      readonly picture: string;
      readonly for: PackedFor;
      readonly as: string;
      readonly to: string;
    })[] = [];
    const failed: { readonly picture: string; readonly why: string }[] = [];
    let next = 0;
    const work = async (): Promise<void> => {
      const worker = new Worker(new URL('../texture/packWorker.ts', import.meta.url));
      try {
        for (let job = jobs[next++]; job !== undefined; job = jobs[next++]) {
          const { file, to, for: kind, isColour } = job;
          const picture = path.relative(root, file);
          const answer = await new Promise<{ done?: PackedPicture; error?: string }>(
            (resolve, reject) => {
              worker.once('message', resolve);
              worker.once('error', reject);
              worker.postMessage(job);
            },
          );
          worker.removeAllListeners();
          if (answer.done === undefined) failed.push({ picture, why: answer.error ?? 'no reason' });
          else
            done.push({
              picture,
              for: kind,
              as: isColour ? 'colour' : 'numbers',
              to: path.relative(root, to),
              ...answer.done,
            });
        }
      } finally {
        await worker.terminate();
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(jobs.length, Math.max(1, availableParallelism() - 1)) }, work),
    );
    done.sort((a, b) => (a.to < b.to ? -1 : 1));
    for (const { to, width, height, file, card, as } of done)
      say(`  ${to}  ${width} × ${height} ${as}  ${MB(file)} to download, ${MB(card)} on the card`);
    for (const { picture, why } of failed) say(`  ${picture} was left out: ${why}`);
    if (done.length === 0) throw new Refusal('none of them could be packed');
    return { packed: done, failed };
  },
});
