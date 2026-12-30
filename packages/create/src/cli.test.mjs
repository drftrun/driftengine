/**
 * `create-driftengine`, run the way `npm create @driftengine` runs it: arguments, files, exit code.
 *
 * `node --test` rather than vitest because half of a command's contract is its exit code, and an
 * agent driving it reads nothing else: a refusal that exits 0 is a project the agent believes it
 * created.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { main, parseArgs } from './cli.ts';
import { manifest, packageName } from './scaffold.ts';

/* What a new project asks for each engine package: that package's own version, as create carries it. */
const VERSIONS = JSON.parse(
  readFileSync(new URL('../templates/versions.json', import.meta.url), 'utf8'),
);

function run(args, cwd) {
  const out = [];
  const err = [];
  const code = main(
    args,
    cwd,
    (line) => out.push(line),
    (line) => err.push(line),
  );
  return { code, out: out.join('\n'), err: err.join('\n') };
}

const scratch = () => mkdtempSync(path.join(tmpdir(), 'create-driftengine-'));

test('A NEW PROJECT IS A RUNNABLE GAME, ITS AGENT INSTRUCTIONS AND THE SKILL IN BOTH PLACES AGENTS LOOK', () => {
  const cwd = scratch();
  const result = run(['space-rocks'], cwd);
  assert.equal(result.code, 0, result.err);
  const dir = path.join(cwd, 'space-rocks');
  for (const file of [
    'package.json',
    'index.html',
    'src/main.ts',
    'src/spin.drs',
    'src/drs.d.ts',
    'vite.config.ts',
    'tsconfig.json',
    '.gitignore',
    'AGENTS.md',
    'README.md',
    'scripts/look.mjs',
    '.mcp.json',
    '.cursor/mcp.json',
    '.codex/config.toml',
    '.agents/skills/driftengine/SKILL.md',
    '.agents/skills/driftengine/references/manual.md',
    '.claude/skills/driftengine/SKILL.md',
    '.agents/skills/make-a-game/SKILL.md',
    '.claude/skills/make-a-game/SKILL.md',
  ]) {
    assert.ok(existsSync(path.join(dir, file)), `${file} is written`);
  }

  const manifest = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'space-rocks');
  assert.equal(manifest.dependencies['@driftengine/core'], VERSIONS['@driftengine/core']);
  assert.equal(manifest.dependencies['@driftengine/script'], VERSIONS['@driftengine/script']);
  /* The language exactly, never a range: two compilers in one tree refuse every script. */
  assert.match(manifest.dependencies.driftscript, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.devDependencies['@driftengine/mcp'], VERSIONS['@driftengine/mcp']);
  /* `npx driftengine` is this package's command, and without it npx asks npm for a package of that name. */
  assert.equal(manifest.devDependencies['@driftengine/cli'], VERSIONS['@driftengine/cli']);
  assert.equal(manifest.scripts.check, 'npm run typecheck && npm test && npm run look');

  /* The placeholder is gone everywhere the name goes. */
  assert.match(readFileSync(path.join(dir, 'index.html'), 'utf8'), /<title>space-rocks<\/title>/);
  assert.match(readFileSync(path.join(dir, 'vite.config.ts'), 'utf8'), /name: 'space-rocks'/);
  assert.match(readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), /^# space-rocks$/m);
  assert.match(result.out, /cd space-rocks/);
});

test('the first-game template brings the audio package its program imports', () => {
  const cwd = scratch();
  assert.equal(run(['game', '--template', 'first-game'], cwd).code, 0);
  const manifest = JSON.parse(readFileSync(path.join(cwd, 'game', 'package.json'), 'utf8'));
  assert.equal(manifest.dependencies['@driftengine/audio'], VERSIONS['@driftengine/audio']);
  assert.ok(existsSync(path.join(cwd, 'game', 'src', 'round.test.ts')));
});

test('a directory with anything in it is refused with exit 1, and nothing is written', () => {
  const cwd = scratch();
  mkdirSync(path.join(cwd, 'taken'));
  writeFileSync(path.join(cwd, 'taken', 'notes.txt'), 'mine');
  const result = run(['taken'], cwd);
  assert.equal(result.code, 1);
  assert.match(result.err, /is not empty/);
  assert.ok(!existsSync(path.join(cwd, 'taken', 'package.json')));
});

test('a directory holding only a repository is somewhere a project may go', () => {
  const cwd = scratch();
  mkdirSync(path.join(cwd, 'fresh', '.git'), { recursive: true });
  assert.equal(run(['fresh'], cwd).code, 0);
});

test('an unknown template is refused with exit 1 and the list of real ones', () => {
  const result = run(['x', '--template', 'nope'], scratch());
  assert.equal(result.code, 1);
  assert.match(result.err, /no template called nope.*starter/s);
});

test('--skill writes only the skills into an existing project, and refreshes an older copy', () => {
  const cwd = scratch();
  writeFileSync(path.join(cwd, 'package.json'), '{"name":"existing"}');
  mkdirSync(path.join(cwd, '.claude', 'skills', 'driftengine'), { recursive: true });
  writeFileSync(path.join(cwd, '.claude', 'skills', 'driftengine', 'SKILL.md'), 'an old copy');

  const result = run(['--skill'], cwd);
  assert.equal(result.code, 0, result.err);
  assert.match(
    readFileSync(path.join(cwd, '.claude/skills/driftengine/SKILL.md'), 'utf8'),
    /^---\nname: driftengine/,
  );
  assert.ok(existsSync(path.join(cwd, '.agents/skills/driftengine/SKILL.md')));
  assert.ok(existsSync(path.join(cwd, '.claude/skills/make-a-game/SKILL.md')));
  assert.equal(readFileSync(path.join(cwd, 'package.json'), 'utf8'), '{"name":"existing"}');
  assert.ok(!existsSync(path.join(cwd, 'AGENTS.md')));
});

