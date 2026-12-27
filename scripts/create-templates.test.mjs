/**
 * The skill and the starter templates: current, valid, and claiming nothing the engine does not have.
 *
 * A skill is read by an agent that cannot tell a stale sentence from a true one and will build on
 * either, so every checkable claim in it is checked here: that its code is the examples' code,
 * that every name it gives an agent is a name the engine exports or declares, and that its
 * frontmatter is what the Agent Skills format requires, since a skill an agent's loader refuses is
 * a skill that silently is not there.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { SKILLS, importedPackages, projectPage, stale } from './create-templates.mjs';
import { barrelNames, proseOf, symbolMentions } from './manual.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const textOf = (skill) => readFileSync(path.join(ROOT, skill, 'SKILL.md'), 'utf8');

test('THE SKILL AND THE TEMPLATES ARE WHAT THE GENERATOR WOULD WRITE TODAY', () => {
  const problems = stale(ROOT);
  assert.deepEqual(problems, [], `run \`npm run create:templates\`:\n  ${problems.join('\n  ')}`);
});

for (const skill of SKILLS)
  test(`the frontmatter of ${skill} is what the Agent Skills format requires`, () => {
    const skillText = textOf(skill);
    const match = /^---\n([\s\S]*?)\n---\n/.exec(skillText);
    assert.ok(match !== null, 'SKILL.md opens with frontmatter');
    const fields = Object.fromEntries(
      match[1].split('\n').map((line) => {
        const at = line.indexOf(':');
        return [line.slice(0, at), line.slice(at + 1).trim()];
      }),
    );
    /* 1-64 lower-case letters, digits and single hyphens, equal to the folder's name. */
    assert.match(fields.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(fields.name.length <= 64);
    assert.equal(fields.name, path.basename(skill));
    /* A name with either in it is refused where a skill is uploaded to Claude, as is an angle bracket. */
    assert.doesNotMatch(fields.name, /claude|anthropic/);
    assert.doesNotMatch(fields.description, /[<>]/);
    assert.deepEqual(
      Object.keys(fields),
      ['name', 'description', 'license'],
      'and no field another host refuses',
    );
    assert.ok(fields.description.length > 0 && fields.description.length <= 1024);
    assert.equal(fields.license, 'Apache-2.0');
    /* The format asks for under 500 lines, and the body is loaded whole when the skill is used. */
    assert.ok(skillText.split('\n').length < 500, 'SKILL.md is under 500 lines');
  });

/**
 * Names the skill gives that belong to the platform, not the engine: the variable `look` reads for
 * a browser, and the two globals a game must not take randomness and time from. The manual's own
 * pages declare theirs the same way, in a `plain` list.
 */
const PLAIN = new Set(['CHROME_PATH', 'Math', 'Date']);

test('every type and constant the skill names is exported by a package', () => {
  const names = barrelNames(ROOT);
  const missing = SKILLS.flatMap((skill) => {
    const text = textOf(skill);
    return symbolMentions(text.slice(text.indexOf('\n---\n') + 5))
      .filter((mention) => !names.has(mention.name) && !PLAIN.has(mention.name))
      .map((mention) => `${mention.name} (${skill}, line ${mention.line})`);
  });
  assert.deepEqual(missing, [], `the skill names what nothing exports:\n  ${missing.join('\n  ')}`);
});

/** Every `.ts` file under the engine packages' `src/`, read once. */
function engineSource() {
  const texts = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts'))
        texts.push(readFileSync(full, 'utf8'));
    }
  };
  for (const pkg of readdirSync(path.join(ROOT, 'packages'))) {
    const src = path.join(ROOT, 'packages', pkg, 'src');
    if (existsSync(src)) walk(src);
  }
  /* The instruments a project imports as `@driftengine/core/scripts/*.mjs`, which the skill names. */
  const instruments = path.join(ROOT, 'packages', 'core', 'scripts');
  for (const entry of readdirSync(instruments)) {
    if (entry.endsWith('.mjs')) texts.push(readFileSync(path.join(instruments, entry), 'utf8'));
  }
  texts.push(
    readFileSync(path.join(ROOT, 'node_modules', 'driftscript', 'dist', 'index.d.ts'), 'utf8'),
  );
  return texts.join('\n');
}

