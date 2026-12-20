import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import type { Project } from './project.ts';
import type { Schema, Tool, ToolResult } from './protocol.ts';

/**
 * A game made of files, as the DriftEngine editor makes them: read whole for what is wrong, and played without a picture.
 *
 * **By the package the game runs on and not by this one**, so what is checked here is what the player will do. The two
 * tools are there only where there is a `game.json`: a list of tools is in every conversation, and for any other project
 * these would be two that answer no.
 */

/** As much of `@driftengine/game` as is used, so that a project without it needs nothing more installed. */
export interface GameModule {
  fromFiles(
    paths: Iterable<string>,
    text: (path: string) => string | undefined,
    size: (path: string) => number,
  ): {
    readonly project: {
      readonly scripts: Readonly<Record<string, string>>;
      readonly code?: Readonly<Record<string, string>>;
      readonly scenes: object;
    };
    readonly problems: readonly { readonly path: string; readonly message: string }[];
  };
  shaped(value: unknown): { readonly project: never } | { readonly why: string };
  validate(
    project: never,
    named: ReadonlySet<string>,
  ): readonly {
    readonly severity: string;
    readonly message: string;
    readonly path: readonly unknown[];
  }[];
  compileScripts(sources: Readonly<Record<string, string>>): Promise<{
    readonly scripts: readonly never[];
    readonly components: readonly { readonly name: string }[];
    readonly diagnostics: readonly {
      readonly path: string;
      readonly line: number;
      readonly column: number;
      readonly severity: string;
      readonly message: string;
    }[];
  }>;
  linkScripts(scripts: readonly never[]): Promise<readonly never[]>;
  DriftScripts: new (
    linked: readonly never[],
    report: (path: string, message: string) => void,
  ) => never;
  /** These three came with a game's own code, and a game on an older engine has none. */
  useOwnKinds?(kinds: readonly never[]): void;
  mainOf?(files: Readonly<Record<string, string>>): string | null;
  hostFor?(running: {
    readonly scripts: readonly never[];
    readonly code: OwnCode | null;
    readonly say: (text: string) => void;
  }): never;
  tryOut(project: never, options: object): { readonly text: string };
}

/** What `code/main.ts` exports, of which only this is looked into. */
interface OwnCode {
  readonly components?: readonly never[];
}

interface Vite {
  createServer(options: object): Promise<{
    ssrLoadModule(path: string): Promise<{ readonly default?: OwnCode }>;
    close(): Promise<void>;
  }>;
}

/** Run a game's own code far enough to hold what it exports, through the bundler that builds it. */
export type CodeLoader = (path: string) => Promise<OwnCode>;

const withVite =
  (project: Project): CodeLoader =>
  async (file) => {
    const vite = await project.load<Vite>('vite', 'running the code of the game');
    const server = await vite.createServer({
      root: project.root,
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'custom',
      logLevel: 'silent',
    });
    try {
      const made = (await server.ssrLoadModule(`/${file}`)).default;
      if (typeof made !== 'object' || made === null)
        throw new Error('it has to export defineCode({ … }) by default');
      return made;
    } finally {
      await server.close();
    }
  };

const FOLDERS = [
  'scenes',
  'prefabs',
  'timelines',
  'moves',
  'screens',
  'materials',
  'animations',
  'scripts',
  'code',
  'shaders',
  'assets',
];

function filesUnder(root: string, folder: string): string[] {
  const full = path.join(root, folder);
  if (!existsSync(full)) return [];
  return readdirSync(full, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory() ? filesUnder(root, `${folder}/${one.name}`) : [`${folder}/${one.name}`],
  );
}

async function readGame(root: string, game: GameModule, run: CodeLoader) {
  const files = ['game.json', ...FOLDERS.flatMap((folder) => filesUnder(root, folder))];
  const read = game.fromFiles(
    files,
    (file) => readFileSync(path.join(root, file), 'utf8'),
    (file) => statSync(path.join(root, file)).size,
  );
  const made = game.shaped(read.project);
  const compiled = await game.compileScripts(read.project.scripts);
  const main = game.mainOf?.(read.project.code ?? {}) ?? null;
  let code: OwnCode | null = null;
  const broken: string[] = [];
  if (main !== null)
    try {
      code = await run(main);
    } catch (error) {
      broken.push(`error: ${main} ${error instanceof Error ? error.message : String(error)}`);
    }
  game.useOwnKinds?.(code?.components ?? []);
  const said = [
    ...broken,
    ...read.problems.map((one) => `error: ${one.path} ${one.message}`),
    ...compiled.diagnostics.map(
      (one) => `${one.severity}: ${one.path}:${one.line}:${one.column} ${one.message}`,
    ),
    ...('why' in made
      ? [`error: ${made.why}`]
      : game
          .validate(made.project, new Set(compiled.components.map((one) => one.name)))
          .map((one) => `${one.severity}: ${one.path.join('/')} ${one.message}`)),
  ];
  return { project: 'why' in made ? null : made.project, compiled, code, said };
}

