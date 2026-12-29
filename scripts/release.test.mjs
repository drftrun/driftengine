/*
 * What a release moves, decided from what changed: only the packages whose files changed since they were last released,
 * the ones that have to go with them, and the private workspaces, which always carry the release's number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  worthReleasing,
  builtFrom,
  onlyRangesMoved,
  planRelease,
  pluginReleased,
  readWorkspaces,
} from './release.mjs';

/** A small engine: core, game on core, the packager and its host, create, and the private workspaces. */
const engine = () => [
  {
    path: 'package.json',
    manifest: {
      name: '@driftengine/workspace',
      private: true,
      version: '4.20.0',
      devDependencies: { '@driftengine/core': '^4.20.0' },
    },
  },
  {
    path: 'editor/package.json',
    manifest: {
      name: '@driftengine/editor-app',
      private: true,
      version: '4.20.0',
      dependencies: { '@driftengine/game': '^4.20.0' },
    },
  },
  {
    path: 'packages/core/package.json',
    manifest: { name: '@driftengine/core', version: '4.20.0' },
  },
  {
    path: 'packages/game/package.json',
    manifest: {
      name: '@driftengine/game',
      version: '4.20.0',
      peerDependencies: { '@driftengine/core': '^4.18.0' },
    },
  },
  {
    path: 'packages/package/package.json',
    manifest: { name: '@driftengine/package', version: '4.20.0' },
  },
  {
    path: 'packages/native-host/package.json',
    manifest: {
      name: '@driftengine/native-host',
      version: '4.20.0',
      peerDependencies: { '@driftengine/core': '^4.20.0' },
    },
  },
  {
    path: 'packages/create/package.json',
    manifest: { name: '@driftengine/create', version: '4.20.0' },
  },
];
const at = (plan, name) => [...plan.manifests.values()].find((one) => one.name === name);

test('RELEASES ONLY WHAT CHANGED, and leaves every other package at the version it was released at', () => {
  const plan = planRelease({
    workspaces: engine(),
    changed: new Set(['@driftengine/game']),
    version: '4.20.1',
  });
  /* The game, and create, which carries every package's version to the projects it starts. */
  assert.deepEqual(plan.released, ['@driftengine/create', '@driftengine/game']);
  assert.equal(at(plan, '@driftengine/game').version, '4.20.1');
  assert.equal(at(plan, '@driftengine/core').version, '4.20.0');
  assert.equal(at(plan, '@driftengine/native-host').version, '4.20.0');
  /* The private workspaces are this repository at the release: they carry its number whatever moved. */
  assert.equal(at(plan, '@driftengine/workspace').version, '4.20.1');
  assert.equal(at(plan, '@driftengine/editor-app').version, '4.20.1');
});

test("RAISES A RELEASED PACKAGE'S RANGES TO WHAT IT WAS BUILT AGAINST, and leaves an unreleased one's alone", () => {
  const plan = planRelease({
    workspaces: engine(),
    changed: new Set(['@driftengine/game', '@driftengine/core']),
    version: '4.21.0',
  });
  /* Built and tested against core 4.21.0, so it asks for that much: an older core may lack what it now uses. */
  assert.equal(at(plan, '@driftengine/game').peerDependencies['@driftengine/core'], '^4.21.0');
  /* Not released, so its manifest is the one already on the registry, and its range still holds core 4.21.0. */
  assert.equal(at(plan, '@driftengine/native-host').version, '4.20.0');
  assert.equal(
    at(plan, '@driftengine/native-host').peerDependencies['@driftengine/core'],
    '^4.20.0',
  );
  assert.equal(at(plan, '@driftengine/editor-app').dependencies['@driftengine/game'], '^4.21.0');
});

test('RELEASES THE PACKAGER AND ITS NATIVE HOST TOGETHER, as the packager refuses a host of another version', () => {
  const plan = planRelease({
    workspaces: engine(),
    changed: new Set(['@driftengine/native-host']),
    version: '4.20.1',
  });
  assert.deepEqual(plan.released, [
    '@driftengine/create',
    '@driftengine/native-host',
    '@driftengine/package',
  ]);
  assert.equal(at(plan, '@driftengine/package').version, '4.20.1');
});

test('RELEASES NO PACKAGE WHEN ONLY THE PRIVATE WORKSPACES CHANGED, though the release still has its number', () => {
  const plan = planRelease({
    workspaces: engine(),
    changed: new Set(['@driftengine/editor-app']),
    version: '4.20.1',
  });
  assert.deepEqual(plan.released, []);
  assert.equal(at(plan, '@driftengine/create').version, '4.20.0');
  assert.equal(at(plan, '@driftengine/editor-app').version, '4.20.1');
});

