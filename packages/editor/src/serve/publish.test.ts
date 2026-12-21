/** What `driftengine-editor publish` makes of a folder and sends, against a studio that only listens. */
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, Server } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { main } from './cli.ts';
import type { Publisher } from './cli.ts';

/** The publishing code from its source, as this checkout has it unbuilt: see `builtPublisher` in `cli.ts`. */
const fromSource = async (): Promise<Publisher> =>
  (await import('../../../../editor/src/publish/publish.ts')) as Publisher;

const made: string[] = [];
const servers: Server[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
  for (const server of servers.splice(0)) server.close();
});

/** A game of files with code of its own, a comment in it, and one picture. */
function folder(): string {
  const at = mkdtempSync(path.join(tmpdir(), 'publish-'));
  made.push(at);
  mkdirSync(path.join(at, 'code'));
  mkdirSync(path.join(at, 'assets'));
  writeFileSync(
    path.join(at, 'game.json'),
    JSON.stringify({
      format: 1,
      id: 'own',
      name: 'Lamps',
      version: '1.2.0',
      description: 'Find them.',
      start: 'main',
      custom: true,
    }),
  );
  writeFileSync(
    path.join(at, 'code/main.ts'),
    '// Remember to hide the key under the third lamp.\nexport default { run() { return 1; } };\n',
  );
  writeFileSync(path.join(at, 'assets/lamp.png'), Buffer.from([137, 80, 78, 71, 1, 2, 3]));
  writeFileSync(path.join(at, 'cover.webp'), Buffer.from('RIFF....WEBPVP8 '));
  return at;
}

interface Heard {
  readonly method: string;
  readonly path: string;
  readonly key: string;
  readonly body: Buffer;
}

/** A studio that has none of the files yet, and answers a version as the real one does. */
async function studio(heard: Heard[]): Promise<string> {
  const server = createServer((request: IncomingMessage, response) => {
    const parts: Buffer[] = [];
    request.on('data', (part: Buffer) => parts.push(part));
    request.on('end', () => {
      const body = Buffer.concat(parts);
      heard.push({
        method: request.method ?? '',
        path: request.url ?? '',
        key: request.headers.authorization ?? '',
        body,
      });
      response.setHeader('content-type', 'application/json');
      if (request.url === '/api/assets/missing')
        response.end(
          JSON.stringify({ missing: (JSON.parse(body.toString()) as { hashes: string[] }).hashes }),
        );
      else if (request.method === 'PUT') response.writeHead(204).end();
      else
        response
          .writeHead(201)
          .end(JSON.stringify({ id: 'g', slug: 'lamps', version: '1.2.0', state: 'pending' }));
    });
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const address = server.address();
  return `http://127.0.0.1:${typeof address === 'object' && address !== null ? address.port : 0}`;
}

describe('a game published from its folder', () => {
  it('IS SENT NOWHERE ON A DRY RUN, nor without a key, and says why', async () => {
    const at = folder();
    const heard: Heard[] = [];
    const to = await studio(heard);
    const lines: string[] = [];
    expect(
      await main(
        ['publish', at, '--dry', '--to', to],
        process.cwd(),
        (line) => lines.push(line),
        process.env,
        fromSource,
      ),
    ).toBe(0);
    expect(lines.join('\n')).toMatch(/Lamps 1\.2\.0: 1 file/);
    expect(
      await main(
        ['publish', at, '--to', to],
        process.cwd(),
        (line) => lines.push(line),
        {},
        fromSource,
      ),
    ).toBe(1);
    expect(lines.at(-1)).toContain('DRIFTENGINE_KEY');
    expect(heard).toEqual([]);
  });
});

describe('a checkout where the publishing code is not built', () => {
  it('says so, as the pages do, and sends nothing', async () => {
    const lines: string[] = [];
    expect(
      await main(
        ['publish', '.'],
        process.cwd(),
        (line) => lines.push(line),
        {},
        async () => null,
      ),
    ).toBe(1);
    expect(lines.at(-1)).toContain('editor/scripts/app.mjs');
  });
});

describe('the TypeScript a game is published with', () => {
  it("IS THE STUDIO REVIEW PAGE'S, to the letter: one version apart and every published game would read as changed", () => {
    const version = (file: string, field: 'dependencies' | 'devDependencies'): string | undefined =>
      (
        JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as Record<
          string,
          Record<string, string> | undefined
        >
      )[field]?.['typescript'];
    const pinned = version('../../package.json', 'dependencies');
    expect(pinned).toMatch(/^\d+\.\d+\.\d+$/);
    /* The review page compiles with the editor application's own, which is where it imports it from. */
    expect(
      version('../../../../editor/package.json', 'dependencies') ??
        version('../../../../editor/package.json', 'devDependencies'),
    ).toBe(pinned);
    const installed = (where: string): string =>
      (
        JSON.parse(
          readFileSync(
            new URL(`${where}/node_modules/typescript/package.json`, import.meta.url),
            'utf8',
          ),
        ) as { version: string }
      ).version;
    expect([installed('../../'), installed('../../../../editor/')]).toEqual([pinned, pinned]);
  });
});
