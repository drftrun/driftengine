/**
 * The generated WGSL is stored once, folded and cut. What must hold is that no step changes what a shader
 * means: a load is moved only over statements that cannot write what it read, two things are never given
 * one name, and a line is left out of a cut only where the switches that are off would never run it.
 * `wgsl.ts` has naga read every result; these are the rules naga cannot see broken.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  assemble,
  compactItems,
  foldTemporaries,
  localNames,
  reachable,
  shortNames,
  storeShaders,
} from './wgsl/compact.mjs';
import { splitItems } from './wgsl/share.mjs';

const lines = (...text) => text.join('\n');

test('a function with a blank line inside it is one item', () => {
  const items = splitItems(
    'struct S {\n    u: vec4<f32>,\n}\n\nfn f() {\n    var a: f32;\n\n    return;\n}\n\nfn g() {\n}',
  );
  assert.equal(items.length, 3);
  assert.ok(items[1].includes('return;'));
});

test('A LOAD IS FOLDED INTO ITS ONE READ, and never past a statement that could write what it read', () => {
  const fold = (...body) =>
    foldTemporaries(lines('fn f() {', ...body, '}'), new Set(['f', 'shade']))
      .split('\n')
      .slice(1, -1);

  assert.deepEqual(fold('let _e1 = a;', 'let _e2 = b;', 'c = (_e1 + _e2);'), ['c = (a + b);']);
  /* An operator read by another keeps its brackets. */
  assert.deepEqual(fold('let _e1 = -(a);', 'c = -(_e1);'), ['c = -((-(a)));']);
  /* An assignment between, which may be to what was read. */
  assert.deepEqual(fold('let _e1 = a;', 'a = 2f;', 'c = _e1;'), [
    'let _e1 = a;',
    'a = 2f;',
    'c = _e1;',
  ]);
  /* A function of the module between, which may write anything; a builtin cannot. */
  assert.deepEqual(fold('let _e1 = a;', 'let _e2 = shade((&b));', 'c = (_e1 * _e2);'), [
    'let _e1 = a;',
    'let _e2 = shade((&b));',
    'c = (_e1 * _e2);',
  ]);
  assert.deepEqual(fold('let _e1 = a;', 'let _e2 = sin(b);', 'c = (_e1 * _e2);'), [
    'c = (a * sin(b));',
  ]);
  /* Into a block's own condition, and not into the block. */
  assert.deepEqual(fold('let _e1 = a;', 'if (_e1 > 0f) {', 'c = 1f;', '}'), [
    'if (a > 0f) {',
    'c = 1f;',
    '}',
  ]);
  assert.deepEqual(fold('let _e1 = a;', 'if b {', 'c = _e1;', '}'), [
    'let _e1 = a;',
    'if b {',
    'c = _e1;',
    '}',
  ]);
  /* Read twice is read once and kept. */
  assert.deepEqual(fold('let _e1 = a;', 'c = (_e1 * _e1);'), ['let _e1 = a;', 'c = (_e1 * _e1);']);
});

test('NAMES ARE SHORTER AND STILL EACH THEIR OWN, the overloads of one function told apart', () => {
  const one =
    'fn grain_u0028_vf3_u003b_() {\n}\n\nfn grain_u0028_f1_u003b_() {\n}\n\nfn main() {\n}';
  const other = 'var<private> fog: f32;\n\nfn fog_u0028_f1_u003b_() {\n}\n\nfn main() {\n}';
  const names = shortNames([one, other]);
  assert.equal(new Set(names.values()).size, 3);
  assert.deepEqual([...names.values()].sort(), ['fog_2', 'grain', 'grain_2']);

  /* A parameter named like a member, and a member access, are told apart, and a global is left. */
  assert.equal(
    localNames(
      'fn f(p_4: vec2<f32>) -> f32 {\n    var i_1: f32;\n    i_1 = p_4.x + glob_3.p_4;\n    return i_1;\n}',
    ),
    'fn f(_p: vec2<f32>) -> f32 {\n    var _i: f32;\n    _i = _p.x + glob_3.p_4;\n    return _i;\n}',
  );
});

/* A module with a switch used each way naga writes one: a block, a block with an else, a negation, and
   the first half of an `&&`, which comes out as a local tested on its own. */
