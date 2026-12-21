/**
 * The files under `code/` as one module, for wherever there is no bundler.
 *
 * Each file is translated by itself and wrapped in a function, so two that import each other work as they do anywhere else,
 * and the whole is one text that can be kept, sent and read. What it gives up is `await` at the top of a file and
 * `import.meta`, which such a wrapping cannot have. A game that was downloaded is built by a bundler, from the same files.
 *
 * The compiler is handed in and not imported: it is nine megabytes, and only who writes code needs it.
 */
import type { CodeBundle } from './made.ts';

/** What is asked of a compiler: a part of `import('typescript')`, of any version that is written in JavaScript. */
export interface CodeCompiler {
  readonly ScriptTarget: { readonly ES2022: number };
  readonly ModuleKind: { readonly CommonJS: number };
  transpileModule(
    input: string,
    options: {
      readonly fileName: string;
      readonly reportDiagnostics: boolean;
      readonly compilerOptions: {
        readonly target: number;
        readonly module: number;
        readonly esModuleInterop: boolean;
        readonly isolatedModules: boolean;
        readonly sourceMap: boolean;
        readonly inlineSources: boolean;
        readonly removeComments?: boolean;
      };
    },
  ): {
    readonly outputText: string;
    readonly sourceMapText?: string;
    readonly diagnostics?: readonly {
      readonly start?: number;
      readonly length?: number;
      readonly code: number;
      readonly messageText: unknown;
    }[];
  };
  flattenDiagnosticMessageText(text: unknown, newLine: string): string;
}

/** Something wrong with a game's code, and where it is. */
export interface CodeProblem {
  readonly path: string;
  readonly line: number;
  readonly column: number;
  /** Where in the file, in letters. */
  readonly from: number;
  readonly to: number;
  readonly severity: 'error' | 'warning';
  readonly message: string;
  readonly code: string;
}

/** What became of a game's code: the module, or why there is none. */
export interface Bundled {
  /** Null where it cannot be run, or where there is no code. */
  readonly bundle: CodeBundle | null;
  readonly problems: readonly CodeProblem[];
}

const MAINS = ['code/main.ts', 'code/main.js'] as const;

/** The file a game's code starts in, or null where it has none. */
export const mainOf = (files: Readonly<Record<string, string>>): string | null =>
  MAINS.find((path) => files[path] !== undefined) ?? null;

const ENDINGS = ['', '.ts', '.js', '/index.ts', '/index.js'] as const;

/** The file an import names, from the file it is in. Null where there is none, and undefined where it is a package. */
export function resolveCode(
  files: Readonly<Record<string, string>>,
  specifier: string,
  from: string,
): string | null | undefined {
  if (!specifier.startsWith('.')) {
    /* A library that was put in the game is found by its own name, as it would be with a bundler. */
    const own = `code/lib/${specifier}/index.js`;
    return files[own] === undefined ? undefined : own;
  }
  const parts = from.split('/').slice(0, -1);
  for (const part of specifier.replace(/\?raw$/, '').split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '.' && part !== '') parts.push(part);
  }
  const base = parts.join('/');
  for (const ending of ENDINGS) if (files[base + ending] !== undefined) return base + ending;
  /* Written with the ending it will have once it is translated, as Node wants it. */
  const typed = base.replace(/\.js$/, '.ts');
  return files[typed] === undefined ? null : typed;
}

/** What a file was made into, for as long as it says the same. */
export type Translated = Map<
  string,
  { readonly source: string; readonly made: ReturnType<CodeCompiler['transpileModule']> }
>;

/** How a module is made, besides from what. */
export interface BundleOptions {
  /**
   * As a published game's players are sent it: the game's own files without their comments, and no map of where each line
   * was written, which only an editor reads. A library keeps its comments, because its licence travels in them. A `kept`
   * map handed in is for one way of making or the other, and not for both.
   */
  readonly forPlayers?: boolean;
}

/**
 * Translate and join. `ts` is the compiler, `import('typescript')`. With `kept`, a map to hand in again the next time, only
 * the files that changed are translated: a game with a library in it is made again at every pause in somebody's typing.
 */
