/**
 * A game with code of its own, from its Vite project to the folder DriftEngine Studio takes: its settings, its files, and its code as
 * one module that has the whole page.
 *
 * A file goes in when the code asks for it, under the path it is asked for by. So nothing is listed by hand, and what a chapter that is
 * switched off would have asked for is not there: its import is gone from the code before anything is collected.
 *
 * What it gives up is a game that runs from its `index.html`: the Studio hands over a canvas, the files and a place to keep things, and
 * a game says in one module how it runs with those. What would make it wrong is a Studio that ran pages instead.
 */
import { createRequire } from 'node:module';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Refusal } from '../task.ts';
import { type ContentSaid, contentPlugin } from '../vite/content.ts';
import { type Sized, refusedBy } from './takes.ts';

/** What `driftengine.json` at the top of the project says of the game. */
export interface GameSaid {
  readonly id?: string;
  readonly name?: string;
  readonly description?: string;
  readonly author?: string;
  /** The module the Studio runs: `src/studio.ts` where absent. */
  readonly entry?: string;
  /** A `.webp` for its page. */
  readonly cover?: string;
  readonly accent?: string;
  /** The game takes the pointer, for looking around. */
  readonly pointer?: boolean;
  /** Settings of the format's own that go into game.json as they are. */
  readonly settings?: Readonly<Record<string, unknown>>;
  /** Parts of the game by name, and whether they are in it: see `driftengine:content`. */
  readonly content?: Readonly<Record<string, ContentSaid>>;
  /** How many MB the Studio lets this one have, where that is more than anybody's. */
  readonly mostMB?: number;
  /** What `driftengine release` runs, as commands, and whether it pushes. */
  readonly release?: {
    readonly checks?: readonly string[];
    readonly builds?: readonly string[];
    readonly sends?: readonly string[];
    readonly push?: boolean;
  };
}

export interface Packed {
  readonly folder: string;
  readonly files: number;
  readonly bytes: number;
  readonly codeLetters: number;
  readonly version: string;
}

interface Vite {
  build(config: object): Promise<unknown>;
  minify?(
    name: string,
    code: string,
    options: object,
  ): Promise<{ code: string; errors?: unknown[] }>;
  parseAst?(code: string): { body: unknown };
}

export const ENTRY = `export default {
  async run({ canvas, assets, store }) {
    const game = await startGame(canvas, (path) => assets.read(path), store);
    return { pause: (on) => game.pause(on), dispose: () => game.dispose() };
  },
};`;

export function saidOf(root: string): GameSaid {
  const file = path.join(root, 'driftengine.json');
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as GameSaid;
  } catch (error) {
    throw new Refusal((error as Error).message, { where: 'driftengine.json' });
  }
}

export async function packGame(
  root: string,
  named: string,
  say: (line: string) => void,
): Promise<Packed> {
  const said = saidOf(root);
  const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    name?: string;
    version?: string;
    description?: string;
    author?: string | { name?: string };
  };
  const {
    entry = 'src/studio.ts',
    id = plain(manifest.name ?? 'game'),
    name = manifest.name ?? 'Game',
  } = said;
  if (!existsSync(path.join(root, entry)))
    throw new Refusal(`There is no ${entry}, which is what the Studio runs`, {
      fix: `Write it, or name another as "entry" in driftengine.json. It has to say how the game runs on what it is given:\n\n${ENTRY}\n`,
    });
  const out = path.resolve(root, named);
  if (existsSync(out) && readdirSync(out).length > 0 && !existsSync(path.join(out, 'game.json')))
    throw new Refusal(`${named} is there and is something else`, { fix: 'Name another folder' });
  const vite = (await import(
    pathToFileURL(createRequire(path.join(root, 'package.json')).resolve('vite')).href
  ).catch(() => {
    throw new Refusal('There is no Vite in this project to build the game with', {
      fix: 'npm install -D vite',
    });
  })) as Vite;
  const library = id.replace(/[^a-z0-9]/g, '');
  const inside = path.join(out, 'code', 'lib', library);
  /* Beside the place it is to have, and moved there once all of it is made: what breaks off half way leaves the last one standing. */
  const work = `${out}.making`;
  rmSync(work, { recursive: true, force: true });
  const at = (file: string): string => path.join(work, path.relative(out, file));
  mkdirSync(at(inside), { recursive: true });
  try {
    const wanted = new Map<string, string>();
    await vite.build({
      root,
      logLevel: 'warn',
      publicDir: false,
      plugins: [contentPlugin(said.content ?? {}, false), collected(root, wanted)],
      define: { 'process.env.NODE_ENV': '"production"' },
      build: {
        outDir: at(inside),
        emptyOutDir: true,
        assetsInlineLimit: 1e6,
        lib: { entry: path.join(root, entry), formats: ['es'], fileName: () => 'index.js' },
        rollupOptions: {
          output:
            'rolldownVersion' in vite ? { codeSplitting: false } : { inlineDynamicImports: true },
        },
      },
    });
    const file = path.join(at(inside), 'index.js');
    let code = readFileSync(file, 'utf8');
    if (vite.minify !== undefined) {
      const small = await vite.minify('index.js', code, {
        module: true,
        compress: { target: 'es2022' },
        mangle: true,
        codegen: { removeWhitespace: true },
        sourcemap: false,
      });
      if ((small.errors?.length ?? 0) > 0)
        throw new Refusal(
          `The code could not be made smaller: ${JSON.stringify(small.errors?.[0])}`,
        );
      code = small.code;
      writeFileSync(file, code);
    }
    refuseCode(code, vite);
    writeFileSync(
      path.join(work, 'code', 'main.js'),
      `/** ${name} is a program of its own. */\nimport game from '${library}';\n\nexport default game;\n`,
    );
    for (const [asked, from] of wanted) {
      /* Asked for by code that is not there any more: a chapter that is switched off. */
      if (!code.includes(asked)) continue;
      mkdirSync(path.dirname(path.join(work, asked)), { recursive: true });
      copyFileSync(from, path.join(work, asked));
    }
    /* A folder beside the code whose files are asked for by a name that is put together while the game runs. */
    const publicFolder = path.join(root, 'public');
    if (existsSync(publicFolder))
      for (const one of everything(publicFolder)) {
        const to = path.join(work, 'assets', path.relative(publicFolder, one));
        mkdirSync(path.dirname(to), { recursive: true });
        copyFileSync(one, to);
      }
    if (said.cover !== undefined)
      copyFileSync(path.join(root, said.cover), path.join(work, 'cover.webp'));
    const version = manifest.version ?? '1.0.0';
    writeFileSync(
      path.join(work, 'game.json'),
      `${JSON.stringify({ format: 1, id, name, version, description: said.description ?? manifest.description ?? '', author: said.author ?? (typeof manifest.author === 'string' ? manifest.author : (manifest.author?.name ?? '')), start: 'main', variables: {}, saved: [], input: {}, settings: { ...(said.accent === undefined ? {} : { accent: said.accent }), ...(said.pointer === undefined ? {} : { pointer: said.pointer }), ...said.settings }, custom: true }, null, 2)}\n`,
    );
    const files: Sized[] = everything(work)
      .map((one) => ({
        path: path.relative(work, one).split(path.sep).join('/'),
        size: statSync(one).size,
      }))
      .filter(
        ({ path: one }) => !one.startsWith('code/') && one !== 'game.json' && one !== 'cover.webp',
      );
    const wrong = refusedBy(
      files,
      code.length,
      said.mostMB === undefined ? {} : { game: said.mostMB * 1048576 },
    );
    if (wrong.length > 0)
      throw new Refusal(
        `The Studio would not take it:\n${wrong.map((one) => `  ${one}`).join('\n')}`,
      );
    rmSync(out, { recursive: true, force: true });
    const { renameSync } = await import('node:fs');
    renameSync(work, out);
    const bytes = files.reduce((sum, { size }) => sum + size, 0);
    const left = Object.entries(said.content ?? {}).filter(([, on]) => !on);
    if (left.length > 0)
      say(`  left out, with everything only they ask for: ${left.map(([one]) => one).join(', ')}`);
    return { folder: named, files: files.length, bytes, codeLetters: code.length, version };
  } catch (error) {
    rmSync(work, { recursive: true, force: true });
    throw error;
  }
}

