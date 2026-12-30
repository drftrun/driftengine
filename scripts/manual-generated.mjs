/*
 * The manual's generated blocks: text a page carries that is written from the engine's own data, not
 * by hand.
 *
 * A page marks one with `<!-- generated <name> -->` and `<!-- end generated -->` on lines of their
 * own. No colon, so neither the site nor `directivesOf` reads them as a directive: to both they are
 * comments, which a reader never sees.
 * `npm run manual:sync` rewrites what lies between from the generator of that name, and
 * `manual.test.mjs` fails when the two differ, the same bargain a sampled code block makes with its
 * region. A list of every function a script can call is exactly the kind of page that goes stale by
 * hand: the capability file gains a function in one commit and the page learns of it never.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import { TASKS } from '../packages/cli/src/tasks/index.ts';
import { COMPONENTS } from '../packages/game/src/project/componentTable.ts';
import { HUD } from '../packages/game/src/project/hudTable.ts';
import { DOS, IFS, WHENS } from '../packages/game/src/project/rulesTable.ts';
import { NODES, SCREEN, THEME } from '../packages/game/src/project/screenTable.ts';
import { SETTINGS, WORLD } from '../packages/game/src/project/worldTable.ts';
import { parseFrontmatter } from './manual.mjs';

const OPEN = /^<!-- generated ([a-z0-9-]+) -->$/;
const CLOSE = '<!-- end generated -->';

/** Every generated block in a page body: its name, and the line range of its contents. */
export function generatedBlocksOf(body) {
  const lines = body.split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i += 1) {
    const open = OPEN.exec(lines[i] ?? '');
    if (open === null) continue;
    const end = lines.indexOf(CLOSE, i + 1);
    if (end < 0) {
      blocks.push({ name: open[1], start: i + 1, end: -1 });
      continue;
    }
    blocks.push({ name: open[1], start: i + 1, end, text: lines.slice(i + 1, end).join('\n') });
    i = end;
  }
  return blocks;
}

/** The pages under `docs/manual`, with each one's title, so a generator can link to them. */
function chaptersByExample(root) {
  const manual = path.join(root, 'docs/manual');
  const runs = new Map();
  for (const section of readdirSync(manual)) {
    const dir = path.join(manual, section);
    if (!statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .sort()) {
      const text = readFileSync(path.join(dir, file), 'utf8');
      const { data } = parseFrontmatter(text, `${section}/${file}`);
      for (const match of text.matchAll(/<!-- run: ([a-z0-9-]+) -->/g)) {
        const list = runs.get(match[1]) ?? [];
        list.push({ link: `../${section}/${file}`, title: data.title });
        runs.set(match[1], list);
      }
    }
  }
  return runs;
}

/** Which `services` field each module is bound from, read out of `engineImplementations`. */
function servicesByModule(root) {
  const src = path.join(root, 'packages/script/src');
  const names = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry.endsWith('.ts') && !entry.endsWith('.test.ts')) {
        for (const m of readFileSync(full, 'utf8').matchAll(
          /export const (\w+)_MODULE = '([^']+)'/g,
        ))
          names.set(m[1], m[2]);
      }
    }
  };
  walk(src);
  const host = readFileSync(path.join(src, 'host.ts'), 'utf8');
  const services = new Map();
  for (const m of host.matchAll(
    /if \(services\.(\w+) !== undefined\)\s*\{?\s*map\[(\w+)_MODULE\]/g,
  )) {
    const module = names.get(m[2]);
    if (module !== undefined) services.set(module, m[1]);
  }
  return services;
}

