/**
 * The TypeScript compiler over a game's `code/` folder: what is wrong, what can come next, what a name means, and the one
 * module it all becomes.
 *
 * Apart from the worker it runs in, so that a test can ask it the same things. The declarations it reads are the engine's
 * own with their comments, out of the source the studio was built from.
 */
import { bundleCode } from '@driftengine/game';
import { declaredIn } from './library.ts';
import { literalEdits, looseValues } from './values.ts';
import type { Literal, Loose } from './values.ts';
import type { Bundled, CodeProblem, Translated } from '@driftengine/game';
import ts from 'typescript';
import type { TextEdit } from './text.ts';

export interface Suggestion {
  readonly label: string;
  readonly kind: string;
  readonly sort: string;
  /** Where it is from, when choosing it writes an import as well. */
  readonly source?: string;
  readonly insert?: string;
}

/** What is said about a name: how it is declared, and the comment over it. */
export interface Said {
  readonly signature: string;
  readonly doc: string;
  /** Edits that make the name known here: the import of it. */
  readonly edits?: readonly TextEdit[];
}

export interface Hover extends Said {
  readonly from: number;
  readonly to: number;
}

export interface Place {
  readonly path: string;
  readonly from: number;
  readonly to: number;
}

const OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  /* What the bundle is made of, so that an `await` at the top of a file is said to be impossible where it is. */
  module: ts.ModuleKind.CommonJS,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  strict: true,
  noEmit: true,
  allowJs: true,
  esModuleInterop: true,
  isolatedModules: true,
  resolveJsonModule: true,
  allowImportingTsExtensions: true,
  skipLibCheck: true,
  types: [],
  /* A library that was put in the game is found by its own name. */
  paths: { '*': ['./code/lib/*/index.d.ts'] },
};

/** A project with a configuration of its own, in place of a game's `code/`. */
export interface OwnProject {
  /** Its `tsconfig.json` as it is written, or null where it has none. */
  readonly config: string | null;
  /** The declarations of what it has installed, by their path in `node_modules`. */
  readonly declared: Readonly<Record<string, string>>;
}

const TEXTS = '/texts.d.ts';
const LIBRARIES = '/libraries.d.ts';
const GAME = {
  options: OPTIONS,
  includes: (path: string) => /\.(ts|js)$/.test(path) && !path.startsWith('code/lib/'),
};

