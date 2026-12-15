/**
 * What is committed carries nobody's home folder. A build writes the paths of the computer it ran on into what it makes:
 * Rust a source file's path into every place a panic can name, Python a script's into its compiled file. Found in a
 * translator every game page fetches, seventy-two times, and in a compiled file kept since a release long before.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** A home folder on Linux, macOS or Windows, as a path a build writes it. */
const HOME = /\/home\/[a-z_][\w.-]*\/|\/Users\/[^/\0]+\/|[A-Z]:\\Users\\[^\\\0]+\\/;

test('NO COMMITTED BINARY NAMES THE HOME FOLDER OF WHOEVER BUILT IT', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter((one) => /\.(wasm|pyc|node|so|dylib|dll|exe|bin)$/i.test(one));
  const found = files.filter((one) => HOME.test(readFileSync(one).toString('latin1')));
  assert.deepEqual(found, []);
});

test('and finds one where one is', () => {
  assert.ok(HOME.test('/home/someone/.cargo/registry/src/naga/lib.rs'));
  assert.ok(HOME.test('C:\\Users\\someone\\project\\lib.rs'));
  assert.ok(!HOME.test('~/.cargo/registry/src/naga/lib.rs'));
});