/**
 * Every function, method and option the skill names in its prose is declared somewhere.
 *
 * Looser than the check above, deliberately: an option field or a method has no export to look up,
 * so this asks only that the engine's source or the language's declarations contain the name as a
 * word. That is enough to catch the failure that matters, a name invented for the skill.
 */
test('every function and option the skill names occurs in the engine or the language', () => {
  const source = engineSource();
  const words = new Set();
  for (const match of SKILLS.map((skill) => proseOf(textOf(skill)))
    .join('\n')
    .matchAll(/`([a-z][A-Za-z0-9]*)(?:\([^`]*\))?`/g)) {
    if (/[A-Z]/.test(match[1]) || match[0].includes('(')) words.add(match[1]);
  }
  const missing = [...words].filter((word) => !new RegExp(`\\b${word}\\b`).test(source));
  assert.deepEqual(
    missing,
    [],
    `the skill names what the source never mentions:\n  ${missing.join('\n  ')}`,
  );
});

test('EVERY PAGE, EXAMPLE, TOOL AND FILE THE SKILLS SEND AN AGENT TO IS THERE', () => {
  const missing = [];
  const examples = new Set(readdirSync(path.join(ROOT, 'examples')));
  const tools = readFileSync(path.join(ROOT, 'packages/mcp/src/tools.ts'), 'utf8');
  for (const skill of SKILLS) {
    const text = textOf(skill);
    for (const [, page] of text.matchAll(/`([a-z0-9-]+\/[a-z0-9-]+\.md)`/g))
      if (!page.startsWith('references/') && !existsSync(path.join(ROOT, 'docs/manual', page)))
        missing.push(`${skill}: no page ${page}`);
    for (const [, tool] of text.matchAll(/`([a-z]+_[a-z]+|look|play|measure)` tool/g))
      if (!tools.includes(`name: '${tool}'`)) missing.push(`${skill}: no tool ${tool}`);
    /* The table of what to read for which game: its second column is examples and nothing else. */
    for (const row of text.matchAll(/^\| (?!The game)[^|`]+\| ([^|]+) \|[^|]+\|$/gm))
      for (const [, name] of row[1].matchAll(/`([^`]+)`/g))
        if (!examples.has(name)) missing.push(`${skill}: no example ${name}`);
    for (const [, link] of text.matchAll(/\]\((?!https:)([^)#]+)\)/g))
      if (!existsSync(path.join(ROOT, skill, link))) missing.push(`${skill}: no file ${link}`);
  }
  assert.deepEqual(missing, []);
  assert.match(
    textOf('skills/make-a-game'),
    /^\| Racing.*`vehicle`/m,
    'the table is what was read',
  );
});

/**
 * The plugin for Claude, twice, since Anthropic's directory takes hardly a word about how something is run from who is not verified
 * there.
 *
 * Ours is `.claude-plugin/marketplace.json`: the skills as `create` carries them, a folder with no manifest, so that the entry is
 * the manifest and may name the server. The directory's is `claude-plugin/`: one short skill of its own, which has the project started
 * by the user and then goes by the skills that project brings, and those are ours.
 * `claude plugin validate . --strict` says the same of the files' shape, on a machine that has it.
 */
const PLUGIN = 'claude-plugin';
const manifest = (file) => JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));

/*
 * A release publishes only what changed, so the newest number is not every package's: an agent told to ask for each with
 * it was answered 404 by the registry for `audio`, which had not been released for four of them.
 */
test('THE SKILLS ASK FOR NO PACKAGE AT A NUMBER: a release does not publish them all', () => {
  const asked = [];
  for (const file of [
    'driftengine/SKILL.md',
    'driftengine/references/packages.md',
    'make-a-game/SKILL.md',
  ])
    for (const [found] of readFileSync(path.join(ROOT, 'skills', file), 'utf8').matchAll(
      /@?[\w/-]*[\^@]\d+\.\d+\.\d+/g,
    ))
      asked.push(`${file}: ${found}`);
  assert.deepEqual(asked, []);
});

test('OUR OWN MARKETPLACE HAS EVERY SKILL AND THE TOOLS, at the versions of this release', () => {
  const [entry] = manifest('.claude-plugin/marketplace.json').plugins;
  assert.equal(entry.version, manifest('package.json').version, 'scripts/release.mjs writes it');
  assert.ok(
    !existsSync(path.join(ROOT, entry.source, '.claude-plugin/plugin.json')),
    'a manifest there would have the server of this entry left out',
  );
  assert.deepEqual(
    readdirSync(path.join(ROOT, entry.source, 'skills')).sort(),
    SKILLS.map((skill) => path.basename(skill)),
  );
  /* Exact, and the version the tools have here, which is the one on npm. */
  const tools = manifest('packages/mcp/package.json').version;
  assert.deepEqual(entry.mcpServers, {
    driftengine: { command: 'npx', args: ['-y', `@driftengine/mcp@${tools}`, '--follow'] },
  });
  assert.match(readFileSync(path.join(ROOT, 'packages/mcp/src/cli.ts'), 'utf8'), /'--follow'/);
});

/** What is written in the plugin, by file: its page, its manifest and its skill. */
const pluginText = () =>
  new Map(
    readdirSync(path.join(ROOT, PLUGIN), { recursive: true })
      .filter((file) => /\.(md|json)$/.test(file))
      .map((file) => [file, readFileSync(path.join(ROOT, PLUGIN, file), 'utf8')]),
  );

test("THE DIRECTORY'S PLUGIN IS ONE SKILL, A PAGE AND AN ICON, and starts nothing", () => {
  const plugin = manifest(`${PLUGIN}/.claude-plugin/plugin.json`);
  assert.equal(plugin.name, 'driftengine');
  /* A number of its own: a new one is a new version to be scanned, so it moves when the text does and not with every release. */
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(plugin.skills, ['./make-a-game']);
  for (const starts of ['mcpServers', 'lspServers', 'hooks', 'network'])
    assert.ok(!(starts in plugin), `the directory refuses ${starts}`);
  assert.deepEqual(
    readdirSync(path.join(ROOT, PLUGIN), { recursive: true })
      .filter((file) => /\.\w+$/.test(path.basename(file)) && file !== '.claude-plugin')
      .sort(),
    ['.claude-plugin/icon.png', '.claude-plugin/plugin.json', 'README.md', 'make-a-game/SKILL.md'],
  );
  assert.ok(!existsSync(path.join(ROOT, 'skills/.claude-plugin')), 'one plugin, in one place');
});

/**
 * **The directory's check matches words**, and says itself that it flags harmless text: it refused three versions of ours on 2026-12-26, for an
 * install step, for a server, for an image's file name, and for the names of a package manager and of files that set an agent up.
 * What is not here is what those refusals named, and what is like it. A word of these that is needed one day is an appeal, one for each version,
 * so it is cheaper to say it otherwise. What looks like an address goes only where a link is.
 */
test("THE DIRECTORY'S PLUGIN IS WRITTEN IN PLAIN WORDS: no command, no set-up file, no address outside a link", () => {
  const words =
    /\b(npm|npx|pnpm|yarn|bun|deno|pip|brew|curl|wget|git|node|bash|sudo|docker|install(s|ed|ing)?|download(s|ed|ing)?|agents?|hooks?|settings?|credentials?|tokens?|secrets?|permissions?|mcp|servers?|config\w*|environment|env|png|jpe?g|webp|svg|ttf|woff2?)\b|\$|&#|(^|\s)--?[a-z]/i;
  /** A name may stand as code. A line of it, a path or a file may not. */
  const code = (line) => [...line.matchAll(/`([^`]+)`/g)].some(([, one]) => /[^\w-]/.test(one));
  const found = [];
  for (const [file, text] of pluginText()) {
    /* A manifest's links and its icon are fields the directory reads, and its keys are not ours to choose. */
    const said = file.endsWith('.json')
      ? [JSON.parse(text)].flatMap(({ description, displayName, keywords }) => [
          description,
          displayName,
          ...keywords,
        ])
      : text
          .replace(/^---\n|\n---\n/g, '\n')
          .split('\n')
          .map((line) => line.replace(/\]\([^)]*\)/g, ']'));
    said.forEach((line, at) => {
      if (words.test(line) || code(line) || /[A-Za-z_]\w*\.[A-Za-z]/.test(line))
        found.push(`${file}:${at + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(found, []);
  /* And no trip-word inside an address either. */
  const addresses = [...pluginText().values()].flatMap((text) =>
    [...text.matchAll(/https:\/\/[^\s)"]+/g)].map(([one]) => one),
  );
  assert.deepEqual(
    addresses.filter((one) => /agent|npm|mcp|install-/.test(one)),
    [],
  );
});

test('THE SKILL IN THE DIRECTORY LEADS TO WHAT THERE IS: the page that starts a project, and the skills a project brings', () => {
  const skill = pluginText().get('make-a-game/SKILL.md');
  assert.match(skill, /\(https:\/\/driftengine\.dev\/docs\/start\/installation\)/);
  const page = readFileSync(path.join(ROOT, 'docs/manual/start/installation.md'), 'utf8');
  const part = page.slice(page.indexOf('## A new project'), page.indexOf('## TypeScript'));
  assert.match(skill, /"A new project"/);
  assert.match(part, /npm create @driftengine@latest my-game\n/);
  assert.match(part, /npm create @driftengine@latest my-game -- --template first-game\n/);
  for (const one of SKILLS)
    assert.ok(skill.includes(`\`${path.basename(one)}\``), `it does not name ${one}`);
  const listed = pluginText().get('README.md');
  assert.ok(
    listed.includes('(make-a-game/SKILL.md)') &&
      listed.includes('(https://driftengine.dev/privacy)'),
  );
});

