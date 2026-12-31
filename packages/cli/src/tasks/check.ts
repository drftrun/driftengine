import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { beside, inOrder, toldBy, toldInLines } from '../checks/rounds.ts';
import type { Known, Told, Went } from '../checks/rounds.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

const CHECKS = 'driftengine.checks.json';
const KNOWN = 'driftengine.known.json';
const WENT = '.driftengine/checks.json';

interface Check {
  /** One of these tasks with its options, or any command there is. */
  readonly run: string;
  /** What a line begins with that tells a fault, for a command that is none of ours: a pattern. */
  readonly faults?: string;
}

const read = <T>(file: string, or: T): T => {
  if (!existsSync(file)) return or;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (error) {
    throw new Refusal(`${path.basename(file)} is no JSON: ${(error as Error).message}`);
  }
};

/** One of them, to its end. A task of ours is asked for JSON. */
function ran(root: string, { run, faults }: Check, isOurs: boolean): Promise<Told> {
  const own = [process.execPath, ...process.execArgv, process.argv[1] ?? '']
    .map((one) => JSON.stringify(one))
    .join(' ');
  const command = isOurs ? `${own} ${run} --json` : run;
  return new Promise((resolve, reject) => {
    const child = spawn(command, { cwd: root, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let [out, all] = ['', ''];
    child.stdout.on('data', (part: Buffer) => {
      out += part.toString();
      all += part.toString();
    });
    child.stderr.on('data', (part: Buffer) => (all += part.toString()));
    child.on('error', reject);
    child.on('close', (code) => {
      if (isOurs)
        try {
          resolve(toldBy(JSON.parse(out)));
          return;
        } catch {
          /* It refused before it had anything to say, and what it said of that is in words. */
        }
      resolve(toldInLines(all, code ?? 1, faults));
    });
  });
}

export const check = defineTask({
  name: 'check',
  about: "All of a project's checks, until one finds something new",
  takes: '',
  examples: [
    'driftengine check',
    'driftengine check --only walks --only doors',
    'driftengine check --all --learn',
  ],
  notes: [
    `They are in ${CHECKS}: { "walks": "watch --act walk --bare", "doors": "node tools/doors.mjs" }. Each is one of these tasks with its options, or any command there is.`,
    `It stops at the first that finds what nobody knew of. --learn keeps what is found as known, in ${KNOWN}, and from then on it is counted and not stopped at. A fault is the same one whatever its numbers are.`,
    'Of any other command a fault is a line that begins with ×, FAIL, not ok, fault: or error:, or with what { "run": "…", "faults": "^off by" } says; and its last line where it failed and none does.',
    'The one that found something new the last time goes first, and then the quickest.',
  ],
  options: {
    only: { kind: 'many', about: 'These of them, by name' },
    all: { kind: 'flag', about: 'All of them, whatever is found' },
    learn: { kind: 'flag', about: 'Keep all that is found as known, and forget what is gone' },
  },
  async run({ options, root }) {
    const said = read<Record<string, string | Check>>(path.join(root, CHECKS), {});
    const checks = new Map(
      Object.entries(said).map(([name, one]) => [
        name,
        typeof one === 'string' ? { run: one } : one,
      ]),
    );
    if (checks.size === 0)
      throw new Refusal(`This project has no checks`, {
        fix: `Write ${CHECKS}: { "walks": "watch --act walk --bare" }`,
      });
    for (const name of options.only ?? [])
      if (!checks.has(name))
        throw new Refusal(`There is no check "${name}"`, {
          fix: `There are ${[...checks.keys()].join(', ')}`,
        });
    const { TASKS } = await import('./index.ts');
    const ours = new Set(TASKS.map(({ name }) => name));
    const isLearning = options.learn === true;
    const goesOn = options.all === true || isLearning;
    const known: Record<string, readonly string[]> = { ...read<Known>(path.join(root, KNOWN), {}) };
    const went: Record<string, Went[string]> = { ...read<Went>(path.join(root, WENT), {}) };
    const rows: {
      name: string;
      seconds: number;
      fresh: string[];
      known: number;
      gone: string[];
    }[] = [];
    const names = inOrder(options.only ?? [...checks.keys()], went);
    for (const name of names) {
      const one = checks.get(name) as Check;
      const from = performance.now();
      const told = await ran(root, one, ours.has(one.run.trim().split(/\s+/)[0] ?? ''));
      const seconds = (performance.now() - from) / 1000;
      const { fresh, gone } = beside(told.faults, known[name]);
      const old = told.faults.length - fresh.length;
      rows.push({ name, seconds, fresh, known: old, gone });
      went[name] = { seconds, isNew: fresh.length > 0 && !isLearning };
      if (isLearning) {
        if (told.faults.length > 0) known[name] = told.faults;
        else delete known[name];
      }
      say(
        `${fresh.length > 0 ? 'NEW ' : 'ok  '} ${name}, ${seconds.toFixed(1)} s${old > 0 ? `, ${old} that ${old === 1 ? 'is' : 'are'} known` : ''}`,
      );
      for (const line of fresh) warn(`  ${line}`);
      for (const line of isLearning ? [] : gone) say(`  gone: ${line}`);
      if (fresh.length > 0 && !goesOn) break;
    }
    writeWhole(path.join(root, WENT), Buffer.from(JSON.stringify(went)));
    if (isLearning)
      writeWhole(path.join(root, KNOWN), Buffer.from(`${JSON.stringify(known, null, 2)}\n`));
    const [found, left] = [
      rows.filter(({ fresh }) => fresh.length > 0),
      names.length - rows.length,
    ];
    say(
      isLearning
        ? `Kept as known: ${rows.reduce((sum, row) => sum + row.fresh.length + row.known, 0)}, in ${KNOWN}`
        : found.length === 0
          ? `Nothing new in ${rows.length} checks`
          : `Something new in ${found.map(({ name }) => name).join(', ')}${left > 0 ? `, and ${left} not run yet` : ''}`,
    );
    return { ok: isLearning || found.length === 0, checks: rows, left };
  },
});
