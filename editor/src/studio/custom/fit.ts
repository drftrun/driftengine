/**
 * How well a project that is a program of its own fits the studio: what keeps it from being shown, run and turned here, and
 * what would mend each of those.
 *
 * Everything said here can be done without, and the project goes on being built as it was. A fix is the files it changes, as
 * they would be: whoever shows it shows those first, and nothing is written before somebody has said so.
 */
import { compareVersions } from '@driftengine/game';
import { applyText } from '../code/text.ts';
import type { Loose } from '../code/values.ts';

/** What is looked at. */
export interface Facts {
  /** The files that say how it is built, and its code, by path. */
  readonly texts: Readonly<Record<string, string>>;
  /** Groups of values with no name yet. */
  readonly loose: readonly Loose[];
  /** The engine this studio is made with. */
  readonly engine: string;
}

export interface Finding {
  readonly id: string;
  readonly title: string;
  readonly why: string;
  /** The files as they would be, or null where somebody has to think: then `task` is for an agent. */
  readonly changes: Readonly<Record<string, string>> | null;
  /** What has to be run afterwards, in the folder. */
  readonly after?: string;
  readonly task?: string;
}

type Wanted = Record<string, string>;
interface Manifest {
  scripts?: Wanted;
  dependencies?: Wanted;
  devDependencies?: Wanted;
  peerDependencies?: Wanted;
  [key: string]: unknown;
}

const INSTALL = 'npm install';

/** A JSON file said again with the indent it has, its last line as it was. */
const again = (text: string, value: unknown): string =>
  `${JSON.stringify(value, null, /\n( +|\t)"/.exec(text)?.[1] ?? '  ')}${text.endsWith('\n') ? '\n' : ''}`;

/** A list of packages with one more, in the order of their names, as npm keeps it. */
const withPackage = (list: Wanted | undefined, name: string, range: string): Wanted =>
  Object.fromEntries(
    Object.entries({ ...list, [name]: range }).sort(([a], [b]) => (a < b ? -1 : 1)),
  );

const numberOf = (range: string): string | null => /\d+\.\d+\.\d+/.exec(range)?.[0] ?? null;

function readManifest(text: string | undefined): Manifest | null {
  try {
    const read = JSON.parse(text ?? '') as unknown;
    return typeof read === 'object' && read !== null && !Array.isArray(read)
      ? (read as Manifest)
      : null;
  } catch {
    return null;
  }
}

/** The range this project has the engine in, for whatever else of it is asked for. */
function engineRange(manifest: Manifest, engine: string): string {
  const all = { ...manifest.devDependencies, ...manifest.dependencies };
  return all['@driftengine/core'] ?? all['@driftengine/game'] ?? `^${engine}`;
}

/** That range, or one that begins at a version that has what is asked for. */
function newer(range: string, least: string): string {
  const held = numberOf(range);
  return held === null || compareVersions(held, least) >= 0
    ? range
    : range.replace(/\d+\.\d+\.\d+(-[\w.]+)?/, least);
}

