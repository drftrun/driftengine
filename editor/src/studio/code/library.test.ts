import { bundleCode, resolveCode } from '@driftengine/game';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  LIST,
  asked,
  fetchLibrary,
  filesOf,
  homeOf,
  librariesIn,
  withLibrary,
  withoutLibrary,
} from './library.ts';
import type { Get } from './library.ts';

/** A host that has what is written here and nothing else, and remembers what it was asked. */
function host(pages: Readonly<Record<string, string | { text: string; types: string }>>) {
  const asks: string[] = [];
  const get: Get = (url) => {
    asks.push(url);
    const page = pages[url];
    if (page === undefined) return Promise.reject(new Error('There is nothing by that name.'));
    return Promise.resolve(typeof page === 'string' ? { url, text: page } : { url, ...page });
  };
  return { get, asks };
}

const about = (version: string, more: object = {}): string =>
  JSON.stringify({ version, license: 'MIT', homepage: 'https://dice.example', ...more });

const DICE = {
  'https://registry.npmjs.org/dice/latest': about('1.2.0'),
  'https://esm.sh/dice@1.2.0?bundle&target=es2022': {
    text: 'export * from "/dice@1.2.0/es2022/dice.mjs";\n//# sourceMappingURL=dice.mjs.map',
    types: 'https://esm.sh/dice@1.2.0/index.d.ts',
  },
  'https://esm.sh/dice@1.2.0/es2022/dice.mjs':
    'import{seven as s}from"./seven.mjs";export const roll=()=>s;',
  'https://esm.sh/dice@1.2.0/es2022/seven.mjs': 'export const seven = 7;',
  'https://esm.sh/dice@1.2.0/index.d.ts': 'export { roll } from "./roll.d.ts";',
  'https://esm.sh/dice@1.2.0/roll.d.ts': 'export function roll(): number;',
  'https://esm.sh/dice@1.2.0/LICENSE?raw': 'Do as you like.',
};

describe('a library put in a game', () => {
  it('IS ALL IN THE GAME: NOTHING OF IT IS ASKED OF ANYBODY AGAIN, and it runs by its own name', async () => {
    const { get } = host(DICE);
    const fetched = await fetchLibrary('npm i dice', {}, get);
    expect(fetched.library).toEqual({
      version: '1.2.0',
      license: 'MIT',
      from: 'https://dice.example',
    });
    expect(Object.keys(fetched.files).sort()).toEqual([
      'code/lib/dice/LICENSE.txt',
      'code/lib/dice/index.d.ts',
      'code/lib/dice/index.js',
      'code/lib/dice/part-1.d.ts',
      'code/lib/dice/part-1.js',
      'code/lib/dice/part-2.js',
    ]);
    for (const [path, text] of Object.entries(fetched.files))
      expect(text, path).not.toMatch(/https?:|esm\.sh|sourceMappingURL/);

    const code: Record<string, string> = {
      'code/main.ts': `import { roll } from 'dice'; export default { rolled: roll() };`,
      ...fetched.files,
    };
    expect(resolveCode(code, 'dice', 'code/main.ts')).toBe(homeOf('dice'));
    const { bundle, problems } = bundleCode(ts, code);
    expect(problems).toEqual([]);
    expect(bundle?.needs).toEqual([]);
    const open = new Function(`${bundle?.code.replace('export default', 'return')}`)() as (
      engine: Map<string, unknown>,
    ) => { default: { rolled: number } };
    expect(open(new Map()).default.rolled).toBe(7);
  });

  it('SHARES WHAT THE GAME HAS ALREADY, since two of one library do not know each other', async () => {
    const part = 'https://esm.sh/dice@1.0.0/more/loaded.js?bundle&target=es2022&external=dice';
    const { get, asks } = host({
      'https://registry.npmjs.org/dice/1.0.0': about('1.0.0'),
      [part]: 'import { seven } from "dice"; export const always = seven;',
    });
    const has = { dice: { version: '1.0.0', license: 'MIT', from: '' } };
    const fetched = await fetchLibrary('dice@1.2.0/more/loaded.js', has, get);
    expect(asks, 'the part that goes with the whole that is there').toContain(part);
    expect(fetched.name).toBe('dice/more/loaded.js');
    expect(fetched.files['code/lib/dice/more/loaded.js/index.js']).toContain('from "dice"');
  });

  it('GOES AS ONE AND LEAVES THE OTHERS, its parts among them', () => {
    const library = { version: '1.0.0', license: 'MIT', from: '' };
    let code: Record<string, string> = { 'code/main.ts': '' };
    const apply = (edits: ReturnType<typeof withLibrary>): void => {
      code = { ...code };
      for (const one of edits)
        if ('set' in one) code[one.set[1]] = one.to;
        else delete code[one.remove[1]];
    };
    const whole = (file: string) => ({
      name: 'dice',
      library,
      files: { 'code/lib/dice/index.js': '', [file]: '' },
    });
    apply(withLibrary(code, whole('code/lib/dice/part-1.js')));
    const part = 'code/lib/dice/more.js/index.js';
    apply(withLibrary(code, { name: 'dice/more.js', library, files: { [part]: '' } }));
    expect(filesOf(code, 'dice')).not.toContain(part);
    /* A newer one leaves nothing of the older. */
    apply(withLibrary(code, whole('code/lib/dice/part-9.js')));
    expect(code['code/lib/dice/part-1.js']).toBeUndefined();
    apply(withoutLibrary(code, 'dice'));
    expect(Object.keys(code).sort()).toEqual([part, LIST, 'code/main.ts'].sort());
    expect(Object.keys(librariesIn(code))).toEqual(['dice/more.js']);
    apply(withoutLibrary(code, 'dice/more.js'));
    expect(Object.keys(code)).toEqual(['code/main.ts']);
  });

  it('says in words why one cannot be had, and leaves the project as it was', async () => {
    expect(asked('three@0.170.0/addons/controls/OrbitControls.js')).toEqual({
      name: 'three',
      version: '0.170.0',
      part: 'addons/controls/OrbitControls.js',
    });
    expect(asked('@scope/a.b')).toEqual({ name: '@scope/a.b', version: 'latest', part: '' });
    expect(asked('not a name!')).toMatch(/not the name/);
    expect(asked('@driftengine/core')).toMatch(/part of the engine/);
    expect(asked('dice@^1')).toMatch(/not a version/);
    const { get } = host({
      ...DICE,
      'https://esm.sh/dice@1.2.0/es2022/dice.mjs': 'import "https://elsewhere.example/a.js";',
    });
    await expect(fetchLibrary('dice', {}, get)).rejects.toThrow(/asks elsewhere\.example/);
    await expect(fetchLibrary('nothing', {}, get)).rejects.toThrow(
      'There is nothing by that name.',
    );
  });
});
