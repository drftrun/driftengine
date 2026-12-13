/**
 * No identifier in the GLSL is a word GLSL ES 3.00 reserves.
 *
 * **Written after `uint packed` shipped in the lit shader from the first release.** The specification
 * reserves `packed` "for future use" and says a shader that uses it is an error, and every browser
 * this repository is run in let it through: four were asked, and all four compile it while refusing
 * `input`, reserved by the same list. A consumer's was the one that does not — Chromium 146 on an
 * Intel Arc — and the program it refused is the one every mesh is drawn with, so WebGL2 drew nothing
 * there at all.
 *
 * **So the check is the specification's list rather than a compiler**: a compiler here answers for
 * itself, and the list is what the strictest of them may refuse.
 *
 * Read from the sources, as `shaderPrecision.test.mjs` does and for the reason it gives. A shader is
 * the template literals of its module, so the comments and the TypeScript around it are not read.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const PACKAGES = path.resolve(import.meta.dirname, '..', 'packages');

/** GLSL ES 3.00 §3.8, "reserved for future use", whole. */
const RESERVED = new Set(
  (
    'attribute varying coherent volatile restrict readonly writeonly resource atomic_uint ' +
    'noperspective patch sample subroutine common partition active asm class union enum typedef ' +
    'template this goto inline noinline volatile public static extern external interface long ' +
    'short double half fixed unsigned superp input output hvec2 hvec3 hvec4 dvec2 dvec3 dvec4 ' +
    'fvec2 fvec3 fvec4 sampler3DRect filter image1D image2D image3D imageCube iimage1D iimage2D ' +
    'iimage3D iimageCube uimage1D uimage2D uimage3D uimageCube image1DArray image2DArray ' +
    'iimage1DArray iimage2DArray uimage1DArray uimage2DArray imageBuffer iimageBuffer ' +
    'uimageBuffer sampler1D sampler1DShadow sampler1DArray sampler1DArrayShadow isampler1D ' +
    'isampler1DArray usampler1D usampler1DArray sampler2DRect sampler2DRectShadow isampler2DRect ' +
    'usampler2DRect samplerBuffer isamplerBuffer usamplerBuffer sampler2DMS isampler2DMS ' +
    'usampler2DMS sampler2DMSArray isampler2DMSArray usampler2DMSArray sizeof cast namespace ' +
    'using packed'
  ).split(' '),
);

/** Every hand-authored module that may hold GLSL: no tests, no generated WGSL. */
function sources(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (['generated', '__snapshots__', 'node_modules', 'dist', 'webgpu', 'wgsl'].includes(entry))
      continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) sources(full, out);
    else if (entry.endsWith('.ts') && !/\.(test|wgsl|d)\.ts$/.test(entry)) out.push(full);
  }
  return out;
}

/** The template literals of a module, with `${…}`, GLSL comments and escaped backticks taken out. */
export function literals(source) {
  const found = [];
  const pattern = /`((?:\\[\s\S]|[^`\\])*)`/g;
  for (let hit = pattern.exec(source); hit !== null; hit = pattern.exec(source)) {
    found.push({
      at: source.slice(0, hit.index).split('\n').length,
      text: hit[1]
        .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
        .replace(/\/\/[^\n]*/g, '')
        .replace(/\$\{[^}]*\}/g, (hole) => hole.replace(/[^\n]/g, ' ')),
    });
  }
  return found;
}

/**
 * Reserved words a literal declares: a type and the word, then what ends a declarator. A shader is
 * told from a message or a path by its semicolons and its types.
 */
const DECLARED =
  /\b(?:void|bool|u?int|float|[biu]?vec[234]|mat[234](?:x[234])?|[iu]?sampler\w+|struct)\s+(\w+)\s*(?=[=;,()[{])/g;

function declared(text) {
  const names = [];
  for (const hit of text.matchAll(DECLARED)) {
    if (RESERVED.has(hit[1])) {
      names.push({ name: hit[1], line: text.slice(0, hit.index).split('\n').length - 1 });
    }
  }
  return names;
}

test('NO GLSL IDENTIFIER IS A WORD THE LANGUAGE RESERVES', () => {
  let read = 0;
  const offences = [];
  for (const pkg of readdirSync(PACKAGES)) {
    const src = path.join(PACKAGES, pkg, 'src');
    if (!statSync(src, { throwIfNoEntry: false })?.isDirectory()) continue;
    for (const file of sources(src)) {
      for (const { at, text } of literals(readFileSync(file, 'utf8'))) {
        if (!/\b(vec[234]|float|uniform)\b/.test(text)) continue;
        read += 1;
        for (const { name, line } of declared(text)) {
          offences.push(`${path.relative(PACKAGES, file)}:${at + line} declares \`${name}\``);
        }
      }
    }
  }
  assert.ok(read > 100, `only ${read} shader literals were read, so this looked at almost nothing`);
  assert.deepEqual(offences, []);
});

test('the reader finds a reserved word where one is declared, and only there', () => {
  const [only] = literals(
    'const A = `\n  // uint packed = 1u;\n  /* uint input; */\n  uint packed = 2u;\n  float packedIndices;`;',
  );
  assert.deepEqual(declared(only.text), [{ name: 'packed', line: 3 }]);
});
