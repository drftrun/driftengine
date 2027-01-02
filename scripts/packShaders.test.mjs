/**
 * **What this file is for: the shaders a package is published with being the shaders in this tree, said in fewer letters.**
 *
 * The build stores what several shaders say once and says the lit one with a dictionary. Nothing of a game would notice a
 * line of WGSL gone missing there but a picture, on WebGPU, from the published package: every check here runs on the source.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { transformSync } from 'esbuild';

import { packShaders } from './packShaders.mjs';
import { MOST_PHRASES, phrasesOf, say } from './wgsl/phrases.mjs';
import { joined, spelled, unpackedStore } from '../packages/core/src/render/shaders/packed.ts';

const SHADERS = path.resolve(import.meta.dirname, '../packages/core/src/render/shaders');

/** The generated shaders as JavaScript in a folder of their own, which is what the build hands over. */
function built() {
  const dir = mkdtempSync(path.join(tmpdir(), 'pack-shaders-'));
  const files = [
    'packed.ts',
    'storedShaders.ts',
    ...readdirSync(path.join(SHADERS, 'generated')).map((file) => `generated/${file}`),
  ];
  mkdirSync(path.join(dir, 'generated'));
  writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const file of files) {
    const { code } = transformSync(readFileSync(path.join(SHADERS, file), 'utf8'), {
      loader: 'ts',
    });
    const names = code.replace(/(from "\.{1,2}\/[^"]+)\.ts"/g, '$1.js"');
    writeFileSync(path.join(dir, file.replace(/\.ts$/, '.js')), names);
  }
  return dir;
}

const lettersIn = (dir) =>
  ['packed.js', ...readdirSync(path.join(dir, 'generated')).map((file) => `generated/${file}`)]
    .map((file) => readFileSync(path.join(dir, file), 'utf8'))
    .reduce((sum, code) => sum + transformSync(code, { minify: true }).code.length, 0);

test('EVERY SHADER COMES OUT OF THE PACKED FILES AS IT WENT IN, whole and cut, with its table of bindings', async () => {
  const dir = built();
  /* Read from a folder of its own: a module that was read before it was packed is not read again. */
  const fresh = `${dir}-packed`;
  try {
    const before = lettersIn(dir);
    const was = new Map();
    for (const file of readdirSync(path.join(dir, 'generated')))
      was.set(file, await import(pathToFileURL(path.join(dir, 'generated', file)).href));
    await packShaders(dir);
    cpSync(dir, fresh, { recursive: true });
    let texts = 0;
    for (const [file, old] of was) {
      const now = await import(pathToFileURL(path.join(fresh, 'generated', file)).href);
      assert.deepEqual(Object.keys(now), Object.keys(old), file);
      for (const [name, value] of Object.entries(old)) {
        if (typeof value?.cut !== 'function') {
          /* The texts of a stored shader are read by getters, which comparing two objects does not call. */
          const held = (one) => (typeof one === 'object' ? { ...one } : one);
          assert.ok(
            isDeepStrictEqual(held(now[name]), held(value)),
            `${file} ${name} came out otherwise`,
          );
          texts += 1;
          continue;
        }
        const switches = new Set(
          Object.values(value.whole).flatMap((text) =>
            [...text.matchAll(/\boverride (\w+): bool\b/g)].map(([, one]) => one),
          ),
        );
        for (const variant of Object.keys(value.whole))
          for (const on of [[], [...switches], ...[...switches].map((one) => [one])]) {
            const cut = now[name].cut(variant, new Set(on));
            assert.ok(cut === value.cut(variant, new Set(on)), `${name} ${variant} with ${on}`);
            texts += 1;
          }
      }
    }
    assert.ok(texts > 300, `${texts} texts compared`);
    /* What it is for: 0.559 in 4.35.5 and 0.562 in 4.35.6. The phrases are found in every fourth piece of the text, so a line
       more moves which pieces those are and the whole by a hundredth, which a limit has to have room for. */
    const share = lettersIn(dir) / before;
    assert.ok(share < 0.58, `packed is ${share.toFixed(3)} of what it was`);
  } finally {
    for (const one of [dir, fresh]) rmSync(one, { recursive: true, force: true });
  }
});

test('A TEXT SAID WITH PHRASES IS SPELLED OUT AGAIN, an opener with any closer, and nothing between them', () => {
  const phrases = ['textureLoad(', 'vec3<f32>', ';\n'];
  const text = 'let a = vec3<f32>(1f);;\nlet b = textureLoad(t);\n';
  const [said] = say([text], phrases);
  assert.equal(said, 'let a = $#(1f);;\nlet b = $!t);\n');
  assert.equal(spelled(said, phrases), text);
  /* The first code of every opener, and the last there is. */
  const many = Array.from({ length: MOST_PHRASES }, (_, i) => `phrase${i};`);
  const all = many.join(' ');
  assert.equal(spelled(say([all], many)[0], many), all);
});

test('A SHADER WITH A LETTER IN IT THAT OPENS A CODE IS REFUSED and not spelled as something else', () => {
  assert.throws(() => say(['let a = 1; // $5'], ['let']), /has a \$ in it/);
});

test('the phrases are worth their letters, and what is said once is none', () => {
  const texts = Array.from({ length: 20 }, (_, i) => `textureSampleLevel(map, at, ${i}f)`);
  const phrases = phrasesOf([...texts, 'onlyHere()'], 4);
  assert.ok(phrases.length <= 4 && phrases[0].includes('textureSampleLevel('), phrases.join(' | '));
  assert.ok(!phrases.some((phrase) => phrase.includes('onlyHere')));
});

test('parts are joined with what was between them, and a number is the piece of that place', () => {
  assert.equal(joined('\n', ['one', 'two'], [1, 'three', 0]), 'two\nthree\none');
});

test('a store comes back out of its two texts as it was: runs of a body, and calls with what they need', () => {
  const items = [
    { name: '', body: [-1, 0, 0], calls: [] },
    { name: 'lit', body: [-1, 0, 1, 2, 3, 7, -1, 2, 9], calls: [0, 'grain', 0, 'fog', 2, 'grain'] },
  ];
  const store = unpackedStore(
    ['a phrase'],
    ['x$!'],
    ['', '+A', '-A'],
    '|0:0|\nlit|0:1-3,7 2:9|0:grain,fog 2:grain',
  );
  assert.deepEqual(
    store.items.map(({ name, body, calls }) => ({ name, body, calls })),
    items,
  );
  assert.equal(store.text(0), 'xa phrase');
});
