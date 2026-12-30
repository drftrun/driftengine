import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { keyNamed } from '../seal/keys.ts';
import { sealed, unsealed } from '../seal/sealed.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

function filesIn(
  root: string,
  given: readonly string[],
): { readonly file: string; readonly base: string }[] {
  if (given.length === 0)
    throw new Refusal('Nothing was named', {
      fix: 'driftengine seal assets/chapter2 --key chapter-2 -o public/chapter2',
    });
  return given.flatMap((one) => {
    const at = path.resolve(root, one);
    if (!existsSync(at)) throw new Refusal(`${one} is not there`);
    if (statSync(at).isFile()) return [{ file: at, base: path.dirname(at) }];
    const walk = (folder: string): string[] =>
      readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
        entry.name.startsWith('.')
          ? []
          : entry.isDirectory()
            ? walk(path.join(folder, entry.name))
            : [path.join(folder, entry.name)],
      );
    return walk(at).map((file) => ({ file, base: at }));
  });
}

export const seal = defineTask({
  name: 'seal',
  about: 'Files that open only with a key: models, pictures, sounds, texts',
  takes: '<files or folders>',
  examples: [
    'driftengine seal assets/chapter2 --key chapter-2 -o public/chapter2',
    'driftengine seal hall.drft --key main --owner "Lighthouse Games" -o public/hall.drft',
  ],
  notes: [
    'Sealed keeps a chapter secret until its key is given out, keeps outsiders and ripping tools out, and shows when a file was changed.',
    'It does not keep out somebody determined who plays the game: what opens the files has to be on their machine.',
    'A sealed .drft streams as before. The originals stay where they are.',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'Where the sealed ones go: a folder, or a file where one was named',
    },
    key: { kind: 'text', about: 'Which key, from driftengine key' },
    owner: { kind: 'text', about: 'Whose they are, which stays readable in every sealed file' },
    licence: { kind: 'text', about: 'Under what terms, which stays readable too' },
    open: {
      kind: 'flag',
      about: 'The other way round: open what is sealed, with the keys there are',
    },
  },
  async run({ given, options, root }) {
    const { out, key: name, owner, licence, open = false } = options;
    if (out === undefined)
      throw new Refusal('Where to?', {
        fix: 'Name a place with -o. What is sealed never takes the place of what it was made from',
      });
    const files = filesIn(root, given);
    const isOne =
      files.length === 1 &&
      given.length === 1 &&
      statSync(path.resolve(root, given[0]!)).isFile() &&
      path.extname(out) !== '';
    if (!open && name === undefined)
      throw new Refusal('With which key?', {
        fix: 'driftengine key chapter-2, and then --key chapter-2',
      });
    const with_ = open
      ? null
      : {
          key: name!,
          ...(owner === undefined ? {} : { owner }),
          ...(licence === undefined ? {} : { licence }),
        };
    if (with_ !== null) keyNamed(root, with_.key);
    let bytes = 0;
    for (const { file, base } of files) {
      const to = isOne
        ? path.resolve(root, out)
        : path.join(path.resolve(root, out), path.relative(base, file));
      if (to === file)
        throw new Refusal(`${path.relative(root, file)} would take its own place`, {
          fix: 'Name another folder with -o: a lost key would be a lost file',
        });
      const made = with_ === null ? await unsealed(root, file) : await sealed(root, file, with_);
      writeWhole(to, made);
      bytes += made.length;
    }
    say(
      `${files.length} ${files.length === 1 ? 'file' : 'files'} ${open ? 'opened' : `sealed with "${name}"`}, ${(bytes / 1048576).toFixed(1)} MB: ${out}`,
    );
    return { files: files.length, bytes, out };
  },
});
