/** The models a project ships as they were made: what lies in the folder a build copies as it is, with no `.drft` of the same name beside it. */
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { modelsIn } from '../vite/plugin.ts';

export function rawModels(root: string): {
  readonly files: readonly string[];
  readonly bytes: number;
} {
  const files = ['public', 'static']
    .flatMap((folder) => modelsIn(path.join(root, folder)))
    .filter((file) => !existsSync(file.replace(/\.[^.]+$/, '.drft')));
  return {
    files: files.map((file) => path.relative(root, file)),
    bytes: files.reduce((sum, file) => sum + statSync(file).size, 0),
  };
}
