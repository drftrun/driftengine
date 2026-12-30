/**
 * The engine's part of a game's build: a model that is imported is shipped as a `.drft`, whatever it was made in.
 *
 *     import { driftEngine } from '@driftengine/cli/vite';
 *     export default defineConfig({ plugins: [driftEngine()] });
 *
 *     import hall from './models/hall.glb?url';   // the address of hall.drft, baked and packed
 *     const { meshes } = await readModel({ name: hall, bytes });   // reads either
 *
 * Whoever makes the model goes on in Blender and saves over the same file. It is baked again when it has changed, and what was baked is
 * kept in node_modules/.cache. A model that is asked for some other way, out of `public/` or by a name put together while the game
 * runs, is not touched: other formats go on working, and at the end of a build a line says what each of them would weigh.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { BakeGiven } from '../bake/bake.ts';
import { cacheOf, keyOf, writeWhole } from '../cache.ts';
import { KEYS } from '../seal/keys.ts';
import { version } from '../version.ts';
import { heardBy } from '../voice.ts';
import { type ContentSaid, contentPlugin, leaveOut } from './content.ts';

/** What of a build is the engine's to do: how models are baked, which are sealed, and what it says. */
export interface DriftEngineOptions {
  /** How models are baked: whatever `driftengine bake` may be told. Packed where nothing is said. */
  readonly bake?: BakeGiven;
  /** Leave imported models as they are. */
  readonly keepModels?: boolean;
  /**
   * Which key a file is sealed with in the build, by its path from the project's root, or null for one that ships open. The key is one
   * of `driftengine key`, and the game opens the file with `keys` on the loader or `openFile`. While you develop everything is open.
   */
  readonly seal?: (file: string) => string | null;
  /** Say nothing about models that ship as they are. */
  readonly quiet?: boolean;
}

/** Files that a modelling tool wrote and that a player should get as a `.drft`. */
export const RAW_MODEL = /\.(glb|gltf|fbx|obj|stl|usdz|usda|3mf|blend)$/i;
const ASKED = /\.(glb|gltf|fbx|obj|stl|usdz|usda|3mf|blend)\?url$/i;
const MARK = '\0driftengine-model:';

/** A plugin as Vite takes one in a config, whichever Vite the game has: what is in it is between the two of them. */
export interface EnginePlugin {
  readonly name: string;
  readonly enforce?: 'pre';
}
/** A plugin of Vite's, as much of one as is made here. */
interface Hooks extends EnginePlugin {
  [hook: string]: unknown;
}

/** A model file as the packed `.drft` it ships as, made once for as long as neither it nor how it is made changes. */
export async function shipped(
  file: string,
  root: string,
  told: BakeGiven = {},
  say: (line: string) => void = () => {},
): Promise<string> {
  const beside =
    /\.gltf$/i.test(file) || /\.obj$/i.test(file)
      ? readdirSync(path.dirname(file))
          .filter((one) => /\.(bin|mtl|png|jpe?g|webp|ktx2)$/i.test(one))
          .map((one) => path.join(path.dirname(file), one))
      : [];
  const settings = { pack: true, ...told };
  const key = keyOf('model', { version, files: [file, ...beside], settings });
  const out = path.join(
    cacheOf(root),
    'models',
    key,
    `${path.basename(file).replace(/\.[^.]+$/, '')}.drft`,
  );
  if (existsSync(out)) return out;
  mkdirSync(path.dirname(out), { recursive: true });
  const { bakeFile } = await import('../bake/bake.ts');
  const heard: string[] = [];
  await heardBy(
    { say: (line) => heard.push(line), warn: (line) => say(`${path.basename(file)}: ${line}`) },
    async () => await bakeFile(file, { ...settings, out }, root),
  );
  const mb = (one: string): string => `${(statSync(one).size / 1048576).toFixed(2)} MB`;
  say(`${path.relative(root, file)} (${mb(file)}) ships as ${path.basename(out)} (${mb(out)})`);
  return out;
}

/** A file sealed for the build, kept beside what models are kept in: made anew only when it or its key has changed. */
async function sealedFor(file: string, root: string, name: string): Promise<string> {
  const { sealed } = await import('../seal/sealed.ts');
  const out = path.join(
    cacheOf(root),
    'models',
    keyOf('sealed', { version, files: [file, path.join(root, KEYS)], settings: name }),
    path.basename(file),
  );
  if (!existsSync(out)) writeWhole(out, await sealed(root, file, { key: name }));
  return out;
}

