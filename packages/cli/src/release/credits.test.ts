import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { writeDrft } from '@driftengine/drft';
import { creditsOf, creditsText } from './credits.ts';

it('WHO MADE WHAT IS READ OUT OF THE PROJECT, each once, with the packages of packages and the words a file carries', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'credits-'));
  const put = (name: string, what: string | Uint8Array): void => {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), what);
  };
  const oak = {
    what: 'Oak',
    files: ['oak.png'],
    from: 'A site',
    by: 'Ann',
    licence: 'CC0 1.0',
    address: 'https://example.invalid/oak',
  };
  put('public/a/sources.json', JSON.stringify([oak]));
  put(
    'public/b/sources.json',
    JSON.stringify([
      oak,
      { ...oak, what: 'Bell', by: '', address: 'https://example.invalid/bell' },
    ]),
  );
  put(
    'public/head.drft',
    new Uint8Array(
      writeDrft({
        meshes: [],
        data: [{ name: 'notice', values: 'A head by a school.\nAll of these words.' }],
      }),
    ),
  );
  put(
    'public/crate.drft',
    new Uint8Array(writeDrft({ meshes: [], data: [{ name: 'price', values: '3' }] })),
  );
  put(
    'package.json',
    JSON.stringify({ name: 'game', dependencies: { one: '1' }, devDependencies: { tool: '1' } }),
  );
  put(
    'node_modules/one/package.json',
    JSON.stringify({ name: 'one', version: '1.2.0', license: 'MIT', dependencies: { two: '2' } }),
  );
  put(
    'node_modules/two/package.json',
    JSON.stringify({ name: 'two', version: '2.0.0', license: 'LGPL-3.0-or-later' }),
  );
  put(
    'node_modules/tool/package.json',
    JSON.stringify({ name: 'tool', version: '1.0.0', license: 'GPL-3.0' }),
  );
  const found = creditsOf(root);
  expect(found.files.map(({ what }) => what)).toEqual(['Bell', 'Oak']);
  expect(found.packages.map(({ name }) => name)).toEqual(['one', 'two']);
  expect(found.strict).toEqual(['two (LGPL-3.0-or-later)']);
  const text = creditsText(found);
  expect(text).toMatch(/- Oak, by Ann\. CC0 1\.0\. https:\/\/example\.invalid\/oak\n/);
  expect(text).toMatch(/- Bell, by somebody who is not named\./);
  expect(text).toMatch(/## public\/head\.drft\n\nA head by a school\.\nAll of these words\.\n$/);
});
