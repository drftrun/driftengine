import type { PlayModule } from './play.ts';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { inPage, watchDrawing } from './frameProbe.ts';
import type { Project } from './project.ts';
import type { Content } from './protocol.ts';

/**
 * The game itself, running: served by its own Vite, opened in Chrome on this machine's GPU.
 *
 * **A server and a browser of its own for each question, and neither kept.** A dev server left running
 * hands back modules that do not match the file on disk, behind an HTTP 200, and the answer is then about
 * code the agent has already changed. Starting both costs about two seconds.
 *
 * Every instrument is the installed engine's, from `@driftengine/core/scripts`, which refuses a software
 * rasteriser rather than describe what it drew.
 */

/** As much of a page, of `cdp.mjs`, as is used here. */
export interface Page {
  readonly logs: readonly string[];
  call(method: string, params?: object): Promise<Record<string, unknown>>;
  eval(expression: string): Promise<unknown>;
  settled(expression: string, options?: { timeoutMs?: number; settleMs?: number }): Promise<void>;
  frames(count?: number): Promise<void>;
  screenshot(file: string): Promise<string>;
  close(): Promise<void>;
}
interface Client {
  page(url: string, width?: number, height?: number, options?: object): Promise<Page>;
  close(): void;
}
interface BrowserModule {
  launch(options: object): Promise<{ readonly port: number; close(): Promise<void> }>;
  requireHardwareGpu(client: Client): Promise<string>;
}
interface LookModule {
  look(options: object): Promise<LookReport>;
  formatLook(report: LookReport): string;
  gpuFlagsFor(): string[] | null;
  lookUrl(url: string, backend: string): string;
}
export interface LookReport {
  readonly ok: boolean;
  readonly captures: readonly { readonly file: string; readonly stats: unknown }[];
}

const SCRIPTS = '@driftengine/core/scripts';

export class Game {
  constructor(private readonly project: Project) {}

  async instruments(): Promise<
    LookModule & BrowserModule & { connect(port: number): Promise<Client> }
  > {
    const why = 'looking at the game';
    const [look, browser, cdp] = await Promise.all([
      this.project.load<LookModule>(`${SCRIPTS}/look.mjs`, why),
      this.project.load<BrowserModule>(`${SCRIPTS}/browser.mjs`, why),
      this.project.load<{ connect(port: number): Promise<Client> }>(`${SCRIPTS}/cdp.mjs`, why),
    ]);
    return { ...look, ...browser, ...cdp };
  }

  /** What presses pads and glass. An engine from before 4.34 has neither, and is told so by whoever asks for one. */
  async presses(): Promise<PlayModule> {
    const module = await this.project.load<Partial<PlayModule>>(
      `${SCRIPTS}/play.mjs`,
      'playing the game',
    );
    const missing = (): never => {
      throw new Error(
        'gamepads and fingers need @driftengine/core 4.34 or later: npm install @driftengine/core@latest',
      );
    };
    return {
      padScript: module.padScript ?? (() => ''),
      padTold: module.padTold ?? missing,
      touchesBetween: module.touchesBetween ?? missing,
    };
  }

  /** Run `use` with the address of the running game: `url` where one is given, or one served for it. */
  async served<T>(url: string | undefined, use: (url: string) => Promise<T>): Promise<T> {
    if (url !== undefined) return await use(url);
    const vite = await this.project
      .load<{ createServer(options: object): Promise<ViteServer> }>('vite', 'serving the game')
      .catch((error: Error) => {
        throw new Error(
          `${error.message}. Or start the game yourself and pass its address as url.`,
        );
      });
    const server = await vite.createServer({
      root: this.project.root,
      logLevel: 'error',
      clearScreen: false,
      server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false },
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

  /** Run `use` on a page open at the game on `backend`, its renderer drawing. */
  async open<T>(
    options: {
      readonly url: string | undefined;
      readonly backend: string;
      readonly width: number;
      readonly height: number;
      readonly flags?: readonly string[];
      readonly beforeLoad?: string;
      readonly signal: AbortSignal;
    },
    use: (page: Page, gpu: string) => Promise<T>,
  ): Promise<T> {
    const { launch, requireHardwareGpu, connect, gpuFlagsFor, lookUrl } = await this.instruments();
    const flags = gpuFlagsFor();
    if (flags === null)
      throw new Error(`looking at a game is not supported on ${process.platform}`);
    return await this.served(options.url, async (url) => {
      const browser = await launch({ flags: [...flags, ...(options.flags ?? [])] });
      const stop = (): void => void browser.close();
      options.signal.addEventListener('abort', stop, { once: true });
      try {
        const client = await connect(browser.port);
        const gpu = await requireHardwareGpu(client);
        const page = await client.page(
          lookUrl(url, options.backend),
          options.width,
          options.height,
          { beforeLoad: `${inPage(watchDrawing)}\n${options.beforeLoad ?? ''}` },
        );
        await page
          .settled('globalThis.__driftengineDrawn === true', { timeoutMs: 30_000, settleMs: 500 })
          .catch(() => {
            const said = page.logs.slice(-12).join('\n');
            throw new Error(
              `the game drew nothing within 30 seconds. Its console:\n${said || '(empty)'}`,
            );
          });
        return await use(page, gpu);
      } finally {
        options.signal.removeEventListener('abort', stop);
        await browser.close();
      }
    });
  }

  /** What the page shows, as a picture a model can look at. */
  async picture(page: Page): Promise<Content> {
    await page.frames(2);
    const shot = await page.call('Page.captureScreenshot', { format: 'png' });
    return { type: 'image', data: String(shot.data), mimeType: 'image/png' };
  }
}

interface ViteServer {
  readonly resolvedUrls?: { readonly local: readonly string[] } | null;
  listen(): Promise<unknown>;
  close(): Promise<void>;
}

/** Photograph the game as `npm run look` does, and hand back what it wrote as pictures. */
export async function photograph(
  project: Project,
  options: {
    readonly url: string | undefined;
    readonly backends: readonly string[];
    readonly surfaces: string;
    readonly allow: readonly unknown[];
  },
): Promise<{ readonly said: string; readonly ok: boolean; readonly pictures: Content[] }> {
  const game = new Game(project);
  const { look, formatLook } = await game.instruments();
  const out = await mkdtemp(path.join(tmpdir(), 'driftengine-look-'));
  try {
    return await game.served(options.url, async (url) => {
      const { backends, surfaces, allow } = options;
      const report = await look({ url, out, backends, surfaces, allow });
      const pictures: Content[] = [];
      for (const { file, stats } of report.captures) {
        if (stats === null) continue;
        const data = (await readFile(file)).toString('base64');
        pictures.push({ type: 'image', data, mimeType: 'image/png' });
      }
      const said = formatLook(report)
        .replaceAll(`${out}${path.sep}`, '')
        .replace('open the PNGs above and check they show', 'check the pictures show');
      return { said, ok: report.ok, pictures };
    });
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}
