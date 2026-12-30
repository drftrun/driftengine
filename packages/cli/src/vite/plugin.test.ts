import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { driftEngine } from './plugin.ts';

/** Whichever Vite is here, found as `pack` finds a game's own. */
const { build } = (await import(
  pathToFileURL(createRequire(import.meta.url).resolve('vite')).href
)) as { build(options: object): Promise<unknown> };

/** A game of three parts, one of which has its files in `public/`, built as its `driftengine.json` says. */
async function builtWith(
  content: unknown,
): Promise<{ readonly files: string[]; readonly code: string }> {
  const root = mkdtempSync(path.join(tmpdir(), 'drift-content-'));
  const put = (name: string, text: string): void => {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), text);
  };
  put('driftengine.json', JSON.stringify({ content }));
  put('index.html', '<!doctype html><script type="module" src="/main.js"></script>');
  put(
    'main.js',
    "import { two, three } from 'driftengine:content';\nif (two) void import('./two.js');\nif (three) void import('./three.js');\n",
  );
  put('two.js', "console.log('the second part');");
  put('three.js', "console.log('the third part');");
  put('public/always.txt', 'here');
  put('public/parts/two/hall.txt', 'two');
  put('public/parts/three/deep/hall.txt', 'three');
  put('public/parts/three.txt', 'three');
  await build({ root, logLevel: 'silent', plugins: [driftEngine({ quiet: true })] });
  const files = readdirSync(path.join(root, 'dist'), { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile())
    .map((one) => path.relative(path.join(root, 'dist'), path.join(one.parentPath, one.name)));
  const code = files
    .filter((one) => one.endsWith('.js'))
    .map((one) => readFileSync(path.join(root, 'dist', one), 'utf8'))
    .join('\n');
  expect(
    existsSync(path.join(root, 'public/parts/three/deep/hall.txt')),
    'its own files stay',
  ).toBe(true);
  return { files, code };
}

describe('A PART OF THE GAME THAT IS NOT OUT YET IS NOT IN THE BUILD', () => {
  it('neither its code nor what it has in public/', async () => {
    const { files, code } = await builtWith({
      two: true,
      three: { in: false, public: ['parts/three', 'parts/three.txt'] },
    });
    expect(code).toContain('the second part');
    expect(code).not.toContain('the third part');
    expect(files).toContain('always.txt');
    expect(files).toContain(path.join('parts', 'two', 'hall.txt'));
    expect(files.filter((one) => one.includes('three'))).toEqual([]);
  });

  it('and is, files and all, on the day it is let in', async () => {
    const { files, code } = await builtWith({
      two: false,
      three: { in: true, public: ['parts/three'] },
    });
    expect(code).toContain('the third part');
    expect(files).toContain(path.join('parts', 'three', 'deep', 'hall.txt'));
  });

  it('refuses a folder it does not find, since a name that is wrong is a part that ships', async () => {
    await expect(
      builtWith({ two: true, three: { in: false, public: ['parts/thre'] } }),
    ).rejects.toThrow(/"three".*parts\/thre/);
  });
});
