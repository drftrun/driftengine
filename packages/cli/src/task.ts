/**
 * What a tool is, declared once: its name, what it takes, what it may be told and what it does.
 *
 * The command, its help, `--json` and the tool a coding agent calls are all read off the declaration, so none of them can know
 * an option the others do not. The work is a function of its own beside it, which a game's own script calls without a command.
 */

/** Something the caller can mend, in one sentence: what is wrong, where, and what to do about it. */
export class Refusal extends Error {
  readonly where: string | undefined;
  readonly fix: string | undefined;
  constructor(what: string, more: { where?: string; fix?: string } = {}) {
    super(what);
    this.name = 'Refusal';
    this.where = more.where;
    this.fix = more.fix;
  }
  /** All of it as it is printed. */
  get sentence(): string {
    const stop = (text: string): string => (/[.!?]$/.test(text) ? text : `${text}.`);
    const place = this.where === undefined ? '' : ` (${this.where})`;
    const what = place === '' ? stop(this.message) : `${this.message.replace(/\.$/, '')}${place}.`;
    return this.fix === undefined ? what : `${what} ${stop(this.fix)}`;
  }
}

interface About {
  readonly about: string;
  /** One letter it may be called by, after a single dash. */
  readonly short?: string;
}
export type Option =
  | (About & { readonly kind: 'flag' })
  | (About & { readonly kind: 'text'; readonly bare?: boolean })
  | (About & {
      readonly kind: 'number';
      readonly least?: number;
      readonly most?: number;
      /** It may stand without a number, which is then `true`. */
      readonly bare?: boolean;
    })
  | (About & { readonly kind: 'choice'; readonly of: readonly string[] })
  | (About & { readonly kind: 'many' });

type Bare<O, V> = O extends { readonly bare: true } ? V | true : V;
type ValueOf<O extends Option> = O extends { kind: 'flag' }
  ? boolean
  : O extends { kind: 'number' }
    ? Bare<O, number>
    : O extends { kind: 'choice'; of: readonly (infer One)[] }
      ? One
      : O extends { kind: 'many' }
        ? readonly string[]
        : Bare<O, string>;

export type Options = Readonly<Record<string, Option>>;
export type Given<O extends Options> = { readonly [Name in keyof O]?: ValueOf<O[Name]> };

export interface Call<O extends Options = Options> {
  /** What was named without an option, in its order. */
  readonly given: readonly string[];
  readonly options: Given<O>;
  /** The folder it was started in, which every path is read from. */
  readonly root: string;
}

/** What a task answers a program with. `ok: false` is a check that ran and did not like what it saw. */
export type Answer = { readonly ok?: boolean } & Readonly<Record<string, unknown>>;

export interface Task<O extends Options = Options> {
  readonly name: string;
  /** One line, for the list. */
  readonly about: string;
  /** What it takes without an option, as `<file>`; empty for nothing. */
  readonly takes: string;
  readonly examples: readonly string[];
  /** Whatever somebody has to know that no option says, a line each. */
  readonly notes?: readonly string[];
  readonly options: O;
  run(call: Call<O>): Promise<Answer | void> | Answer | void;
}

/** A task, with what `run` is given typed by the options beside it. What comes out is any task, to be put in a list. */
export const defineTask = <const O extends Options>(task: Task<O>): Task => task as unknown as Task;

const spelled = (name: string, option: Option): string => {
  const value =
    option.kind === 'flag'
      ? ''
      : option.kind === 'number'
        ? option.bare === true
          ? ' [number]'
          : ' <number>'
        : option.kind === 'choice'
          ? ` ${option.of.join(' | ')}`
          : option.kind === 'text' && option.bare === true
            ? ' [text]'
            : ' <text>';
  return `${option.short === undefined ? '' : `-${option.short}, `}--${name}${value}`;
};

/** What `--help` prints. */
export function helpOf(task: Task): string {
  const { name, about, takes, examples, notes = [] } = task;
  const options = Object.entries(task.options);
  const rows = [
    ...options.map(([key, option]) => [spelled(key, option), option.about] as const),
    ['--json', 'One JSON object instead of lines'] as const,
  ];
  const wide = Math.min(34, Math.max(...rows.map(([left]) => left.length)));
  return [
    `driftengine ${name}${takes === '' ? '' : ` ${takes}`}`,
    '',
    `${about}.`,
    '',
    ...examples.map((example) => `  ${example}`),
    ...(notes.length === 0 ? [] : ['', ...notes]),
    '',
    ...rows.map(([left, right]) =>
      left.length > wide
        ? `  ${left}\n  ${' '.repeat(wide)}  ${right}`
        : `  ${left.padEnd(wide)}  ${right}`,
    ),
  ].join('\n');
}

/** What an agent is told it may send: the JSON Schema of the task's options and of what it takes. */
export function schemaOf(task: Task): Readonly<Record<string, unknown>> {
  const { takes } = task;
  const properties: Record<string, unknown> = {};
  if (takes !== '')
    properties.given = { type: 'array', items: { type: 'string' }, description: takes };
  for (const [name, option] of Object.entries(task.options)) {
    const description = option.about;
    properties[name] =
      option.kind === 'flag'
        ? { type: 'boolean', description }
        : option.kind === 'number'
          ? {
              type: option.bare === true ? ['number', 'boolean'] : 'number',
              description,
              ...(option.least === undefined ? {} : { minimum: option.least }),
              ...(option.most === undefined ? {} : { maximum: option.most }),
            }
          : option.kind === 'choice'
            ? { type: 'string', enum: option.of, description }
            : option.kind === 'many'
              ? { type: 'array', items: { type: 'string' }, description }
              : { type: option.bare === true ? ['string', 'boolean'] : 'string', description };
  }
  return { type: 'object', properties, additionalProperties: false };
}
