/**
 * The keys a game's files are sealed with, in a file of their own that is never committed.
 *
 * A key that is in the repository is everybody's who can read it, and a key that is lost takes its files with it. So the file is made
 * where git leaves it out, sealing refuses one that git follows, and making a key says once to keep a copy somewhere else.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { newGameKey } from '@driftengine/drft';
import { Refusal } from '../task.ts';

export const KEYS = '.driftengine-keys.json';

export type Keys = Readonly<Record<string, string>>;

export function keysOf(root: string): Keys {
  const file = path.join(root, KEYS);
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as Keys;
  } catch (error) {
    throw new Refusal((error as Error).message, { where: KEYS });
  }
}

/** Whether git follows the file, now or in what is about to be committed. */
export function isTracked(root: string, file: string): boolean {
  try {
    return (
      execFileSync('git', ['ls-files', '--', file], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() !== ''
    );
  } catch {
    return false;
  }
}

export function keyNamed(root: string, name: string): string {
  if (isTracked(root, KEYS))
    throw new Refusal(`Git follows ${KEYS}, and whoever can read the repository has the keys`, {
      fix: `git rm --cached ${KEYS}, and make new keys: the ones in it are not secret any more`,
    });
  const keys = keysOf(root);
  const key = keys[name];
  if (key !== undefined) return key;
  const others = Object.keys(keys);
  throw new Refusal(`There is no key called "${name}"`, {
    fix:
      others.length === 0
        ? `Make it: driftengine key ${name}`
        : `There ${others.length === 1 ? 'is' : 'are'} ${others.join(', ')}. Make another: driftengine key ${name}`,
  });
}

export function makeKey(root: string, name: string): void {
  if (!/^[\w.-]{1,64}$/.test(name))
    throw new Refusal(`"${name}" is no name for a key`, {
      fix: 'Letters, numbers, dots, - and _, as chapter-2',
    });
  const keys = keysOf(root);
  if (keys[name] !== undefined)
    throw new Refusal(`There is a key called "${name}" already`, {
      fix: 'Files sealed with it would never open again under a new one. Give the new one a name of its own',
    });
  const ignore = path.join(root, '.gitignore');
  const lines = existsSync(ignore) ? readFileSync(ignore, 'utf8') : '';
  if (!lines.split(/\r?\n/).includes(KEYS))
    appendFileSync(ignore, `${lines === '' || lines.endsWith('\n') ? '' : '\n'}${KEYS}\n`);
  if (isTracked(root, KEYS))
    throw new Refusal(`Git follows ${KEYS}`, { fix: `git rm --cached ${KEYS}` });
  const file = path.join(root, KEYS);
  writeFileSync(file, `${JSON.stringify({ ...keys, [name]: newGameKey() }, null, 2)}\n`, {
    mode: 0o600,
  });
  chmodSync(file, 0o600);
}