test("a project's page loses the index's link, gains an icon, and finds its program in src", () => {
  const page = projectPage(`<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width" />
    <title>An example · DriftEngine example</title>
    <style>
      #home {
        position: fixed;
      }
    </style>
  </head>
  <body>
    <!-- Only for the served index; delete this line when copying the folder into a project. -->
    <a id="home" href="../">all examples</a>
    <script type="module" src="./main.ts"></script>
  </body>
</html>`);
  assert.ok(!page.includes('id="home"') && !page.includes('#home') && !page.includes('Only for'));
  assert.ok(page.includes('<link rel="icon" href="data:," />'));
  assert.ok(page.includes('<title>my-game</title>'));
  assert.ok(page.includes('src="./src/main.ts"'));
});

test('an example page that has changed shape is refused by name, not copied half-rewritten', () => {
  assert.throws(
    () => projectPage('<html><title>t</title><script src="./main.ts"></script></html>', 'x.html'),
    /x\.html no longer has/,
  );
});

test('a template depends on exactly the engine packages and language its program imports', () => {
  assert.deepEqual(
    importedPackages([
      "import { a } from '@driftengine/core';",
      "import type { b } from '@driftengine/audio';",
      "import { c } from 'driftscript';\nimport { d } from 'driftscript/vite';",
      "import { e } from 'vitest';",
    ]),
    ['@driftengine/audio', '@driftengine/core', 'driftscript'],
  );
});
