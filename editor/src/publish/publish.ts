/**
 * `driftengine-editor publish <folder>`: a new version of a game sent to DriftEngine Studio from its folder, with the key of
 * that game and nobody signed in.
 *
 * What is sent is the folder as the editor reads it: its files, its code made into one module, and `cover.webp` from the
 * top of it where there is one. The code is made as players are sent it, without its maker's comments, and with the very
 * TypeScript the studio's review page makes it again with to see that what runs is what can be read; this package pins that
 * version, and a test holds the two together. Files the studio already has are not sent again.
 *
 * What it gives up: TypeScript is installed with the editor whether a game has code or not, about eight megabytes. What
 * would change it is a review page that compared something other than the compiled text.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { bundleCode, fromFiles, mainOf } from '@driftengine/game';
import type { CodeBundle, ProjectData } from '@driftengine/game';
import { STUDIO_TAKES, refusedBy } from '@driftengine/cli/src/release/takes.ts';

export const STUDIO = 'https://studio.driftengine.dev';
/** At a time: the studio counts how many files it is sent in a minute. */
const TOGETHER = 4;

/** How a request reaches the studio: the platform's own by default, as a capability a caller may replace. */
export type Asking = (url: string, init?: RequestInit) => Promise<Response>;

/** What went wrong, in words for whoever typed the command. */
export class PublishRefused extends Error {}

interface Held {
  readonly hash: string;
  readonly bytes: Buffer;
}

export interface ReadFolder {
  readonly project: ProjectData;
  readonly files: ReadonlyMap<string, Held>;
  readonly code: CodeBundle | null;
  readonly cover: string | null;
}

/** Everything in a folder, but for what is hidden and what a package manager put there. */
function walk(folder: string, root = folder): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((one) => {
    if (one.name.startsWith('.') || one.name === 'node_modules') return [];
    const at = join(folder, one.name);
    if (one.isDirectory()) return walk(at, root);
    return one.isFile() ? [relative(root, at).split(sep).join('/')] : [];
  });
}

/** A folder as a project, its files with what each hashes to, and its code as the one module its players run. */
export async function readFolder(folder: string): Promise<ReadFolder> {
  if (!existsSync(join(folder, 'game.json')))
    throw new PublishRefused(`There is no game.json in ${folder}.`);
  const paths = walk(folder).filter((one) => one !== 'cover.webp');
  const { project, problems } = fromFiles(
    paths,
    (one) => readFileSync(join(folder, one), 'utf8'),
    (one) => statSync(join(folder, one)).size,
  );
  if (problems.length > 0)
    throw new PublishRefused(
      `The folder cannot be read:\n${problems.map((one) => `  ${one.path}: ${one.message}`).join('\n')}`,
    );
  const files = new Map<string, Held>();
  for (const one of Object.keys(project.assets)) {
    const bytes = readFileSync(join(folder, one));
    if (bytes.length > STUDIO_TAKES.file)
      throw new PublishRefused(
        `${one} is ${(bytes.length / 1048576).toFixed(1)} MB, and a file can be ${STUDIO_TAKES.file / 1048576}.`,
      );
    files.set(one, { hash: createHash('sha256').update(bytes).digest('hex'), bytes });
  }
  let code: CodeBundle | null = null;
  if (mainOf(project.code) !== null) {
    const { default: ts } = await import('typescript');
    const { bundle, problems: wrong } = bundleCode(ts, project.code, new Map(), {
      forPlayers: true,
    });
    if (bundle === null || wrong.length > 0)
      throw new PublishRefused(
        `The code does not run:\n${wrong.map((one) => `  ${one.path}:${one.line}: ${one.message}`).join('\n')}`,
      );
    code = bundle;
  }
  const cover = join(folder, 'cover.webp');
  return {
    project,
    files,
    code,
    cover: existsSync(cover) ? readFileSync(cover).toString('base64') : null,
  };
}

async function ask(
  get: Asking,
  to: string,
  key: string,
  method: string,
  at: string,
  body: object | Buffer,
): Promise<Record<string, unknown>> {
  let answer: Response;
  try {
    const raw = Buffer.isBuffer(body);
    answer = await get(to + at, {
      method,
      headers: {
        authorization: `Bearer ${key}`,
        ...(raw ? {} : { 'content-type': 'application/json' }),
      },
      body: raw ? new Uint8Array(body) : JSON.stringify(body),
    });
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    throw new PublishRefused(
      `The studio could not be reached at ${to}: ${cause ?? (error instanceof Error ? error.message : String(error))}`,
    );
  }
  if (answer.status === 429 && method === 'PUT') {
    /* So many files in a minute, and then the next. */
    await new Promise((done) => setTimeout(done, 20_000));
    return ask(get, to, key, method, at, body);
  }
  const said =
    answer.status === 204
      ? {}
      : ((await answer.json().catch(() => ({}))) as Record<string, unknown>);
  if (!answer.ok)
    throw new PublishRefused(
      typeof said['message'] === 'string'
        ? said['message']
        : `The studio answered ${answer.status} and said nothing more.`,
    );
  return said;
}

