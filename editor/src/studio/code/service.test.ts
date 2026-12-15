/**
 * The compiler over a small engine of our own making, since the real declarations are built and not committed: what is asked
 * here is whether the service is put together rightly, and `types.mjs` is what makes it know the engine.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CodeService } from './service.ts';

const lib = dirname(createRequire(import.meta.url).resolve('typescript'));
const LIBS = [
  'es5',
  'es2015',
  'es2016',
  'es2017',
  'es2018',
  'es2019',
  'es2020',
  'es2021',
  'es2022',
];

function declared(): Record<string, string> {
  const files: Record<string, string> = {};
  const take = (name: string): void => {
    const path = `/lib/lib.${name}.d.ts`;
    if (files[path] !== undefined) return;
    files[path] = readFileSync(`${lib}/lib.${name}.d.ts`, 'utf8');
    for (const [, next] of files[path].matchAll(/<reference lib="([^"]+)"/g)) take(next as string);
  };
  for (const one of [...LIBS, 'dom', 'dom.iterable']) take(one);
  files['/node_modules/@driftengine/core/package.json'] = JSON.stringify({
    name: '@driftengine/core',
    exports: { '.': { types: './index.d.ts' } },
  });
  files['/node_modules/@driftengine/core/index.d.ts'] =
    `/** How far apart two places are, in metres. */\nexport declare function distance(a: number, b: number): number;\n`;
  return files;
}

const service = new CodeService(declared());
const MAIN = `import { distance } from '@driftengine/core';
import { wide } from './door';
import sky from './sky.wgsl?raw';
export const far: number = distance(1, wide) + sky.length;
`;
const files = {
  'code/main.ts': MAIN,
  'code/door.ts': 'export const wide = 2;\n',
  'code/sky.wgsl': '',
};

describe('what the code editor asks', () => {
  it('finds nothing wrong in what is right, and the place of what is wrong', () => {
    service.update(files);
    expect(service.problems()).toEqual([]);
    service.update({ ...files, 'code/door.ts': `export const wide: number = 'two';\n` });
    const [one, ...rest] = service.problems();
    expect(rest).toEqual([]);
    expect([one?.path, one?.line, one?.column, one?.code]).toEqual([
      'code/door.ts',
      1,
      14,
      'TS2322',
    ]);
  });

  it('says that an await at the top of a file cannot be run here', () => {
    service.update({ 'code/main.ts': 'export {};\nawait Promise.resolve();\n' });
    expect(service.problems().map((one) => one.line)).toEqual([2]);
  });

  it('knows a function of the engine by its comment, and brings the import of one that is not there yet', () => {
    service.update(files);
    const at = MAIN.lastIndexOf('distance') + 2;
    expect(service.hover('code/main.ts', at)?.doc).toBe('How far apart two places are, in metres.');
    const text = `import { wide } from './door';\nexport const a = dist`;
    service.update({ ...files, 'code/main.ts': text });
    const found = service
      .complete('code/main.ts', text.length)
      .find((one) => one.label === 'distance' && one.source !== undefined);
    const about = service.about('code/main.ts', text.length, 'distance', found?.source);
    expect(about?.edits?.map((one) => one.insert).join('')).toContain(
      `import { distance } from '@driftengine/core'`,
    );
  });

  it('follows a name to where it was made, and renames it everywhere but in the engine', () => {
    service.update(files);
    const at = MAIN.indexOf('wide)') + 1;
    expect(service.definition('code/main.ts', at)?.path).toBe('code/door.ts');
    const places = service.uses('code/main.ts', at) ?? [];
    expect(places.map((one) => one.path).sort()).toEqual([
      'code/door.ts',
      'code/main.ts',
      'code/main.ts',
    ]);
    expect(service.uses('code/main.ts', MAIN.lastIndexOf('distance') + 1)).toBeNull();
  });

  it('KNOWS A LIBRARY THAT WAS PUT IN THE GAME BY ITS OWN NAME, and looks for no mistakes in it', () => {
    const own = new CodeService(declared());
    own.update({
      'code/main.ts': `import { roll } from 'dice';\nexport const rolled: string = roll();\n`,
      'code/lib/dice/index.d.ts': 'export function roll(): number;\nexport const bad: Nowhere;\n',
      'code/lib/dice/index.js': 'export const roll = () => 7;',
      /* One that says nothing of itself is taken as it is: no mistakes are made up out of its code. */
      'code/lib/mute/index.js': 'export class A { constructor(e = null) {} }',
      'code/lib/libraries.json': '{ "dice": {}, "mute": {} }',
      'code/mute.ts': `import { A } from 'mute';\nexport const a = new A({ any: 1 }).thing;\n`,
    });
    expect(own.problems().map((one) => `${one.path}:${one.line} ${one.message}`)).toEqual([
      "code/main.ts:2 Type 'number' is not assignable to type 'string'.",
    ]);
  });
});
