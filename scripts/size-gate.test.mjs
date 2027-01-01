/**
 * What each entry point costs, measured rather than asserted.
 *
 * The engine's public promise used to be that it is small. With optional packages the honest
 * form is "you pay only for what you import, and here is the number", and a number nobody
 * checks becomes wrong the same way a document does.
 *
 * esbuild is a devDependency rather than an `npx` fetch, so the gate is deterministic in CI
 * and does not need the network at test time. It bundles TypeScript directly, which is what
 * every consumer of this engine does — they resolve `main` to `src/index.ts` and bundle it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ESBUILD = path.join(ROOT, 'node_modules', '.bin', 'esbuild');

import { FLOORS, PEOPLE } from './size-floors.mjs';

const TOLERANCE = 0.03;

function bundleBytes(fixture) {
  const out = mkdtempSync(path.join(tmpdir(), 'size-'));
  try {
    execFileSync(
      ESBUILD,
      [
        path.join(ROOT, 'scripts', 'fixtures', 'size', `${fixture}.ts`),
        '--bundle',
        '--minify',
        '--format=esm',
        '--platform=browser',
        /*
         * **Measure the source, and say so rather than inherit it.** Since the default export
         * condition became `dist`, a bundler that is not told otherwise resolves an engine import
         * to a build this gate does not make — and CI never builds, so every fixture failed to
         * resolve at once. Naming the condition keeps the floors comparable to the ones already
         * recorded and keeps this gate independent of whether anything is built. **What a consumer
         * installs is smaller than these numbers**: the build takes the comments out of core's
         * shaders and says the generated ones shortly (`packShaders.mjs`), which was 685 KB gzipped
         * against 952 for core alone on the day the second was added.
         */
        '--conditions=drift-source',
        /* The real people's data is fetched by a game that has one and counted by itself, below. */
        '--external:./data.ts',
        `--outfile=${path.join(out, 'bundle.js')}`,
      ],
      { cwd: ROOT, stdio: 'pipe' },
    );
    return gzipSync(readFileSync(path.join(out, 'bundle.js'))).byteLength;
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

for (const [fixture, floor] of Object.entries(FLOORS)) {
  test(`${fixture} stays within ${Math.round(TOLERANCE * 100)}% of ${floor} bytes gzipped`, () => {
    const actual = bundleBytes(fixture);
    const drift = Math.abs(actual - floor) / floor;
    assert.ok(
      drift <= TOLERANCE,
      `${fixture} is ${actual} bytes gzipped against a floor of ${floor} ` +
        `(${(drift * 100).toFixed(1)}% off). If this is deliberate, update the floor in the ` +
        'same commit and say why.',
    );
  });
}

/**
 * What real people are made of: one file, asked for by a game that has somebody real in it and by no other. Held here by itself,
 * because in the one file this gate builds it would hide whatever else changed in a page that plays a game.
 */
test('the data of real people is fetched by itself, and stays within 3% of its size', () => {
  const people = path.join(ROOT, 'packages', 'game', 'src', 'people', 'real');
  const bytes = gzipSync(readFileSync(path.join(people, 'data.ts'))).byteLength;
  assert.ok(
    Math.abs(bytes - PEOPLE) / PEOPLE <= TOLERANCE,
    `${bytes} bytes gzipped against ${PEOPLE}`,
  );
  const asks = readdirSync(path.join(ROOT, 'packages', 'game', 'src'), { recursive: true })
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .filter((name) =>
      /['"](?:\.\/|.*real\/)data\.ts['"]/.test(
        readFileSync(path.join(ROOT, 'packages', 'game', 'src', name), 'utf8'),
      ),
    );
  assert.deepEqual(asks, [path.join('people', 'real', 'bytes.ts')]);
  assert.match(readFileSync(path.join(people, 'bytes.ts'), 'utf8'), /import\('\.\/data\.ts'\)/);
});

/**
 * The language's own gates are no longer here, and that is the extraction finishing rather than a
 * guard being dropped.
 *
 * Three tests stood in this place: a ceiling proving `driftscript`'s runtime bundles with no engine
 * present, the same for its compiler entry, and a probe on diagnostic text proving a production
 * bundle never reaches the parser. All three asserted properties of a package this repository
 * vendored, and it is now an installed dependency at a published version.
 *
 * **They moved rather than went.** `driftscript`'s own repository runs all three against its own
 * source, where a change can actually break them, plus a clean-room install this could never have
 * checked. Keeping copies here would assert a dependency's internals from outside, which is the
 * shape of test that passes for years and then fails for a reason nobody in this repository can
 * fix.
 *
 * What this repository still owns about that seam is `scripts/boundaries.test.mjs`, which refuses an
 * engine import from `@driftengine/entities` — the one package that takes `Schema` and `migrate`
 * from the language and must stay ignorant of what a component means.
 */

