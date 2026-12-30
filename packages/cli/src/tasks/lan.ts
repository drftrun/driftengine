import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  watch,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { look } from '@driftengine/core/scripts/look.mjs';
import { writeWhole } from '../cache.ts';
import { certificateFor } from '../game/certificate.ts';
import { atHome } from '../game/home.ts';
import { printed, qrOf } from '../game/qr.ts';
import { buildOf } from '../game/shots.ts';
import { run } from '../release/release.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

const FOLDER = '.driftengine/lan';
/** What changes there is not the game's: what is made, and what others put there. */
const NOT_THE_GAMES =
  /(^|[\\/])(node_modules|\.git|\.driftengine|\.local|dist|studio|coverage)([\\/]|$)|\.(log|tmp)$|~$/;
/** Whoever saves four files in a row has saved once. */
const QUIET_MS = 2000;

interface Vite {
  build(config: object): Promise<unknown>;
  preview(config: object): Promise<{
    resolvedUrls: { local: string[]; network: string[] } | null;
    close(): Promise<void>;
  }>;
}

export const lan = defineTask({
  name: 'lan',
  about: 'The last build that passed its checks, at an address for your home',
  takes: '',
  examples: [
    'driftengine lan',
    'driftengine lan --once',
    'driftengine lan --check "npm run typecheck"',
  ],
  notes: [
    'Each time you save, the game is checked, built and opened once by itself, and only then is it what the address has. Where any of that fails the one before stays there, and what is wrong is said here.',
    'https is for WebGPU, which browsers give to secure pages only: they warn once that nobody vouches for the address, which is this machine. http draws with WebGL2 and warns of nothing.',
    '--once brings the address up to date and ends, for a hook or an agent: whoever serves it goes on serving, and has it at once.',
  ],
  options: {
    once: { kind: 'flag', about: 'Check, build, look, put it there, and end' },
    check: {
      kind: 'many',
      about: 'What has to pass, as commands: typecheck and test of package.json where left out',
    },
    port: {
      kind: 'number',
      least: 1,
      most: 65534,
      about: 'https at this one and http at the next: 5445 where left out',
    },
    unseen: { kind: 'flag', about: 'Without opening it: for a machine with no graphics card' },
  },
  async run({ options, root }) {
    const { once = false, port = 5445, unseen = false } = options;
    const vite = (await import(
      pathToFileURL(createRequire(path.join(root, 'package.json')).resolve('vite')).href
    ).catch(() => {
      throw new Refusal('There is no Vite in this project to build the game with', {
        fix: 'npm install -D vite',
      });
    })) as Vite;
    const { scripts = {} } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    const checks =
      options.check ??
      ['typecheck', 'test']
        .filter((name) => scripts[name] !== undefined)
        .map((name) => `npm run ${name}`);
    const [now, next] = ['now', 'next'].map((name) => path.join(root, FOLDER, name)) as [
      string,
      string,
    ];

    const update = async (): Promise<{ ok: boolean; wrong?: string }> => {
      const free = locked(path.join(root, FOLDER));
      try {
        rmSync(next, { recursive: true, force: true });
        /* Beside each other: what is wrong is known as soon as the first of them is. */
        await Promise.all([
          ...checks.map((command) => run(root, command, () => {})),
          vite.build({ root, logLevel: 'error', build: { outDir: next, emptyOutDir: true } }),
        ]);
        if (!unseen) {
          const served = await vite.preview({
            root,
            logLevel: 'error',
            build: { outDir: next },
            preview: { host: '127.0.0.1', port: 0 },
          });
          try {
            const seen = await look({
              url: served.resolvedUrls?.local[0] ?? '',
              out: path.join(root, FOLDER, 'look'),
              backends: ['webgpu'],
              bootMs: 60_000,
              drawMs: 60_000,
            });
            if (!seen.ok) {
              const heard = seen.captures
                .flatMap(({ errors, warnings }) => [...errors, ...warnings])
                .slice(0, 4);
              throw new Refusal(
                `It does not open cleanly: ${[...seen.problems, ...heard].join('; ')}`,
              );
            }
          } finally {
            await served.close();
          }
        }
        swapped(now, next);
        writeWhole(
          path.join(root, FOLDER, 'build.txt'),
          `${buildOf(root)} at ${new Date().toLocaleTimeString()}\n`,
        );
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          wrong: error instanceof Refusal ? error.sentence : (error as Error).message,
        };
      } finally {
        free();
      }
    };
    const tell = ({ ok, wrong }: { ok: boolean; wrong?: string }): void => {
      if (ok) say(`${new Date().toLocaleTimeString()}  ${buildOf(root)} is there`);
      else
        warn(
          `${new Date().toLocaleTimeString()}  ${existsSync(path.join(now, 'index.html')) ? 'The one before stays' : 'Nothing is there yet'}: ${wrong ?? ''}`,
        );
    };

    const first = await update();
    tell(first);
    if (once) return { ...first, folder: path.relative(root, now) };
    if (!first.ok && !existsSync(now)) mkdirSync(now, { recursive: true });
    const { own, addresses } = atHome();
    const { key, cert } = kept(path.join(root, FOLDER, 'certificate.json'), addresses);
    const at = (one: number, https?: object): Promise<{ close(): Promise<void> }> =>
      vite.preview({
        root,
        logLevel: 'error',
        build: { outDir: now },
        preview: {
          host: '0.0.0.0',
          port: one,
          strictPort: true,
          ...(https === undefined ? {} : { https }),
        },
      });
    const servers = [await at(port, { key, cert }), await at(port + 1)];
    const address = `https://${own}:${port}/`;
    say(
      `${printed(qrOf(address))}\n  ${address}  (WebGPU; the browser warns once)\n  http://${own}:${port + 1}/  (WebGL2)\nSave, and it is brought up to date. Ctrl+C ends it.`,
    );

    let waits: NodeJS.Timeout | undefined;
    let isBusy = false;
    let isStale = false;
    const goes = async (): Promise<void> => {
      if (isBusy) {
        isStale = true;
        return;
      }
      isBusy = true;
      do {
        isStale = false;
        tell(await update());
      } while (isStale);
      isBusy = false;
    };
    const watching = watch(root, { recursive: true }, (_, file) => {
      if (file === null || NOT_THE_GAMES.test(file)) return;
      clearTimeout(waits);
      waits = setTimeout(() => void goes(), QUIET_MS);
    });
    await new Promise<void>((done) => process.once('SIGINT', done));
    watching.close();
    clearTimeout(waits);
    await Promise.all(servers.map((one) => one.close()));
    return { ok: true, address };
  },
});

