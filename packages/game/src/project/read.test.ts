import { readFileSync, readdirSync, statSync } from 'node:fs';
import { expect, it } from 'vitest';
import { COMPONENTS } from './componentTable.ts';
import { SETTINGS, WORLD } from './worldTable.ts';

const HERE = new URL('..', import.meta.url).pathname;

/** Everything that runs or draws a game, without the tables that only say what may be set, and without the tests. */
function reads(folder: string): string {
  return readdirSync(folder)
    .map((name) => {
      const path = `${folder}/${name}`;
      if (statSync(path).isDirectory()) return reads(path);
      return /(?<!\.test)\.ts$/.test(name) && !/(Table|guide|Names)\.ts$/.test(name)
        ? readFileSync(path, 'utf8')
        : '';
    })
    .join('\n');
}

/** Read outside this package, by who puts a game on a page or in a store. */
const ELSEWHERE = new Set(['settings.cover', 'settings.icon', 'settings.screen']);

it('EVERY FIELD SOMEBODY CAN SET IS NAMED BY SOMETHING THAT RUNS OR DRAWS THE GAME, for a control that does nothing is worse than none', () => {
  /* What it cannot see is a field that is read and then goes nowhere: that takes a picture with and without. */
  const code = reads(HERE);
  const unread = [...COMPONENTS, WORLD, SETTINGS].flatMap((kind) =>
    kind.fields
      .filter((field) => !ELSEWHERE.has(`${kind.type}.${field.name}`))
      .filter((field) => !new RegExp(`['.]${field.name}\\b`).test(code))
      .map((field) => `${kind.type}.${field.name}`),
  );
  expect(unread).toEqual([]);
});
