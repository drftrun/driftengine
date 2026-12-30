/**
 * Every model of a project as a `.drft` beside it, for a game that has shipped what its models were made in.
 *
 * The originals stay: they are what a model is worked on in. One that has not changed since it was baked is left, so this may stand in
 * front of every build.
 */
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { keyOf, writeWhole, cacheOf } from '../cache.ts';
import { Refusal } from '../task.ts';
import { heardBy, say } from '../voice.ts';
import { version } from '../version.ts';
import { modelsIn } from '../vite/plugin.ts';
import { type BakeGiven, bakeFile } from './bake.ts';

export interface BakedAll {
  readonly models: number;
  readonly made: number;
  readonly before: number;
  readonly after: number;
  readonly refused: readonly { readonly file: string; readonly why: string }[];
}

export async function bakeAll(
  root: string,
  folder: string,
  told: BakeGiven,
  isAsking: boolean,
): Promise<BakedAll> {
  const at = path.resolve(root, folder);
  if (!existsSync(at)) throw new Refusal(`${folder} is not there`);
  const models = modelsIn(at).filter(
    (one) => !/[/\\](dist|build|out|studio)[/\\]/.test(path.relative(root, one)),
  );
  if (models.length === 0)
    throw new Refusal(`There are no models in ${folder}`, { fix: 'Name the folder they are in' });
  const mb = (bytes: number): string => `${(bytes / 1048576).toFixed(2)} MB`;
  let [before, after, count] = [0, 0, 0];
  const refused: { file: string; why: string }[] = [];
  for (const model of models) {
    const name = path.relative(root, model);
    const out = model.replace(/\.[^.]+$/, '.drft');
    const settings = {
      pack: true,
      ...told,
      out: isAsking
        ? path.join(cacheOf(root), 'asked', `${keyOf('asked', { version, files: [model] })}.drft`)
        : out,
    };
    const mark = path.join(
      cacheOf(root),
      'baked',
      keyOf('baked', {
        version,
        files: [model],
        settings: { ...settings, to: path.relative(root, out) },
      }),
    );
    const was = statSync(model).size;
    before += was;
    if (existsSync(mark) && existsSync(settings.out)) {
      after += statSync(settings.out).size;
      continue;
    }
    try {
      /* What each bake has to say about itself is for one model at a time; what may be wrong with it is not. */
      await heardBy({ say: () => {}, warn: (line) => say(`${name}: ${line}`) }, () =>
        bakeFile(model, settings, root),
      );
      writeWhole(mark, '');
      const is = statSync(settings.out).size;
      after += is;
      count += 1;
      say(`${name}: ${mb(was)} → ${mb(is)}`);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      after += was;
      refused.push({ file: name, why: error.message });
      say(`${name}: left as it is, ${error.message}`);
    }
  }
  say(
    `${models.length} ${models.length === 1 ? 'model' : 'models'}, ${mb(before)} → ${mb(after)}${isAsking ? '. Nothing was written: leave --dry out to write a .drft beside each' : count === 0 ? ', all of them baked already' : ''}`,
  );
  return { models: models.length, made: isAsking ? 0 : count, before, after, refused };
}