/** The plugin for a game's build: every model that is imported is shipped as a `.drft`. */
export function driftEngine({
  bake,
  seal,
  keepModels = false,
  quiet = false,
}: DriftEngineOptions = {}): EnginePlugin[] {
  let root = process.cwd();
  let publicFolder = '';
  let isDeveloped = false;
  let tell: (line: string) => void = console.log;
  const relative = (file: string): string => path.relative(root, file).split(path.sep).join('/');
  const said = (): { content?: Record<string, ContentSaid> } => {
    const file = path.join(root, 'driftengine.json');
    return existsSync(file)
      ? (JSON.parse(readFileSync(file, 'utf8')) as { content?: Record<string, ContentSaid> })
      : {};
  };
  const main: Hooks = {
    name: 'driftengine',
    enforce: 'pre',
    configResolved(config: {
      root: string;
      publicDir: string;
      command: string;
      logger: { info(line: string): void };
    }) {
      root = config.root;
      publicFolder = config.publicDir;
      isDeveloped = config.command === 'serve';
      tell = (line) => config.logger.info(`[driftengine] ${line}`);
    },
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
      const content = contentPlugin({}, true) as { resolveId(source: string): string | null };
      const own = content.resolveId(source);
      if (own !== null) return own;
      const isSealed =
        !isDeveloped &&
        seal !== undefined &&
        source.endsWith('?url') &&
        !source.includes('/.cache/driftengine/');
      if (!isSealed && (keepModels || !ASKED.test(source))) return null;
      const found = await this.resolve(source.slice(0, -4), importer, { skipSelf: true });
      const file = found?.id.split('?')[0];
      if (file === undefined || !existsSync(file)) return null;
      const isMade = !keepModels && RAW_MODEL.test(file);
      return isMade || (isSealed && seal?.(relative(file)) != null) ? `${MARK}${file}.js` : null;
    },
    async load(this: { addWatchFile(file: string): void }, id: string) {
      if (id === '\0driftengine:content')
        return (
          contentPlugin(said().content ?? {}, isDeveloped) as { load(id: string): string }
        ).load(id);
      if (!id.startsWith(MARK)) return null;
      const file = id.slice(MARK.length, -3);
      this.addWatchFile(file);
      const name = isDeveloped ? null : (seal?.(relative(file)) ?? null);
      const model =
        !keepModels && RAW_MODEL.test(file) ? await shipped(file, root, bake, tell) : file;
      const out = name === null ? model : await sealedFor(model, root, name);
      return `import url from ${JSON.stringify(`${out.split(path.sep).join('/')}?url`)};\nexport default url;`;
    },
    /** What ships as it was made, and what each would weigh: told, and never stopped. */
    async writeBundle(
      options: { dir?: string },
      bundle: Readonly<Record<string, { type: string; fileName: string }>>,
    ) {
      if (isDeveloped) return;
      leaveOut(said().content ?? {}, publicFolder, options.dir ?? '');
      if (quiet) return;
      const raw = [
        ...Object.values(bundle)
          .filter(({ type, fileName }) => type === 'asset' && RAW_MODEL.test(fileName))
          .map(({ fileName }) => path.join(options.dir ?? '', fileName)),
        ...modelsIn(publicFolder),
      ];
      if (raw.length === 0) return;
      const all = raw.reduce((sum, one) => sum + statSync(one).size, 0);
      tell(
        `${raw.length} ${raw.length === 1 ? 'model ships' : 'models ship'} as ${raw.length === 1 ? 'it was' : 'they were'} made, ${(all / 1048576).toFixed(1)} MB: ${raw
          .slice(0, 4)
          .map((one) => path.basename(one))
          .join(
            ', ',
          )}${raw.length > 4 ? ' …' : ''}. As .drft they load sooner and weigh less: npx driftengine bake --all shows by how much. driftEngine({ quiet: true }) silences this`,
      );
    },
  };
  return [main];
}

/** Every model in a folder and the folders in it that is not a `.drft` yet. */
export const modelsIn = (folder: string): string[] =>
  folder === '' || !existsSync(folder)
    ? []
    : readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
        one.name.startsWith('.') || one.name === 'node_modules'
          ? []
          : one.isDirectory()
            ? modelsIn(path.join(folder, one.name))
            : RAW_MODEL.test(one.name)
              ? [path.join(folder, one.name)]
              : [],
      );