export interface SendOptions {
  readonly key?: string | undefined;
  readonly to?: string;
  readonly news?: string | undefined;
  /** The game's name and description from game.json go to its page too. */
  readonly words?: boolean;
  /** Over a version somebody made in the studio meanwhile. */
  readonly over?: boolean;
  /** How large the game may be, in MB, where it may be larger than anybody's. */
  readonly mostMB?: number;
  /** Say what would be sent and what of it would be refused, and send nothing. */
  readonly dry?: boolean;
  readonly tell?: (line: string) => void;
  /** How the studio is asked. The platform's own unless said. */
  readonly asking?: Asking;
}

/** Answers what became of it, or null on a dry run. */
export async function sendFolder(
  folder: string,
  options: SendOptions,
): Promise<Record<string, unknown> | null> {
  const {
    key,
    to = STUDIO,
    news = '',
    words = false,
    over = false,
    dry = false,
    tell = () => undefined,
  } = options;
  // platform: browser default — a command on somebody's computer asks the studio over that computer's network
  const get = options.asking ?? globalThis.fetch;
  const { project, files, code, cover } = await readFolder(folder);
  const size = [...files.values()].reduce((sum, one) => sum + one.bytes.length, 0);
  tell(
    `${project.game.name} ${project.game.version}: ${files.size} ${files.size === 1 ? 'file' : 'files'}, ${(size / 1048576).toFixed(1)} MB${code === null ? '' : `, ${(code.code.length / 1048576).toFixed(1)} MB of code`}`,
  );
  /* Before anything is sent: a refusal after four hundred files is one nobody waits for twice. The studio's own games may be larger. */
  const wrong = refusedBy(
    [...files].map(([path, { bytes }]) => ({ path, size: bytes.length })),
    code?.code.length ?? 0,
    options.mostMB === undefined ? {} : { game: options.mostMB * 1048576 },
  );
  if (wrong.length > 0) {
    const says = `The studio would not take it:\n${wrong.map((one) => `  ${one}`).join('\n')}`;
    if (dry || options.mostMB !== undefined) throw new PublishRefused(says);
    tell(says);
  }
  if (dry) return null;
  if (key === undefined || !key.startsWith('driftkey_'))
    throw new PublishRefused(
      'Put the key of the game in DRIFTENGINE_KEY. It is made on the page of the game in the studio.',
    );
  const byHash = new Map([...files].map(([at, one]) => [one.hash, { at, ...one }]));
  const { missing } = (await ask(get, to, key, 'POST', '/api/assets/missing', {
    hashes: [...byHash.keys()],
  })) as { missing?: string[] };
  const left = [...(missing ?? [])];
  if (left.length > 0)
    tell(
      `Sending ${left.length} ${left.length === 1 ? 'file' : 'files'}, ${(left.reduce((sum, hash) => sum + (byHash.get(hash)?.bytes.length ?? 0), 0) / 1048576).toFixed(1)} MB`,
    );
  await Promise.all(
    Array.from({ length: TOGETHER }, async () => {
      for (let hash = left.pop(); hash !== undefined; hash = left.pop()) {
        const one = byHash.get(hash);
        if (one === undefined) continue;
        await ask(
          get,
          to,
          key,
          'PUT',
          `/api/assets/${hash}?name=${encodeURIComponent(one.at.split('/').at(-1) ?? one.at)}`,
          one.bytes,
        ).catch((error: unknown) => {
          throw new PublishRefused(
            `${one.at}: ${error instanceof Error ? error.message : String(error)}`,
          );
        });
      }
    }),
  );
  return ask(get, to, key, 'POST', '/api/games', {
    project,
    files: Object.fromEntries([...files].map(([at, one]) => [at, one.hash])),
    ...(code === null ? {} : { code }),
    ...(cover === null ? {} : { cover }),
    ...(news === '' ? {} : { news }),
    ...(over ? { over: true } : {}),
    ...(words ? { name: project.game.name, about: project.game.description } : {}),
  });
}
