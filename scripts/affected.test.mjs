/*
 * How much of the suite a push has to run: the tests its changed files reach through their imports, or all of it when a
 * change could reach a test some other way.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scopeOf } from './affected.mjs';

test("A CHANGE TO MODULES RUNS ONLY THE TESTS THAT IMPORT THEM: a game file cannot break core's", () => {
  assert.equal(
    scopeOf(['packages/game/src/view/boats.ts', 'packages/game/src/view/boats.test.ts']),
    'changed',
  );
  assert.equal(
    scopeOf(['editor/src/studio/ui/popover.ts', 'editor/src/studio/style.css']),
    'changed',
  );
});

test('ANYTHING A TEST CAN REACH WITHOUT AN IMPORT RUNS EVERYTHING: manifests, configs, workflows and files read from disk', () => {
  for (const file of [
    'package.json',
    'package-lock.json',
    'packages/game/package.json',
    'vitest.config.ts',
    'tsconfig.json',
    '.github/workflows/test.yml',
    '.nvmrc',
    'scripts/fixtures/tetra.obj',
    'scripts/fixtures/size/game-only.ts',
    'packages/drft/src/fixtures/box.drft',
    'docs/corpus/loops.drs',
  ])
    assert.equal(scopeOf(['packages/game/src/view/boats.ts', file]), 'all', file);
});

test('A PUSH WITH NOTHING BEFORE IT, OR NOTHING CHANGED, RUNS EVERYTHING', () => {
  assert.equal(scopeOf(null), 'all');
  assert.equal(scopeOf([]), 'all');
});

test('AFTER A RUN THAT WAS NOT GREEN EVERYTHING RUNS: what failed there may be nowhere near what changed since', () => {
  assert.equal(scopeOf(['packages/game/src/view/boats.ts'], false), 'all');
  assert.equal(scopeOf(['packages/game/src/view/boats.ts'], true), 'changed');
});

/*
 * CI has one commit and no history. `vitest --changed` asks git for `base...HEAD`, which needs a commit both come from, and
 * takes git's refusal for an empty list: a push that changed a test ran none and was green, from 4.20.1 to 4.33.0.
 */
test('THE FILES ARE NAMED IN A CHECKOUT WITH NO HISTORY, where two commits have none in common', () => {
  const home = mkdtempSync(join(tmpdir(), 'affected-'));
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=t',
        '-c',
        'user.email=t@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: home, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
  try {
    git('init', '-q', '-b', 'one');
    writeFileSync(join(home, 'a.test.ts'), '1');
    writeFileSync(join(home, 'b.ts'), '1');
    git('add', '.');
    git('commit', '-qm', 'before');
    const base = git('rev-parse', 'HEAD');
    git('checkout', '-q', '--orphan', 'two');
    writeFileSync(join(home, 'a.test.ts'), '2');
    git('add', '.');
    git('commit', '-qm', 'after');
    assert.throws(
      () => git('diff', '--name-only', `${base}...HEAD`),
      'the question that has no answer here',
    );
    const said = execFileSync(
      process.execPath,
      [fileURLToPath(new URL('./affected.mjs', import.meta.url)), base, '1'],
      { cwd: home, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    assert.match(said, /^run=changed$/m);
    assert.match(said, /^files=a\.test\.ts$/m);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('THE WORKFLOW HANDS VITEST THOSE FILES, and never asks it to find them', () => {
  const workflow = readFileSync(new URL('../.github/workflows/test.yml', import.meta.url), 'utf8');
  const code = workflow.replace(/^\s*#.*$/gm, '');
  assert.match(code, /vitest related --run \$FILES/);
  assert.doesNotMatch(code, /--changed/);
});
