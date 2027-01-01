/**
 * What DriftEngine Studio takes of a game, in one place: `pack` makes a folder that fits, `publish --dry` and the editor say what does
 * not, and the manual prints it. The Studio's own server has the last word (`packages/studio/worker/games.ts` of its repository).
 */
const MB = 1024 * 1024;

export const STUDIO_TAKES = {
  /** One file, all of them together, and how many. */
  file: 25 * MB,
  game: 60 * MB,
  files: 400,
  /** What describes the game, its scenes and settings, and its code once it is one module, in letters. */
  project: 3 * MB,
  code: 6 * MB,
  /** How many times as many letters a game's code has once it is that module: measured at 1.121 on a library of 2.5 million. */
  codeGrows: 1.125,
} as const;

/** How many letters of code a game may be packed with, for what the Studio makes of it to fit. In one file or in several. */
const MOST_CODE = Math.floor(STUDIO_TAKES.code / STUDIO_TAKES.codeGrows);

/** What a file may be, by its ending. */
export const STUDIO_KINDS: readonly string[] = [
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'avif',
  'svg',
  'hdr',
  'ies',
  'mp3',
  'ogg',
  'opus',
  'wav',
  'm4a',
  'flac',
  'usdz',
  '3mf',
  'glb',
  'gltf',
  'bin',
  'fbx',
  'obj',
  'mtl',
  'drft',
  'stl',
  'woff2',
  'woff',
  'ttf',
  'otf',
  'json',
  'txt',
  'md',
];

export interface Sized {
  readonly path: string;
  readonly size: number;
}

/** What of a game the Studio would refuse, a sentence each with the file and the limit. */
export function refusedBy(
  files: readonly Sized[],
  codeLetters = 0,
  most: { readonly game?: number } = {},
): string[] {
  const out: string[] = [];
  const mb = (bytes: number): string => `${(bytes / MB).toFixed(1)} MB`;
  const all = files.reduce((sum, { size }) => sum + size, 0);
  const game = most.game ?? STUDIO_TAKES.game;
  for (const { path, size } of files) {
    const kind = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? '';
    if (!STUDIO_KINDS.includes(kind))
      out.push(
        `${path} is a ${kind === '' ? 'file with no ending' : `.${kind}`}, and the Studio takes ${STUDIO_KINDS.join(', ')}`,
      );
    if (size > STUDIO_TAKES.file)
      out.push(`${path} is ${mb(size)}, and a file may be ${mb(STUDIO_TAKES.file)}`);
  }
  if (all > game) {
    const largest = [...files].sort((a, b) => b.size - a.size).slice(0, 3);
    out.push(
      `all files together are ${mb(all)}, and a game may be ${mb(game)}. The largest are ${largest.map(({ path, size }) => `${path} (${mb(size)})`).join(', ')}`,
    );
  }
  if (files.length > STUDIO_TAKES.files)
    out.push(`there are ${files.length} files, and a game may have ${STUDIO_TAKES.files}`);
  if (codeLetters > MOST_CODE)
    out.push(
      `its code is ${codeLetters.toLocaleString('en')} letters, and it may be ${MOST_CODE.toLocaleString('en')}`,
    );
  return out;
}
