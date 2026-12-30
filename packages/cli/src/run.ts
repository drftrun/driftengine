/**
 * One task run as a command, and its end as an exit code: 0 went well, 1 did not and says why, 2 was asked wrongly, 70 is a
 * fault of the tool's own. A program that reads `--json` gets one object in every one of those, on standard output.
 */
import { keepOutOfGit } from '@driftengine/core/scripts/ownFolder.mjs';
import { nearest, readArgs } from './args.ts';
import { Refusal, helpOf, type Answer, type Task } from './task.ts';
import { TASKS, type Listed } from './tasks/index.ts';
import { heardBy } from './voice.ts';

export interface Out {
  out(line: string): void;
  err(line: string): void;
}

export interface Ran {
  readonly ok: boolean;
  readonly code: number;
  readonly said: readonly string[];
  readonly warnings: readonly string[];
  readonly answer: Readonly<Record<string, unknown>>;
  readonly error?: { readonly what: string; readonly where?: string; readonly fix?: string };
}

/** Whether somebody wrote this error for whoever reads it, and not the language for whoever wrote the tool. */
const isSaid = (error: Error): boolean =>
  !/^(Type|Reference|Range|Syntax|URI|Eval|Aggregate|Assertion)Error/.test(error.name) &&
  (error as { code?: unknown }).code === undefined;

/** A task run for a program: everything it said, what it answered, and how it ended. It does not throw. */
export async function runTask(
  task: Task,
  call: {
    readonly given: readonly string[];
    readonly options: Readonly<Record<string, unknown>>;
    readonly root: string;
  },
  live?: Partial<{ say(line: string): void; warn(line: string): void }>,
): Promise<Ran> {
  const said: string[] = [];
  const warnings: string[] = [];
  const voice = {
    say: (line: string) => void (said.push(line), live?.say?.(line)),
    warn: (line: string) => void (warnings.push(line), live?.warn?.(line)),
  };
  try {
    const answer: Answer =
      (await heardBy(voice, async () => {
        try {
          return await task.run(call as never);
        } finally {
          keepOutOfGit(call.root);
        }
      })) ?? {};
    const { ok = true, ...rest } = answer;
    return { ok, code: ok ? 0 : 1, said, warnings, answer: rest };
  } catch (error) {
    /* The engine says what is wrong with a file in a plain `Error`, in whole sentences. The language's own are a fault. */
    if (error instanceof Refusal || (error instanceof Error && isSaid(error))) {
      const { message: what } = error;
      const { where, fix } = error instanceof Refusal ? error : new Refusal(what);
      return {
        ok: false,
        code: 1,
        said,
        warnings,
        answer: {},
        error: {
          what,
          ...(where === undefined ? {} : { where }),
          ...(fix === undefined ? {} : { fix }),
        },
      };
    }
    const what = error instanceof Error ? (error.stack ?? error.message) : String(error);
    return { ok: false, code: 70, said, warnings, answer: {}, error: { what } };
  }
}

/** Every task in a line of its own, under what it is for. */
export const listOf = (tasks: readonly Listed[]): string => {
  const wide = Math.max(...tasks.map((task) => task.name.length));
  return [
    'driftengine <task>',
    '',
    ...tasks.flatMap(({ name, about, group }, i) => [
      ...(group === undefined || group === tasks[i - 1]?.group ? [] : [group]),
      `  ${name.padEnd(wide)}  ${about}`,
      ...(group === tasks[i + 1]?.group ? [] : ['']),
    ]),
    ...(tasks.at(-1)?.group === undefined ? [''] : []),
    'driftengine <task> --help says what one takes. --json answers any of them with one JSON object.',
  ].join('\n');
};

/** The words of a command line, run; answers the exit code. */
export async function runCommand(
  words: readonly string[],
  to: Out,
  tasks: readonly Listed[] = TASKS,
  root: string = process.cwd(),
): Promise<number> {
  const [name, ...rest] = words;
  if (name === undefined || name === '--help' || name === '-h' || name === 'help') {
    const asked = name === 'help' ? tasks.find((task) => task.name === rest[0]) : undefined;
    to.out(asked === undefined ? listOf(tasks) : helpOf(await asked.load()));
    return name === undefined ? 2 : 0;
  }
  const json = rest.includes('--json');
  const fail = (code: number, error: Refusal): number => {
    const { message: what, where, fix } = error;
    if (json) to.out(JSON.stringify({ task: name, ok: false, error: { what, where, fix } }));
    else to.err(error.sentence);
    return code;
  };
  const listed = tasks.find((task) => task.name === name);
  if (listed === undefined) {
    const near = nearest(
      name,
      tasks.map((task) => task.name),
    );
    return fail(
      2,
      new Refusal(`There is no task "${name}"`, {
        fix: near === undefined ? 'driftengine --help lists them' : `Did you mean ${near}`,
      }),
    );
  }
  const task = await listed.load();
  const own = rest.filter((word) => word !== '--json');
  if (own.includes('--help') || own.includes('-h')) {
    to.out(helpOf(task));
    return 0;
  }
  let read;
  try {
    read = readArgs(own, task.options);
  } catch (error) {
    if (error instanceof Refusal) return fail(2, error);
    throw error;
  }
  const ran = await runTask(
    task,
    { ...read, root },
    json ? undefined : { say: to.out, warn: to.err },
  );
  if (json) {
    const { ok, said, warnings, answer, error } = ran;
    to.out(
      JSON.stringify({
        task: name,
        ok,
        said,
        ...(warnings.length === 0 ? {} : { warnings }),
        ...answer,
        ...(error === undefined ? {} : { error }),
      }),
    );
  } else if (ran.error !== undefined) {
    const { what, where, fix } = ran.error;
    to.err(
      ran.code === 70
        ? `driftengine ${name} broke, which is its own fault: ${what}`
        : new Refusal(what, {
            ...(where === undefined ? {} : { where }),
            ...(fix === undefined ? {} : { fix }),
          }).sentence,
    );
  }
  return ran.code;
}
