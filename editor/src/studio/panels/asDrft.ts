/**
 * A model of the project made into the engine's own file, in its own place: everything that wears it goes on wearing it.
 *
 * Any format works, and nobody has to. What a `.drft` saves is the player's: it is packed, it streams, and nothing is converted as the game starts. The file it was stays with whoever made it, and one step back has it again.
 */
import type { Session } from '../session.ts';

export interface MadeDrft {
  readonly path: string;
  readonly before: number;
  readonly after: number;
}

export async function asDrft(session: Session, path: string): Promise<MadeDrft | null> {
  const blob = session.assets.get(path);
  if (blob === undefined) return null;
  const [{ convertModel, siblingsOf }, { packChunk, readDrft, sourceOf, writeDrft }] =
    await Promise.all([import('@driftengine/game/player'), import('@driftengine/drft')]);
  const beside: Record<string, ArrayBuffer> = {};
  for (const one of siblingsOf(session.project, path)) {
    const file = session.assets.get(one);
    if (file !== undefined) beside[one.split('/').at(-1) ?? one] = await file.arrayBuffer();
  }
  const plain = await convertModel({
    name: path.split('/').at(-1) ?? path,
    bytes: await blob.arrayBuffer(),
    beside,
  });
  const packed = new Blob([writeDrft({ ...sourceOf(readDrft(plain)), pack: packChunk })]);
  /* One that is no smaller has nothing to give for being another file. */
  if (packed.size >= blob.size) return { path, before: blob.size, after: blob.size };
  const base = path.replace(/^assets\//, '').replace(/\.[^.]+$/, '');
  const next = await session.renameAsset(path, `${base}.drft`);
  await session.putFile(next, packed);
  session.change({
    label: `Make ${base} a .drft`,
    edits: [{ set: ['assets', next, 'size'], to: packed.size }],
  });
  return { path: next, before: blob.size, after: packed.size };
}

const MB = (bytes: number): string =>
  bytes < 1e5 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;

/** What came of it, in words. */
export const saysOf = ({ path, before, after }: MadeDrft): string =>
  after < before
    ? `It is ${path.replace(/^assets\//, '')} now, and ${MB(after)} where it was ${MB(before)}.`
    : `It would be no smaller, so it stays as it is, ${MB(before)}.`;
