import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { readArgs } from './args.ts';
import { listOf, runCommand, runTask, type Out } from './run.ts';
import { wrongIn } from './tasks/uiCheck.ts';
import { type Options, Refusal, defineTask, helpOf, schemaOf } from './task.ts';
import { TASKS } from './tasks/index.ts';
import { made } from './cache.ts';
import { say, warn } from './voice.ts';

const greet = defineTask({
  name: 'greet',
  about: 'Say hello to somebody',
  takes: '<name>',
  examples: ['driftengine greet Ada --times 2'],
  options: {
    times: { kind: 'number', about: 'How often', least: 1 },
    loud: { kind: 'flag', about: 'In capitals' },
    tone: { kind: 'choice', of: ['warm', 'cool'], about: 'How it sounds' },
    out: { kind: 'text', short: 'o', about: 'Where to' },
    also: { kind: 'many', about: 'Somebody else too' },
    lod: { kind: 'number', about: 'With a number or without', bare: true },
  },
  run({ given, options }) {
    if (given[0] === undefined)
      throw new Refusal('Nobody was named', { fix: 'driftengine greet Ada' });
    if (given[0] === 'nobody')
      throw new Refusal('nobody cannot be greeted', { where: 'the list', fix: 'Name somebody' });
    if (given[0] === 'boom') throw new TypeError('x is not a function');
    say(`hello ${given[0]}`);
    if (options.loud === true) warn('that was loud');
    return { times: options.times ?? 1, also: options.also ?? [], lod: options.lod ?? null };
  },
});

async function run(...args: string[]): Promise<{ code: number; out: string[]; err: string[] }> {
  const out: string[] = [];
  const err: string[] = [];
  const to: Out = { out: (line) => out.push(line), err: (line) => err.push(line) };
  const code = await runCommand(args, to, [
    { name: 'greet', about: greet.about, load: () => Promise.resolve(greet) },
  ]);
  return { code, out, err };
}

describe('a task', () => {
  it('ONE DECLARATION IS THE COMMAND, ITS HELP AND WHAT AN AGENT IS TOLD OF IT', async () => {
    expect((await run('greet', 'Ada')).out).toEqual(['hello Ada']);
    const help = (await run('greet', '--help')).out.join('\n');
    for (const said of ['<name>', '--times', '--tone warm | cool', '-o, --out', 'Say hello'])
      expect(help).toContain(said);
    expect(help).toBe(helpOf(greet));
    const schema = schemaOf(greet) as { properties: Record<string, { type: string }> };
    expect(schema.properties.times?.type).toBe('number');
    expect(schema.properties.loud?.type).toBe('boolean');
    expect(schema.properties.also?.type).toBe('array');
  });

  it('WHAT WENT WRONG IS ONE SENTENCE WITH THE PLACE AND WHAT TO DO, and a code that says it did', async () => {
    const refused = await run('greet', 'nobody');
    expect(refused.code).toBe(1);
    expect(refused.err).toEqual(['nobody cannot be greeted (the list). Name somebody.']);
    /* A fault of the tool's own is told apart from something the caller can mend. */
    const broken = await run('greet', 'boom');
    expect(broken.code).toBe(70);
    expect(broken.err.join(' ')).toMatch(/x is not a function/);
  });

  it('SAYS THE SAME TO A PROGRAM: --json is one object, whether it went well or not', async () => {
    const went = await run('greet', 'Ada', '--times', '2', '--loud', '--json');
    expect(went.err).toEqual([]);
    expect(JSON.parse(went.out.join(''))).toEqual({
      task: 'greet',
      ok: true,
      said: ['hello Ada'],
      warnings: ['that was loud'],
      times: 2,
      also: [],
      lod: null,
    });
    const refused = await run('greet', 'nobody', '--json');
    expect(refused.code).toBe(1);
    expect(JSON.parse(refused.out.join(''))).toMatchObject({
      task: 'greet',
      ok: false,
      error: { what: 'nobody cannot be greeted', where: 'the list', fix: 'Name somebody' },
    });
  });

  it('REFUSES AN OPTION IT DOES NOT HAVE, and names the nearest one it has', async () => {
    const said = await run('greet', 'Ada', '--time', '2');
    expect(said.code).toBe(2);
    expect(said.err[0]).toMatch(/--time\b.*--times/);
    expect((await run('greet', 'Ada', '--times', 'x')).err[0]).toMatch(/--times.*number.*"x"/);
    expect((await run('greet', 'Ada', '--times', '0')).err[0]).toMatch(/--times.*1/);
    expect((await run('greet', 'Ada', '--tone', 'hot')).err[0]).toMatch(/warm.*cool/);
    expect((await run('greet', 'Ada', '--out')).err[0]).toMatch(/--out/);
    expect((await run('gret')).err[0]).toMatch(/gret.*greet/);
  });

  it('TAKES AN OPTION IN ANY PLACE AND IN BOTH SPELLINGS, more than once where it may, and with no number where it may have none', async () => {
    const json = async (...args: string[]): Promise<Record<string, unknown>> =>
      JSON.parse((await run('greet', ...args, '--json')).out.join(''));
    expect(await json('--times=3', 'Ada', '--also', 'Bo', '--also', 'Cy')).toMatchObject({
      times: 3,
      also: ['Bo', 'Cy'],
    });
    expect((await json('--lod', '-o', 'x', 'Ada')).lod).toBe(true);
    expect((await json('Ada', '--lod', '40')).lod).toBe(40);
  });
});

