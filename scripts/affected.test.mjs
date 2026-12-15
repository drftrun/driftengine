/*
 * How much of the suite a push has to run: the tests its changed files reach through their imports, or all of it when a
 * change could reach a test some other way.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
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
