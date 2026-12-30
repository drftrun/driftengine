/**
 * That a stranger can `import` these packages from Node, checked the only way it can be.
 *
 * **This class of defect is invisible from inside the workspace, and that is the whole reason the
 * script exists.** Node refuses to strip types for any file under `node_modules` —
 * `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`, categorical rather than a resolution failure. In a
 * workspace every `@driftengine/*` resolves through a **symlink whose real path has no
 * `node_modules` segment in it**, so the refusal never fires and every local check passes. From a
 * real install it is a real directory under `node_modules`, and it fires on the first import.
 *
 * `driftscript` learned this by publishing: five of seven consumption paths failed while all 892 of
 * its tests passed. This engine reproduced it on 2026-09-04 before writing a line of the build.
 *
 * **The tarballs are extracted rather than installed through npm**, deliberately. `npm install
 * a.tgz b.tgz` resolves each tarball's `@driftengine/*` ranges against the registry, so this would
 * test whatever version is published rather than the tree in front of it — and it cannot run at
 * all before a first publish. Extracting each into
 * `node_modules/@driftengine/<name>` produces exactly the directory layout a consumer's install has
 * — which is the condition being tested, since it is the `node_modules` path that triggers the
 * refusal.
 *
 * **Outside the checkout**, in the system temp directory, so nothing here can resolve back into the
 * repository by accident.
 *
 * **Then a project started by `@driftengine/create`, from the same room**, typechecked, tested and
 * built: `starterRoom.mjs` says why that half also has to be outside the workspace.
 *
 * Usage:
 *   node scripts/cleanroom.mjs           every package, then every starter template
 *   node scripts/cleanroom.mjs --look    and photograph each started project on both backends
 *   node scripts/cleanroom.mjs --keep    leave the room behind for inspection
 */
import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { copiedAsItIs, missingModules } from './emitModules.mjs';
import { checkStarters } from './starterRoom.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEEP = process.argv.includes('--keep');

const manifests = readdirSync(path.join(ROOT, 'packages'))
  .map((dir) => ({ dir, file: path.join(ROOT, 'packages', dir, 'package.json') }))
  .filter((p) => existsSync(p.file))
  .map((p) => ({ ...p, manifest: JSON.parse(readFileSync(p.file, 'utf8')) }));

const missing = manifests.filter((p) => !existsSync(path.join(ROOT, 'packages', p.dir, 'dist')));
if (missing.length > 0) {
  console.error(
    `cleanroom: ${missing.map((p) => p.manifest.name).join(', ')} have no dist — run npm run build`,
  );
  process.exit(1);
}

const room = mkdtempSync(path.join(tmpdir(), 'drift-cleanroom-'));
const modules = path.join(room, 'node_modules', '@driftengine');
mkdirSync(modules, { recursive: true });
writeFileSync(
  path.join(room, 'package.json'),
  `${JSON.stringify({ name: 'cleanroom', private: true, version: '1.0.0', type: 'module' }, null, 2)}\n`,
);

console.log(`clean room: ${room}\n`);

/*
 * Third-party dependencies first, from the registry, because a consumer would have them. Only the
 * non-scoped ones: every `@driftengine/*` range is satisfied by the extraction below.
 *
 * **Before the extraction, not after, and the order is not cosmetic.** `npm install` reconciles
 * `node_modules` against the manifest, and this room's manifest declares nothing — so running it
 * second deletes every package just extracted and the whole run fails with `ERR_MODULE_NOT_FOUND`
 * for all twenty-five entry points.
 */
/*
 * **Optional dependencies too**, because a consumer's `npm install` fetches them unless told not to:
 * the native host's window, device and audio are three, and its barrel loads the window's binding
 * when it is imported.
 */
const external = new Set();
for (const p of manifests) {
  for (const [name, range] of Object.entries({
    ...p.manifest.dependencies,
    ...p.manifest.optionalDependencies,
  })) {
    if (!name.startsWith('@driftengine/')) external.add(`${name}@${range}`);
  }
}
if (external.size > 0) {
  execFileSync('npm', ['install', '--no-save', '--silent', ...external], {
    cwd: room,
    stdio: 'pipe',
  });
}