/** The first sentence of a capability's doc, which is what a table row has room for. */
function firstSentence(doc) {
  const flat = String(doc ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  const end = flat.search(/\.(\s|$)/);
  return end < 0 ? flat : flat.slice(0, end + 1);
}

const cell = (text) => String(text).replaceAll('|', '\\|');

/** A heading's anchor as the site makes it: GitHub's slug, so `drift/2d` is `#drift2d`. */
const anchorOf = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
    .replace(/\s/g, '-');

/** Every module a script can import, what each holds, and every function in it. */
function scriptReach(root) {
  const file = JSON.parse(
    readFileSync(path.join(root, 'packages/script/capabilities.json'), 'utf8'),
  );
  const all = file.capabilities;
  /* The enums each module declares: an engine answer that is one of a few things. */
  const enums = new Map();
  for (const type of file.types) {
    if (type.variants === undefined) continue;
    const list = enums.get(type.module) ?? [];
    list.push(type);
    enums.set(type.module, list);
  }
  const grouped = new Map();
  for (const fn of all) {
    const list = grouped.get(fn.module) ?? [];
    list.push(fn);
    grouped.set(fn.module, list);
  }
  /* The language's modules first, then the engine's, each alphabetically. */
  const modules = new Map(
    [...grouped].sort(
      ([a], [b]) =>
        Number(a.startsWith('drift/')) - Number(b.startsWith('drift/')) || a.localeCompare(b),
    ),
  );
  const services = servicesByModule(root);
  const runs = chaptersByExample(root);
  const users = new Map();
  const examples = path.join(root, 'examples');
  for (const dir of readdirSync(examples).sort()) {
    const full = path.join(examples, dir);
    if (!statSync(full).isDirectory()) continue;
    for (const file of readdirSync(full).filter((f) => f.endsWith('.drs'))) {
      const text = readFileSync(path.join(full, file), 'utf8');
      for (const module of modules.keys()) {
        if (!text.includes(`from "${module}"`)) continue;
        const list = users.get(module) ?? new Set();
        list.add(dir);
        users.set(module, list);
      }
    }
  }

  const out = [];
  const total = all.length;
  out.push(
    `${modules.size} modules and ${total} functions, written from \`capabilities.json\` by \`npm run manual:sync\`.`,
  );
  out.push('');
  out.push('| Module | Functions | Deterministic | Bound from |');
  out.push('|---|---|---|---|');
  for (const [module, fns] of modules) {
    const det = fns.filter((f) => f.deterministic).length;
    const from = module.startsWith('std/')
      ? 'the language'
      : services.has(module)
        ? `\`services.${services.get(module)}\``
        : 'arguments';
    out.push(`| [\`${module}\`](#${anchorOf(module)}) | ${fns.length} | ${det} | ${from} |`);
  }
  for (const [module, fns] of modules) {
    out.push('');
    out.push(`### ${module}`);
    out.push('');
    const effects = [...new Set(fns.flatMap((f) => f.effects))].sort();
    const shown = [...(users.get(module) ?? [])].flatMap((example) => runs.get(example) ?? []);
    const unique = [...new Map(shown.map((c) => [c.link, c])).values()].sort((a, b) =>
      a.title.localeCompare(b.title),
    );
    const from = module.startsWith('std/')
      ? 'Part of the language: every script may import it and no host binds it.'
      : services.has(module)
        ? `Bound when the host passes \`services.${services.get(module)}\` to \`bindModule\`; without it, an import of this module is refused at bind with a sentence saying so.`
        : 'Bound always: what each function acts on arrives as an argument the host passes in.';
    out.push(
      `${from} Effects: ${effects.map((e) => `\`${e}\``).join(', ')}.` +
        (unique.length === 0
          ? ''
          : ` Used by ${unique.map((c) => `[${c.title}](${c.link})`).join(', ')}.`),
    );
    for (const type of enums.get(module) ?? []) {
      out.push('');
      out.push(`\`${type.name}\`: ${type.variants.map((v) => `\`${v}\``).join(', ')}. ${type.doc}`);
    }
    out.push('');
    out.push('| Function | Signature | Deterministic | What it does |');
    out.push('|---|---|---|---|');
    for (const fn of fns) {
      out.push(
        `| \`${fn.name}\` | \`${cell(fn.signature)}\` | ${fn.deterministic ? 'yes' : 'no'} | ${cell(firstSentence(fn.doc))} |`,
      );
    }
  }
  return out.join('\n');
}

/* What a field may hold, in a reader's words. */
const HOLDS = {
  integer: 'whole number',
  toggle: 'true or false',
  color: '`#rrggbb`',
  vector: '`[x, y, z]`',
  points: 'a list of `[x, y, z]`',
  longtext: 'text',
  asset: 'a path under `assets/`',
  entity: 'a thing by id',
  prefab: 'a prefab by id',
  scene: 'a scene by id',
  timeline: 'a timeline by id',
  action: 'a button by name',
  variable: 'a variable by name',
  tag: 'a tag',
  hud: 'something on the screen, or a screen, by id',
  screen: 'a screen, by id',
  size: 'a number of pixels, `fit` or `grow`',
  property: '`component.field`',
  any: 'a number, text, true or false',
};

function holds(field) {
  if (field.kind === 'choice') return field.options.map((one) => `\`${one.value}\``).join(', ');
  const range =
    field.min === undefined
      ? field.max === undefined
        ? ''
        : `, up to ${field.max}`
      : field.max === undefined
        ? `, from ${field.min}`
        : `, ${field.min} to ${field.max}`;
  return `${HOLDS[field.kind] ?? field.kind}${range}${field.unit === undefined ? '' : ` (${field.unit})`}`;
}

