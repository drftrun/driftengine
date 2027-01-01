/**
 * The generated shaders of a built package, said in half as many letters. What a page reads them with, and why, is in
 * `packages/core/src/render/shaders/packed.ts`.
 *
 * Three things, each where it is worth it. A function several shaders have is kept once. So is an entry several tables of
 * bindings have. And the text of a permuted shader, which is put together when a pipeline wants it, is said with a dictionary
 * (`wgsl/phrases.mjs`).
 *
 * **Every module is read back before it stands**: the packed one is imported beside the one `tsc` wrote, and each export
 * compared, each permutation whole and cut. A shader that came out otherwise fails the build, since nothing after it would: WGSL is
 * a string, and the only thing that reads it is a browser of somebody who installed the package.
 */
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';

import { phrasesOf, say } from './wgsl/phrases.mjs';

/** Pack the modules under `shaders/generated`, and what they share into `shaders/packed.js`. */
export async function packShaders(shaders) {
  const generated = path.join(shaders, 'generated');
  const files = readdirSync(generated).filter((file) => file.endsWith('.wgsl.js'));
  const reader = path.join(shaders, 'packed.js');
  const reads = readFileSync(reader, 'utf8');
  const empty = 'export const SHARED = [];';
  if (!reads.includes(empty)) throw new Error(`packShaders: no \`${empty}\` in packed.js to fill`);

  /* Beside what it replaces until all of it has been compared, so a build that fails leaves what `tsc` wrote. */
  const trials = [];
  const trial = async (file, code) => {
    const at = path.join(shaders, `trial.${trials.length}.${file}`);
    trials.push(at);
    writeFileSync(at, code);
    return { url: `./${path.basename(at)}`, module: await import(pathToFileURL(at).href) };
  };
  try {
    /* What a file hands to `storedShader`, which keeps it to itself: here it is given back as it came. */
    const handed = await trial(
      'storedShaders.js',
      'export const storedShader = (store, tables) => ({ store, tables });',
    );
    const modules = [];
    for (const file of files) {
      const code = readFileSync(path.join(generated, file), 'utf8');
      modules.push({
        file,
        was: await import(pathToFileURL(path.join(generated, file)).href),
        held: (
          await trial(file, code.replace(/(['"])\.\.\/storedShaders\.js\1/, `'${handed.url}'`))
        ).module,
      });
    }
    const shared = piecesOf(
      modules.flatMap(({ was }) => Object.values(was).filter((one) => typeof one === 'string')),
      functionsIn,
      '\n',
    );
    const full = reads.replace(
      empty,
      () => `export const SHARED = ${JSON.stringify(shared.list)};`,
    );
    const { url } = await trial('packed.js', full);
    const packed = modules.map(({ file, was, held }) => ({
      file,
      was,
      code: pack(file, held, shared),
    }));
    for (const { file, was, code } of packed) {
      const tried = code
        .replace("'../packed.js'", `'${url}'`)
        .replace("'../storedShaders.js'", "'./storedShaders.js'");
      const { module: now } = await trial(file, tried);
      for (const [name, value] of Object.entries(was))
        if (!isDeepStrictEqual(read(now[name]), read(value)))
          throw new Error(`packShaders: ${name} of ${file} did not come back as it was`);
    }
    writeFileSync(reader, full);
    for (const { file, code } of packed) writeFileSync(path.join(generated, file), code);
  } finally {
    for (const at of trials) rmSync(at, { force: true });
  }
}

/**
 * What an export holds: of a stored shader each permutation whole, and cut with every switch off and with every one on,
 * which is how a pipeline has it and goes by what each function calls.
 */
function read(value) {
  if (typeof value?.cut !== 'function') return typeof value === 'object' ? { ...value } : value;
  return Object.entries(value.whole).map(([variant, text]) => {
    const switches = [...text.matchAll(/\boverride (\w+): bool\b/g)].map(([, name]) => name);
    return [variant, text, value.cut(variant, new Set()), value.cut(variant, new Set(switches))];
  });
}

/** A generated module out of what it holds: its plain shaders, its stored ones, and its table of bindings. */
function pack(file, held, shared) {
  const uses = new Set();
  const lines = [];
  const exports = Object.entries(held);
  const tables = exports.filter(([name]) => name.endsWith('_BINDINGS'));
  const entries = piecesOf(
    tables.map(([, table]) => JSON.stringify(table)),
    entriesIn,
    ',',
  );
  if (entries.list.length > 0) lines.push(`const ENTRIES = ${JSON.stringify(entries.list)};`);
  for (const [name, table] of tables) {
    uses.add('joined');
    lines.push(
      `export const ${name} = /* @__PURE__ */ JSON.parse(/* @__PURE__ */ joined(',', ${entries.list.length > 0 ? 'ENTRIES' : '[]'}, ${JSON.stringify(entries.say(JSON.stringify(table)))}));`,
    );
  }
  let store;
  for (const [name, value] of exports) {
    if (typeof value === 'string') {
      const parts = shared.say(value);
      const alone = parts.length === 1 && typeof parts[0] === 'string';
      if (!alone) uses.add('joined').add('SHARED');
      lines.push(
        `export const ${name} = ${alone ? JSON.stringify(value) : `/* @__PURE__ */ joined('\\n', SHARED, ${JSON.stringify(parts)})`};`,
      );
    } else if (value?.store !== undefined) {
      if (store === undefined) {
        uses.add('unpackedStore').add('numbers');
        lines.push(`const STORE = ${storeOf(value.store)};`);
      } else if (store !== value.store) throw new Error(`packShaders: ${file} has two stores`);
      store = value.store;
      const permutations = Object.entries(value.tables).map(
        ([variant, table]) =>
          `${JSON.stringify(variant)}: numbers(${JSON.stringify(runsOf(table))})`,
      );
      lines.push(
        `export const ${name} = /* @__PURE__ */ storedShader(STORE, {\n${permutations.join(',\n')}\n});`,
        `export const ${name}_WGSL = ${name}.whole;`,
      );
    }
  }
  return [
    `/* ${file} as it is generated, said shortly by scripts/packShaders.mjs when the package was built. */`,
    `import { ${[...uses].sort().join(', ')} } from '../packed.js';`,
    ...(store === undefined ? [] : ["import { storedShader } from '../storedShaders.js';"]),
    ...lines,
    '',
  ].join('\n');
}

/* -- What is said more than once -------------------------------------------------------------- */

/** A shader as its functions and what stands between them. */
function functionsIn(wgsl) {
  const out = [];
  let piece = [];
  const shut = () => {
    if (piece.length > 0) out.push(piece.join('\n'));
    piece = [];
  };
  for (const line of wgsl.split('\n')) {
    /* A stage's own function has its mark on the line before it. */
    if (/^(?:fn |@(?:vertex|fragment|compute))/.test(line) && !piece.at(-1)?.startsWith('@'))
      shut();
    piece.push(line);
  }
  shut();
  return out;
}

/** A table of bindings as its entries: `"uFog":{…}` each, with whatever brackets stand round it. */
const entriesIn = (json) => json.split(/,(?="\w+":\{)/);

/**
 * The pieces more than one of `texts` has, and `say`, which gives a text as its parts: a number where a piece of the list
 * stands, and what is its own. Pieces that only ever stand side by side are one.
 */
function piecesOf(texts, cut, between) {
  const times = new Map();
  const after = new Map();
  const before = new Map();
  const note = (map, piece, other) => {
    if (!map.has(piece)) map.set(piece, new Set());
    map.get(piece).add(other);
  };
  for (const text of texts) {
    const pieces = cut(text);
    pieces.forEach((piece, i) => {
      times.set(piece, (times.get(piece) ?? 0) + 1);
      note(after, piece, pieces[i + 1] ?? null);
      note(before, piece, pieces[i - 1] ?? null);
    });
  }
  const follows = (piece) => {
    const [next, ...others] = after.get(piece);
    return others.length === 0 && next !== null && next !== piece && before.get(next).size === 1
      ? next
      : null;
  };
  const list = [];
  const at = new Map();
  for (const [piece, count] of times) {
    const [previous, ...others] = before.get(piece);
    if (others.length === 0 && previous !== null && follows(previous) === piece) continue;
    const chain = [piece];
    for (let next = follows(piece); next !== null && next !== piece; next = follows(next))
      chain.push(next);
    const whole = chain.join(between);
    /* A place in a list is four letters or so, and the list says it once more. */
    if ((count - 1) * (whole.length + 2) < count * 5) continue;
    at.set(piece, { place: list.length, pieces: chain.length });
    list.push(whole);
  }
  return {
    list,
    say(text) {
      const pieces = cut(text);
      const parts = [];
      let own = [];
      const shut = () => {
        if (own.length > 0) parts.push(own.join(between));
        own = [];
      };
      for (let i = 0; i < pieces.length; i += 1) {
        const known = at.get(pieces[i]);
        if (known === undefined) {
          own.push(pieces[i]);
          continue;
        }
        shut();
        parts.push(known.place);
        i += known.pieces - 1;
      }
      shut();
      return parts;
    },
  };
}

/* -- The store of a permuted shader ----------------------------------------------------------- */

/** Whole numbers as `numbers` reads them: `3,5-9`. */
function runsOf(list) {
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const first = i;
    while (list[i + 1] === list[i] + 1) i += 1;
    out.push(first === i ? `${list[i]}` : `${list[first]}-${list[i]}`);
  }
  return out.join(',');
}

function storeOf({ texts, needs, items }) {
  const words = phrasesOf(texts);
  const lines = items.map(({ name, body, calls }) => {
    const runs = [];
    for (let i = 0; i < body.length; i += 1) {
      if (body[i] === -1) runs.push({ need: body[(i += 1)], pieces: [] });
      else runs.at(-1).pieces.push(body[i]);
    }
    const groups = [];
    for (let i = 0; i < calls.length; i += 2) {
      if (groups.at(-1)?.need !== calls[i]) groups.push({ need: calls[i], names: [] });
      groups.at(-1).names.push(calls[i + 1]);
    }
    return [
      name,
      runs.map(({ need, pieces }) => `${need}:${runsOf(pieces)}`).join(' '),
      groups.map(({ need, names }) => `${need}:${names.join(',')}`).join(' '),
    ].join('|');
  });
  const args = [words, say(texts, words), needs, lines.join('\n')];
  return `/* @__PURE__ */ unpackedStore(${args.map((one) => JSON.stringify(one)).join(', ')})`;
}