describe('the list of tasks', () => {
  it('EVERY TASK LOADS, IS CALLED WHAT THE LIST CALLS IT, and says how it is used', async () => {
    for (const { name, about, load } of TASKS) {
      const task = await load();
      expect(task.name).toBe(name);
      expect(task.about).toBe(about);
      expect(about.length, `${name} in one line of the list`).toBeLessThan(80);
      expect(task.examples.length, name).toBeGreaterThan(0);
      for (const example of task.examples) expect(example).toContain(`driftengine ${name}`);
    }
    expect(new Set(TASKS.map((task) => task.name)).size).toBe(TASKS.length);
  });

  it('IS READ BY WHAT SOMEBODY WANTS: each under one heading, and every heading once', () => {
    const lines = listOf(TASKS).split('\n');
    const headings = lines.filter((line) => /^[A-Z]/.test(line));
    expect(headings).toEqual([...new Set(TASKS.map(({ group }) => group))]);
    expect(headings).toHaveLength(8);
    const at = (text: string): number => lines.findIndex((line) => line.startsWith(text));
    expect(at('  shoot ')).toBeGreaterThan(at('A running game'));
    expect(at('  shoot ')).toBeLessThan(at('Models'));
    expect(at('  bake ')).toBeGreaterThan(at('Models'));
  });
});

describe('what was made before', () => {
  const home = mkdtempSync(path.join(tmpdir(), 'made-'));
  afterAll(() => rmSync(home, { recursive: true, force: true }));

  it('IS MADE AGAIN ONLY WHEN WHAT IT WAS MADE FROM CHANGED: a file, a setting or the tool', async () => {
    const file = path.join(home, 'in.txt');
    writeFileSync(file, 'one');
    let times = 0;
    const make = (setting: number, version = 'v1'): Promise<Uint8Array> =>
      made(home, 'thing', { files: [file], settings: { setting }, version }, () => {
        times += 1;
        return Promise.resolve(new TextEncoder().encode(`made ${times}`));
      });
    await make(1);
    expect(new TextDecoder().decode(await make(1))).toBe('made 1');
    expect(times).toBe(1);
    writeFileSync(file, 'two');
    await make(1);
    expect(times).toBe(2);
    await make(2);
    await make(2, 'v2');
    expect(times).toBe(4);
  });
});

it('A LIST TAKES ALL THAT FOLLOWS UNTIL THE NEXT OPTION, and may be told in parts', () => {
  const { options } = greet as unknown as { options: Options };
  expect(readArgs(['Ada', '--also', 'Bo', 'Cy', '--loud', '--also=Di', 'Ed'], options)).toEqual({
    given: ['Ada', 'Ed'],
    options: { also: ['Bo', 'Cy', 'Di'], loud: true },
  });
  expect(() => readArgs(['Ada', '--also', '--loud'], options)).toThrow(/--also takes one or more/);
});

it('SAYS WHAT IS WRONG WITH A SCREEN, and not that a button lies on its own panel', () => {
  const box = (
    name: string,
    x: number,
    y: number,
    width: number,
    height: number,
    more: object = {},
  ) => ({ name, x, y, width, height, ...more });
  const panel = box('panel', 10, 10, 300, 200, { text: 'Paused' });
  const fine = box('go on', 40, 60, 120, 48, { isPressed: true, text: 'Go on', inside: 'panel' });
  expect(wrongIn([panel, fine], 360, 640, 44)).toEqual([]);
  const says = (boxes: Parameters<typeof wrongIn>[0]): string[] =>
    wrongIn(boxes, 360, 640, 44).map((one) => one.says);
  expect(
    says([
      panel,
      fine,
      box('quit', 150, 70, 120, 48, { isPressed: true, text: 'Quit', inside: 'panel' }),
    ]),
  ).toEqual(['"go on" (Go on) and "quit" (Quit) lie on each other, 10 by 38 pixels']);
  expect(says([box('small', 5, 5, 30, 20, { isPressed: true })])[0]).toMatch(
    /30 by 20, and a finger needs 44/,
  );
  expect(says([box('wide', 300, 5, 90, 50)])[0]).toMatch(
    /past the edge of the screen by 30 pixels/,
  );
  expect(says([box('label', 5, 5, 60, 20, { text: 'Einstellungen', textWidth: 91 })])[0]).toMatch(
    /31 pixels larger than its place/,
  );
});

it('WHAT A TOOL LEAVES IN A PROJECT IS NOTHING ITS HISTORY SEES, and a word of the project’s own about that folder stays', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'own-folder-'));
  const leaves = defineTask({
    name: 'leaves',
    about: 'Leaves something',
    takes: '',
    examples: [],
    options: {},
    run: () => {
      mkdirSync(path.join(root, '.driftengine'), { recursive: true });
      writeFileSync(path.join(root, '.driftengine', 'found.json'), '{}');
    },
  });
  const nothing = defineTask({
    name: 'nothing',
    about: 'Looks',
    takes: '',
    examples: [],
    options: {},
    run: () => undefined,
  });
  const run = (task: typeof leaves | typeof nothing) =>
    runTask(task as never, { given: [], options: {}, root });
  await run(nothing);
  expect(existsSync(path.join(root, '.driftengine'))).toBe(false);
  await run(leaves);
  const said = path.join(root, '.driftengine', '.gitignore');
  expect(readFileSync(said, 'utf8')).toBe('*\n');
  writeFileSync(said, '*\n!shots.json\n');
  await run(leaves);
  expect(readFileSync(said, 'utf8')).toBe('*\n!shots.json\n');
});
