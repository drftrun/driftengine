/**
 * What a game has to name: pictures, sounds and recordings by whoever made them, heads and bodies that carry a notice, and the packages its code is built with.
 *
 * Whatever a tool here fetches writes down where it is from, in `sources.json` beside it, and a file that carries a notice has it inside. So the credits are read and not remembered, and what has no word of its maker is named as well:
 * that is the one somebody has to look up.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { readDrft } from '@driftengine/drft';
import type { Source } from '../texture/fetch.ts';

export interface Credit {
  readonly what: string;
  readonly by: string;
  readonly licence: string;
  readonly address: string;
}
export interface Credits {
  readonly files: readonly Credit[];
  /** Notices that files carry in themselves, word for word. */
  readonly notices: readonly { readonly file: string; readonly text: string }[];
  readonly packages: readonly {
    readonly name: string;
    readonly version: string;
    readonly licence: string;
  }[];
  /** Packages whose terms ask for more than being named. */
  readonly strict: readonly string[];
}

const SKIPPED = new Set(['node_modules', 'dist', 'build', 'studio', 'coverage']);
function filesIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((one) => {
    const at = path.join(folder, one.name);
    if (one.isDirectory())
      return SKIPPED.has(one.name) || one.name.startsWith('.') ? [] : filesIn(at);
    return [at];
  });
}

export function creditsOf(root: string): Credits {
  const files: Credit[] = [];
  const notices: { file: string; text: string }[] = [];
  for (const file of filesIn(root)) {
    const named = path.relative(root, file).split(path.sep).join('/');
    if (path.basename(file) === 'sources.json')
      for (const { what, by, licence, address } of JSON.parse(
        readFileSync(file, 'utf8'),
      ) as Source[])
        files.push({ what, by, licence, address });
    else if (/\.drft$/i.test(file)) {
      const text = noticeIn(file);
      if (text !== null && !notices.some((one) => one.text === text))
        notices.push({ file: named, text });
    }
  }
  const packages = packagesOf(root);
  return {
    files: files
      .sort((a, b) => a.what.localeCompare(b.what))
      .filter((one, i, all) => i === 0 || one.address !== all[i - 1]?.address),
    notices,
    packages,
    strict: packages
      .filter(({ licence }) => /GPL|MPL|CC-BY-SA|CC-BY-NC/i.test(licence))
      .map(({ name, licence }) => `${name} (${licence})`),
  };
}

/** The notice a container carries, or null. One that is sealed or of another version says nothing here. */
function noticeIn(file: string): string | null {
  try {
    const bytes = readFileSync(file);
    const said = readDrft(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    ).data.find(({ name }) => name === 'notice')?.values;
    return typeof said === 'string' && said.trim() !== '' ? said.trim() : null;
  } catch {
    return null;
  }
}

/** Every package that goes out with the game: what it depends on, and what those do. */
function packagesOf(root: string): { name: string; version: string; licence: string }[] {
  const seen = new Map<string, { name: string; version: string; licence: string }>();
  const visit = (folder: string, isRoot: boolean): void => {
    const file = path.join(folder, 'package.json');
    if (!existsSync(file)) return;
    const {
      name = '',
      version = '',
      license,
      dependencies = {},
      peerDependencies = {},
      peerDependenciesMeta = {},
    } = JSON.parse(readFileSync(file, 'utf8')) as {
      name?: string;
      version?: string;
      license?: string | { type?: string };
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      peerDependenciesMeta?: Record<string, { optional?: boolean }>;
    };
    if (!isRoot) {
      if (seen.has(name)) return;
      seen.set(name, {
        name,
        version,
        licence: typeof license === 'string' ? license : (license?.type ?? 'not said'),
      });
    }
    for (const one of [
      ...Object.keys(dependencies),
      ...Object.keys(peerDependencies).filter(
        (peer) => peerDependenciesMeta[peer]?.optional !== true,
      ),
    ]) {
      const at = folderOf(one, folder);
      if (at !== null) visit(at, false);
    }
  };
  visit(root, true);
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
/** Where a package lies, seen from another: asked of the folders themselves, since many do not let their manifest be resolved. */
function folderOf(name: string, from: string): string | null {
  const places = createRequire(path.join(from, 'package.json')).resolve.paths(name) ?? [];
  return (
    places
      .map((one) => path.join(one, name))
      .find((one) => existsSync(path.join(one, 'package.json'))) ?? null
  );
}

/** As a file to be shipped with the game. */
export function creditsText({ files, notices, packages }: Credits): string {
  const parts = ['# Credits', ''];
  if (files.length > 0)
    parts.push(
      '## Pictures, sounds and recordings',
      '',
      ...files.map(
        ({ what, by, licence, address }) =>
          `- ${what}, by ${by === '' ? 'somebody who is not named' : by}. ${licence}. ${address}`,
      ),
      '',
    );
  if (packages.length > 0)
    parts.push(
      '## Made with',
      '',
      ...packages.map(({ name, version, licence }) => `- ${name} ${version}, ${licence}`),
      '',
    );
  for (const { file, text } of notices) parts.push(`## ${file}`, '', text, '');
  return `${parts.join('\n').trimEnd()}\n`;
}
