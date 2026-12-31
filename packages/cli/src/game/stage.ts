/**
 * The game, open in a browser on this machine's own graphics card, with its clock in the tool's hands.
 *
 * **A server and a browser of its own each time, and neither kept.** A dev server that is left running hands back modules that are not
 * what is on disk, behind an HTTP 200, and a tool then answers about code that was changed an hour ago. Both start in about two seconds.
 * So what is looked at is always what is there, and a picture can say which state of the project it is of.
 */
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { ToolView } from '@driftengine/core';
import { launch, requireHardwareGpu } from '@driftengine/core/scripts/browser.mjs';
import { MOBILE_DEVICE, connect } from '@driftengine/core/scripts/cdp.mjs';
import { deviceNamed } from '@driftengine/core/scripts/devices.mjs';
import { gpuFlagsFor, lookUrl } from '@driftengine/core/scripts/look.mjs';
import { keyOf } from '@driftengine/core/scripts/play.mjs';
import { decodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';
import { steppedClockScript } from '@driftengine/core/scripts/steppedClock.mjs';
import type { Texels } from '../pictures.ts';
import { Refusal } from '../task.ts';
import { warn } from '../voice.ts';
import {
  COUNTS_FILES,
  IS_KNOWN_NOT_TO,
  NEVER_TELLS,
  TELLS_WITHIN,
  readyWhen,
  tellsTools,
} from './ready.ts';

export interface StageOptions {
  /** More of the server that is started for it. */
  readonly plugins?: readonly object[];
  readonly root: string;
  /** Where the game runs already, instead of a server of its own. */
  readonly url?: string;
  /** The page of it, where it is not the first. */
  readonly page?: string;
  readonly backend?: 'webgpu' | 'webgl2';
  readonly width?: number;
  readonly height?: number;
  readonly isPhone?: boolean;
  /** One of `devices.mjs`. */
  readonly device?: string;
  readonly seed?: number;
  /** A save it goes on from, by the name the game has for it or as a file. */
  readonly save?: string;
  readonly flags?: readonly string[];
  readonly beforeLoad?: string;
  /** The page's own clock, for whatever measures time. */
  readonly isFree?: boolean;
  /** Nobody looks at it: the game is told so before its first line, and no shader is waited for. See `isBare` in the engine. */
  readonly isBare?: boolean;
}

/** What the page says a game told the tools. */
export interface Told {
  readonly has: readonly string[];
  readonly places: readonly string[];
  readonly saves: readonly string[];
  readonly acts: Readonly<
    Record<
      string,
      { readonly held: readonly string[]; readonly seconds: number; readonly from: string | null }
    >
  >;
  readonly screens: readonly string[];
  readonly languages: readonly string[];
  readonly qualities: readonly string[];
}

export interface Page {
  readonly logs: readonly string[];
  call(method: string, params?: object): Promise<Record<string, unknown>>;
  eval(expression: string): Promise<unknown>;
  settled(expression: string, options?: { timeoutMs?: number; settleMs?: number }): Promise<void>;
  frames(count?: number): Promise<void>;
  complaints(): string[];
}

/** Told in the page before the game's own scripts: keeps the renderer, and says when it has drawn. */
const SEEN = `(() => { const told = globalThis.__driftengineRenderer; globalThis.__driftengineRenderer = (renderer) => { told?.(renderer); globalThis.__driftengineSeen = renderer; }; })();`;

/** What `isBare` of the engine asks for. */
const BARE = 'globalThis.__driftengineBare = true;';

export class Stage {
  readonly page: Page;
  readonly gpu: string;
  readonly told: Told;
  private readonly held = new Set<string>();
  /** The save every beginning goes on from. */
  private save: string | null = null;
  /** What is true of the page once the game is ready: `readyWhen`. */
  private readonly ready: string;
  constructor(
    page: Page,
    gpu: string,
    told: Told,
    ready = readyWhen(0),
    private readonly isBare = false,
  ) {
    this.ready = ready;
    this.page = page;
    this.gpu = gpu;
    this.told = told;
  }

  /** Let the game go on by so many pictures, each as long as the next unless they are to be as uneven as on a real screen. */
  async run(frames: number, hz = 60, isUneven = false): Promise<void> {
    /* A stretch at a time, so that one answer never takes longer than an answer may. */
    for (let left = Math.max(0, Math.round(frames)); left > 0; left -= 240)
      await this.page.eval(`__driftengineClock.run(${Math.min(left, 240)}, ${hz}, ${isUneven})`);
  }

  /** The game from its beginning again, which is how the same moment is come to twice. */
  async again(goesOn = true): Promise<void> {
    this.held.clear();
    await this.page.eval('void (globalThis.__driftengineGone = true)');
    await this.page.call('Page.reload');
    await this.page.settled(
      'globalThis.__driftengineGone === undefined && globalThis.__driftengineClock?.taken === true',
      { timeoutMs: 90_000, settleMs: 0 },
    );
    await this.settle();
    if (goesOn && this.save !== null) await this.load(this.save);
  }

  /** Go on from a save: the text of one, or one the game has a name for. After `again` it is gone on from as well. */
  async load(save: string): Promise<void> {
    this.needs('load', 'saves to go on from', `saves: ['chapter 2'], load: (save) => …`);
    this.save = save;
    await this.page.eval(
      `(async () => { await __driftengineGame.load(${JSON.stringify(save)}); })()`,
    );
    await this.settle();
  }

  /** Put somebody at a place, and wait until it is there to be looked at. */
  async put(place: string): Promise<void> {
    this.needs('put', 'places to put somebody at', `places: ['gate'], put: (place) => …`);
    if (this.told.places.length > 0 && !this.told.places.includes(place))
      throw new Refusal(`The game has no place "${place}"`, {
        fix: `It has ${this.told.places.join(', ')}`,
      });
    await this.page.eval(
      `(async () => { await __driftengineGame.put(${JSON.stringify(place)}); })()`,
    );
    await this.settle();
  }

  /** Until it is ready again and no shader is on its way. */
  async settle(): Promise<void> {
    await this.page.settled(this.ready, { timeoutMs: 60_000, settleMs: 0 });
    if (this.isBare) return;
    await this.page
      .eval('(async () => { await globalThis.__driftengineSeen?.ready?.(); })()')
      .catch(() => {});
  }

  /** Hold exactly these keys. */
  async keys(codes: readonly string[]): Promise<void> {
    for (const code of [...this.held])
      if (!codes.includes(code)) {
        this.held.delete(code);
        await this.page.call('Input.dispatchKeyEvent', { type: 'keyUp', ...keyOf(code) });
      }
    for (const code of codes)
      if (!this.held.has(code)) {
        this.held.add(code);
        await this.page.call('Input.dispatchKeyEvent', { type: 'keyDown', ...keyOf(code) });
      }
  }

  /** Begin something the game can do; the answer ends it. */
  async act(name: string): Promise<() => Promise<void>> {
    this.needs('acts', 'anything it can be told to do', `acts: { walk: { held: ['KeyW'] } }`);
    const act = this.told.acts[name];
    if (act === undefined)
      throw new Refusal(`The game has no act "${name}"`, {
        fix: `It has ${Object.keys(this.told.acts).join(', ')}`,
      });
    const at = JSON.stringify(name);
    await this.keys(act.held);
    await this.page.eval(`void __driftengineGame.acts[${at}].begin?.()`);
    return async () => {
      await this.page.eval(`void __driftengineGame.acts[${at}].end?.()`);
      await this.keys([]);
    };
  }

  /** Look from somewhere, or give the game its own camera back. */
  async view(view: ToolView | null): Promise<void> {
    this.needs('camera', 'a camera a tool can move', `camera: (view) => (toolView = view)`);
    await this.page.eval(`void __driftengineGame.camera(${JSON.stringify(view)})`);
  }

  async state(): Promise<unknown> {
    return this.told.has.includes('state')
      ? await this.page.eval('__driftengineGame.state()')
      : undefined;
  }

  /** What is on the screen now. */
  async picture(): Promise<Texels> {
    /* Two turns of the standing clock: a camera that was moved is drawn in the next picture. */
    await this.page.eval(
      'new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))))',
    );
    const { data } = (await this.page.call('Page.captureScreenshot', { format: 'png' })) as {
      data: string;
    };
    const { rgba, width, height } = rgbaOf(decodePng(Buffer.from(data, 'base64')));
    return { rgba, width, height };
  }

  /** The tools that run in the page: they come from the tools' own server and are not there without it. */
  async tools(): Promise<void> {
    if ((await this.page.eval('globalThis.__driftenginePage !== undefined')) === true) return;
    await this.page.eval(`import('/${PAGE_TOOLS}')`).catch((error: Error) => {
      throw new Refusal('Whoever is in the picture cannot be watched here', {
        fix: `Leave out --url, so that the tool serves the game itself: ${error.message.split('\n')[0]}`,
      });
    });
  }

  needs(field: string, what: string, how: string): void {
    if (!this.told.has.includes(field))
      throw new Refusal(`The game told the tools of no ${what.replace(/^(a|an) /, '')}`, {
        fix: `Say it where the game begins: forTools({ …, ${how} }) from @driftengine/core`,
      });
  }
}

const PAGE_TOOLS = '@driftengine-tools';

/** Open the game, and close everything again whatever happens. */
export async function onStage<T>(
  options: StageOptions,
  use: (stage: Stage) => Promise<T>,
): Promise<T> {
  const {
    backend = 'webgpu',
    width = 1280,
    height = 720,
    isPhone = false,
    device,
    seed = 1,
    isFree = false,
    isBare = false,
  } = options;
  const flags = gpuFlagsFor() as string[] | null;
  if (flags === null)
    throw new Refusal(`Looking at a game is not supported on ${process.platform}`);
  let worse: { beforeLoad: string; prepare?: (page: unknown) => Promise<unknown> } = {
    beforeLoad: '',
  };
  if (device !== undefined)
    try {
      worse = deviceNamed(device);
    } catch (error) {
      throw new Refusal((error as Error).message);
    }
  const isToTell = tellsTools(options.root);
  const ready = readyWhen(isToTell ? TELLS_WITHIN : 0);
  return await served(
    options,
    async (url) => {
      const browser = await launch({ flags: [...flags, ...(options.flags ?? [])] });
      try {
        const client = await connect(browser.port, { timeoutMs: 60_000 });
        try {
          const gpu = (await requireHardwareGpu(client)) as string;
          const beforeLoad = [
            COUNTS_FILES,
            isBare ? BARE : '',
            SEEN,
            worse.beforeLoad,
            options.beforeLoad ?? '',
            isFree
              ? ''
              : steppedClockScript({
                  startWhen: ready,
                  seed,
                  standsFrom: isToTell ? IS_KNOWN_NOT_TO : 'true',
                }),
          ].join('\n');
          const page = (await client.page(
            lookUrl(new URL(options.page ?? '', url).href, backend),
            isPhone ? 390 : width,
            isPhone ? 844 : height,
            { beforeLoad, ...(isPhone ? { device: MOBILE_DEVICE } : {}) },
          )) as Page;
          await worse.prepare?.(page);
          const isThere = (): Promise<void> =>
            page
              .settled(
                isFree ? ready : `globalThis.__driftengineClock?.taken === true && ${ready}`,
                {
                  timeoutMs: 90_000,
                  settleMs: 0,
                },
              )
              .catch(() => {
                const said = page.logs.slice(-8).join('\n');
                throw new Refusal('The game was not ready within 90 seconds', {
                  fix: `Its console: ${said === '' ? 'nothing' : said}`,
                });
              });
          await isThere();
          if (
            isToTell &&
            (await page.eval('globalThis.__driftengineGame === undefined')) === true
          ) {
            await page.eval(NEVER_TELLS);
            await page.eval('void (globalThis.__driftengineGone = true)');
            await page.call('Page.reload');
            await page.settled('globalThis.__driftengineGone === undefined', {
              timeoutMs: 90_000,
              settleMs: 0,
            });
            await isThere();
          }
          if (!isBare)
            await page
              .eval('(async () => { await globalThis.__driftengineSeen?.ready?.(); })()')
              .catch(() => {});
          const told = (await page.eval(TOLD)) as Told;
          const stage = new Stage(page, gpu, told, ready, isBare);
          if (options.save !== undefined)
            await stage.load(savedAs(options.save, options.root, told));
          const answer = await use(stage);
          /* The ear `listen` puts in is of an old kind, and the page says so of itself. */
          const own = /ScriptProcessorNode is deprecated/;
          for (const line of [...new Set(page.complaints())]
            .filter((one) => options.beforeLoad === undefined || !own.test(one))
            .slice(0, 6))
            warn(`the console: ${line.slice(0, 300)}`);
          return answer;
        } finally {
          client.close();
        }
      } finally {
        await browser.close();
      }
    },
    { plugins: options.plugins ?? [] },
  );
}

/** The save that is meant by a name: the text of the file, or the name where the game knows it. */
function savedAs(save: string, root: string, { saves }: Told): string {
  if (saves.includes(save)) return save;
  const file = path.resolve(root, save);
  if (!existsSync(file))
    throw new Refusal(`There is no save ${save}`, {
      fix:
        saves.length === 0
          ? 'Name a file with one'
          : `The game has ${saves.join(', ')}, or name a file with one`,
    });
  return readFileSync(file, 'utf8');
}

const TOLD = `(() => {
  const game = globalThis.__driftengineGame;
  if (game === undefined) return { has: [], places: [], saves: [], acts: {}, screens: [], languages: [], qualities: [] };
  const acts = Object.fromEntries(Object.entries(game.acts ?? {}).map(([name, act]) => [name, { held: [...(act.held ?? [])], seconds: act.seconds ?? 2, from: act.from ?? null }]));
  return { has: Object.keys(game).filter((name) => game[name] !== undefined), places: [...(game.places ?? [])], saves: [...(game.saves ?? [])], acts, screens: [...(game.screens ?? [])], languages: [...(game.languages ?? [])], qualities: [...(game.qualities ?? [])] };
})()`;

interface ViteServer {
  readonly resolvedUrls?: { readonly local: readonly string[] } | null;
  listen(): Promise<unknown>;
  close(): Promise<void>;
}

/** The game's address: the one that was given, or a server of its own for as long as it is used. */
export async function served<T>(
  { root, url }: Pick<StageOptions, 'root' | 'url'>,
  use: (url: string) => Promise<T>,
  more: { readonly server?: object; readonly plugins?: readonly object[] } = {},
): Promise<T> {
  if (url !== undefined) return await use(url);
  let vite: {
    createServer(options: object): Promise<ViteServer>;
    readonly defaultClientConditions?: readonly string[];
  };
  try {
    /* The project's own, or, for a model that lies in no project, one that is here beside this. */
    const at = [path.join(root, 'package.json'), import.meta.url].flatMap((from) => {
      try {
        return [createRequire(from).resolve('vite')];
      } catch {
        return [];
      }
    })[0];
    if (at === undefined) throw new Error('no Vite');
    vite = (await import(pathToFileURL(at).href)) as typeof vite;
  } catch {
    throw new Refusal('There is no Vite in this project to serve the game with', {
      fix: 'Start the game yourself and name its address with --url',
    });
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const file = [path.join(here, 'pageTools.ts'), path.join(here, 'pageTools.js')].find((one) =>
    existsSync(one),
  );
  /* Whoever works on the engine itself runs this from its source, and the page has to be of the same. */
  const isSource = [...process.execArgv, process.env.NODE_OPTIONS ?? ''].some((one) =>
    one.includes('drift-source'),
  );
  const server = await vite.createServer({
    root,
    ...(isSource
      ? { resolve: { conditions: ['drift-source', ...(vite.defaultClientConditions ?? [])] } }
      : {}),
    logLevel: 'error',
    clearScreen: false,
    server: {
      host: '127.0.0.1',
      port: 0,
      strictPort: false,
      hmr: false,
      fs: { strict: false },
      ...more.server,
    },
    plugins: [
      ...(more.plugins ?? []),
      {
        name: 'driftengine-tools',
        resolveId: (id: string) =>
          id === `/${PAGE_TOOLS}` || id === PAGE_TOOLS ? file : undefined,
      },
    ],
  });
  try {
    await server.listen();
    const address = server.resolvedUrls?.local[0];
    if (address === undefined) throw new Error('the dev server did not say where it is');
    return await use(address);
  } finally {
    await server.close();
  }
}