/* Pack, then extract into the layout an install produces. */
for (const p of manifests) {
  const packed = execFileSync('npm', ['pack', '--pack-destination', room, '--silent'], {
    cwd: path.join(ROOT, 'packages', p.dir),
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .pop();
  const target = path.join(modules, p.manifest.name.split('/')[1]);
  mkdirSync(target, { recursive: true });
  execFileSync('tar', ['-xzf', path.join(room, packed), '-C', target, '--strip-components=1']);
}

/*
 * **Nothing in a tarball that nobody wrote.** Every file must be tracked, or be `dist` output of a
 * source that still exists. 4.2.0 to 4.4.0 published the packager's local Gradle caches and a build
 * report, because `files` names `android` whole and the ignore rules for its output live in the
 * repository's `.gitignore`, which npm does not read for a package; and 4.4.0 published two
 * compiled modules whose sources had been deleted, because the build wrote into `dist` and never
 * emptied it. Both were found by reading a tarball by hand, which is the step this replaces.
 *
 * What it gives up is a package that ships a generated file on purpose; it would have to be tracked
 * or come out of `src`, and naming it here as an exception is the change that would make this wrong.
 *
 * `@driftengine/mcp` carries the manual and the examples, which are tracked where they are written:
 * a page in it is allowed for its original, so one copied from a file nobody committed is still found.
 */
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.mjs', '.js', '.cjs'];
const unexplained = (p) => {
  const tracked = new Set(
    execFileSync('git', ['ls-files', '--', `packages/${p.dir}`], { cwd: ROOT, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map((file) => file.slice(`packages/${p.dir}/`.length)),
  );
  const out = [];
  const walk = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const at = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), at);
      else if (!tracked.has(at) && !builtFromSource(p.dir, at)) out.push(at);
    }
  };
  walk(path.join(modules, p.manifest.name.split('/')[1]), '');
  return out;
};
const PAGES = new Set(
  execFileSync('git', ['ls-files', '--', 'docs/manual', 'examples'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split('\n')
    .map((file) => file.replace(/^docs\//, '')),
);
/*
 * `@driftengine/editor` carries the editor's pages, which `editor/scripts/app.mjs` builds into `app/` at every pack: a
 * page bundle, the player and the code editor's declarations, made from tracked source and emptied each time, and the
 * starters' pictures, the fonts and the mark, copied from tracked files, each of which must still be there.
 */
const APP_BUILT = /^app\/(?:(?:assets|player|player-code|code)\/.+|studio\.html|LICENSES\.txt)$/;
const APP_COPIED = /^app\/((?:templates|fonts)\/.+|mark\.svg)$/;
const PUBLIC = new Set(
  execFileSync('git', ['ls-files', '--', 'editor/public'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .map((file) => file.replace(/^editor\/public\//, '')),
);
const builtFromSource = (dir, file) => {
  if (dir === 'mcp' && file.startsWith('content/')) return PAGES.has(file.slice('content/'.length));
  if (dir === 'editor' && file.startsWith('app/'))
    return APP_BUILT.test(file) || PUBLIC.has(APP_COPIED.exec(file)?.[1] ?? '');
  if (!file.startsWith('dist/')) return false;
  const copied = path.join(ROOT, 'packages', dir, 'src', file.slice('dist/'.length));
  if (copiedAsItIs(copied) && existsSync(copied)) return true;
  const stem = file.slice('dist/'.length).replace(/(\.d)?\.(m?js|m?ts)$/, '');
  return SOURCE_EXTENSIONS.some((ext) =>
    existsSync(path.join(ROOT, 'packages', dir, 'src', stem + ext)),
  );
};
let failed = 0;
for (const p of manifests) {
  for (const file of unexplained(p)) {
    console.log(`  ${p.manifest.name}: ${file} is in the tarball and is neither tracked nor built`);
    failed++;
  }
}

/*
 * **Every module a package starts by URL, in the tarball.** A worker is not an import, so importing
 * each entry point below never reaches one, and a `dist` naming a worker it does not hold imports
 * cleanly. `emitModules.mjs` has the history.
 */
for (const p of manifests) {
  const missing = missingModules(path.join(modules, p.manifest.name.split('/')[1], 'dist'));
  for (const line of missing) console.log(`  ${p.manifest.name}: ${line}`);
  failed += missing.length;
}

/* And every page is there: a server with no manual answers every question with nothing. */
const pages = [...PAGES].filter((file) =>
  /^manual\/.*\.md$|^examples\/.*\.(?:ts|drs|html)$/.test(file),
);
for (const page of pages) {
  if (existsSync(path.join(modules, 'mcp', 'content', page))) continue;
  console.log(`  @driftengine/mcp: ${page} is not in the tarball`);
  failed++;
}

/* Every entry point every package declares, imported under plain node, one process each. */
let checked = 0;
for (const p of manifests) {
  const entries = Object.keys(p.manifest.exports ?? { '.': true });
  for (const entry of entries) {
    /*
     * Patterns are not specifiers. `"./*": "./*"` keeps a package open the way it was before it
     * declared `exports` at all — importing `@driftengine/core/*` is meaningless, and checking it
     * failed fifteen entry points that were never entry points.
     */
    if (entry.includes('*')) continue;
    const specifier =
      entry === '.' ? p.manifest.name : `${p.manifest.name}/${entry.replace(/^\.\//, '')}`;
    if (specifier.endsWith('.json')) continue;
    checked++;
    process.stdout.write(`  ${specifier.padEnd(34)}`);
    try {
      execFileSync(
        process.execPath,
        ['--input-type=module', '-e', `await import(${JSON.stringify(specifier)});`],
        {
          cwd: room,
          stdio: 'pipe',
        },
      );
      console.log('ok');
    } catch (error) {
      failed++;
      console.log('FAILED');
      const text = String(error.stderr ?? '');
      const line = text.split('\n').find((l) => /Error|error/.test(l)) ?? text.split('\n')[0];
      console.log(`      ${line.trim()}`);
    }
  }
}

/* The editor's command, from its tarball: it serves its page and the folder it was started on. */
failed += await checkEditorCommand(path.join(modules, 'editor'), room);
/* And the one that makes a model file small, which nothing imports, over a model of this repository's. */
failed += checkPackCommand(path.join(modules, 'assets'), room);
/* And the one for all the work round a game's code: its list, a model read by every reader it has, one made by steps, and light traced on threads of its own. */
failed += checkEngineCommand(path.join(modules, 'cli'), room);

const importFailures = failed;
if (importFailures === 0) {
  failed += await checkStarters({ room, modules, look: process.argv.includes('--look') });
}

if (!KEEP) rmSync(room, { recursive: true, force: true });

function checkEngineCommand(dir, at) {
  process.stdout.write(`  ${'driftengine'.padEnd(34)}`);
  const run = (...words) =>
    execFileSync(process.execPath, [path.join(dir, 'bin', 'driftengine.mjs'), ...words], {
      cwd: at,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  const asked = (...words) => {
    const answer = JSON.parse(run(...words, '--json'));
    if (answer.ok !== true)
      throw new Error(`${words[0]}: ${JSON.stringify(answer.error ?? answer)}`);
    return answer;
  };
  try {
    if (!run('--help').includes('A running game')) throw new Error('it did not list its tasks');
    asked(
      'bake',
      path.join(ROOT, 'scripts', 'fixtures', 'blend', 'rig.glb'),
      '-o',
      'rig.drft',
      '--pack',
    );
    const steps = [
      { do: 'rooms', rooms: [0, 0, 0, 3, 2.5, 3], outside: 'none' },
      { do: 'lamp', name: 'lamp', at: [1.5, 2.2, 1.5] },
      { do: 'solids' },
    ];
    writeFileSync(path.join(at, 'room.json'), JSON.stringify({ steps }));
    asked('model', 'room.json', '-o', 'room.drft');
    asked('light', 'room.drft', '--rays', '8', '--density', '2', '-o', 'lit.drft');
    const { wrong } = asked('check-level', 'lit.drft');
    if (wrong !== 0) throw new Error(`check-level found ${wrong} in a room that is whole`);
    console.log('ok');
    return 0;
  } catch (error) {
    console.log('FAILED');
    console.log(
      `      ${String(error.stderr || error.message)
        .trim()
        .split('\n')
        .slice(0, 6)
        .join('\n      ')}`,
    );
    return 1;
  }
}

function checkPackCommand(dir, at) {
  process.stdout.write(`  ${'driftengine-pack'.padEnd(34)}`);
  const model = path.join(ROOT, 'scripts', 'fixtures', 'blend', 'rig.glb');
  const out = path.join(at, 'rig.glb');
  try {
    const said = execFileSync(
      process.execPath,
      [path.join(dir, 'bin', 'driftengine-pack.mjs'), model, '-o', out],
      { cwd: at, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    if (!said.includes('1 mesh, 48 triangles') || readFileSync(out).length === 0)
      throw new Error(`it said: ${said}`);
    console.log('ok');
    return 0;
  } catch (error) {
    console.log('FAILED');
    console.log(
      `      ${String(error.stderr ?? error.message)
        .trim()
        .split('\n')
        .at(-1)}`,
    );
    return 1;
  }
}

async function checkEditorCommand(dir, at) {
  process.stdout.write(`  ${'driftengine-editor'.padEnd(34)}`);
  const child = spawn(
    process.execPath,
    [path.join(dir, 'bin', 'driftengine-editor.mjs'), path.join(at, 'a-game'), '--port', '0'],
    { cwd: at },
  );
  try {
    const url = await new Promise((resolve, reject) => {
      let said = '';
      const timer = setTimeout(
        () => reject(new Error(`no address in ten seconds: ${said}`)),
        10_000,
      );
      child.stdout.on('data', (part) => {
        said += part;
        const found = /http:\/\/localhost:\d+\//.exec(said);
        if (found !== null) {
          clearTimeout(timer);
          resolve(found[0]);
        }
      });
      child.on('exit', (code) => reject(new Error(`it ended with ${code}: ${said}`)));
    });
    const page = await fetch(url);
    const hello = await (await fetch(`${url}local/hello`)).json();
    if (!page.ok || !(page.headers.get('content-type') ?? '').includes('text/html'))
      throw new Error(`its page answered ${page.status}`);
    if (hello.name !== 'a-game')
      throw new Error(`it did not say its folder: ${JSON.stringify(hello)}`);
    console.log('ok');
    return 0;
  } catch (error) {
    console.log('FAILED');
    console.log(`      ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  } finally {
    child.kill();
  }
}
console.log(
  importFailures === 0
    ? `\n${checked} entry points import under plain node`
    : `\n${importFailures} of ${checked} entry points failed`,
);
if (failed > importFailures) console.log(`${failed - importFailures} started-project steps failed`);
process.exit(failed === 0 ? 0 : 1);
