/** One file sealed with a key of the project's, or opened with those it has: a `.drft` block by block, so that it streams, and any other whole. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gameKey, isSealed, openDrft, openFile, sealDrft, sealFile } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { keyNamed, keysOf } from './keys.ts';

export interface SealedWith {
  readonly key: string;
  readonly owner?: string;
  readonly licence?: string;
}

const buffer = (bytes: Uint8Array): ArrayBuffer => bytes.slice().buffer as ArrayBuffer;
const isDrft = (bytes: Uint8Array): boolean =>
  bytes[0] === 0x44 && bytes[1] === 0x52 && bytes[2] === 0x46 && bytes[3] === 0x54;

export async function sealed(
  root: string,
  file: string,
  { key: id, ...says }: SealedWith,
): Promise<Uint8Array> {
  const seal = { key: await gameKey(keyNamed(root, id)), id, ...says };
  const bytes = new Uint8Array(readFileSync(file));
  if (isSealed(buffer(bytes)))
    throw new Refusal('It is sealed already', { where: path.relative(root, file) });
  return isDrft(bytes)
    ? new Uint8Array(await sealDrft(buffer(bytes), seal))
    : await sealFile(bytes, seal);
}

export async function unsealed(root: string, file: string): Promise<Uint8Array> {
  const all = keysOf(root);
  const source = async (id: string): Promise<CryptoKey | null> => {
    const text = all[id];
    return text === undefined ? null : gameKey(text);
  };
  const bytes = new Uint8Array(readFileSync(file));
  try {
    return isDrft(bytes)
      ? new Uint8Array(await openDrft(buffer(bytes), source))
      : await openFile(bytes, source);
  } catch (error) {
    throw new Refusal((error as Error).message, { where: path.relative(root, file) });
  }
}
