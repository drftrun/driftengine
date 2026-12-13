/**
 * The generated WGSL as it is stored: said shortly, and with each line knowing which switches it needs.
 *
 * **What a device is handed is what it has to read, and naga writes for a compiler and not for a wire.**
 * The lit fragment stage came out of it as 300 KB, and a browser spent 78 ms parsing that and 158 more
 * building a pipeline from it, for a plain box, before the first frame. Three things were in it that did
 * not have to be. A temporary for every load, used once on the next line. A function's parameter types
 * spelled into its name at each call. And the code of every feature a material can ask for, behind a
 * `const bool` the pipeline sets to false: dropped by the compiler in the end, and read, resolved and
 * lowered by it first.
 *
 * So a shader is stored folded, with short names and no indentation, and cut to what a pipeline uses as
 * it is handed over: `assemble` in the generated module leaves out each line a switch that is off would
 * never run, and each function nothing left calls. The same pipeline is then 91 KB of text, and compiles
 * in half the time.
 *
 * **Nothing here decides what a shader means.** Each step is a rewrite naga's output makes safe, named
 * where it is done, and `wgsl.ts` has naga read every shader back: whole, with every switch off, and with
 * each switch on alone and off alone. What it gives up is that a line quoted from a device's error is not
 * a line of naga's own output; it is a line of the generated file, which is the one there is to read.
 */
import { splitItems } from './share.mjs';

/** A control mark in a stored function: everything else in it is a line's index. */
export const RUN = -1;

const FUNCTION = /(?:^|\n)fn (\w+)\(/;

/** A module's functions by name. */
const functionNames = (items) =>
  new Set(items.map((item) => FUNCTION.exec(item)?.[1]).filter(Boolean));

/* -- Shorter names ---------------------------------------------------------------------------- */

/**
 * naga's names for the functions of `shaders`, each to the name the GLSL gave it.
 *
 * SPIR-V names a function by its signature, `grain(vf3;`, and naga writes the punctuation out:
 * `grain_u0028_vf3_u003b_`. The GLSL name alone says the same thing wherever it is not overloaded, and
 * two that are get a number each, the same ones in every permutation because they are handed out over
 * all of them together. A name something else in a module already has is left as it is.
 */
export function shortNames(shaders) {
  const mangled = new Set();
  const taken = new Set();
  for (const wgsl of shaders) {
    for (const [name] of wgsl.matchAll(/\b[A-Za-z_]\w*\b/g)) {
      if (name.includes('_u0028_')) mangled.add(name);
      else taken.add(name);
    }
  }
  const names = new Map();
  for (const name of [...mangled].sort()) {
    const stem = name.slice(0, name.indexOf('_u0028_'));
    let short = stem;
    for (let n = 2; taken.has(short); n += 1) short = `${stem}_${n}`;
    taken.add(short);
    names.set(name, short);
  }
  return names;
}

const renameFunctions = (text, names) =>
  text.replace(/\b\w+_u0028_\w*/g, (name) => names.get(name) ?? name);

/* -- Fewer temporaries ------------------------------------------------------------------------ */

/** Whether `at` in `text` is the bracket that closes the one at `from`. */
function closesAt(text, from) {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')' && (depth -= 1) === 0) return i;
  }
  return -1;
}

