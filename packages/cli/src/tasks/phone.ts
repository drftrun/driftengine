import { mkdirSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { inPage } from '@driftengine/mcp';
import { certificateFor } from '../game/certificate.ts';
import { atHome } from '../game/home.ts';
import { printed, qrOf } from '../game/qr.ts';
import { buildOf } from '../game/shots.ts';
import { served } from '../game/stage.ts';
import { defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const phone = defineTask({
  name: 'phone',
  about: 'The game on a real phone at home, and what goes wrong there told here',
  takes: '',
  examples: ['driftengine phone', 'driftengine phone --picture 5 --port 5443'],
  notes: [
    'Both have to be on the same network. The phone warns once that nobody vouches for the address, which is this machine: go on. What it says, how fast it is and its pictures come back here. End it with Ctrl+C.',
  ],
  options: {
    port: { kind: 'number', least: 1, most: 65535, about: 'The port: 5443 where left out' },
    page: { kind: 'text', about: 'The page the game is on, where it is not the first' },
    picture: {
      kind: 'number',
      least: 1,
      about: 'A picture every so many seconds, kept in .driftengine/phone',
    },
    seconds: { kind: 'number', least: 1, about: 'End by itself after so long' },
  },
  async run({ options, root }) {
    const { port = 5443, page = '', picture, seconds } = options;
    const { own, addresses } = atHome();
    const { key, cert } = certificateFor(addresses);
    const heard: Report[] = [];
    const folder = path.join(root, '.driftengine', 'phone');
    const hear = (told: Report): void => {
      heard.push(told);
      if (told.kind === 'picture') {
        mkdirSync(folder, { recursive: true });
        const file = path.join(
          folder,
          `${heard.filter(({ kind }) => kind === 'picture').length}.jpg`,
        );
        writeFileSync(file, Buffer.from(told.says.slice(told.says.indexOf(',') + 1), 'base64'));
        say(`  a picture: ${path.relative(root, file)}`);
      } else if (told.kind === 'speed') say(`  ${told.says}`);
      else if (told.kind === 'hello') say(`Opened by ${told.says}`);
      else warn(`  the phone: ${told.says}`);
    };
    const address = `https://${own}:${port}/${page}`;
    return await served(
      { root },
      async () => {
        say(`${buildOf(root)} on the phone:\n${printed(qrOf(address))}\n  ${address}`);
        await new Promise<void>((done) => {
          process.once('SIGINT', done);
          if (seconds !== undefined) setTimeout(done, seconds * 1000);
        });
        const wrong = heard.filter(({ kind }) => kind === 'error');
        return {
          ok: wrong.length === 0,
          address,
          opened: heard.some(({ kind }) => kind === 'hello'),
          errors: wrong.map(({ says }) => says),
        };
      },
      {
        server: { host: '0.0.0.0', port, strictPort: true, https: { key, cert } },
        plugins: [
          {
            name: 'driftengine-phone',
            transformIndexHtml: () => [
              {
                tag: 'script',
                injectTo: 'head-prepend',
                children: inPage(reports, picture ?? 0),
              },
            ],
            configureServer: (server: {
              middlewares: {
                use(
                  path: string,
                  handler: (request: IncomingMessage, response: ServerResponse) => void,
                ): void;
              };
            }) => {
              server.middlewares.use('/__driftengine/told', (request, response) => {
                const parts: Buffer[] = [];
                let size = 0;
                request.on('data', (part: Buffer) => {
                  size += part.length;
                  if (size < 1 << 24) parts.push(part);
                });
                request.on('end', () => {
                  try {
                    hear(JSON.parse(Buffer.concat(parts).toString('utf8')) as Report);
                  } catch {
                    /* What is no report is none. */
                  }
                  response.end();
                });
              });
            },
          },
        ],
      },
    );
  },
});

interface Report {
  readonly kind: 'hello' | 'error' | 'speed' | 'picture';
  readonly says: string;
}

/** Runs in the phone's page, before the game's own scripts. Sent as its own source, so it names nothing outside itself. */
function reports(every: number): void {
  const page = globalThis as unknown as {
    __driftengineRenderer?: (renderer: {
      endFrame(...told: unknown[]): unknown;
      backend?: string;
    }) => void;
  };
  const tell = (kind: string, says: string): void =>
    void fetch('/__driftengine/told', {
      method: 'POST',
      body: JSON.stringify({ kind, says }),
      keepalive: says.length < 60000,
    }).catch(() => {});
  const seen = new Set<string>();
  const error = (says: string): void => {
    if (seen.has(says) || seen.size > 40) return;
    seen.add(says);
    tell('error', says.slice(0, 1200));
  };
  addEventListener('error', (event) =>
    error(`${event.message} at ${event.filename}:${event.lineno}`),
  );
  addEventListener('unhandledrejection', (event) =>
    error(String((event.reason as Error)?.stack ?? event.reason)),
  );
  for (const kind of ['error', 'warn'] as const) {
    const real = console[kind].bind(console);
    console[kind] = (...said: unknown[]) => {
      error(
        said
          .map((one) => (one instanceof Error ? (one.stack ?? one.message) : String(one)))
          .join(' '),
      );
      real(...said);
    };
  }
  let frames = 0;
  let longest = 0;
  let last = 0;
  let wants = false;
  const told = page.__driftengineRenderer;
  page.__driftengineRenderer = (renderer) => {
    told?.(renderer);
    tell(
      'hello',
      `${navigator.userAgent.replace(/^Mozilla\/5\.0 /, '')}, ${innerWidth}x${innerHeight} at ${devicePixelRatio}, drawn with ${renderer.backend ?? 'its renderer'}`,
    );
    const end = renderer.endFrame.bind(renderer);
    renderer.endFrame = (...given) => {
      const answer = end(...given);
      const now = performance.now();
      if (last > 0) longest = Math.max(longest, now - last);
      last = now;
      frames += 1;
      if (wants) {
        wants = false;
        const canvas = document.querySelector('canvas');
        if (canvas !== null) tell('picture', canvas.toDataURL('image/jpeg', 0.8));
      }
      return answer;
    };
  };
  setInterval(() => {
    if (frames > 0)
      tell(
        'speed',
        `${(frames / 5).toFixed(0)} pictures a second, the longest gap ${longest.toFixed(0)} ms`,
      );
    frames = 0;
    longest = 0;
  }, 5000);
  if (every > 0) setInterval(() => (wants = true), every * 1000);
}
