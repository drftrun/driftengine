import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { KEYS, keyNamed, keysOf, makeKey } from './keys.ts';
import { sealed, unsealed } from './sealed.ts';

const home = mkdtempSync(path.join(tmpdir(), 'seal-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));
execFileSync('git', ['init', '-q', '.'], { cwd: home });
writeFileSync(path.join(home, '.gitignore'), 'dist');

test('A KEY IS KEPT WHERE GIT LEAVES IT OUT AND NOBODY ELSE READS IT, and is never made twice', () => {
  makeKey(home, 'chapter-2');
  makeKey(home, 'chapter-3');
  expect(readFileSync(path.join(home, '.gitignore'), 'utf8')).toBe(`dist\n${KEYS}\n`);
  expect(statSync(path.join(home, KEYS)).mode & 0o777).toBe(0o600);
  expect(Object.keys(keysOf(home))).toEqual(['chapter-2', 'chapter-3']);
  const was = keysOf(home)['chapter-2'];
  expect(() => makeKey(home, 'chapter-2')).toThrow(/a key called "chapter-2" already/);
  expect(keysOf(home)['chapter-2']).toBe(was);
  expect(() => makeKey(home, '../up')).toThrow(/no name for a key/);
});

test('A FILE OF ANY KIND COMES BACK AS IT WAS, and shows none of itself in between', async () => {
  const [open, shut] = [path.join(home, 'words.txt'), path.join(home, 'shut.txt')];
  writeFileSync(open, 'behind the third stone');
  writeFileSync(shut, await sealed(home, open, { key: 'chapter-2', owner: 'Somebody' }));
  const text = readFileSync(shut, 'latin1');
  expect(text).toContain('Somebody');
  expect(text).not.toContain('third stone');
  expect(new TextDecoder().decode(await unsealed(home, shut))).toBe('behind the third stone');
});

test('A KEY THAT GIT FOLLOWS IS NOT USED, because it is not a secret any more', () => {
  expect(() => keyNamed(home, 'chapter-9')).toThrow(
    expect.objectContaining({ fix: expect.stringContaining('There are chapter-2, chapter-3') }),
  );
  execFileSync('git', ['add', '-f', KEYS], { cwd: home });
  expect(() => keyNamed(home, 'chapter-2')).toThrow(/whoever can read the repository has the keys/);
});
