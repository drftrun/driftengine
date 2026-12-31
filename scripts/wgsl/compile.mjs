/**
 * One shader, from the GLSL this engine is authored in to WGSL.
 *
 * Separate from `wgsl.ts` so that the generator and the tests run the *same* pipeline. A
 * test with its own copy of these steps can pass while the generator does something else,
 * which for a freshness guard is worse than having no test at all.
 *
 * Both tools are dev-only and neither is ever imported by `src/`:
 *   - glslang, as `@webgpu/glslang`, a devDependency
 *   - naga, on PATH, from `cargo install naga-cli --locked`
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { transform } from './transform.mjs';

const require = createRequire(import.meta.url);

let glslang = null;

/**
 * Load glslang without ever awaiting the module object itself.
 *
 * Emscripten gives its Module a `then` method, which makes it a thenable: `await` on it, or
 * resolving a promise with it, re-enters that method and never settles. The failure is a
 * hang with no output and no error, which looks like nothing at all.
 *
 * **This returns nothing on purpose, and that is load-bearing rather than style.** An
 * earlier version returned the module, which put the thenable straight back into a promise
 * for every caller to `await` and reintroduced the same hang one level up. The module stays
 * behind this file's own binding and is never handed across a promise boundary.
 */
export async function loadGlslang() {
  if (glslang !== null) return;
  const factory = require('@webgpu/glslang');
  const boxed = await new Promise((resolve) => {
    factory().then((module) => resolve({ module }));
  });
  glslang = boxed.module;
}