/** `import { tunable }` after the last import there is, or ahead of the first thing that is not a word about the file. */
function importing(text: string): string {
  if (/import\s*{[^}]*\btunable\b[^}]*}\s*from\s*['"]@driftengine\/tools['"]/.test(text))
    return text;
  const line = `import { tunable } from '@driftengine/tools';\n`;
  const imports = [...text.matchAll(/^import\b[^;]*?(?:from\s*)?['"][^'"\n]+['"];?[^\S\n]*\n/gm)];
  const last = imports.at(-1);
  if (last !== undefined) {
    const at = last.index + last[0].length;
    return text.slice(0, at) + line + text.slice(at);
  }
  const words =
    /^(?:#![^\n]*\n)?(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*)[^\S\n]*\n)*/.exec(text)?.[0] ?? '';
  return `${words}${line}\n${text.slice(words.length)}`;
}

/** Give a group its name: the same object, where it stands. */
export function naming(facts: Facts, one: Loose): Readonly<Record<string, string>> {
  const text = facts.texts[one.path] ?? '';
  const wrapped = applyText(text, [
    { from: one.from, to: one.from, insert: `tunable('${one.title.replace(/'/g, '’')}', ` },
    { from: one.to, to: one.to, insert: ')' },
  ]);
  const manifest = readManifest(facts.texts['package.json']);
  const has = { ...manifest?.devDependencies, ...manifest?.dependencies };
  return {
    [one.path]: importing(wrapped),
    ...(manifest === null || has['@driftengine/tools'] !== undefined
      ? {}
      : {
          'package.json': again(facts.texts['package.json'] ?? '', {
            ...manifest,
            dependencies: withPackage(
              manifest.dependencies,
              '@driftengine/tools',
              newer(engineRange(manifest, facts.engine), '4.19.0'),
            ),
          }),
        }),
  };
}

/** Everything that could be better, the most useful first. */
export function fitness(facts: Facts): Finding[] {
  const found: Finding[] = [];
  const { texts, engine } = facts;
  const said = texts['package.json'];
  const manifest = readManifest(said);
  if (said === undefined || manifest === null) return found;
  const change = (next: Manifest): Record<string, string> => ({
    'package.json': again(said, next),
  });
  const all = { ...manifest.devDependencies, ...manifest.dependencies };
  const scripts = manifest.scripts ?? {};
  const range = engineRange(manifest, engine);
  /* The half of the studio that lives in the page came with that release, and so did names for values. */
  const sees = compareVersions(engine, '4.19.0') >= 0;

  const ours = Object.entries(all).filter(([name]) => name.startsWith('@driftengine/'));
  const versions = [...new Set(ours.map(([, one]) => numberOf(one)).filter((one) => one !== null))];
  const newest = [...versions].sort(compareVersions).at(-1);
  const uses = (list: Wanted | undefined, to: string): Wanted | undefined =>
    list === undefined
      ? undefined
      : Object.fromEntries(
          Object.entries(list).map(([name, one]) => [
            name,
            name.startsWith('@driftengine/') && numberOf(one) !== null
              ? one.replace(/\d+\.\d+\.\d+(-[\w.]+)?/, to)
              : one,
          ]),
        );
  const moved = (to: string): Manifest => ({
    ...manifest,
    ...(manifest.dependencies === undefined
      ? {}
      : { dependencies: uses(manifest.dependencies, to) as Wanted }),
    ...(manifest.devDependencies === undefined
      ? {}
      : { devDependencies: uses(manifest.devDependencies, to) as Wanted }),
  });
  if (newest !== undefined && versions.length > 1)
    found.push({
      id: 'one-engine',
      title: 'Parts of the engine are of different versions',
      why: `${versions.sort(compareVersions).join(' and ')} are both asked for. They are made to go together, and two copies of one do not know each other.`,
      changes: change(moved(newest)),
      after: INSTALL,
    });
  else if (newest !== undefined && compareVersions(newest, engine) < 0)
    found.push({
      id: 'engine',
      title: `It is made with DriftEngine ${newest}`,
      why: `The studio knows ${engine}, and completes and explains names as they are there. The changelog says what is new: https://driftengine.dev/changelog`,
      changes: change(moved(engine)),
      after: INSTALL,
    });

  if (scripts['dev'] === undefined && all['vite'] !== undefined)
    found.push({
      id: 'dev',
      title: 'No command starts it for work',
      why: 'The game is shown here from its own server, which npm run dev usually starts.',
      changes: change({ ...manifest, scripts: { dev: 'vite', ...scripts } }),
    });

  if (
    sees &&
    !Object.values(scripts).some((one) =>
      /driftengine-mcp\s+studio|@driftengine\/mcp\s+studio/.test(one),
    )
  )
    found.push({
      id: 'studio',
      title: 'A command that lets the studio see into it',
      why: 'Started with npm run studio, its light, its camera, its time and everything it draws are here to turn. Its own command goes on as before.',
      changes: change({
        ...manifest,
        scripts: { ...scripts, studio: 'driftengine-mcp studio' },
        ...(all['@driftengine/mcp'] !== undefined
          ? {}
          : { devDependencies: withPackage(manifest.devDependencies, '@driftengine/mcp', range) }),
      }),
      after: INSTALL,
    });

  if (
    texts['tsconfig.json'] === undefined &&
    Object.keys(texts).some((path) => /\.tsx?$/.test(path))
  )
    found.push({
      id: 'tsconfig',
      title: 'Nothing says how its code is to be checked',
      why: 'With a tsconfig.json the studio, your own editor and the build read it the same way.',
      changes: {
        'tsconfig.json': `${JSON.stringify(
          {
            compilerOptions: {
              target: 'ES2022',
              module: 'ESNext',
              moduleResolution: 'bundler',
              strict: true,
              skipLibCheck: true,
              allowImportingTsExtensions: true,
              resolveJsonModule: true,
              noEmit: true,
            },
            include: [Object.keys(texts).some((path) => path.startsWith('src/')) ? 'src' : '.'],
          },
          null,
          2,
        )}\n`,
      },
    });

  for (const one of sees ? facts.loose.slice(0, 24) : [])
    found.push({
      id: `values:${one.path}:${one.called}`,
      title: `${one.title} could be turned while it runs`,
      why: `${one.called} in ${one.path} holds ${one.keys.slice(0, 6).join(', ')}${one.keys.length > 6 ? ` and ${one.keys.length - 6} more` : ''}. Named, they are fields under Live, and what you settle on is written back where they stand.`,
      changes: naming(facts, one),
      ...(all['@driftengine/tools'] === undefined ? { after: INSTALL } : {}),
    });

  const refuses = Object.entries(texts).find(
    ([path, text]) =>
      /(^|\/)(vite\.config\.[cm]?[jt]s|index\.html)$/.test(path) &&
      /X-Frame-Options|frame-ancestors/i.test(text),
  );
  if (refuses !== undefined)
    found.push({
      id: 'framed',
      title: 'Its page refuses to be shown inside another',
      why: `${refuses[0]} says who may show it, and the studio shows the running game in a frame.`,
      changes: null,
      task: `${refuses[0]} keeps the page from being shown in a frame. Let the development server alone, and not what is published, be framed by https://studio.driftengine.dev and by http://localhost addresses. Change nothing else.`,
    });

  if (texts['.mcp.json'] === undefined)
    found.push({
      id: 'agents',
      title: 'An agent in your terminal does not know the engine',
      why: 'With an .mcp.json, Claude Code and others that read it look names up in the version you have, see the game and play it.',
      changes: {
        '.mcp.json': `${JSON.stringify({ mcpServers: { driftengine: { command: 'npx', args: ['-y', '@driftengine/mcp'] } } }, null, 2)}\n`,
      },
    });
  return found;
}