/** Whether an expression can stand anywhere a name can, without brackets of its own. */
function standsAlone(expression) {
  if (/^[\w.]+$/.test(expression)) return true;
  if (/^\w+(?:\.\w+)*\[\w+\]$/.test(expression)) return true;
  const open = /^(?:[\w.]+(?:<[\w<>, ]*>)?)?\(/.exec(expression);
  if (open === null) return false;
  const close = closesAt(expression, open[0].length - 1);
  return /^(?:\.[xyzw]+|\[\w+\])?$/.test(expression.slice(close + 1));
}

/**
 * A function with each temporary that is read once written where it is read.
 *
 * **Only over statements that cannot change what it read.** naga evaluates a load the moment the GLSL
 * does, into a `let`, so moving one later is right exactly while nothing between could have written the
 * variable: every statement between has to be another `let`, and none may call a function of the module,
 * which may write anything. Such a call is never itself folded into a longer expression either, so the
 * order calls are made in is the order they were written in.
 */
export function foldTemporaries(text, functions) {
  const lines = text.split('\n');
  const reads = new Map();
  for (const [name] of text.matchAll(/\b_e\d+\b/g)) reads.set(name, (reads.get(name) ?? 0) + 1);
  const calls = (line) => {
    for (const [, name] of line.matchAll(/\b(\w+)\(/g)) if (functions.has(name)) return true;
    return false;
  };
  const out = [];
  const waiting = new Map();
  for (const line of lines) {
    let next = line;
    for (const [name, { expression, at }] of waiting) {
      const pattern = new RegExp(`\\b${name}\\b`);
      if (!pattern.test(next)) continue;
      next = next.replace(pattern, () =>
        standsAlone(expression) ? expression : `(${expression})`,
      );
      out[at] = null;
      waiting.delete(name);
    }
    const made = /^\s*let (_e\d+) = (.*);$/.exec(next);
    const called = calls(next);
    if (made === null || called) waiting.clear();
    /* The definition and one read, nothing taken the address of, and no line grown past reading. */
    else if (reads.get(made[1]) === 2 && !made[2].includes('&') && next.length < 400) {
      waiting.set(made[1], { expression: made[2], at: out.length });
    }
    out.push(next);
  }
  return out.filter((line) => line !== null).join('\n');
}

/* -- Names that do not move ------------------------------------------------------------------- */

/**
 * A function's own names, each made from what it is rather than from where it stands.
 *
 * naga numbers names through the whole module, so a permutation with one more function in it named
 * everything after that function differently, and sixteen copies of one `main` had no line in common. A
 * local is called by its GLSL name and a count among its namesakes, and a temporary counted through the
 * function, all behind an underscore no global here begins with.
 */
export function localNames(text) {
  if (!text.startsWith('fn ')) return text;
  const open = text.indexOf('{');
  const declared = [];
  for (const [, name] of text.slice(0, open).matchAll(/[(,]\s*([A-Za-z_]\w*)\s*:/g)) {
    declared.push(name);
  }
  for (const [, name] of text.slice(open).matchAll(/\b(?:var|let)\s+([A-Za-z_]\w*)\b/g)) {
    declared.push(name);
  }
  const names = new Map();
  const namesakes = new Map();
  for (const name of declared) {
    if (names.has(name)) continue;
    const stem = /^_e\d+$/.test(name)
      ? 'e'
      : name
          .replace(/^phi_[\d_]+$/, 'phi')
          .replace(/(?:_\d+)+_?$/, '')
          .replace(/^_+/, '');
    const count = namesakes.get(stem) ?? 0;
    namesakes.set(stem, count + 1);
    names.set(name, `_${stem}${count === 0 ? '' : count}`);
  }
  if (names.size === 0) return text;
  return text.replace(/(?<![\w.])[A-Za-z_]\w*/g, (name) => names.get(name) ?? name);
}

/* -- What each line needs --------------------------------------------------------------------- */

const indentOf = (line) => line.length - line.trimStart().length;

/** The line that closes the block opened on `from`. */
function closeOf(lines, from) {
  const indent = indentOf(lines[from]);
  let at = from + 1;
  while (
    at < lines.length &&
    !(lines[at].trimStart().startsWith('}') && indentOf(lines[at]) === indent)
  ) {
    at += 1;
  }
  return at;
}

/**
 * Which of a function's lines are left when one switch is known: the rest can never run, or are the
 * `if` and its braces around a block that always does.
 *
 * The value is followed through what naga makes of `SWITCH && more`: a local set to the switch, and
 * tested on its own after. A local is forgotten at the first statement that may set it to anything else.
 */
function linesWith(lines, name, value) {
  const kept = new Uint8Array(lines.length);
  const known = new Map([[name, value]]);
  const walk = (from, to) => {
    let at = from;
    while (at < to) {
      const line = lines[at].trim();
      const test = /^if (!?)\(?(\w+)\)? \{$/.exec(line);
      const answer = test === null ? undefined : known.get(test[2]);
      if (answer !== undefined) {
        const taken = test[1] === '!' ? !answer : answer;
        const then = closeOf(lines, at);
        const other = lines[then].trim() === '} else {' ? closeOf(lines, then) : then;
        if (taken) walk(at + 1, then);
        else if (other !== then) walk(then + 1, other);
        at = other + 1;
        continue;
      }
      kept[at] = 1;
      const set = /^(\w+) = (\w+);$/.exec(line);
      const wrote = /^(\w+) =/.exec(line);
      if (set !== null && known.has(set[2])) known.set(set[1], known.get(set[2]));
      else if (wrote !== null) known.delete(wrote[1]);
      if (line.endsWith('{') && at > 0) {
        /* Whatever a block this does not follow may write is not known inside it or after it. */
        let close = closeOf(lines, at);
        if (lines[close]?.trim() === '} else {') close = closeOf(lines, close);
        for (let k = at + 1; k < close; k += 1) {
          const inside = /^(\w+) =/.exec(lines[k].trim());
          if (inside !== null) known.delete(inside[1]);
        }
      }
      at += 1;
    }
  };
  walk(0, lines.length);
  return kept;
}

/**
 * A function as its lines, each with the switches it needs: `+NAME` on, `-NAME` off, none for a line
 * that is always there. A line that is only the frame of a switched block needs a switch both ways,
 * which nothing has: it is in the whole text and in no cut of it.
 */
export function conditionsOf(text, switches) {
  const lines = text.split('\n');
  const needs = lines.map(() => []);
  for (const name of switches) {
    if (!text.includes(name)) continue;
    const on = linesWith(lines, name, true);
    const off = linesWith(lines, name, false);
    for (let i = 0; i < lines.length; i += 1) {
      if (on[i] === 0) needs[i].push(`-${name}`);
      if (off[i] === 0) needs[i].push(`+${name}`);
    }
  }
  /* A local nothing but switched lines mentions is declared with them. */
  const said = new Map();
  lines.forEach((line, i) => {
    for (const [name] of line.matchAll(/(?<![\w.])_[A-Za-z]\w*/g)) {
      if (!said.has(name)) said.set(name, []);
      said.get(name).push(i);
    }
  });
  lines.forEach((line, i) => {
    const declared = /^\s*var (_\w+): [^=]*;$/.exec(line);
    if (declared === null || needs[i].length > 0) return;
    const uses = (said.get(declared[1]) ?? []).filter((k) => k !== i);
    const shared = uses
      .map((k) => needs[k])
      .reduce((all, one) => (all === null ? one : all.filter((need) => one.includes(need))), null);
    needs[i] = shared ?? ['unused'];
  });
  return { lines, needs };
}

/* -- Storage ---------------------------------------------------------------------------------- */

/** A line's hash, for cutting a run of them where the same run in another permutation is cut. */
function hashOf(line) {
  let hash = 2166136261;
  for (let i = 0; i < line.length; i += 1) hash = Math.imul(hash ^ line.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/**
 * Every shader of a file, stored once: text in pieces, functions as the pieces they are made of, and
 * each shader as its functions.
 *
 * A piece ends where a line's hash says, not after so many, so two permutations that differ by a line
 * differ by the piece it is in and share all the others.
 */
export function storeShaders(shaders, switches) {
  const texts = [];
  const textAt = new Map();
  const needs = [];
  const needAt = new Map();
  const items = [];
  const itemAt = new Map();
  const intern = (list, at, key, value) => {
    if (!at.has(key)) {
      at.set(key, list.length);
      list.push(value);
    }
    return at.get(key);
  };
  const tables = {};
  for (const [key, parts] of Object.entries(shaders)) {
    const names = functionNames(parts);
    tables[key] = parts.map((part) => {
      const name = FUNCTION.exec(part)?.[1] ?? '';
      const { lines, needs: wants } =
        name === '' ? { lines: [part], needs: [[]] } : conditionsOf(part, switches);
      /* Runs of `[need, piece, piece, …]`, each opened by a mark and the index of what it needs. */
      const body = [];
      const calls = [];
      let piece = [];
      const shut = () => {
        if (piece.length > 0) body.push(intern(texts, textAt, piece.join('\n'), piece.join('\n')));
        piece = [];
      };
      let open = null;
      lines.forEach((line, i) => {
        const want = wants[i].join(' ');
        if (want !== open) {
          shut();
          open = want;
          body.push(RUN, intern(needs, needAt, want, want));
        }
        const said = name === '' ? line : line.trimStart();
        if (said !== '') piece.push(said);
        if (hashOf(said) % 12 === 0) shut();
        if (i === 0) return;
        for (const [, called] of line.matchAll(/\b(\w+)\(/g)) {
          if (names.has(called)) calls.push([needAt.get(want), called]);
        }
      });
      shut();
      const unique = [...new Map(calls.map((call) => [call.join(':'), call])).values()];
      const item = { name, body, calls: unique.flat() };
      return intern(items, itemAt, JSON.stringify(item), item);
    });
  }
  return { texts, needs, items, tables };
}

/** A shader's items: cut, folded, renamed and unindented, as `storeShaders` takes them. */
export function compactItems(wgsl, names) {
  const items = splitItems(wgsl);
  const functions = functionNames(items);
  return items.map((item) =>
    FUNCTION.test(item)
      ? renameFunctions(localNames(foldTemporaries(item, functions)), names).replace(
          /\n\s*\n/g,
          '\n',
        )
      : renameFunctions(item, names),
  );
}

/** A shader as one text, for a file that stores it as one. */
export function compactText(wgsl, names) {
  return compactItems(wgsl, names)
    .map((item) => item.replace(/\n[ \t]+/g, '\n'))
    .join('\n');
}

/** A statement nothing after it in its block is run behind. */
const EXIT = /^(return\b.*|break|continue);$/;

/**
 * `lines` without what is behind an exit. A switched block that always runs loses its braces, and where
 * it ended in a `return` whatever followed it is then behind a plain one: a browser calls that a mistake,
 * in the console of every game. Two switches can do it between them, so it is only seen here, in the text
 * as it will be compiled.
 *
 * **A loop's `continuing` is not behind a `continue`: it is where a `continue` goes.** Left out, the
 * counter never moves and the loop never ends, which no validator sees. It hung a desktop's GPU once,
 * and `wgsl-share.test.mjs` counts every loop in every cut because of it.
 */
export function reachable(lines) {
  const out = [];
  /* The blocks open around the line, innermost last: what opened each, and whether it has left. */
  const open = [{ opener: '', otherLeft: false, left: false }];
  let skipped = 0;
  for (const line of lines) {
    const block = open[open.length - 1];
    const closes = line.startsWith('}');
    const opens = line.endsWith('{');
    if (block.left && (skipped > 0 || !closes) && !(skipped === 0 && line === 'continuing {')) {
      /* Behind the exit, up to the end of its block and over whatever blocks are in between. */
      if (opens && !closes) skipped += 1;
      else if (closes && !opens) skipped -= 1;
      continue;
    }
    out.push(line);
    if (closes) {
      open.pop();
      const around = open[open.length - 1];
      if (opens) open.push({ opener: 'else', otherLeft: block.left, left: false });
      /* Both ways out of an `if` leave, so what comes after it is behind them both. */
      else if (block.opener === 'else' && block.otherLeft && block.left) around.left = true;
    } else if (opens) {
      open.push({ opener: line.startsWith('if') ? 'if' : line, otherLeft: false, left: false });
    } else if (EXIT.test(line)) {
      block.left = true;
    }
  }
  return out;
}

/**
 * The text of a stored shader, whole where `on` is null, and otherwise cut to the switches that are on.
 *
 * **The generated module carries its own copy of this function**, since it is what runs in a page; this
 * one is how the generator checks every cut with naga before it writes the file, and
 * `wgsl-share.test.mjs` runs the two against each other.
 */
export function assemble({ texts, needs, items }, table, on) {
  const runs = needs.map((need) => {
    if (need === '') return true;
    if (on === null) return true;
    if (need === 'unused') return false;
    return need.split(' ').every((want) => on.has(want.slice(1)) === (want[0] === '+'));
  });
  const named = new Map(table.map((at) => [items[at].name, at]));
  const live = new Set();
  const reach = (at) => {
    if (live.has(at)) return;
    live.add(at);
    const { calls } = items[at];
    for (let i = 0; i < calls.length; i += 2) {
      const called = named.get(calls[i + 1]);
      if (runs[calls[i]] && called !== undefined) reach(called);
    }
  };
  if (on === null) table.forEach((at) => live.add(at));
  else {
    for (const at of table) if (items[at].name === '') live.add(at);
    reach(named.get('main'));
  }
  const out = [];
  for (const at of table) {
    if (!live.has(at)) continue;
    const { body } = items[at];
    let running = true;
    for (let i = 0; i < body.length; i += 1) {
      if (body[i] === RUN) running = runs[body[(i += 1)]];
      else if (running) out.push(texts[body[i]]);
    }
  }
  const text = out.join('\n');
  return on === null ? text : reachable(text.split('\n')).join('\n');
}