/** What the Studio's own page cannot run, said by what it is. */
function refuseCode(code: string, vite: Vite): void {
  if (/\bimport\.meta\b/.test(code))
    throw new Refusal(
      'The code asks where it is with import.meta, and in the Studio it is nowhere',
      {
        fix: 'Ask for files by `import url from "./hall.drft?url"`, and leave what only runs while you develop behind import.meta.env.DEV',
      },
    );
  if (vite.parseAst === undefined) return;
  const waits = (node: unknown): boolean => {
    if (Array.isArray(node)) return node.some(waits);
    if (node === null || typeof node !== 'object') return false;
    const { type = '', await: isWaiting } = node as { type?: string; await?: boolean };
    if (/Function|MethodDefinition|PropertyDefinition/.test(type)) return false;
    return (
      type === 'AwaitExpression' ||
      (type === 'ForOfStatement' && isWaiting === true) ||
      Object.values(node).some(waits)
    );
  };
  if (waits(vite.parseAst(code).body))
    throw new Refusal('The code waits at the top of a file, and the Studio runs none that does', {
      fix: 'Put what waits into a function that `run` calls',
    });
}

/** `import url from './hall.drft?url'` is the path the Studio hands the file out by, and the file is taken along. */
function collected(root: string, wanted: Map<string, string>): object {
  const mark = '\0driftengine-file:';
  const taken = (id: string): string => {
    /* What the build made of a model is in the cache under a long name, and is called what the model is called. */
    const cached = /[/\\]\.cache[/\\]driftengine[/\\]models[/\\](\w+)[/\\]([^/\\]+)$/.exec(id);
    if (cached !== null) {
      const name = `assets/${cached[2]}`;
      const own =
        wanted.has(name) && wanted.get(name) !== id
          ? `assets/${cached[1]!.slice(0, 6)}-${cached[2]}`
          : name;
      wanted.set(own, id);
      return own;
    }
    const asked = path
      .relative(root, id)
      .split(path.sep)
      .join('/')
      .replace(/^(\.\.\/)+/, '')
      .replace(/^(src\/|public\/)?(assets\/)?/, 'assets/')
      .replace(/\.opus$/, '.ogg');
    wanted.set(asked, id);
    return asked;
  };
  return {
    name: 'driftengine-files',
    enforce: 'pre',
    async resolveId(
      this: {
        resolve(
          source: string,
          importer: string | undefined,
          options: object,
        ): Promise<{ id: string } | null>;
      },
      source: string,
      importer: string | undefined,
    ) {
      if (!source.endsWith('?url')) return null;
      const found = await this.resolve(source.slice(0, -4), importer, { skipSelf: true });
      const id = found?.id.split('?')[0];
      return id !== undefined && existsSync(id) ? `${mark}${id}.js` : null;
    },
    load: (id: string) =>
      id.startsWith(mark)
        ? `export default ${JSON.stringify(taken(id.slice(mark.length, -3)))};`
        : null,
  };
}

const everything = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.name.startsWith('.')
      ? []
      : one.isDirectory()
        ? everything(path.join(folder, one.name))
        : [path.join(folder, one.name)],
  );
const plain = (name: string): string =>
  name
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'game';
