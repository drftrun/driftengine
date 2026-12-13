import { readdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join, relative } from 'node:path';
import { Worker } from 'node:worker_threads';

import { toolchainHome } from './toolchain.ts';

/**
 * A game's pictures made smaller as it is packaged: `assets.images` in `drift.package.json`.
 *
 * **The copy is re-encoded and never the project's own file**, in the folder each target stages its game
 * into, under the name it had: what names a picture is the game's data, and none of it changes. Off until
 * a manifest asks, because a lossy encoder run over a file somebody already tuned only takes from it.
 *
 * What it gives up is judgement. One quality for everything is right for a folder of photographs and
 * wrong for a sprite sheet, whose cells are found by pixel: `only` says which folders are meant, and a
 * game with both names its photographs.
 */
export interface ImageOptions {
  /** 1 to 100, as libwebp and MozJPEG read it. A PNG is lossless and has none. */
  readonly quality: number;
  /** The longer side's most, in pixels, or null to keep every picture its size. */
  readonly maxSize: number | null;
  /** The folders or files to re-encode, from the root of the web build. Empty for all of it. */
  readonly only: readonly string[];
}

const DEFAULT_QUALITY = 80;

/** Read `assets.images`, refusing by name what it cannot mean. Null where a manifest has none. */
export function parseImageOptions(raw: unknown): ImageOptions | null {
  if (raw === undefined || raw === null) return null;
  const field = (name: string): string => `drift.package.json: "assets.images${name}"`;
  if (typeof raw !== 'object') throw new Error(`${field('')} must be an object`);
  const source = raw as Record<string, unknown>;
  const whole = (value: unknown, least: number, most: number): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= least && value <= most;

  const quality = source.quality ?? DEFAULT_QUALITY;
  if (!whole(quality, 1, 100)) {
    throw new Error(`${field('.quality')} is ${JSON.stringify(quality)}, expected 1 to 100`);
  }
  const maxSize = source.maxSize ?? null;
  if (maxSize !== null && !whole(maxSize, 1, 16384)) {
    throw new Error(
      `${field('.maxSize')} is ${JSON.stringify(maxSize)}, expected a size in pixels`,
    );
  }
  const only = source.only ?? [];
  if (!Array.isArray(only) || only.some((entry) => typeof entry !== 'string' || entry === '')) {
    throw new Error(`${field('.only')} must be an array of folders or files of the web build`);
  }
  return { quality, maxSize, only: only.map((entry: string) => entry.replace(/^\.?\/+/, '')) };
}

/** Whether a file of the web build is one `only` means: named, or somewhere under a folder that is. */
export function imageChosen(file: string, only: readonly string[]): boolean {
  if (!/\.(?:webp|jpe?g|png)$/i.test(file)) return false;
  if (only.length === 0) return true;
  return only.some((entry) => file === entry || file.startsWith(entry.replace(/\/*$/, '/')));
}

/** What became of the pictures, for the line a build prints. */
export interface ImageReport {
  readonly files: number;
  readonly before: number;
  readonly after: number;
  /** How many were left as they were, by why. See `imageWorker.mjs`. */
  readonly left: Readonly<Record<string, number>>;
}

interface Answer {
  readonly before: number;
  readonly after: number;
  readonly why: string | null;
  readonly file?: string;
  readonly error?: string;
}

/** Why a picture was left alone, in words. One that came out no smaller is not worth a mention. */
const REASONS: Readonly<Record<string, string>> = {
  animated: 'animated',
  profile: 'with colours beyond sRGB, which re-encoding would change',
  turned: 'carrying a rotation browsers do not agree on',
  unknown: 'not the image their name says',
};

/** Re-encode the pictures under `root` in place, and say what came of it. */
export async function shrinkImages(root: string, options: ImageOptions): Promise<ImageReport> {
  const files = (await filesUnder(root)).filter((file) => imageChosen(file, options.only));
  const left: Record<string, number> = {};
  let before = 0;
  let after = 0;
  let next = 0;
  const run = async (): Promise<void> => {
    const worker = new Worker(new URL('./imageWorker.mjs', import.meta.url), {
      workerData: { options, cache: join(toolchainHome(), 'images') },
    });
    try {
      while (next < files.length) {
        const file = join(root, files[next++] as string);
        const answer = await new Promise<Answer>((done, fail) => {
          /* Each takes the other's listener back by name. All of them at once would take Node's own
             from the worker too, which then answers one file and no more. */
          const answered = (message: Answer): void => {
            worker.off('error', broke);
            done(message);
          };
          const broke = (error: unknown): void => {
            worker.off('message', answered);
            fail(error instanceof Error ? error : new Error(String(error)));
          };
          worker.once('message', answered);
          worker.once('error', broke);
          worker.postMessage(file);
        });
        if (answer.why === 'failed') {
          throw new Error(`${relative(root, file)} could not be re-encoded: ${answer.error ?? ''}`);
        }
        before += answer.before;
        after += answer.after;
        if (answer.why !== null) left[answer.why] = (left[answer.why] ?? 0) + 1;
      }
    } finally {
      await worker.terminate();
    }
  };
  const threads = Math.min(files.length, Math.max(1, availableParallelism() - 1));
  await Promise.all(Array.from({ length: threads }, run));
  return { files: files.length, before, after, left };
}

/** The lines a build prints about its pictures: the saving, and each kind that was left alone. */
export function imageLines({ files, before, after, left }: ImageReport): string[] {
  const megabytes = (bytes: number): string => `${(bytes / 1048576).toFixed(1)} MB`;
  if (files === 0) return ['images: none to re-encode'];
  return [
    `images: ${files} from ${megabytes(before)} to ${megabytes(after)}`,
    ...Object.entries(REASONS)
      .filter(([why]) => (left[why] ?? 0) > 0)
      .map(([why, said]) => `images: ${left[why]} left as they were, ${said}`),
  ];
}

/** Re-encode the pictures a target has just been given, where the manifest asks, and say so. */
export async function packImages(
  manifest: { readonly assets: { readonly images: ImageOptions | null } },
  root: string,
  target: string,
): Promise<void> {
  const { images } = manifest.assets;
  if (images === null) return;
  for (const line of imageLines(await shrinkImages(root, images))) {
    console.log(`[drift-package] ${target}: ${line}`);
  }
}

async function filesUnder(root: string, at = root): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(at, { withFileTypes: true })) {
    const full = join(at, entry.name);
    if (entry.isDirectory()) out.push(...(await filesUnder(root, full)));
    else out.push(relative(root, full).split('\\').join('/'));
  }
  return out.sort();
}
