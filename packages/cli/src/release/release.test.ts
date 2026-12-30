import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { nextVersion, release } from './release.ts';

let root = '';
const git = (...args: string[]): string =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const put = (name: string, text: string): void => writeFileSync(path.join(root, name), text);
const read = (name: string): string => readFileSync(path.join(root, name), 'utf8');
const PACKAGE = '{\n  "name": "harbour",\n  "version": "0.3.9",\n  "scripts": {}\n}\n';
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'release-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Somebody');
  git('config', 'user.email', 'somebody@example.invalid');
  put('package.json', PACKAGE);
  put(
    'package-lock.json',
    '{\n  "name": "harbour",\n  "version": "0.3.9",\n  "packages": {\n    "": {\n      "name": "harbour",\n      "version": "0.3.9"\n    }\n  }\n}\n',
  );
  git('add', '-A');
  git('commit', '-qm', '0.3.9');
  git('tag', 'v0.3.9');
  put('gulls.txt', 'three');
  git('add', '-A');
  git('commit', '-qm', 'Gulls over the harbour. They sleep at night');
});
const quiet = { say: () => {} };

it('SAYS WHAT COMES NEXT', () => {
  expect(['patch', 'minor', 'major', '2.0.0'].map((by) => nextVersion('0.3.9', by))).toEqual([
    '0.3.10',
    '0.4.0',
    '1.0.0',
    '2.0.0',
  ]);
  expect(() => nextVersion('0.3.9', '0.3.9')).toThrow(/not after/);
  expect(() => nextVersion('0.3.9', 'soon')).toThrow(/soon is no version/);
});

it('THE CHECKS FIRST, THEN THE NUMBER WHEREVER IT STANDS, then a commit and a tag that say what changed', async () => {
  const done = await release(root, {
    by: 'patch',
    checks: ['test ! -e v.txt && grep -q 0.3.9 package.json'],
    sends: ['cp package.json v.txt'],
    news: 'Birds',
    ...quiet,
  });
  expect(done).toMatchObject({
    version: '0.3.10',
    tag: 'v0.3.10',
    changes: ['Gulls over the harbour'],
  });
  expect(read('package.json')).toBe(PACKAGE.replace('0.3.9', '0.3.10'));
  expect(read('package-lock.json').match(/0\.3\.10/g)).toHaveLength(2);
  /* What is sent is what was committed. */
  expect(read('v.txt')).toContain('0.3.10');
  expect(git('log', '-1', '--format=%s')).toBe('0.3.10');
  expect(git('tag', '-l', '--format=%(contents)', 'v0.3.10')).toBe(
    '0.3.10\n\nBirds\n\n- Gulls over the harbour',
  );
});

it.each([
  ['a check does', { checks: ['true', 'echo two of nine fail; false'] }, /two of nine fail/],
  ['what is built does not', { builds: ['false'] }, /false/],
  ['it cannot be sent', { sends: ['echo no such game >&2; exit 3'] }, /no such game/],
])('AND WHERE %s, NOTHING IS LEFT OF IT', async (_, steps, says) => {
  const was = git('rev-parse', 'HEAD');
  await expect(release(root, { by: 'minor', ...steps, ...quiet })).rejects.toThrow(says);
  expect(git('rev-parse', 'HEAD')).toBe(was);
  expect(git('tag', '-l')).toBe('v0.3.9');
  expect(git('status', '--porcelain')).toBe('');
  expect(read('package.json')).toBe(PACKAGE);
});

it('AND WHAT SOMEBODY WROTE MEANWHILE IS THEIRS: it stays as it is, and is in no version', async () => {
  await expect(
    release(root, { by: 'patch', checks: ['echo five > gulls.txt'], ...quiet }),
  ).rejects.toThrow(/while the checks ran/);
  git('commit', '-qam', 'Five');
  await expect(
    release(root, { by: 'patch', builds: ['echo six > gulls.txt; false'], ...quiet }),
  ).rejects.toThrow(/ended with/);
  expect(read('gulls.txt')).toBe('six\n');
  expect(read('package.json')).toBe(PACKAGE);
  expect(git('status', '--porcelain')).toBe('M gulls.txt');
});

it('WHAT IS NOT COMMITTED IS NAMED, and is neither released nor lost', async () => {
  put('gulls.txt', 'four');
  await expect(release(root, { by: 'patch', ...quiet })).rejects.toThrow(/gulls\.txt/);
  expect(read('gulls.txt')).toBe('four');
  git('commit', '-qam', 'Four');
  await expect(release(root, { by: '0.3.9', ...quiet })).rejects.toThrow(/not after/);
  git('tag', 'v0.3.10');
  await expect(release(root, { by: 'patch', ...quiet })).rejects.toThrow(
    /v0\.3\.10 is there already/,
  );
  expect(existsSync(path.join(root, 'v.txt'))).toBe(false);
});