/** What a project says of itself, as far as it bears on a page: what it emits and where is for its own build. */
function configured(text: string | null): typeof GAME {
  const read =
    text === null ? {} : (ts.parseConfigFileTextToJson('/tsconfig.json', text).config as object);
  const nothing: ts.ParseConfigHost = {
    useCaseSensitiveFileNames: true,
    readDirectory: () => [],
    fileExists: () => false,
    readFile: () => undefined,
  };
  const { options, raw } = ts.parseJsonConfigFileContent(read, nothing, '/');
  const said = (raw as { include?: string[]; exclude?: string[] } | undefined) ?? {};
  const matches = (patterns: readonly string[]): RegExp[] =>
    patterns.map((one) => {
      const path = one.replace(/^\.\//, '').replace(/\/$/, '');
      const open = /[*?]/.test(path) || /\.\w+$/.test(path) ? path : `${path}/**`;
      return new RegExp(
        `^${open
          .replace(/[.+^${}()|[\]\\]/g, '\\$&')
          .replace(/\*\*\/?/g, '\0')
          .replace(/\*/g, '[^/]*')
          .replace(/\?/g, '[^/]')
          .replaceAll('\0', '.*')}$`,
      );
    });
  const [inner, outer] = [matches(said.include ?? ['**']), matches(said.exclude ?? [])];
  return {
    options: {
      ...options,
      ...(options.moduleResolution === undefined
        ? { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler }
        : {}),
      lib: options.lib ?? OPTIONS.lib,
      noEmit: true,
      allowImportingTsExtensions: true,
      skipLibCheck: true,
      /* Said to somebody who moves to a newer compiler, and this one is ours and not theirs. */
      ignoreDeprecations: '6.0',
    },
    includes: (path) =>
      /\.([cm]?tsx?|[cm]?js)$/.test(path) &&
      inner.some((one) => one.test(path)) &&
      !outer.some((one) => one.test(path)) &&
      (options.allowJs === true || !/\.[cm]?js$/.test(path)),
  };
}

const FORMAT: ts.FormatCodeSettings = {
  ...ts.getDefaultFormatCodeSettings('\n'),
  indentSize: 2,
  tabSize: 2,
  semicolons: ts.SemicolonPreference.Insert,
};
const WISHES: ts.UserPreferences = {
  includeCompletionsForModuleExports: true,
  includeCompletionsWithInsertText: true,
  importModuleSpecifierPreference: 'relative',
  quotePreference: 'single',
};

const inside = (path: string): string => `/${path}`;
const outside = (path: string): string => path.replace(/^\//, '');

export class CodeService {
  private files: Readonly<Record<string, string>> = {};
  private readonly versions = new Map<string, { text: string; version: number }>();
  private readonly service: ts.LanguageService;
  private readonly doors: readonly string[];
  private readonly includes: (path: string) => boolean;

  /** `declared` is every declaration by its path: `/lib/…` and `/node_modules/…`. */
  constructor(declared: Readonly<Record<string, string>>, own?: OwnProject) {
    const known = new Map([...Object.entries(declared), ...Object.entries(own?.declared ?? {})]);
    const { options, includes } = own === undefined ? GAME : configured(own.config);
    this.includes = includes;
    known.set(
      TEXTS,
      'declare module "*?raw" {\n  const text: string;\n  export default text;\n}\n',
    );
    /* Every door of the engine is always open, so that a name is found before anything of its package was imported. */
    this.doors = [...known.keys()].filter((path) =>
      /^\/node_modules\/@driftengine\/[a-z0-9-]+\/(index|playerEntry)(\.d)?\.ts$/.test(path),
    );
    const folders = new Set(['/']);
    for (const path of known.keys())
      for (let at = path.lastIndexOf('/'); at > 0; at = path.lastIndexOf('/', at - 1))
        folders.add(path.slice(0, at));
    const read = (path: string): string | undefined =>
      path === LIBRARIES ? this.libraries : (this.files[outside(path)] ?? known.get(path));
    this.service = ts.createLanguageService({
      getCompilationSettings: () => options,
      getScriptFileNames: () => [
        TEXTS,
        LIBRARIES,
        ...this.doors,
        ...Object.keys(this.files).filter(this.includes).map(inside),
      ],
      getScriptVersion: (path) => String(this.versions.get(path)?.version ?? 1),
      getScriptSnapshot: (path) => {
        const text = read(path);
        return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text);
      },
      getCurrentDirectory: () => '/',
      getDefaultLibFileName: () => '/lib/lib.es2022.d.ts',
      fileExists: (path) => read(path) !== undefined,
      readFile: read,
      directoryExists: (path) =>
        folders.has(path) ||
        Object.keys(this.files).some((one) => inside(one).startsWith(`${path}/`)),
      getDirectories: (path) =>
        [...folders]
          .filter((one) => one !== path && one.slice(0, one.lastIndexOf('/')) === path)
          .map((one) => one.slice(one.lastIndexOf('/') + 1)),
      readDirectory: () => [],
    });
  }

  /** Those of the game with no kinds of their own. */
  private libraries = '';

  update(files: Readonly<Record<string, string>>): void {
    this.files = files;
    this.libraries = declaredIn(files);
    for (const [path, text] of [
      ...Object.entries(files),
      ['libraries.d.ts', this.libraries] as const,
    ]) {
      const held = this.versions.get(inside(path));
      if (held === undefined) this.versions.set(inside(path), { text, version: 1 });
      else if (held.text !== text) {
        held.text = text;
        held.version += 1;
      }
    }
  }

  private readonly translated: Translated = new Map();

  bundle(): Bundled {
    return bundleCode(ts, this.files, this.translated);
  }

  /** The module as a published game's players are sent it: see `bundleCode`'s `forPlayers`. Made whole each time. */
  bundleForPlayers(): Bundled {
    return bundleCode(ts, this.files, new Map(), { forPlayers: true });
  }

  /** Every mistake there is, of grammar and of kind, in the order of the files. */
  problems(): CodeProblem[] {
    return Object.keys(this.files)
      .filter(
        (path) => /\.[cm]?tsx?$/.test(path) && this.includes(path) && !path.startsWith('code/lib/'),
      )
      .sort()
      .flatMap((path) =>
        [
          ...this.service.getSyntacticDiagnostics(inside(path)),
          ...this.service.getSemanticDiagnostics(inside(path)),
        ].map((one) => this.problem(path, one)),
      );
  }

  private problem(path: string, one: ts.Diagnostic): CodeProblem {
    const from = one.start ?? 0;
    const before = (this.files[path] ?? '').slice(0, from).split('\n');
    return {
      path,
      from,
      to: from + Math.max(1, one.length ?? 1),
      line: before.length,
      column: (before.at(-1)?.length ?? 0) + 1,
      severity: one.category === ts.DiagnosticCategory.Error ? 'error' : 'warning',
      message: ts.flattenDiagnosticMessageText(one.messageText, '\n'),
      code: `TS${one.code}`,
    };
  }

  /** Groups of values in the code that the studio could show as fields, if they had a name. */
  loose(): Loose[] {
    return looseValues(this.files);
  }

  /** What to write where, for a group that was named in the code to start as these values. */
  keeping(
    group: string,
    values: Readonly<Record<string, Literal>>,
  ): ReturnType<typeof literalEdits> {
    return literalEdits(this.files, group, values);
  }

  complete(path: string, at: number): Suggestion[] {
    const found = this.service.getCompletionsAtPosition(inside(path), at, WISHES);
    return (found?.entries ?? []).map((one) => ({
      label: one.name,
      kind: one.kind,
      sort: one.sortText,
      ...(one.source === undefined ? {} : { source: one.source }),
      ...(one.insertText === undefined ? {} : { insert: one.insertText }),
    }));
  }

  /** What one of the suggestions is, and what has to be written above for it to be known. */
  about(path: string, at: number, name: string, source?: string): Said | null {
    const one = this.service.getCompletionEntryDetails(
      inside(path),
      at,
      name,
      FORMAT,
      source,
      WISHES,
      undefined,
    );
    if (one === undefined) return null;
    const edits = (one.codeActions ?? [])
      .flatMap((action) => action.changes)
      .filter((change) => change.fileName === inside(path))
      .flatMap((change) => change.textChanges)
      .map(editOf);
    return { ...said(one), edits };
  }

  hover(path: string, at: number): Hover | null {
    const one = this.service.getQuickInfoAtPosition(inside(path), at);
    if (one === undefined) return null;
    const { start, length } = one.textSpan;
    return { ...said(one), from: start, to: start + length };
  }

  /** The call being written and which of its values is next. */
  calling(path: string, at: number): (Said & { readonly next: string }) | null {
    const help = this.service.getSignatureHelpItems(inside(path), at, undefined);
    const one = help?.items[help.selectedItemIndex];
    if (help === undefined || one === undefined) return null;
    const words = (parts: readonly ts.SymbolDisplayPart[] | undefined): string =>
      ts.displayPartsToString(parts === undefined ? [] : [...parts]);
    const values = one.parameters.map((value) => words(value.displayParts));
    const now = one.parameters[help.argumentIndex];
    return {
      signature:
        words(one.prefixDisplayParts) +
        values.join(words(one.separatorDisplayParts)) +
        words(one.suffixDisplayParts),
      doc: words(now?.documentation) || words(one.documentation),
      next: now === undefined ? '' : words(now.displayParts),
    };
  }

  /** Where a name was made, among the game's own files. */
  definition(path: string, at: number): Place | null {
    const found = this.service
      .getDefinitionAtPosition(inside(path), at)
      ?.find((one) => this.files[outside(one.fileName)] !== undefined);
    if (found === undefined) return null;
    const { start, length } = found.textSpan;
    return { path: outside(found.fileName), from: start, to: start + length };
  }

  /** Every place a name is written, or null where it is not the game's own to rename. */
  uses(path: string, at: number): Place[] | null {
    const file = inside(path);
    const may = this.service.getRenameInfo(file, at, {});
    if (!may.canRename) return null;
    const places = this.service.findRenameLocations(file, at, false, false, {}) ?? [];
    if (places.some((one) => this.files[outside(one.fileName)] === undefined)) return null;
    return places.map((one) => ({
      path: outside(one.fileName),
      from: one.textSpan.start,
      to: one.textSpan.start + one.textSpan.length,
    }));
  }

  /** What has to change in the files that import one that is moved, and in its own imports. */
  moved(
    from: string,
    to: string,
  ): { readonly path: string; readonly edits: readonly TextEdit[] }[] {
    return this.service
      .getEditsForFileRename(inside(from), inside(to), FORMAT, WISHES)
      .map((one) => ({ path: outside(one.fileName), edits: one.textChanges.map(editOf) }));
  }

  /** Everything the engine exports, with where from. */
  private exported(checker: ts.TypeChecker, program: ts.Program): Exported[] {
    return this.doors.flatMap((path) => {
      const file = program.getSourceFile(path);
      const symbol = file === undefined ? undefined : checker.getSymbolAtLocation(file);
      const from = /@driftengine\/[a-z0-9-]+/.exec(path)?.[0] ?? '';
      return symbol === undefined
        ? []
        : checker.getExportsOfModule(symbol).map((one) => ({
            name: one.name,
            from: path.includes('playerEntry') ? `${from}/player` : from,
            symbol: (one.flags & ts.SymbolFlags.Alias) === 0 ? one : checker.getAliasedSymbol(one),
          }));
    });
  }

  /**
   * The engine by its names, for an agent or a person who does not know what there is. A name that is exported is answered
   * with its declaration, `RendererApi.registerPass` with that one member and all that is said about it, and anything else
   * with the names that have those words in them or over them.
   */
  lookUp(words: string): string {
    const program = this.service.getProgram();
    const checker = program?.getTypeChecker();
    if (program === undefined || checker === undefined) return 'The engine could not be read.';
    const all = this.exported(checker, program);
    const asked = words.trim().replace(/\(.*$/, '');
    const [name, member] = asked.split('.') as [string, string | undefined];
    const exact = all.find((one) => one.name === name);
    if (exact !== undefined) {
      const head = `// import { ${exact.name} } from '${exact.from}'\n`;
      const declarations = exact.symbol.declarations ?? [];
      const type = checker.getDeclaredTypeOfSymbol(exact.symbol);
      if (member === undefined) {
        const whole = declarations.map((one) => declared(one)).join('\n');
        const members = checker.getPropertiesOfType(type);
        const [first] = declarations;
        if (
          first === undefined ||
          whole.length < LONG ||
          !ts.isTypeAliasDeclaration(first) ||
          members.length === 0
        )
          return head + whole;
        /* Made out of other types, so what is written of it says little: what it comes to is told. */
        return `${head}{\n${members
          .map((one) => {
            const kind = checker.typeToString(checker.getTypeOfSymbolAtLocation(one, first));
            const doc = ts.displayPartsToString(one.getDocumentationComment(checker));
            return `  ${one.name}: ${kind}; // ${doc.split('\n')[0] ?? ''}`;
          })
          .join(
            '\n',
          )}\n}\n// In short. ${name}.<member> is one of them with all that is said about it.`;
      }
      const found = checker.getPropertyOfType(type, member);
      if (found !== undefined)
        return head + (found.declarations ?? []).map((one) => one.getFullText().trim()).join('\n');
      return `${head}// ${name} has no ${member}. It has ${checker
        .getPropertiesOfType(type)
        .map((one) => one.name)
        .join(', ')}.`;
    }
    const parts = asked
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((one) => one.length > 1);
    const found = all
      .map((one) => {
        const doc = ts.displayPartsToString(one.symbol.getDocumentationComment(checker));
        const [lower, told] = [one.name.toLowerCase(), doc.toLowerCase()];
        const score = parts.reduce(
          (sum, part) => sum + (lower.includes(part) ? 4 : told.includes(part) ? 1 : 0),
          0,
        );
        return { ...one, score, doc: doc.split('\n')[0]?.slice(0, 160) ?? '' };
      })
      .filter((one) => one.score > 0)
      .sort((a, b) => b.score - a.score || a.name.length - b.name.length)
      .slice(0, 30);
    return found.length === 0
      ? `Nothing exported by the engine has ${asked} in its name or in what is said about it.`
      : found.map((one) => `${one.name} (${one.from}) ${one.doc}`).join('\n');
  }

  format(path: string): TextEdit[] {
    return this.service.getFormattingEditsForDocument(inside(path), FORMAT).map(editOf);
  }
}

