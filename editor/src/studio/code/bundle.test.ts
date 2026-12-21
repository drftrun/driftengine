import { bundleCode, loadCode, sayError } from '@driftengine/game';
import type { Bundled, CodeBundle } from '@driftengine/game';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const made = (files: Record<string, string>): Bundled => bundleCode(ts, files);
const good = (files: Record<string, string>): CodeBundle => {
  const { bundle, problems } = made(files);
  if (bundle === null) throw new Error(JSON.stringify(problems));
  return bundle;
};
const ENGINE = {
  '@driftengine/core': () => Promise.resolve({ answer: 42 }),
  '@driftengine/nav': () => Promise.reject(new Error('nobody asked for this')),
};

describe('a game’s code as one module', () => {
  it('has none where there is no main', () => {
    expect(made({ 'code/other.ts': 'export const a = 1;' })).toEqual({
      bundle: null,
      problems: [],
    });
  });

  it('runs files that import files, data, text and the engine, and fetches only what it needs', async () => {
    const bundle = good({
      'code/main.ts': `import { answer } from '@driftengine/core';
import type { Grid } from '@driftengine/nav';
import levels from './data/levels.json';
import shader from './look/sky.wgsl?raw';
import { twice } from './math';
export default { components: [], said: [answer, twice(levels.first), shader] satisfies unknown[], grid: null as Grid | null };`,
      'code/math.ts': 'export const twice = (n: number): number => n * 2;',
      'code/data/levels.json': '{ "first": 4 }',
      'code/look/sky.wgsl': 'fn sky() -> f32 { return `${1}`; }',
    });
    expect(bundle.needs).toEqual(['@driftengine/core']);
    const code = (await loadCode(bundle, ENGINE)) as unknown as { said: unknown[] };
    expect(code.said).toEqual([42, 8, 'fn sky() -> f32 { return `${1}`; }']);
  });

  it('lets two files import each other', async () => {
    const bundle = good({
      'code/main.ts': `import { even } from './even.ts'; export default { said: even(5) };`,
      'code/even.ts': `import { odd } from './odd'; export const even = (n: number): boolean => n === 0 || odd(n - 1);`,
      'code/odd.ts': `import { even } from './even'; export const odd = (n: number): boolean => n !== 0 && even(n - 1);`,
    });
    const code = (await loadCode(bundle, ENGINE)) as unknown as { said: boolean };
    expect(code.said).toBe(false);
  });

  it('says where a mistake is, and makes nothing to run', () => {
    const { bundle, problems } = made({
      'code/main.ts': `import { a } from './missing';\nimport sky from './sky.wgsl';\nexport default { a, sky };`,
      'code/sky.wgsl': '',
    });
    expect(bundle).toBeNull();
    expect(problems.map((one) => [one.path, one.line, one.column])).toEqual([
      ['code/main.ts', 1, 20],
      ['code/main.ts', 2, 18],
    ]);
    const typo = made({ 'code/main.ts': 'const a = 1;\nexport default { a: };' });
    expect(typo.bundle).toBeNull();
    expect(typo.problems[0]?.line).toBe(2);
  });

  it('refuses a package the engine is not made of', async () => {
    const bundle = good({
      'code/main.ts': `import { x } from 'left-pad'; export default { x };`,
    });
    await expect(loadCode(bundle, ENGINE)).rejects.toThrow(/left-pad/);
  });

  it('brings an error back to the file and the line it was written on', async () => {
    const bundle = good({
      'code/main.ts': `import { open } from './door';\nexport default { scene: () => open(null) };`,
      'code/door.ts': `interface Door { readonly width: number }\n\ntype Way = 'in' | 'out';\n\nexport const open = (door: Door | null, way: Way = 'in'): string => {\n  const wide = (door as Door).width;\n  return way + wide;\n};`,
    });
    const code = await loadCode(bundle, ENGINE);
    let said = '';
    try {
      code.scene?.(null as never);
    } catch (error) {
      said = sayError(bundle, error);
    }
    expect(said).toMatch(/^code\/door\.ts:6:\d+ TypeError/);
  });
});

const shared = {
  'code/main.ts': [
    '/** What the boss does, and the secret door behind the waterfall. */',
    "import dice from 'dice';",
    '// TODO: ask Bo whether the second level is too hard',
    'const roll = (): number => dice() /* fair, honest */ + 1;',
    "export default { run() { return roll() + '//not a comment'.length; } };",
  ].join('\n'),
  'code/lib/dice/index.js':
    '/*! dice 1.0.0, MIT licence, see its folder */\n// four sides\nmodule.exports = () => 4;',
};

describe('what a game sends its players', () => {
  it('IS ITS CODE WITHOUT WHAT ITS MAKER WROTE TO THEMSELVES, and a library as it came, licence and all', () => {
    const own = bundleCode(ts, shared);
    const sent = bundleCode(ts, shared, new Map(), { forPlayers: true });
    expect(own.problems).toEqual([]);
    expect(sent.problems).toEqual([]);
    for (const said of ['secret door', 'TODO', 'fair, honest']) {
      expect([said, own.bundle?.code.includes(said)]).toEqual([said, true]);
      expect([said, sent.bundle?.code.includes(said)]).toEqual([said, false]);
    }
    expect(sent.bundle?.code).toContain("'//not a comment'");
    expect(sent.bundle?.code).toContain('dice 1.0.0, MIT licence');
    expect(sent.bundle?.code).toContain('// four sides');
    /* And it is made the same way every time, which is what lets the review page make it again and compare. */
    expect(bundleCode(ts, shared, new Map(), { forPlayers: true }).bundle?.code).toBe(
      sent.bundle?.code,
    );
  });
});
