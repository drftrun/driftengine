import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { tablesOnce } from './wgsl/compile.mjs';

const PACKAGES = path.resolve(import.meta.dirname, '../packages');

/*
 * A table that is a variable of the function is filled whole each time one number of it is read. On a phone that is memory, and a scene of lamps cost it a
 * fifth more a frame for it (Galaxy S23 Ultra, 20.4 against 16.0 million cycles). Nothing but the text shows it: the picture is the same.
 */
test('NO TABLE OF NUMBERS IS FILLED AGAIN EACH TIME ONE IS READ, in any generated shader of any package', () => {
  const files = readdirSync(PACKAGES)
    .map((name) => path.join(PACKAGES, name, 'src'))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) =>
      readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((name) => name.endsWith('.wgsl.ts') && name.split(path.sep).includes('generated'))
        .map((name) => path.join(folder, name)),
    );
  assert.ok(files.length > 20, `${files.length} generated shaders were looked at`);
  const texts = files.map((file) => [path.basename(file), readFileSync(file, 'utf8')]);
  assert.deepEqual(
    texts.filter(([, text]) => /indexable\w* = array</.test(text)).map(([name]) => name),
    [],
    'npm run wgsl',
  );
  assert.ok(
    texts.some(([, text]) => /var<private> table_/.test(text)),
    'and the tables are there',
  );
});

const reading = (name, at, n = '') =>
  `fn ${name}(i: i32) -> vec2<f32> {\n    var indexable${n}: array<vec2<f32>, 2>;\n\n    indexable${n} = array<vec2<f32>, 2>(vec2<f32>(0.5f, -1f), vec2<f32>(1e-3f, 2f));\n    let _e4 = indexable${n}[${at}];\n    return _e4;\n}\n`;

test('a table is written down once for all the functions that read it, by what is in it', () => {
  const out = tablesOnce(`${reading('one', 'i')}\n${reading('two', '(i + 1i)', '_3')}`);
  const [, name] = /var<private> (table_[0-9a-f]{8}): array<vec2<f32>, 2> = array/.exec(out);
  assert.equal(out.match(/var<private>/g).length, 1);
  assert.ok(!out.includes('indexable'), out);
  assert.ok(out.includes(`let _e4 = ${name}[i];`) && out.includes(`let _e4 = ${name}[(i + 1i)];`));
  assert.ok(out.indexOf('var<private>') < out.indexOf('fn one'));
});

test('one with anything in it that is worked out stays where it is', () => {
  const made =
    'fn one(i: i32, x: f32) -> f32 {\n    var indexable: array<f32, 2>;\n\n    indexable = array<f32, 2>(x, 2f);\n    let _e4 = indexable[i];\n    return _e4;\n}\n';
  assert.equal(tablesOnce(made), made);
});
