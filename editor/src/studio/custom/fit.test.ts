import { describe, expect, it } from 'vitest';
import { applyText } from '../code/text.ts';
import { literalEdits, looseValues } from '../code/values.ts';
import { lineDiff } from '../ui/diff.ts';
import { fitness } from './fit.ts';
import type { Finding } from './fit.ts';

const PLAYER = `/** Somebody who runs. */
import { Camera } from '@driftengine/core';

/** Found by trying. */
export const JUMP = {
  /** Metres. */
  height: 2.4,
  coyote: 0.1, // seconds
  down: -9.8,
  from: [0, 1, 0],
} as const;
const KEYS = { left: 'KeyA', right: 'KeyD' };
const SPEED = { run: 4, walk: BASE * 2 };
let moving = { a: 1, b: 2 };
export const eye = new Camera();
`;
const PACKAGE = `{
    "name": "runner",
    "dependencies": {
        "@driftengine/core": "^4.19.0",
        "gl-matrix": "^3.4.0"
    },
    "devDependencies": { "vite": "^8.0.0" }
}
`;
const facts = (texts: Record<string, string>, engine = '4.19.0') => ({
  texts,
  loose: looseValues(texts),
  engine,
});
const called = (found: readonly Finding[], id: string): Finding => {
  const one = found.find((each) => each.id.startsWith(id));
  if (one === undefined)
    throw new Error(`${id} is not among ${found.map((each) => each.id).join(', ')}`);
  return one;
};

describe('a check-up of a program', () => {
  it('FINDS THE NUMBERS SOMEBODY WOULD TURN, and not names, sums or what changes', () => {
    const [one, ...others] = looseValues({
      'src/player.ts': PLAYER,
      'src/player.test.ts': PLAYER,
      'tools/make.ts': PLAYER,
    });
    expect(others).toEqual([]);
    expect(one).toMatchObject({ path: 'src/player.ts', called: 'JUMP', title: 'Jump' });
    expect(one?.keys).toEqual(['height', 'coyote', 'down', 'from']);
  });

  it('GIVES THEM A NAME WHERE THEY STAND, every word round them kept, and the package that does it', () => {
    const texts = { 'package.json': PACKAGE, 'src/player.ts': PLAYER, 'tsconfig.json': '{}' };
    const { changes, after } = called(fitness(facts(texts)), 'values:');
    expect(changes?.['src/player.ts']).toBe(
      PLAYER.replace('JUMP = {', "JUMP = tunable('Jump', {")
        .replace('} as const;', '} as const);')
        .replace("core';\n", "core';\nimport { tunable } from '@driftengine/tools';\n"),
    );
    expect(changes?.['package.json']).toBe(
      PACKAGE.replace(
        '^4.19.0",\n',
        '^4.19.0",\n        "@driftengine/tools": "^4.19.0",\n',
      ).replace('{ "vite": "^8.0.0" }', '{\n        "vite": "^8.0.0"\n    }'),
    );
    expect(after).toBe('npm install');
    /* Once it has one, it is not found again. */
    const mended = { ...texts, ...changes };
    expect(fitness(facts(mended)).some((one) => one.id.startsWith('values:'))).toBe(false);

    /* And what is settled on is written where it stands. */
    const made = literalEdits(mended, 'Jump', {
      height: 3,
      coyote: 0.1,
      down: -12,
      from: [0, 2, 0],
    });
    expect(made?.path).toBe('src/player.ts');
    expect(applyText(mended['src/player.ts'], made?.edits ?? [])).toBe(
      mended['src/player.ts']
        .replace('height: 2.4', 'height: 3')
        .replace('down: -9.8', 'down: -12')
        .replace('[0, 1, 0]', '[0, 2, 0]'),
    );
    expect(literalEdits(mended, 'Dash', { speed: 1 })).toBeNull();
  });

  it('puts the import after what a file says of itself where it imports nothing', () => {
    const text = '// How it feels.\n\nexport const FEEL = { shake: 0.2, stop: 0.05 };\n';
    const { changes } = called(
      fitness(facts({ 'package.json': PACKAGE, 'src/feel.ts': text })),
      'values:',
    );
    expect(changes?.['src/feel.ts']).toBe(
      "// How it feels.\nimport { tunable } from '@driftengine/tools';\n\n\nexport const FEEL = tunable('Feel', { shake: 0.2, stop: 0.05 });\n",
    );
  });

  it('BRINGS THE ENGINE TO ONE VERSION, every part of it and nothing else', () => {
    const mixed = PACKAGE.replace(
      '"gl-matrix"',
      '"@driftengine/physics": "4.17.0",\n        "gl-matrix"',
    );
    const one = called(fitness(facts({ 'package.json': mixed })), 'one-engine');
    expect(one.changes?.['package.json']).toContain('"@driftengine/physics": "4.19.0"');
    expect(one.changes?.['package.json']).toContain('"gl-matrix": "^3.4.0"');
    const old = called(fitness(facts({ 'package.json': PACKAGE }, '4.20.0')), 'engine');
    expect(old.changes?.['package.json']).toContain('"@driftengine/core": "^4.20.0"');
  });

  it('a project with all of it is told nothing, and one that is none of ours neither', () => {
    const whole = {
      'package.json': JSON.stringify({
        scripts: { dev: 'vite', studio: 'driftengine-mcp studio' },
        dependencies: { '@driftengine/core': '^4.19.0' },
        devDependencies: { vite: '^8.0.0' },
      }),
      'tsconfig.json': '{}',
      '.mcp.json': '{}',
      'src/main.ts': 'export {};\n',
    };
    expect(fitness(facts(whole))).toEqual([]);
    expect(fitness(facts({ 'package.json': 'not JSON' }))).toEqual([]);
    const refusing = { ...whole, 'vite.config.ts': `headers: { 'X-Frame-Options': 'DENY' }` };
    expect(called(fitness(facts(refusing)), 'framed')).toMatchObject({ changes: null });
  });
});

it('a change is shown with the lines round it and no others', () => {
  const lines = Array.from({ length: 12 }, (_, i) => `line ${i}`);
  const after = lines.map((one, i) => (i === 6 ? 'another' : one)).join('\n');
  expect(lineDiff(lines.join('\n'), after).map((one) => `${one.kind} ${one.text}`)).toEqual([
    'gap ',
    'same line 4',
    'same line 5',
    'out line 6',
    'in another',
    'same line 7',
    'same line 8',
    'gap ',
  ]);
  expect(lineDiff('', 'a\n').map((one) => one.kind)).toEqual(['in']);
});
