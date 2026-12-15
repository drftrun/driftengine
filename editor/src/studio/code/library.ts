/**
 * A library from outside, put in a game as files of its own.
 *
 * Whatever is on npm is fetched once, with everything it needs in it, and kept under `code/lib/`. From then on the game has
 * it: no page it runs on has to ask anybody for it, a version that is taken down somewhere takes nothing from it, and what is
 * played is what was tried. What it is called is how it is imported, here and in a project that is downloaded.
 *
 * `code/lib/libraries.json` says what each is and under what terms, and its licence is kept beside it, for the credits.
 */

/** What is known of one: where it came from, and under what terms. */
export interface Library {
  readonly version: string;
  readonly license: string;
  /** Who made it, or where it lives. */
  readonly from: string;
}

/** The folder they are in, and the file that lists them. */
export const LIB = 'code/lib/';
export const LIST = `${LIB}libraries.json`;

/** Everything one brings: files for the project, and what to write about it. */
export interface Fetched {
  readonly name: string;
  readonly library: Library;
  readonly files: Readonly<Record<string, string>>;
}

/** A text from an address: where it was found in the end, and where the kinds of what is in it are said, if they are. */
export interface Got {
  readonly url: string;
  readonly text: string;
  readonly types?: string | null;
}
export type Get = (url: string) => Promise<Got>;