/** Whether naga is present, so a suite can skip rather than fail on a fresh machine. */
export function hasNaga() {
  try {
    execFileSync('naga', ['--version'], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

/**
 * GLSL ES 3.00 in, WGSL out, with the transformed source kept on any failure.
 *
 * The transformed GLSL is what the compiler actually saw, and it is not what anybody wrote,
 * so an error message that does not say where to read it is an error message that cannot be
 * acted on.
 */
export async function compileToWgsl(glsl, stage, label = 'shader') {
  await loadGlslang();
  const { source, bindings } = transform(glsl, stage);
  const scratch = mkdtempSync(path.join(tmpdir(), 'wgsl-'));
  try {
    let spirv;
    try {
      spirv = glslang.compileGLSL(source, stage, false);
    } catch (error) {
      const kept = path.join(tmpdir(), `${label}.glsl`);
      writeFileSync(kept, source);
      throw new Error(
        `${label}: glslang refused the transformed GLSL. ${String(error?.message ?? error)}. ` +
          `The transformed source is at ${kept}`,
      );
    }

    const spv = path.join(scratch, 's.spv');
    const out = path.join(scratch, 's.wgsl');
    writeFileSync(spv, Buffer.from(spirv.buffer, spirv.byteOffset, spirv.byteLength));
    try {
      execFileSync('naga', ['--input-kind', 'spv', spv, out], { stdio: 'pipe' });
    } catch (error) {
      const stderr = String(error?.stderr ?? '')
        .split('\n')
        .filter((line) => !line.includes('RelaxedPrecision'))
        .join(' ')
        .trim();
      throw new Error(`${label}: naga refused the SPIR-V. ${stderr}`);
    }
    const wgsl = tablesOnce(wholeRemainders(readFileSync(out, 'utf8'), label));
    return { wgsl: withCentroids(wgsl, source, stage), bindings };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/**
 * The WGSL with every remainder of two whole numbers taken in whole numbers.
 *
 * naga writes GLSL's `a % b` as `a - i32(floor(f32(a) / f32(b))) * b`, and a card that divides by multiplying with a reciprocal answers a hair under 1 for 6 / 6, so the remainder comes out as 6 where it is 0. WGSL's own `%` is exact.
 *
 * What it gives up is a negative number: the two answer it differently, and GLSL ES 3.00 says that its own answer is undefined there, so no shader here may ask. One that is written in a way this does not know is refused, since it
 * would be right on some cards.
 */
export function wholeRemainders(wgsl, label = 'shader') {
  const whole = wgsl.replace(
    /\((\w+) - \(i32\(floor\(\(f32\(\1\) \/ f32\((\w+)\)\)\)\) \* \2\)\)/g,
    '($1 % $2)',
  );
  const left = /.*- \(i32\(floor\(\(f32\(.*/.exec(whole);
  if (left !== null)
    throw new Error(
      `${label}: a remainder is written in a way wholeRemainders does not know: ${left[0].trim()}`,
    );
  return whole;
}

/**
 * The WGSL with every table of numbers written down once, outside of the functions that read it.
 *
 * naga writes `OFFSETS[i]` of a constant table as a variable of the function, filled with all of the table and then read once, wherever it is read: in a
 * loop over twelve places round a shadow that is twelve times twelve writes a pixel and a lamp. A desktop's compiler sees through it. A phone's puts such a
 * variable in memory, and a fifth of its frame went into filling it again. The same table is one, whatever functions read it, and is called by what is in it, so
 * that the many forms of a shader still have their lines in common.
 *
 * A private variable and not a constant, since not every browser lets a constant table be read at a place that is worked out. A table that has anything in it
 * but numbers is left as it is.
 */
export function tablesOnce(wgsl) {
  const tables = new Map();
  const parts = wgsl.split(/(?=^(?:@\w+(?:\([^)]*\))? *\n?)*fn )/m).map((part) => {
    const mine = [];
    let text = part;
    for (const [declared, name, type] of part.matchAll(
      /^ *var (indexable\w*): (array<[^;]+>);\n/gm,
    )) {
      const filled = [...part.matchAll(new RegExp(`^ *${name} = ([^;]*);\\n`, 'gm'))];
      const [line, value] = filled[0] ?? [];
      if (
        filled.length !== 1 ||
        !/^array<[^(]*>\((?:[-+\d.efiu, ()]|vec[234]<[fiu]32>)*\)$/.test(value)
      )
        continue;
      const table = `table_${createHash('sha1').update(value).digest('hex').slice(0, 8)}`;
      if (!tables.has(table)) {
        tables.set(table, value);
        mine.push(`var<private> ${table}: ${type} = ${value};\n\n`);
      }
      text = text
        .replace(declared, '')
        .replace(line, '')
        .replace(new RegExp(`\\b${name}\\[`, 'g'), `${table}[`);
    }
    return mine.join('') + text;
  });
  return parts.join('');
}

/**
 * The WGSL with every varying the GLSL reads inside the triangle read so there too.
 *
 * naga reads the decoration and does not write it, without a word, so the two backends would answer an edge differently.
 * It is put back by location: in what a vertex stage hands on, and in what a fragment stage is handed, and nowhere else.
 */
export function withCentroids(wgsl, source, stage) {
  const way = stage === 'vertex' ? 'out' : 'in';
  const found = [...source.matchAll(/layout\(location\s*=\s*(\d+)\)\s+centroid\s+(in|out)\b/g)]
    .filter((one) => one[2] === way)
    .map((one) => one[1]);
  if (found.length === 0) return wgsl;
  const part =
    stage === 'vertex' ? /struct VertexOutput \{[^}]*\}/ : /@fragment\s*\nfn main\([\s\S]*?\) ->/;
  if (!part.test(wgsl)) throw new Error(`withCentroids: no ${stage} interface to mark`);
  return wgsl.replace(part, (text) =>
    found.reduce((now, at) => {
      const place = `@location(${at}) `;
      if (!now.includes(place))
        throw new Error(`withCentroids: no location ${at} in the ${stage} interface`);
      return now.replace(place, `${place}@interpolate(perspective, centroid) `);
    }, text),
  );
}

/**
 * Throw, naming the shader, unless naga accepts `wgsl` as it stands: for text the generator built
 * rather than naga wrote, such as a shader reassembled from shared items.
 */
export function validateWgsl(wgsl, label = 'shader') {
  const scratch = mkdtempSync(path.join(tmpdir(), 'wgsl-valid-'));
  try {
    const file = path.join(scratch, 's.wgsl');
    writeFileSync(file, wgsl);
    try {
      execFileSync('naga', [file], { stdio: 'pipe' });
    } catch (error) {
      throw new Error(
        `${label}: naga refused the WGSL as reassembled. ${String(error?.stderr ?? error)}`,
      );
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
