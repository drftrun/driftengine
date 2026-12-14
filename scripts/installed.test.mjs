/**
 * What this checkout installs is past every published hole, and works.
 *
 * **A lockfile entry that is missing audits clean**, and an optional package whose install script fails is
 * dropped without a word: both have happened here, each with every other gate green. So this asks for the
 * packages by name, at the version their fix is in, and runs the one piece of them that is ours.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { packages } = JSON.parse(readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));

/** Every version of a package the lockfile holds, linked folders left out. */
const held = (name) =>
  Object.entries(packages)
    .filter(([at, entry]) => at.endsWith(`node_modules/${name}`) && entry.link !== true)
    .map(([, entry]) => entry.version);

const major = (version) => Number(version.split('.')[0]);

test('EVERY PACKAGE WITH A PUBLISHED HOLE IS PAST IT, and is there', () => {
  for (const [name, least] of [
    ['tar', 8],
    ['glob', 15],
    ['node-gyp', 13],
    ['@electron/asar', 4],
  ]) {
    const versions = held(name);
    assert.ok(versions.length > 0, `${name} is not in the lockfile, which its parents need`);
    for (const version of versions) assert.ok(major(version) >= least, `${name} ${version}`);
  }
});

test('both native bindings are in the lockfile and unpack with the folder here', () => {
  for (const name of ['@kmamal/gpu', '@kmamal/sdl']) assert.equal(held(name).length, 1, name);
  assert.equal(packages['node_modules/tar']?.resolved, 'tools/tar-stream');
});

test('an archive piped into `extract` is on the disk when it says it has finished', async () => {
  const { create } =
    await import('../tools/tar-stream/node_modules/tar/dist/esm/server/index.min.js');
  const { extract } = await import('../tools/tar-stream/index.js');
  const into = mkdtempSync(path.join(tmpdir(), 'tar-stream-'));
  try {
    const archive = create({ gzip: true, cwd: path.join(ROOT, 'tools/tar-stream') }, ['index.js']);
    const bytes = Buffer.from(await new Response(archive).arrayBuffer());
    const unpacking = extract({ gzip: true, C: into });
    Readable.from([bytes.subarray(0, 100), bytes.subarray(100)]).pipe(unpacking);
    await once(unpacking, 'finish');
    const source = readFileSync(path.join(ROOT, 'tools/tar-stream/index.js'), 'utf8');
    assert.equal(readFileSync(path.join(into, 'index.js'), 'utf8'), source);
    /* Half of one is an error the pipe hears, and not a folder that looks complete. */
    const broken = extract({ gzip: true, C: into });
    Readable.from([bytes.subarray(0, bytes.length >> 1)]).pipe(broken);
    await assert.rejects(once(broken, 'finish'));
  } finally {
    rmSync(into, { recursive: true, force: true });
  }
});