const HOST = 'https://esm.sh';
/** More than this is not a library of a game: it is somebody's whole site. */
const MOST = 6_000_000;
/** The kinds of a library are a help while writing. Where they are more than this, what can be seen of the code has to do. */
const MOST_TYPES = { files: 60, letters: 1_500_000 } as const;
const PART =
  /^((?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*)(?:@([^/]+))?((?:\/[\w.-]+)*)$/;

export interface Asked {
  readonly name: string;
  readonly version: string;
  /** A part of it by its own path, as in `three/addons/controls/OrbitControls.js`, or nothing. */
  readonly part: string;
}

/** `three@0.170.0/addons/…` in its parts, or why it is none. */
export function asked(said: string): Asked | string {
  const clean = said.trim().replace(/^npm (i|install|add) /, '');
  const [, name, version = 'latest', part = ''] = PART.exec(clean) ?? [];
  if (name === undefined) return `${said} is not the name of a package on npm.`;
  if (name.startsWith('@driftengine/')) return `${name} is part of the engine: import it as it is.`;
  if (!/^[\w.-]+$/.test(version)) return `${version} is not a version: write one whole, as 1.2.3.`;
  return { name, version, part: part.slice(1) };
}

/** Where what is imported as `name` is kept. */
export const homeOf = (name: string): string => `${LIB}${name}/index.js`;

/** Every address a module asks for, with the words around it, so that each can be written anew. */
const ASKS = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"'\n]+)\2/g;

/** A module and all it asks of the same host, written under `folder` with their addresses made into files beside it. */
async function bringAll(
  first: string,
  folder: string,
  ending: string,
  get: Get,
  most: { readonly files: number; readonly letters: number },
): Promise<{ readonly files: Record<string, string>; readonly types: string | null }> {
  const files: Record<string, string> = {};
  const homes = new Map<string, string>();
  let letters = 0;
  let types: string | null = null;
  const bring = async (url: string): Promise<string> => {
    const known = homes.get(url);
    if (known !== undefined) return known;
    const path = `${folder}/${homes.size === 0 ? 'index' : `part-${homes.size}`}${ending}`;
    homes.set(url, path);
    const got = await get(url);
    if (homes.size === 1) types = got.types ?? null;
    letters += got.text.length;
    if (letters > most.letters || homes.size > most.files)
      throw new Error('It is larger than a game can carry.');
    const inner = new Map<string, string>();
    for (const one of new Set([...got.text.matchAll(ASKS)].map((found) => found[3] as string))) {
      /* A bare name is another library, which the game has by that name. */
      if (!/^(https?:|\.{0,2}\/)/.test(one)) continue;
      const there = new URL(one, got.url);
      if (there.origin !== HOST) throw new Error(`It asks ${there.host} for a part of itself.`);
      const home = await bring(there.href);
      inner.set(one, `./${home.slice(folder.length + 1).replace(/\.d\.ts$/, '')}`);
    }
    files[path] = got.text
      .replace(ASKS, (whole, before: string, quote: string, to: string) => {
        const home = inner.get(to);
        return home === undefined ? whole : `${before}${quote}${home}${quote}`;
      })
      .replace(/\n?\/\/# sourceMappingURL=.*$/m, '');
    return path;
  };
  await bring(first);
  return { files, types };
}

/**
 * Bring one, and all it needs. What the game has already is not brought again with it: two of the same library in one game do
 * not know each other.
 */
export async function fetchLibrary(
  said: string,
  has: Readonly<Record<string, Library>>,
  get: Get,
): Promise<Fetched> {
  const wanted = asked(said);
  if (typeof wanted === 'string') throw new Error(wanted);
  const { name, part } = wanted;
  const whole = has[name];
  /* A part goes with the whole that is there, of whatever age. */
  const version = part !== '' && whole !== undefined ? whole.version : wanted.version;
  const about = JSON.parse(
    (await get(`https://registry.npmjs.org/${name.replace('/', '%2f')}/${version}`)).text,
  ) as {
    version: string;
    license?: string | { type?: string };
    homepage?: string;
    repository?: string | { url?: string };
  };
  const at = `${name}@${about.version}`;
  const called = part === '' ? name : `${name}/${part}`;
  const folder = `${LIB}${called}`;
  const others = Object.keys(has).filter((one) => one !== called && asked(one) !== one);
  const apart = [...new Set(others.map((one) => (asked(one) as Asked).name))].filter(
    (one) => part !== '' || one !== name,
  );
  const how = `bundle&target=es2022${apart.length > 0 ? `&external=${apart.join(',')}` : ''}`;
  const { files, types } = await bringAll(
    `${HOST}/${at}${part === '' ? '' : `/${part}`}?${how}`,
    folder,
    '.js',
    get,
    { files: 200, letters: MOST },
  ).catch((error: unknown) => {
    throw new Error(
      `${called} cannot be had. ${error instanceof Error ? error.message : String(error)}`,
    );
  });
  if (types !== null)
    try {
      Object.assign(files, (await bringAll(types, folder, '.d.ts', get, MOST_TYPES)).files);
    } catch {
      /* Then what is completed is what can be read off the code. */
    }
  if (part === '' || whole === undefined)
    for (const file of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'license'])
      try {
        files[`${folder}/LICENSE.txt`] = (await get(`${HOST}/${at}/${file}?raw`)).text;
        break;
      } catch {
        /* Called something else, or not there. */
      }
  const license = typeof about.license === 'string' ? about.license : (about.license?.type ?? '');
  const repository =
    typeof about.repository === 'string' ? about.repository : (about.repository?.url ?? '');
  return {
    name: called,
    library: {
      version: about.version,
      license: license === '' ? 'not said' : license,
      from: (about.homepage ?? repository).replace(/^git\+/, '').replace(/\.git$/, ''),
    },
    files,
  };
}

/** Those a project has, out of the file that lists them. A list somebody broke is an empty one. */
export function librariesIn(
  code: Readonly<Record<string, string>>,
): Readonly<Record<string, Library>> {
  try {
    const read = JSON.parse(code[LIST] ?? '{}') as unknown;
    return typeof read === 'object' && read !== null && !Array.isArray(read)
      ? (read as Record<string, Library>)
      : {};
  } catch {
    return {};
  }
}

/**
 * For those that come with no kinds of their own, a word that says they are there and no more. What could be read off their
 * code is not what they are: it was made small by a machine, and calling them as their manual says would be called wrong.
 */
export const declaredIn = (code: Readonly<Record<string, string>>): string =>
  Object.keys(librariesIn(code))
    .filter((name) => code[`${LIB}${name}/index.d.ts`] === undefined)
    .map((name) => `declare module ${JSON.stringify(name)};\n`)
    .join('');

/** Every file that is one library's and no other's, where a part of a package lives in the folder of the whole. */
export function filesOf(code: Readonly<Record<string, string>>, name: string): readonly string[] {
  const inner = Object.keys(librariesIn(code)).filter((one) => one.startsWith(`${name}/`));
  return Object.keys(code).filter(
    (path) =>
      path.startsWith(`${LIB}${name}/`) && !inner.some((one) => path.startsWith(`${LIB}${one}/`)),
  );
}

const said = (all: Readonly<Record<string, Library>>): string =>
  `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`;

type Edit =
  | { readonly set: readonly ['code', string]; readonly to: string }
  | { readonly remove: readonly ['code', string] };

/** What changes in a project that is given one, over an older one of it where there is one. */
export function withLibrary(
  code: Readonly<Record<string, string>>,
  { name, library, files }: Fetched,
): Edit[] {
  return [
    ...filesOf(code, name)
      .filter((path) => files[path] === undefined)
      .map((path) => ({ remove: ['code', path] as const })),
    ...Object.entries(files).map(([path, to]) => ({ set: ['code', path] as const, to })),
    { set: ['code', LIST], to: said({ ...librariesIn(code), [name]: library }) },
  ];
}

export function withoutLibrary(code: Readonly<Record<string, string>>, name: string): Edit[] {
  const { [name]: _, ...rest } = librariesIn(code);
  return [
    ...filesOf(code, name).map((path) => ({ remove: ['code', path] as const })),
    Object.keys(rest).length === 0
      ? { remove: ['code', LIST] }
      : { set: ['code', LIST], to: said(rest) },
  ];
}

/** From the network, with what went wrong in words. */
export const getText: Get = async (url) => {
  const answer = await fetch(url);
  if (!answer.ok)
    throw new Error(
      answer.status === 404
        ? 'There is nothing by that name.'
        : `${new URL(url).host} said ${answer.status}.`,
    );
  return {
    url: answer.url === '' ? url : answer.url,
    text: await answer.text(),
    types: answer.headers.get('x-typescript-types'),
  };
};
