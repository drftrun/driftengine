import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { wholeRemainders } from './wgsl/compile.mjs';

const PACKAGES = path.resolve(import.meta.dirname, '../packages');
/** Every generated shader of every package: more than one has them. Of its source alone, since other tests build what is beside it anew at the same time. */
const generated = () =>
  readdirSync(PACKAGES)
    .map((name) => path.join(PACKAGES, name, 'src'))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) =>
      readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((name) => name.endsWith('.wgsl.ts') && name.split(path.sep).includes('generated'))
        .map((name) => path.join(folder, name)),
    );

/*
 * naga writes the remainder of two whole numbers as `a - i32(floor(f32(a) / f32(b))) * b`, and a card that divides by multiplying with a reciprocal answers a hair under 1 for 6 / 6: the remainder of 6 by 6 comes out as 6. A sheet
 * of pictures six across lost the first of every row that way, and whatever keeps rows in a texture reads its first column from beside it. It is right on some cards and in every test that has no card, so it is looked for in the text.
 */
test('A REMAINDER OF WHOLE NUMBERS IS TAKEN IN WHOLE NUMBERS: nothing generated goes through a division that may come out a hair short', () => {
  const files = generated();
  assert.ok(new Set(files.map((file) => path.dirname(file))).size > 1, 'core and splats have some');
  const through = files.filter((file) =>
    /- \(i32\(floor\(\(f32\(/.test(readFileSync(file, 'utf8')),
  );
  assert.deepEqual(through, [], 'npm run wgsl');
});

test('what naga writes for one is found with names, numbers and members, and nothing else is touched', () => {
  assert.equal(
    wholeRemainders('_column = (_e2 - (i32(floor((f32(_e2) / f32(_e3)))) * _e3));'),
    '_column = (_e2 % _e3);',
  );
  assert.equal(
    wholeRemainders('let _e9 = f32((_e - (i32(floor((f32(_e) / f32(6i)))) * 6i)));'),
    'let _e9 = f32((_e % 6i));',
  );
  for (const other of [
    'let _e2 = i32(floor((f32(_e) / f32(_e1))));',
    '(_e - (floor((_e / _e1)) * _e1))',
  ])
    assert.equal(wholeRemainders(other), other);
});

test('one that was not understood is said and not let through', () => {
  assert.throws(
    () => wholeRemainders('(a.b - (i32(floor((f32(a.b) / f32((c + 1i))))) * (c + 1i)))', 'flat'),
    /flat: .*remainder/,
  );
});