test('--mcp ADDS THE SERVER TO WHAT EACH AGENT ALREADY HAS, AND TWICE IS THE SAME AS ONCE', () => {
  const cwd = scratch();
  writeFileSync(path.join(cwd, 'package.json'), '{"name":"existing"}');
  writeFileSync(
    path.join(cwd, '.mcp.json'),
    '{\n\t"mcpServers": {\n\t\t"other": { "command": "other-server" }\n\t},\n\t"kept": 1\n}\n',
  );
  mkdirSync(path.join(cwd, '.codex'));
  writeFileSync(path.join(cwd, '.codex', 'config.toml'), 'model = "x"\n');

  const read = (file) => readFileSync(path.join(cwd, file), 'utf8');
  const result = run(['--mcp'], cwd);
  assert.equal(result.code, 0, result.err);
  const server = {
    command: 'node',
    args: ['node_modules/@driftengine/mcp/bin/driftengine-mcp.mjs'],
  };
  assert.deepEqual(JSON.parse(read('.mcp.json')), {
    mcpServers: { other: { command: 'other-server' }, driftengine: server },
    kept: 1,
  });
  assert.match(read('.mcp.json'), /^\t"mcpServers"/m, 'the indentation it had');
  assert.deepEqual(JSON.parse(read('.cursor/mcp.json')), { mcpServers: { driftengine: server } });
  assert.match(read('.codex/config.toml'), /^model = "x"\n\n\[mcp_servers\.driftengine\]\n/);
  assert.equal(read('package.json'), '{"name":"existing"}');
  assert.ok(!existsSync(path.join(cwd, '.claude')), 'the skill was not asked for');
  assert.ok(
    result.out.includes(`npm install --save-dev @driftengine/mcp@${VERSIONS['@driftengine/mcp']}`),
  );

  const once = ['.mcp.json', '.cursor/mcp.json', '.codex/config.toml'].map(read);
  assert.equal(run(['--mcp', '--skill'], cwd).code, 0);
  assert.deepEqual(['.mcp.json', '.cursor/mcp.json', '.codex/config.toml'].map(read), once);
  assert.ok(existsSync(path.join(cwd, '.claude/skills/driftengine/SKILL.md')));
});

test('--mcp leaves a file it cannot add to as it is, writes nothing, and says what to add', () => {
  const cwd = scratch();
  mkdirSync(path.join(cwd, '.cursor'));
  writeFileSync(path.join(cwd, '.cursor', 'mcp.json'), '{ // mine\n }');
  const result = run(['--skill', '--mcp'], cwd);
  assert.equal(result.code, 1);
  assert.match(result.err, /\.cursor\/mcp\.json is there and is not plain JSON.*mcpServers/s);
  assert.equal(readFileSync(path.join(cwd, '.cursor', 'mcp.json'), 'utf8'), '{ // mine\n }');
  assert.ok(!existsSync(path.join(cwd, '.mcp.json')));
  assert.ok(!existsSync(path.join(cwd, '.claude')));
});

test('it never waits for an answer: no arguments at all is a project called my-game', () => {
  assert.deepEqual(parseArgs([]), {
    directory: 'my-game',
    template: 'starter',
    skill: false,
    mcp: false,
    help: false,
  });
  assert.deepEqual(parseArgs(['--template=first-game', 'a']), {
    directory: 'a',
    template: 'first-game',
    skill: false,
    mcp: false,
    help: false,
  });
  assert.throws(() => parseArgs(['--interactive']), /unknown option --interactive/);
  assert.throws(() => parseArgs(['a', 'b']), /one directory at a time/);
});

test('a directory name becomes a name npm accepts', () => {
  assert.equal(packageName('/tmp/My Great Game!'), 'my-great-game');
  assert.equal(packageName('/tmp/___'), 'my-game');
});

test('--help lists every template and exits 0', () => {
  const result = run(['--help'], scratch());
  assert.equal(result.code, 0);
  assert.match(result.out, /starter\s+A lit cube/);
  assert.match(result.out, /first-game\s+A complete 3D game/);
});

test('A NEW PROJECT ASKS FOR EACH ENGINE PACKAGE AT ITS OWN VERSION, which a release that left it alone did not move', () => {
  /* Create released at 4.21.0 with core left at 4.20.0: asking for core ^4.21.0 would ask the registry for nothing. */
  const versions = {
    driftscript: '1.17.0',
    '@driftengine/core': '^4.20.0',
    '@driftengine/cli': '^4.21.0',
    '@driftengine/mcp': '^4.21.0',
    '@types/node': '^26.2.0',
    typescript: '^7.0.2',
    vite: '^8.3.5',
    vitest: '^5.0.3',
  };
  const made = JSON.parse(
    manifest(
      { name: 'boats', template: 'starter' },
      { name: 'starter', description: '', dependencies: ['@driftengine/core', 'driftscript'] },
      versions,
    ),
  );
  assert.equal(made.dependencies['@driftengine/core'], '^4.20.0');
  assert.equal(made.devDependencies['@driftengine/mcp'], '^4.21.0');
  assert.equal(made.dependencies.driftscript, '1.17.0');
});