const SWITCHED = [
  '@id(0) override GLOW: bool = true;\n@id(1) override RAIN: bool = true;',
  'var<private> out: f32;',
  'fn glow_u0028_() {\n    out = 1f;\n}',
  'fn plain_u0028_() {\n    out = 2f;\n}',
  'fn rain_u0028_() {\n    glow_u0028_();\n}',
  lines(
    'fn main() {',
    '    var wet: bool;',
    '    var both: f32;',
    '    if GLOW {',
    '        both = 3f;',
    '        glow_u0028_();',
    '    } else {',
    '        plain_u0028_();',
    '    }',
    '    wet = RAIN;',
    '    if RAIN {',
    '        wet = (out > 0f);',
    '    }',
    '    let _e9 = wet;',
    '    if _e9 {',
    '        rain_u0028_();',
    '    }',
    '    return;',
    '}',
  ),
].join('\n\n');

const storeOf = (wgsl, switches) =>
  storeShaders({ main: compactItems(wgsl, shortNames([wgsl])) }, switches);

test('A CUT KEEPS WHAT THE SWITCHES THAT ARE ON WOULD RUN, and the functions that is', () => {
  const store = storeOf(SWITCHED, ['GLOW', 'RAIN']);
  const cut = (...on) => assemble(store, store.tables.main, new Set(on));
  const has = (text, ...names) => names.filter((name) => text.includes(`fn ${name}(`));
  const all = ['glow', 'plain', 'rain', 'main'];

  assert.deepEqual(has(assemble(store, store.tables.main, null), ...all), all, 'whole');
  assert.deepEqual(has(cut(), ...all), ['plain', 'main']);
  assert.deepEqual(has(cut('GLOW'), ...all), ['glow', 'main']);
  /* Rain's own function calls glow's, which glow being off does not take away. */
  assert.deepEqual(has(cut('RAIN'), ...all), all);
  assert.deepEqual(has(cut('GLOW', 'RAIN'), ...all), ['glow', 'rain', 'main']);

  /* The frame of a block that always runs is gone, and so is a local only a dead block set. */
  const on = cut('GLOW');
  assert.ok(!on.includes('if GLOW'), on);
  assert.ok(on.includes('_both = 3f;'), on);
  assert.ok(!cut().includes('_both'), 'declared with the lines that use it');
  /* What each pipeline sets is still declared. */
  assert.ok(cut().includes('@id(1) override RAIN'));
});

test('A LOCAL THAT IS SET AGAIN IS NOT TAKEN FOR THE SWITCH IT STARTED AS', () => {
  const cutOf = (...body) => {
    const wgsl = [
      '@id(0) override GLOW: bool = true;',
      'fn shine_u0028_() {\n}',
      lines('fn main() {', '    var lit: bool;', '    lit = GLOW;', ...body, '}'),
    ].join('\n\n');
    const store = storeOf(wgsl, ['GLOW']);
    return assemble(store, store.tables.main, new Set());
  };
  const shines = ['    if lit {', '        shine_u0028_();', '    }'];

  assert.ok(!cutOf(...shines).includes('shine('), 'the control: nothing in between');
  assert.ok(
    cutOf('    if (uTime > 1f) {', '        lit = true;', '    }', ...shines).includes('shine();'),
    'a block it may have been set in',
  );
  /* And in a loop the line that sets it again runs before the one above it. */
  const inside = shines.map((line) => `    ${line}`);
  assert.ok(
    cutOf('    loop {', ...inside, '        lit = true;', '    }').includes('shine();'),
    'a loop that sets it after',
  );
});

test('two permutations that differ by a line share the rest of it', () => {
  const body = Array.from({ length: 200 }, (_, i) => `    out = ${i}f;`);
  const shader = (extra) => [
    'var<private> out: f32;',
    lines('fn main() {', ...body.slice(0, 90), ...extra, ...body.slice(90), '}'),
  ];
  const store = storeShaders({ a: shader([]), b: shader(['    out = 0.5f;']) }, []);
  const stored = store.texts.join('\n').length;
  const whole = assemble(store, store.tables.a, null).length;
  assert.ok(stored < whole * 1.5, `${stored} bytes hold two of ${whole}`);
  assert.equal(
    assemble(store, store.tables.b, null).split('\n').length,
    assemble(store, store.tables.a, null).split('\n').length + 1,
  );
});

