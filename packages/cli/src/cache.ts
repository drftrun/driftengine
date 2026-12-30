/**
 * What was made before, kept by what it was made from: the bytes of the files that went in, what was asked, and the version of
 * the maker. The time a file was written says nothing, since a checkout writes all of them.
 *
 * It lies in `node_modules/.cache/driftengine` of the game, which no repository holds and anybody may delete.
 */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export interface MadeFrom {
  /** Every file that is read on the way. One that is not there counts as that. */
  readonly files: readonly string[];
  readonly settings?: unknown;
  /** Of the maker: a new one makes everything anew. */
  readonly version: string;
}

/** The same for the same settings in another order, which is what a key has to be. */
const inOrder = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(inOrder)
    : value !== null && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value)
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([key, one]) => [key, inOrder(one)]),
        )
      : value;

/** What stands for all of `from`, as a file name. */
export function keyOf(kind: string, from: MadeFrom): string {
  const hash = createHash('sha256');
  hash.update(JSON.stringify([kind, from.version, inOrder(from.settings ?? null)]));
  for (const file of from.files) {
    hash.update(`\0${path.basename(file)}\0`);
    hash.update(existsSync(file) ? readFileSync(file) : 'not there');
  }
  return hash.digest('hex').slice(0, 32);
}

/** The folder where what was made for this game is kept, to be made only once. */
export const cacheOf = (root: string): string =>
  path.join(root, 'node_modules', '.cache', 'driftengine');

/** The bytes `make` gives, or the ones it gave when all of `from` was the same. */
export async function made(
  root: string,
  kind: string,
  from: MadeFrom,
  make: () => Promise<Uint8Array> | Uint8Array,
): Promise<Uint8Array> {
  const folder = path.join(cacheOf(root), kind);
  const file = path.join(folder, keyOf(kind, from));
  if (existsSync(file)) return new Uint8Array(readFileSync(file));
  const bytes = await make();
  mkdirSync(folder, { recursive: true });
  writeWhole(file, bytes);
  return bytes;
}

/** A file written beside its place and moved there, so that nobody finds half of one, whatever stops this. */
export function writeWhole(file: string, bytes: Uint8Array | string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const beside = `${file}.${randomBytes(4).toString('hex')}.part`;
  writeFileSync(beside, bytes);
  renameSync(beside, file);
}
