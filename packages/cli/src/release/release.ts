/**
 * A version of a game: checked, given its number, built, committed and marked, and sent, with nothing left of it where any of that fails.
 *
 * The order is what makes that so. The checks run before a single file is changed, and what goes out to others is last: until then all there is of a release is two files, a commit and a tag on this machine, and each of those can be
 * taken back. So a release that broke off is one that never was, and the same command begins it again.
 *
 * What cannot be taken back is what was sent. Where several commands send it and the second fails, the first has gone out: the version stays then, and what is left to do is said.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Refusal } from '../task.ts';

export interface ReleaseSteps {
  /** `patch`, `minor`, `major`, or the version itself. */
  readonly by: string;
  /** What has to hold before anything is changed, as commands. */
  readonly checks?: readonly string[];
  /** Run once the number is in its files. */
  readonly builds?: readonly string[];
  /** Run once it is committed and marked: what brings it to whoever plays. */
  readonly sends?: readonly string[];
  /** In your own words what is new. */
  readonly news?: string;
  /** The branch and the tag are pushed as the last of all. */
  readonly isPushed?: boolean;
  readonly say: (line: string) => void;
}
export interface Released {
  readonly version: string;
  readonly tag: string;
  readonly commit: string;
  /** What changed since the version before: the first sentence of every commit. */
  readonly changes: readonly string[];
  readonly sent: readonly string[];
}

const SHAPE = /^(\d+)\.(\d+)\.(\d+)$/;

export function nextVersion(now: string, by: string): string {
  const parts = (text: string): number[] => (SHAPE.exec(text) ?? []).slice(1).map(Number);
  const [major = 0, minor = 0, patch = 0] = parts(now);
  if (by === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (by === 'minor') return `${major}.${minor + 1}.0`;
  if (by === 'major') return `${major + 1}.0.0`;
  const asked = parts(by);
  if (asked.length === 0)
    throw new Refusal(`${by} is no version`, {
      fix: 'Say patch, minor, major, or a version such as 1.4.0',
    });
  const [a = 0, b = 0, c = 0] = asked;
  if ((a - major || b - minor || c - patch) > 0) return by;
  throw new Refusal(`${by} is not after ${now}, which this is already`);
}

export async function release(root: string, steps: ReleaseSteps): Promise<Released> {
  const { by, checks = [], builds = [], sends = [], news = '', isPushed = false, say } = steps;
  const git = (...args: string[]): string =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  let dirty: string;
  try {
    dirty = git('status', '--porcelain');
  } catch {
    throw new Refusal('This project is not in git, and a version is a commit with a tag', {
      fix: 'git init, and commit what there is',
    });
  }
  if (dirty !== '')
    throw new Refusal(
      `There are changes that are not committed: ${dirty
        .split('\n')
        .slice(0, 5)
        .map((line) => line.trim().replace(/^\S+\s+/, ''))
        .join(', ')}`,
      { fix: 'Commit them, or put them away' },
    );
  const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    version?: string;
  };
  const now = manifest.version ?? '0.0.0';
  const version = nextVersion(now, by);
  const tag = `v${version}`;
  if (git('tag', '--list', tag) !== '') throw new Refusal(`${tag} is there already`);

  for (const command of checks) await run(root, command, say);
  const since = git('status', '--porcelain');
  if (since !== '')
    throw new Refusal(
      `Something was changed while the checks ran, so they say nothing of it: ${since.split('\n')[0]?.trim() ?? ''}`,
      { fix: 'Commit it and begin again' },
    );
  const was = git('rev-parse', 'HEAD');
  const tags = git('tag', '--list', 'v*', '--merged', 'HEAD', '--sort=-v:refname')
    .split('\n')
    .filter((one) => SHAPE.test(one.slice(1)));
  const changes = sentences(
    git(
      'log',
      '--reverse',
      '--no-merges',
      '--format=%s',
      ...(tags[0] === undefined ? [] : [`${tags[0]}..HEAD`]),
    ),
  );
  const isBack = (): void => {
    if (git('tag', '--list', tag) !== '') git('tag', '-d', tag);
    /* Its own two files and no other: somebody may have gone on working while the checks ran. */
    git('reset', '--soft', '-q', was);
    git('checkout', '-q', was, '--', ...FILES.filter((file) => existsSync(path.join(root, file))));
  };
  const sent: string[] = [];
  try {
    numbered(root, now, version);
    for (const command of builds) await run(root, command, say);
    git('add', '--', ...FILES.filter((file) => existsSync(path.join(root, file))));
    git('commit', '-q', '-m', version);
    git(
      'tag',
      '-a',
      tag,
      '-m',
      [version, news, changes.map((one) => `- ${one}`).join('\n')].filter(Boolean).join('\n\n'),
    );
    for (const command of sends) {
      await run(root, command, say);
      sent.push(command);
    }
    if (isPushed) {
      git('push', '-q', 'origin', 'HEAD', tag);
      sent.push('git push');
    }
  } catch (error) {
    if (sent.length === 0) {
      isBack();
      throw error;
    }
    throw new Refusal(
      `${version} went out with ${sent.join(' and ')}, and then: ${(error as Error).message}`,
      { fix: 'It stays committed and marked. What is left is to be run by hand' },
    );
  }
  return { version, tag, commit: git('rev-parse', 'HEAD'), changes, sent };
}

const FILES = ['package.json', 'package-lock.json'] as const;

/** The number in both files, and nothing else in them changed: a file that is written anew is a change of every line where its blanks were others. */
function numbered(root: string, now: string, version: string): void {
  const said = `"version": "${now}"`;
  for (const [i, file] of FILES.entries()) {
    const at = path.join(root, file);
    if (!existsSync(at)) continue;
    let text = readFileSync(at, 'utf8');
    /* A lockfile says it at its top and again for the project in it, before anything that was installed. */
    for (let k = 0, from = 0; k <= i; k += 1) {
      const found = text.indexOf(said, from);
      if (found < 0 || (i === 1 && k === 1 && !text.slice(from, found).trimEnd().endsWith(',')))
        break;
      text = `${text.slice(0, found)}"version": "${version}"${text.slice(found + said.length)}`;
      from = found + said.length;
    }
    if (i === 0 && !text.includes(`"version": "${version}"`))
      text = text.replace('{', `{\n  "version": "${version}",`);
    writeFileSync(at, text);
  }
}

/** The first sentence of each, which is what it is about; a version's own commit is none. */
function sentences(log: string): string[] {
  return log
    .split('\n')
    .filter((line) => line !== '' && !SHAPE.test(line))
    .map((line) => line.split(/(?<=[\p{Ll}\d)])\. (?=\p{Lu})/u)[0] ?? line);
}

/** A command of the project's, its words shown when it fails. */
export async function run(
  root: string,
  command: string,
  say: (line: string) => void,
): Promise<void> {
  say(`· ${command}`);
  const lines: string[] = [];
  const code = await new Promise<number>((done) => {
    /* `CI` has a test runner that would sit and watch run once and end. */
    const child = spawn(command, {
      cwd: root,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, CI: '1' },
    });
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (part: Buffer) => lines.push(part.toString('utf8')));
    child.on('close', (ended) => done(ended ?? 1));
    child.on('error', () => done(1));
  });
  if (code === 0) return;
  const last = lines.join('').trimEnd().split('\n').slice(-20).join('\n');
  throw new Refusal(`${command} ended with ${code}${last === '' ? '' : `:\n${last}\n`}`);
}