test('REFUSES A NUMBER NOT PAST THE LAST RELEASE, or one in another major, which moves every range by hand', () => {
  assert.throws(
    () =>
      planRelease({
        workspaces: engine(),
        changed: new Set(['@driftengine/game']),
        version: '4.20.0',
      }),
    /past 4\.20\.0/,
  );
  assert.throws(
    () =>
      planRelease({
        workspaces: engine(),
        changed: new Set(['@driftengine/game']),
        version: '5.0.0',
      }),
    /major/,
  );
});

test("RELEASES WHAT IT WOULD OTHERWISE BREAK: a package left alone whose published ranges refuse a neighbour's new version", () => {
  /* As the registry has them: native-host pinned core exactly, as every package did until 4.20.1. */
  const published = new Map([
    ['@driftengine/native-host', { peerDependencies: { '@driftengine/core': '4.20.0' } }],
    ['@driftengine/game', { peerDependencies: { '@driftengine/core': '^4.18.0' } }],
  ]);
  const plan = planRelease({
    workspaces: engine(),
    changed: new Set(['@driftengine/core']),
    version: '4.21.0',
    published,
  });
  /* The host refuses core 4.21.0, so it goes, and the packager with it; the game's caret takes 4.21.0, so it stays. */
  assert.deepEqual(plan.released, [
    '@driftengine/core',
    '@driftengine/create',
    '@driftengine/native-host',
    '@driftengine/package',
  ]);
  /* What a package uses only to build and test is not what a consumer installs. */
  const dev = new Map([
    ['@driftengine/game', { devDependencies: { '@driftengine/core': '4.20.0' } }],
  ]);
  assert.ok(
    !planRelease({
      workspaces: engine(),
      changed: new Set(['@driftengine/core']),
      version: '4.21.0',
      published: dev,
    }).released.includes('@driftengine/game'),
  );
});

test('A README BY ITSELF RELEASES NOTHING: it quotes what a package weighs, which moves with every release of core', () => {
  assert.deepEqual(worthReleasing(['packages/audio/README.md']), []);
  assert.deepEqual(worthReleasing(['packages/audio/src/mix.test.ts']), []);
  assert.deepEqual(worthReleasing(['packages/audio/README.md', 'packages/audio/src/mix.ts']), [
    'packages/audio/README.md',
    'packages/audio/src/mix.ts',
  ]);
});

test('A MANIFEST WHOSE ENGINE RANGES OR VERSION ALONE MOVED IS NOT A CHANGE TO RELEASE', () => {
  const before = {
    name: 'x',
    version: '4.20.0',
    main: 'dist/index.js',
    peerDependencies: { '@driftengine/core': '4.20.0', three: '1.0.0' },
  };
  assert.ok(
    onlyRangesMoved(before, {
      ...before,
      version: '4.20.1',
      peerDependencies: { '@driftengine/core': '^4.20.0', three: '1.0.0' },
    }),
  );
  assert.ok(
    !onlyRangesMoved(before, {
      ...before,
      peerDependencies: { '@driftengine/core': '4.20.0', three: '2.0.0' },
    }),
  );
  assert.ok(!onlyRangesMoved(before, { ...before, main: 'dist/other.js' }));
});

test('KNOWS WHAT A PACKAGE CARRIES FROM ELSEWHERE: the engine in the editor, and the manual in the server agents ask', () => {
  const workspaces = readWorkspaces();
  const editor = builtFrom('@driftengine/editor', workspaces);
  for (const one of [
    'editor/src',
    'packages/game/src',
    'packages/network/src',
    'packages/core/src',
  ])
    assert.ok(editor.includes(one), `${one} is in the editor`);
  assert.ok(!editor.includes('packages/editor/src'), 'its own folder is asked anyway');
  assert.deepEqual(builtFrom('@driftengine/mcp', workspaces), ['docs/manual', 'examples']);
  assert.deepEqual(builtFrom('@driftengine/core', workspaces), []);
});

test('THE PLUGIN FOR CLAUDE TAKES THE NUMBER OF THE RELEASE, and starts the tools at the version they have on npm', () => {
  const plugin = `{
  "name": "driftengine",
  "version": "4.29.0",
  "author": { "name": "Somebody" },
  "mcpServers": { "driftengine": { "args": ["-y", "@driftengine/mcp@4.29.0", "--follow"] } }
}
`;
  assert.equal(
    pluginReleased(plugin, { version: '4.31.0', tools: '4.30.0' }),
    plugin
      .replace('"version": "4.29.0"', '"version": "4.31.0"')
      .replace('mcp@4.29.0', 'mcp@4.30.0'),
  );
  assert.equal(
    pluginReleased('{ "version": "4.29.0" }', { version: '4.31.0', tools: '4.30.0' }),
    '{ "version": "4.31.0" }',
  );
});