const answer = (text: string, isError = false): ToolResult => ({
  content: [{ type: 'text', text }],
  ...(isError ? { isError } : {}),
});

/** A place comes as words, because a schema here has one type a field. */
function placed(input: unknown): unknown {
  const { go_to: to } = input as { go_to?: unknown };
  const numbers = typeof to === 'string' ? to.split(',').map(Number) : [];
  return numbers.length === 3 && numbers.every(Number.isFinite)
    ? { ...(input as object), go_to: numbers }
    : input;
}

const READS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const INPUT: Schema = {
  type: 'object',
  properties: {
    at: { type: 'number', description: 'From this second' },
    for: { type: 'number', description: 'For so many seconds' },
    hold: { type: 'array', items: { type: 'string' }, description: 'Buttons by name: jump' },
    stick: {
      type: 'object',
      additionalProperties: { type: 'array', items: { type: 'number' }, maxItems: 2 },
      description: 'Sticks by name, right and up from -1 to 1: {"move": [0, 1]} walks forward',
    },
    go_to: {
      type: 'string',
      description:
        'Or go to a thing by its id, or to a place said as "x,y,z", by the shortest line',
    },
    click: { type: 'string', description: 'Or click a thing, by its id' },
    press: {
      type: 'string',
      description: 'Or press what is on a screen that is up, by the words on it: Buy',
    },
  },
  required: ['at'],
};

/** Whether the game in this folder is made of files, as the studio makes them. */
export const isGameOfFiles = (project: Project): boolean =>
  existsSync(path.join(project.root, 'game.json'));

/** The tools for a folder with a `game.json` in it, or none. `load` is how the game's own package is found. */
export function gameFileTools(
  project: Project,
  load = (): Promise<GameModule> =>
    project.load<GameModule>('@driftengine/game', 'reading a game made of files'),
  run: CodeLoader = withVite(project),
): Tool[] {
  if (!isGameOfFiles(project)) return [];
  return [
    {
      name: 'check_game',
      title: 'Check the files of the game',
      description:
        'Read game.json, the scenes, prefabs, timelines, scripts and code of this project, and list everything wrong with them and where: a field that does not exist, a thing a rule names that is not there, a script that does not compile, code that does not start. Call it after every change to those files. It draws nothing: use try_game to play it and look to see it.',
      inputSchema: { type: 'object', properties: {} },
      annotations: READS,
      run: async () => {
        const { said } = await readGame(project.root, await load(), run);
        const bad = said.some((one) => one.startsWith('error'));
        return answer(
          said.length === 0
            ? 'Nothing is wrong that can be seen without playing it.'
            : said.join('\n'),
          bad,
        );
      },
    },
    {
      name: 'try_game',
      title: 'Play the game without a picture',
      description:
        'Play a scene faster than it happens, with inputs you choose, and read what came of it: where the player went each second, what variables became, what was taken, said, won or lost. The same inputs give the same run. Use it to prove that a game can be won and lost.',
      inputSchema: {
        type: 'object',
        required: ['seconds'],
        properties: {
          scene: { type: 'string', description: 'A scene by id. The first one unless given.' },
          seconds: { type: 'number', description: 'How long, up to 180' },
          inputs: { type: 'array', items: INPUT, description: 'What the player does, and when' },
          watch: {
            type: 'array',
            items: { type: 'string' },
            description: 'Ids of things whose place is told every second',
          },
        },
      },
      annotations: READS,
      run: async ({ scene, seconds, inputs, watch }) => {
        const game = await load();
        const { project: made, compiled, code, said } = await readGame(project.root, game, run);
        if (made === null) return answer(said.join('\n'), true);
        if (
          scene !== undefined &&
          !Object.hasOwn((made as { scenes: object }).scenes, String(scene))
        )
          return answer(`there is no scene called ${String(scene)}`, true);
        const stopped = new Set<string>();
        const linked = await game.linkScripts(compiled.scripts);
        const scripts =
          game.hostFor?.({ scripts: linked, code, say: (text) => stopped.add(text) }) ??
          (linked.length === 0
            ? null
            : new game.DriftScripts(linked, (file, message) =>
                stopped.add(`${file} ${message}`.trim()),
              ));
        const played = game.tryOut(made, {
          ...(scene === undefined ? {} : { scene: String(scene) }),
          seconds: Math.max(0.1, Math.min(180, Number(seconds) || 10)),
          inputs: Array.isArray(inputs) ? inputs.map(placed) : [],
          watch: Array.isArray(watch) ? watch.map(String) : [],
          scripts,
        });
        return answer(
          [played.text, ...[...stopped].slice(0, 10).map((one) => `It stopped: ${one}`)].join('\n'),
        );
      },
    },
  ];
}