interface Exported {
  readonly name: string;
  readonly from: string;
  readonly symbol: ts.Symbol;
}

/** More than this of one declaration is said in short: what each member is, and the first line about it. */
const LONG = 7000;

const isPrivate = (one: ts.Node): boolean =>
  (ts.canHaveModifiers(one) ? (ts.getModifiers(one) ?? []) : []).some(
    (modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword,
  );

/** The first sentence of the comment over something, or nothing. */
function firstSaid(one: ts.Node): string {
  const comment = /\/\*\*([\s\S]*?)\*\//.exec(one.getFullText())?.[1] ?? '';
  const line = comment
    .split('\n')
    .map((each) => each.replace(/^\s*\*?\s?/, '').trim())
    .find((each) => each !== '');
  return line === undefined ? '' : ` // ${line}`;
}

function declared(one: ts.Declaration): string {
  const node = ts.isVariableDeclaration(one) ? one.parent.parent : one;
  const whole = node.getFullText().trim();
  if (!ts.isClassDeclaration(node) && !ts.isInterfaceDeclaration(node))
    return whole.length > LONG ? `${whole.slice(0, LONG)}\n…` : whole;
  const members = [...node.members].filter((each) => !isPrivate(each));
  const [first] = node.members;
  if (first === undefined) return whole;
  const head = whole.slice(0, whole.length - (node.getEnd() - first.getFullStart()));
  const said = (short: boolean): string =>
    `${head}\n${members
      .map((each) =>
        short
          ? `  ${each
              .getText()
              .replace(/\/\*[\s\S]*?\*\//g, '')
              .replace(/\s+/g, ' ')}${firstSaid(each)}`
          : each.getFullText().replace(/^\n+/, ''),
      )
      .join('\n')}\n}`;
  const full = said(false);
  return full.length <= LONG
    ? full
    : `${said(true)}\n// In short. ${node.name?.text ?? 'It'}.<member> is one of them with all that is said about it.`;
}

const editOf = (one: ts.TextChange): TextEdit => ({
  from: one.span.start,
  to: one.span.start + one.span.length,
  insert: one.newText,
});

const said = (one: {
  readonly displayParts?: ts.SymbolDisplayPart[];
  readonly documentation?: ts.SymbolDisplayPart[];
}): Said => ({
  signature: ts.displayPartsToString(one.displayParts),
  doc: ts.displayPartsToString(one.documentation),
});