test('THE COPY A PAGE RUNS ASSEMBLES WHAT THE GENERATOR CHECKED, for every lit permutation', async () => {
  const { FLAT_FRAG } = await import('../packages/core/src/render/shaders/generated/flat.wgsl.ts');
  const source = readFileSync(
    new URL('../packages/core/src/render/shaders/generated/flat.wgsl.ts', import.meta.url),
    'utf8',
  );
  const store = JSON.parse(/const STORE: ShaderStore =\s*(\{[\s\S]*?\});\n/.exec(source)[1]);
  const tables = [...source.matchAll(/^ {2}"([^"]+)": (\[[\d,]+\]),$/gm)].slice(0, 16);
  assert.equal(tables.length, 16);
  for (const [, variant, table] of tables) {
    for (const on of [new Set(), new Set(['LAYERED', 'MODEL_SKIN']), new Set(['GLASS_SHADOWS'])]) {
      assert.equal(FLAT_FRAG.cut(variant, on), assemble(store, JSON.parse(table), on), variant);
    }
  }
});

test('NOTHING IS LEFT BEHIND AN EXIT, and a loop is left its continuing, which is not', () => {
  const left = (...text) => reachable(text);
  assert.deepEqual(left('fn f() {', 'return a;', 'b = 1;', 'return b;', '}'), [
    'fn f() {',
    'return a;',
    '}',
  ]);
  /* Over the blocks in between, and no further than the end of its own. */
  assert.deepEqual(left('if x {', 'return a;', 'if y {', 'b = 1;', '}', '}', 'return b;'), [
    'if x {',
    'return a;',
    '}',
    'return b;',
  ]);
  /* Both ways out of an `if`, and only where both are. */
  assert.deepEqual(left('if x {', 'return a;', '} else {', 'return b;', '}', 'return c;'), [
    'if x {',
    'return a;',
    '} else {',
    'return b;',
    '}',
  ]);
  const one = ['if x {', 'return a;', '} else {', 'b = 1;', '}', 'return c;'];
  assert.deepEqual(reachable(one), one);
  assert.deepEqual(
    left(
      'loop {',
      'if x {',
      'break;',
      '}',
      'continue;',
      'b = 1;',
      'continuing {',
      'i = (i + 1i);',
      '}',
      '}',
    ),
    ['loop {', 'if x {', 'break;', '}', 'continue;', 'continuing {', 'i = (i + 1i);', '}', '}'],
  );
});

/**
 * Read as text, so that a shader that would not end is found here. One did not, its counter's step taken
 * for code behind a `continue`, and the first thing to notice was a desktop whose GPU had hung.
 */
test('EVERY LOOP OF EVERY CUT CAN END, and no cut has code a browser would call unreachable', async () => {
  const path = '../packages/core/src/render/shaders/generated/flat.wgsl.ts';
  const { FLAT_FRAG, FLAT_VERT } = await import(path);
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const { needs } = JSON.parse(/const STORE: ShaderStore =\s*(\{[\s\S]*?\});\n/.exec(source)[1]);
  const switches = [...new Set(needs.flatMap((need) => need.match(/(?<=[+-])\w+/g) ?? []))];
  assert.ok(switches.length > 20, `${switches.length} switches found`);
  const asked = [
    [],
    switches,
    ...switches.map((one) => [one]),
    ...switches.map((one) => switches.filter((other) => other !== one)),
  ];
  let loops = 0;
  for (const shader of [FLAT_FRAG, FLAT_VERT]) {
    for (const variant of Object.keys(shader.whole)) {
      for (const on of asked) {
        const text = shader.cut(variant, new Set(on)).split('\n');
        const where = `${variant}, ${on.length < 4 ? on.join('+') : `${on.length} on`}`;
        const open = [];
        const loopAround = () => open.findLast((block) => block.opener === 'loop {');
        text.forEach((line, i) => {
          if (line.startsWith('}')) {
            const block = open.pop();
            if (block.opener === 'loop {') {
              loops += 1;
              assert.ok(block.steps && block.leaves, `${where}: a loop that cannot end`);
            }
          }
          if (line === 'continuing {') loopAround().steps = true;
          if (line.endsWith('{')) open.push({ opener: line, steps: false, leaves: false });
          if (/^(break|return\b.*);$/.test(line) && loopAround()) loopAround().leaves = true;
          if (!/^(return\b.*|break|continue);$/.test(line)) return;
          const next = text[i + 1] ?? '}';
          assert.ok(
            next.startsWith('}') || next === 'continuing {',
            `${where}: ${next} behind ${line}`,
          );
        });
      }
    }
  }
  assert.ok(loops > 5000, `${loops} loops read`);
});
