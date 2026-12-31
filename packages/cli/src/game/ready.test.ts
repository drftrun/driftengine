import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import { NEVER_TELLS, readyWhen, tellsTools } from './ready.ts';

/** A page, as far as it is asked about: its time, and how many files it has been given. */
function page() {
  const made = { at: 0, files: 0, world: {} as Record<string, unknown> };
  made.world['document'] = { querySelector: () => null, readyState: 'complete' };
  made.world['performance'] = {
    now: () => made.at,
    getEntriesByType: () => Array.from({ length: made.files }),
  };
  const isReady = (within: number): boolean =>
    runInNewContext(readyWhen(within), made.world) as boolean;
  const draws = (): void => {
    made.world['document'] = { querySelector: () => ({}), readyState: 'complete' };
    made.world['__driftengineSeen'] = {};
  };
  return Object.assign(made, { isReady, draws });
}

it('A LOADING SCREEN IS NOT TAKEN FOR THE GAME while its files arrive, and a page that never tells the tools is looked at soon', () => {
  const its = page();
  expect(its.isReady(1000)).toBe(false);
  its.draws();
  /* A file every half second, for far longer than the page may be quiet. */
  for (let step = 0; step < 20; step++) {
    its.at += 500;
    its.files += 1;
    expect(its.isReady(1000)).toBe(false);
  }
  /* It gets as far as telling the tools, and then says itself when it is ready. */
  let isLoaded = false;
  its.world['__driftengineGame'] = { ready: () => isLoaded };
  its.at += 5000;
  expect(its.isReady(1000)).toBe(false);
  isLoaded = true;
  expect(its.isReady(1000)).toBe(true);

  const other = page();
  other.draws();
  expect(other.isReady(1000)).toBe(false);
  other.at = 999;
  expect(other.isReady(1000)).toBe(false);
  other.at = 1001;
  expect(other.isReady(1000)).toBe(true);
  /* Known for one that never does, it is taken with its first picture, and its clock stands from its beginning, so that every picture is of the same moment. */
  const known = page();
  known.draws();
  runInNewContext(NEVER_TELLS, known.world);
  expect(known.isReady(1000)).toBe(true);
  /* Not waited for at all where none of the project's code would tell. */
  const plain = page();
  plain.draws();
  expect(plain.isReady(0)).toBe(true);
});

it('whether a project tells the tools is read out of its own code, and out of nothing it installed', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'tells-'));
  const put = (file: string, text: string): void => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };
  put('src/main.ts', 'startGame();');
  put('node_modules/@driftengine/core/forTools.js', 'export function forTools(told) {}');
  expect(tellsTools(root)).toBe(false);
  put('src/dev.ts', 'if (import.meta.env.DEV)\n  forTools({ ready: () => true });');
  expect(tellsTools(root)).toBe(true);
});