export function bundleCode(
  ts: CodeCompiler,
  files: Readonly<Record<string, string>>,
  kept: Translated = new Map(),
  options: BundleOptions = {},
): Bundled {
  const forPlayers = options.forPlayers === true;
  const main = mainOf(files);
  if (main === null) return { bundle: null, problems: [] };
  const problems: CodeProblem[] = [];
  const needs = new Set<string>();
  const parts: string[] = [];
  const sections: { offset: { line: number; column: number }; map: unknown }[] = [];
  let line = 0;
  const write = (text: string): void => {
    parts.push(text);
    line += text.split('\n').length;
  };
  const say = (path: string, at: number, length: number, message: string, code: string): void => {
    const before = (files[path] ?? '').slice(0, at).split('\n');
    problems.push({
      path,
      line: before.length,
      column: (before.at(-1)?.length ?? 0) + 1,
      from: at,
      to: at + Math.max(1, length),
      severity: 'error',
      message,
      code,
    });
  };

  write('export default (engine) => {');
  write('const files = {');
  /* By the name a file is asked for under: itself, or `?raw` after it where it is wanted as text. */
  const seen = new Set<string>([main]);
  const queue = [main];
  for (const name of queue) {
    const path = name.replace(/\?raw$/, '');
    const source = files[path] as string;
    if (name !== path || path.endsWith('.json')) {
      const text = JSON.stringify(source);
      if (name === path)
        try {
          JSON.parse(source);
        } catch (error) {
          say(path, 0, 1, error instanceof Error ? error.message : String(error), 'json');
          continue;
        }
      write(
        `${JSON.stringify(name)}: (require, exports, module) => { module.exports = { __esModule: true, default: ${name === path ? `JSON.parse(${text})` : text} }; },`,
      );
      continue;
    }
    const before = kept.get(path);
    const made =
      before?.source === source
        ? before.made
        : ts.transpileModule(source, {
            fileName: path,
            reportDiagnostics: true,
            compilerOptions: {
              target: ts.ScriptTarget.ES2022,
              module: ts.ModuleKind.CommonJS,
              esModuleInterop: true,
              isolatedModules: true,
              /* Nobody looks for a mistake in a library by its line, and the map of one is larger than it is. */
              sourceMap: !forPlayers && !path.startsWith('code/lib/'),
              removeComments: forPlayers && !path.startsWith('code/lib/'),
              /* Where a line was written is in the map, and what is written there is in the project. */
              inlineSources: false,
            },
          });
    if (before?.source !== source) kept.set(path, { source, made });
    for (const one of made.diagnostics ?? [])
      say(
        path,
        one.start ?? 0,
        one.length ?? 1,
        ts.flattenDiagnosticMessageText(one.messageText, '\n'),
        `TS${one.code}`,
      );
    const text = made.outputText.replace(/\n?\/\/# sourceMappingURL=.*$/m, '');
    const linked = text.replace(/\brequire\("([^"\\]+)"\)/g, (whole, specifier: string): string => {
      const found = resolveCode(files, specifier, path);
      if (found === undefined) {
        needs.add(specifier);
        return whole;
      }
      const at = Math.max(0, source.indexOf(specifier));
      if (found === null) {
        say(path, at, specifier.length, `There is no ${specifier} here.`, 'import');
        return whole;
      }
      const raw = specifier.endsWith('?raw');
      if (!raw && !/\.(ts|js|json)$/.test(found)) {
        const wanted = `It is read as text where ?raw is written after it: '${specifier}?raw'.`;
        say(path, at, specifier.length, wanted, 'import');
        return whole;
      }
      const asked = raw ? `${found}?raw` : found;
      if (!seen.has(asked)) {
        seen.add(asked);
        queue.push(asked);
      }
      return `require(${JSON.stringify(asked)})`;
    });
    write(`${JSON.stringify(path)}: (require, exports, module) => {`);
    if (made.sourceMapText !== undefined) {
      const map = JSON.parse(made.sourceMapText) as { sources: string[] };
      map.sources = [path];
      sections.push({ offset: { line, column: 0 }, map });
    }
    write(linked);
    write('},');
  }
  write('};');
  write(LOADER);
  write(`return require(${JSON.stringify(main)});`);
  write('};');
  if (problems.length > 0) return { bundle: null, problems };
  const map = JSON.stringify({ version: 3, sections });
  return { bundle: { code: parts.join('\n'), needs: [...needs].sort(), map }, problems };
}

/** The few lines every bundle ends with: a file is run when it is first asked for, and once. */
const LOADER = `const held = new Map();
const require = (name) => {
  const known = held.get(name);
  if (known !== undefined) return known.exports;
  const file = files[name];
  if (file === undefined) {
    if (!engine.has(name)) throw new Error("There is no " + name);
    return engine.get(name);
  }
  const module = { exports: {} };
  held.set(name, module);
  file(require, module.exports, module);
  return module.exports;
};`;