/**
 * The assertion the whole split is for.
 *
 * If adding a package to an entry point does not grow its bundle, then core is dragging that
 * package in regardless and both numbers are measuring the same thing. The likeliest cause is
 * a re-export left behind in core's barrel.
 *
 * The margin is absolute rather than proportional, and that is a correction rather than a
 * preference: audio is 3,151 lines of source and adds 4.9 KB gzipped, which is 1.3% of a
 * core bundle dominated by shader text that does not minify. A percentage threshold generous
 * enough to pass would have been too loose to catch anything.
 */
const MINIMUM_GROWTH = 1024;

test('importing core alone does not pull in an optional package', () => {
  const core = bundleBytes('core-only');
  for (const [fixture, label] of [
    ['core-and-audio', 'the audio graph'],
    ['core-and-assets', 'the model readers'],
    ['core-audio-spatial', 'the audio graph and the spatial layer'],
    ['core-and-splats', 'the splat readers, sort and pass'],
    ['core-and-animation', 'skeletons, clips and the graphs over them'],
  ]) {
    const withIt = bundleBytes(fixture);
    assert.ok(
      withIt - core >= MINIMUM_GROWTH,
      `core-only is ${core} bytes and ${fixture} is ${withIt}, a difference of ${withIt - core}. ` +
        `If adding ${label} does not grow the bundle, the tree-shaking is not working and both ` +
        'numbers are measuring the same thing.',
    );
  }
});

/*
 * **One reproducible transcendental does not bring the others.** `exact.ts` promises that a bundle
 * calling `exactAcos` carries none of `exp`'s machinery, and 4.14.4 broke that with no gate
 * noticing: two constants initialised by calling `pow2` at module scope are calls a bundler has to
 * keep, so `pow2` and its table rode along in every bundle importing any of the five functions,
 * 183 bytes gzipped on a program calling only `exactAcos`. Through the barrel, as a consumer
 * imports it. `acos`'s own coefficient is the control that the bundle holds what it asked for, and
 * the power table's largest entry, as esbuild minifies it, is the tell.
 */
test('a bundle calling only exactAcos carries none of exp', () => {
  const bundle = execFileSync(
    ESBUILD,
    [
      '--bundle',
      '--minify',
      '--format=esm',
      '--platform=browser',
      '--conditions=drift-source',
      '--loader=ts',
    ],
    {
      cwd: ROOT,
      input: "import { exactAcos } from '@driftengine/physics';\nconsole.log(exactAcos(0.5));\n",
      encoding: 'utf8',
    },
  );
  assert.ok(bundle.includes('3255658186224009'), 'the bundle does not hold acos itself');
  assert.ok(
    !bundle.includes('13407807929942597'),
    "exp's power table is in a bundle that never calls exp: something at module scope in " +
      'exact.ts runs code, and a bundler keeps whatever that code reaches',
  );
});

/*
 * **An entry script that only preloads carries none of the engine.** `preloadBackend` exists for a
 * page whose first script has to stay small: the two halves of the WebGPU backend are fetched by it
 * and are not in it. Bundled with splitting, as a bundler builds a page with dynamic imports, and the
 * entry is what is measured: the backend itself is in the chunks beside it, which is the control.
 */
test('a page that only preloads the backend ships next to nothing first', () => {
  const out = mkdtempSync(path.join(tmpdir(), 'preload-'));
  try {
    execFileSync(
      ESBUILD,
      [
        '--bundle',
        '--minify',
        '--splitting',
        '--format=esm',
        '--platform=browser',
        '--conditions=drift-source',
        '--loader=ts',
        `--outdir=${out}`,
      ],
      {
        cwd: ROOT,
        input: "import { preloadBackend } from '@driftengine/core';\nvoid preloadBackend();\n",
        stdio: ['pipe', 'ignore', 'pipe'],
      },
    );
    const sizes = readdirSync(out).map((file) => [file, statSync(path.join(out, file)).size]);
    const entry = sizes.find(([file]) => file.startsWith('stdin'))?.[1] ?? Infinity;
    const largest = Math.max(...sizes.map(([, size]) => size));
    assert.ok(largest > 500_000, 'the backend is in no chunk, so this measured nothing');
    assert.ok(entry < 2_000, `the entry is ${entry} bytes: something of the engine came with it`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
