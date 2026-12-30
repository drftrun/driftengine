/** Pictures of a model, taken in Chrome on the graphics card with the page beside this. */
import { existsSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';
import { writeDrft } from '@driftengine/drft';
import { onStage } from '../game/stage.ts';
import type { Texels } from '../pictures.ts';
import { warn } from '../voice.ts';
import type { Model } from './step.ts';
import type { Asked } from './viewPage.ts';

export type Side = Omit<Asked, 'model'>;

const FOLDER = '/driftengine-view/';

/** One picture for each side, in their order. */
export async function photographed(
  model: Model,
  sides: readonly Side[],
  {
    root,
    width = 900,
    height = 700,
    backend = 'webgpu',
  }: {
    readonly root: string;
    readonly width?: number;
    readonly height?: number;
    readonly backend?: 'webgpu' | 'webgl2';
  },
): Promise<Texels[]> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const page = [path.join(here, 'viewPage.ts'), path.join(here, 'viewPage.js')].find((one) =>
    existsSync(one),
  ) as string;
  const bytes = Buffer.from(writeDrft(model));
  const serving = {
    name: 'driftengine-view',
    configureServer(server: {
      middlewares: {
        use(
          at: string,
          handle: (request: IncomingMessage, answer: ServerResponse, next: () => void) => void,
        ): void;
      };
      transformIndexHtml(url: string, html: string): Promise<string>;
    }) {
      server.middlewares.use(FOLDER, (request, answer, next) => {
        const asked = (request.url ?? '').split('?')[0];
        if (asked === '/model.drft') {
          answer.setHeader('content-type', 'application/octet-stream');
          answer.end(bytes);
        } else if (asked === '/' || asked === '') {
          answer.setHeader('content-type', 'text/html');
          answer.end(
            `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body><script type="module" src="/@fs/${page.split(path.sep).join('/').replace(/^\//, '')}"></script></body>`,
          );
        } else next();
      });
    },
  };
  return await onStage(
    { root, page: FOLDER, width, height, backend, isFree: true, plugins: [serving] },
    async ({ page: tab }) => {
      await tab.settled('globalThis.driftengineView !== undefined', {
        timeoutMs: 60_000,
        settleMs: 0,
      });
      const out: Texels[] = [];
      for (const side of sides) {
        const wrong = (await tab.eval(
          `driftengineView(${JSON.stringify({ ...side, model: `${FOLDER}model.drft` })})`,
        )) as string[];
        for (const one of wrong) warn(one);
        const { data } = (await tab.call('Page.captureScreenshot', { format: 'png' })) as {
          data: string;
        };
        const { rgba, width: w, height: h } = rgbaOf(decodePng(Buffer.from(data, 'base64')));
        out.push({ rgba, width: w, height: h });
      }
      return out;
    },
  );
}
