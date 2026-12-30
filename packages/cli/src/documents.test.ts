import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MOTIONS } from '@driftengine/game';
import { describe, expect, it } from 'vitest';
import { readArgs } from './args.ts';
import { EMPTY, STEPS, allDone, stepNamed } from './model/steps.ts';
import { handsAt } from './model/disk.ts';
import { checked } from './model/step.ts';
import type { Told } from './model/step.ts';
import { TASKS } from './tasks/index.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');

/** Every document somebody learns the command from: the manual, the guides, the packages' own pages and what an agent is given. */
function documents(): string[] {
  const under = (folder: string): string[] =>
    readdirSync(path.join(ROOT, folder), { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.md') && !name.includes('node_modules'))
      .map((name) => path.join(folder, name));
  const packages = readdirSync(path.join(ROOT, 'packages')).map(
    (name) => `packages/${name}/README.md`,
  );
  return [
    'README.md',
    ...under('docs/manual'),
    'docs/HANDBOOK.md',
    'docs/FORMAT.md',
    ...under('skills'),
    ...packages,
  ].filter((file) => existsSync(path.join(ROOT, file)));
}

/** A line as a shell takes it apart, as far as documents go: words, and what stands in quotes. */
const wordsOf = (line: string): string[] =>
  [...line.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g)].map(
    ([, double, single, bare]) => double?.replaceAll('\\"', '"') ?? single ?? bare ?? '',
  );

describe('what is written about the command', () => {
  it('IS WHAT IT TAKES: every line that somebody would copy names a task there is, with options it has', async () => {
    const wrong: string[] = [];
    let read = 0;
    for (const file of documents())
      for (const [i, line] of readFileSync(path.join(ROOT, file), 'utf8').split('\n').entries()) {
        const [, said] = /^\s*(?:npx )?driftengine ([a-z][^#`|]*)/.exec(line) ?? [];
        if (said === undefined) continue;
        const [name, ...rest] = wordsOf(said.trim());
        const listed = TASKS.find((task) => task.name === name);
        if (listed === undefined) {
          wrong.push(`${file}:${i + 1}: there is no task "${name}"`);
          continue;
        }
        read += 1;
        try {
          readArgs(
            rest.filter((word) => word !== '--json' && word !== '--help'),
            (await listed.load()).options,
          );
        } catch (error) {
          wrong.push(`${file}:${i + 1}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    expect(wrong).toEqual([]);
    expect(read).toBeGreaterThan(10);
  });

  it('A RECIPE IN IT IS ONE THAT WORKS: gone through where it begins with nothing, and each of its steps read where it begins with a file of somebody’s', async () => {
    const wrong: string[] = [];
    let gone = 0;
    for (const file of documents()) {
      const text = readFileSync(path.join(ROOT, file), 'utf8');
      for (const [, block] of text.matchAll(/^```json[^\n]*\n([\s\S]*?)^```/gm)) {
        if (!/"do":/.test(block ?? '')) continue;
        const where = `${file}:${text.slice(0, text.indexOf(block as string)).split('\n').length}`;
        try {
          const said = JSON.parse(block as string) as {
            from?: string;
            steps?: Told[];
            do?: unknown;
          };
          const { from, steps = [said as Told] } = said;
          /* A game's own rules have a "do" as well, with a list in it. */
          if (!steps.every((told) => typeof told.do === 'string')) continue;
          /* Somebody whole takes longer than all the others together, and has tests of its own. */
          const isShort = steps.every((told) => told.do !== 'person');
          if (from === undefined && 'steps' in said && isShort) {
            const model = await allDone(
              EMPTY,
              steps,
              handsAt(ROOT, ROOT, () => {}),
            );
            expect(model.meshes.length, where).toBeGreaterThan(0);
          } else for (const told of steps) checked(stepNamed(told.do), told);
          gone += 1;
        } catch (error) {
          wrong.push(`${where}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(gone).toBeGreaterThan(0);
  });

  it('SAYS WHAT IS INSTALLED FIRST on every page that has the command in it, since the name alone fetches nothing of ours', () => {
    const silent = documents().filter((file) => {
      const text = readFileSync(path.join(ROOT, file), 'utf8');
      return /(^|`)npx driftengine( |`|$)/m.test(text) && !text.includes('@driftengine/cli');
    });
    expect(silent).toEqual([]);
  });

  it('counts the engine’s own movements as many as there are', async () => {
    const page = readFileSync(path.join(ROOT, 'docs/manual/simulation/people-as-files.md'), 'utf8');
    const { notes = [] } = await TASKS.find(({ name }) => name === 'motion')!.load();
    const many = `own movements, ${Object.keys(MOTIONS).length} of them`;
    expect(page).toContain(many);
    expect(notes.join('\n')).toContain(many);
  });

  it('LEAVES NO STEP AND NO TASK OUT: the page about steps names every one, and so does the one to read before a tool is written', () => {
    const said = (file: string): string =>
      readFileSync(path.join(ROOT, 'docs/manual', file), 'utf8');
    const steps = said('content/models-by-steps.md');
    expect(STEPS.map(({ name }) => name).filter((name) => !steps.includes(`\`${name}\``))).toEqual(
      [],
    );
    const tools = said('tools/before-you-write-a-tool.md');
    expect(
      TASKS.map(({ name }) => name).filter((name) => !tools.includes(`driftengine ${name}`)),
    ).toEqual([]);
  });
});