/** What a field is where nothing is said. One that the theme answers for is the theme's. */
const starts = (field) => {
  if (field.theme !== undefined) return `the theme’s \`${field.theme}\``;
  return field.default === null || field.default === ''
    ? 'nothing'
    : `\`${cell(JSON.stringify(field.default))}\``;
};

const fieldTable = (fields) => [
  '| Field | Holds | Starts as | What it does |',
  '|---|---|---|---|',
  ...fields.map(
    (field) =>
      `| \`${field.name}\` | ${cell(holds(field))} | ${starts(field)} | ${cell(field.help)} |`,
  ),
];

/** The kinds of one table, each under a heading with its fields. */
const kindTables = (kinds, title) =>
  kinds
    .flatMap((kind) => [
      `### ${title(kind)}`,
      '',
      kind.help,
      '',
      ...(kind.fields.length === 0 ? ['It has no fields.'] : fieldTable(kind.fields)),
      '',
    ])
    .join('\n')
    .trimEnd();

/** The steps of a rule are short, and one table holds them all. */
const stepTable = (steps) =>
  [
    '| Type | What it is | Fields |',
    '|---|---|---|',
    ...steps.map(
      (step) =>
        `| \`${step.type}\` | ${cell(`${step.label}. ${step.help}`)} | ${step.fields.map((field) => `\`${field.name}\``).join(', ') || 'none'} |`,
    ),
  ].join('\n');

/**
 * The studio's keys, read from where they are given to it. Its commands are made by a running studio, so their names and keys
 * are taken from the source as it is written: one command to a block, its name first.
 */
function studioShortcuts(root) {
  const rows = [];
  for (const [file, inside] of [
    ['editor/src/studio/workbench.ts', 6],
    ['editor/src/studio/studio.ts', 10],
  ]) {
    const source = readFileSync(path.join(root, file), 'utf8');
    for (const block of source.split(new RegExp(`\\n {${inside}}\\{\\n`)).slice(1)) {
      const name = /^\s*name: (?:'([^']+)'|([A-Z]+)),/.exec(block);
      const own = block.split(new RegExp(`\\n {${inside}}\\},`))[0];
      const keys = /\bkeys: '([^']+)'/.exec(own);
      if (name === null || keys === null) continue;
      const said = name[1] ?? new RegExp(`const ${name[2]} = '([^']+)'`).exec(source)?.[1];
      if (said === undefined) throw new Error(`${file}: the command ${name[2]} has no name`);
      const also = /\balso: '([^']+)'/.exec(own)?.[1];
      const write = (one) => `\`${one.replace('Mod', 'Ctrl')}\``;
      rows.push(`| ${said} | ${write(keys[1])}${also === undefined ? '' : ` or ${write(also)}`} |`);
    }
  }
  if (rows.length < 20) throw new Error(`only ${rows.length} of the studio's keys were found`);
  return ['| To | Press |', '| --- | --- |', ...rows].join('\n');
}

/** Every command of `npx driftengine` by what somebody wants, as its own `--help` has them: a command that is new is in the manual on the day it is added. */
function commands() {
  const groups = [...new Set(TASKS.map(({ group }) => group))];
  const cell = (text) => text.replaceAll('|', '\\|');
  return groups
    .flatMap((group) => [
      `**${group}**`,
      '',
      '| Command | What it does |',
      '| --- | --- |',
      ...TASKS.filter((task) => task.group === group).map(
        ({ name, about }) => `| \`${name}\` | ${cell(about)} |`,
      ),
      '',
    ])
    .slice(0, -1)
    .join('\n');
}

export const GENERATORS = {
  commands,
  'script-reach': scriptReach,
  'game-components': () => kindTables(COMPONENTS, (kind) => `${kind.label} (\`${kind.type}\`)`),
  'game-when': () => stepTable(WHENS),
  'game-if': () => stepTable(IFS),
  'game-do': () => stepTable(DOS),
  'game-screen': () => kindTables(HUD, (kind) => `${kind.label} (\`${kind.type}\`)`),
  'game-shows': () => fieldTable(SCREEN.fields).join('\n'),
  'game-parts': () => kindTables(NODES, (kind) => `${kind.label} (\`${kind.type}\`)`),
  'game-theme': () => fieldTable(THEME.fields).join('\n'),
  'game-world': () => fieldTable(WORLD.fields).join('\n'),
  'game-settings': () => fieldTable(SETTINGS.fields).join('\n'),
  'studio-shortcuts': studioShortcuts,
};