/** The new one in the old one's place, file by file and the page last: who loads it in that moment has files that belong together, since every one but the page has its content in its name. */
function swapped(now: string, next: string): void {
  if (!existsSync(now)) {
    renameSync(next, now);
    return;
  }
  const inside = (folder: string): string[] =>
    readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) =>
      statSync(path.join(folder, file)).isFile(),
    );
  const fresh = inside(next).sort(
    (a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')),
  );
  for (const file of fresh) {
    mkdirSync(path.dirname(path.join(now, file)), { recursive: true });
    renameSync(path.join(next, file), path.join(now, file));
  }
  const stays = new Set(fresh);
  for (const file of inside(now)) if (!stays.has(file)) rmSync(path.join(now, file));
  rmSync(next, { recursive: true, force: true });
}

/** One update at a time, whoever begins it: the answer lets go. */
function locked(folder: string): () => void {
  mkdirSync(folder, { recursive: true });
  const file = path.join(folder, 'busy');
  const holder = existsSync(file) ? Number(readFileSync(file, 'utf8')) : 0;
  if (holder > 0 && holder !== process.pid && isAlive(holder))
    throw new Refusal('Somebody else is bringing it up to date just now', {
      fix: 'Once more when they are done',
    });
  writeFileSync(file, String(process.pid));
  return () => rmSync(file, { force: true });
}
function isAlive(id: number): boolean {
  try {
    process.kill(id, 0);
    return true;
  } catch {
    return false;
  }
}

/** The same certificate each time, so that a browser that was told once is not asked again. */
function kept(file: string, addresses: readonly string[]): { key: string; cert: string } {
  if (existsSync(file)) {
    const held = JSON.parse(readFileSync(file, 'utf8')) as {
      key: string;
      cert: string;
      addresses: string[];
      until: number;
    };
    if (held.until > Date.now() && addresses.every((one) => held.addresses.includes(one)))
      return held;
  }
  const made = certificateFor(addresses);
  writeFileSync(
    file,
    JSON.stringify({ ...made, addresses, until: Date.now() + 200 * 86_400_000 }),
    { mode: 0o600 },
  );
  return made;
}
