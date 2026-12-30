/** A project read for what the engine does by now, and the changelog read for what in it is this project's. */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { SIGNS } from './signs.ts';
import type { Sign } from './signs.ts';

export interface OwnFile {
  readonly file: string;
  readonly lines: number;
}
export interface Replaceable extends Omit<Sign, 'says' | 'does' | 'in'> {
  readonly files: readonly OwnFile[];
  readonly lines: number;
}
export interface News {
  readonly version: string;
  readonly kind: string;
  readonly says: string;
  /** What of it the project uses. */
  readonly names: readonly string[];
}
interface Release {
  readonly version: string;
  readonly entries?: readonly {
    readonly kind: string;
    readonly text: string;
    readonly short?: string;
  }[];
}

const CODE = /\.(m?[jt]sx?|cjs|py|sh|c|rs)$/;
/** What is nobody's own: fetched, made, or a test of what is. */
const NOT_OWN =
  /(^|\/)(node_modules|dist|build|coverage|studio|vendor|third_party|\.[^/]+)\/|\.(test|spec|d)\.[mc]?[jt]s$|\.min\.js$|\.config\.[mc]?[jt]s$/;
const IS_TOOL = /(^|\/)(tools?|scripts?|bin|pipeline|dev)\/|\.(py|sh|c|rs)$/;
/** More is a library somebody copied in, or data. */
const MOST_BYTES = 400_000;

/** The project's own files of code, as git has them, or as they lie there. */
export function ownFiles(root: string): string[] {
  let all: string[];
  try {
    all = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 1 << 28,
    }).split('\n');
  } catch {
    const inside = (folder: string): string[] =>
      readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((one) => {
        const at = folder === '' ? one.name : `${folder}/${one.name}`;
        return one.isDirectory() ? (NOT_OWN.test(`${at}/`) ? [] : inside(at)) : [at];
      });
    all = inside('');
  }
  return all.filter(
    (file) => CODE.test(file) && !NOT_OWN.test(file) && sizeOf(path.join(root, file)) < MOST_BYTES,
  );
}
const sizeOf = (file: string): number =>
  statSync(file, { throwIfNoEntry: false })?.size ?? Infinity;

/** What a file says of itself: its first comment, at its top or after what it imports. */
function headOf(text: string): string {
  const begun = text.slice(0, 3000);
  const all = [
    /\/\*\*?([\s\S]*?)\*\//,
    /(?:"""|''')([\s\S]*?)(?:"""|''')/,
    /((?:^[ \t]*(?:\/\/|#(?!!)).*(?:\n|$))+)/m,
  ].flatMap((shape) => shape.exec(begun) ?? []);
  const first =
    all.length === 0
      ? ''
      : all.reduce((best, one) => (begun.indexOf(one) < begun.indexOf(best) ? one : best));
  return first.slice(0, 900);
}

/** What a file is for, by the most of its words, or null where nothing fits well enough. */
function signOf(file: string, text: string, place: 'tools' | 'game'): Sign | null {
  /* A name of several words is words, and it says more than any other: `lan-update.sh`, `footSlide.mjs`. */
  const name = path
    .basename(file)
    .replace(/\.[^.]+$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_.\d]+/g, ' ');
  const head = headOf(text);
  let [best, most]: [Sign | null, number] = [null, 1];
  for (const sign of SIGNS) {
    if (sign.in !== 'both' && sign.in !== place) continue;
    if (sign.does !== undefined && !sign.does.every((words) => words.test(text))) continue;
    const count =
      sign.says === undefined
        ? 3
        : (name.match(sign.says)?.length ?? 0) * 2 + (head.match(sign.says)?.length ?? 0);
    if (count > most) [best, most] = [sign, count];
  }
  return best;
}

/** What of it the engine does, by what it is for, the longest first. */
export function replaceable(
  files: readonly { readonly file: string; readonly text: string }[],
): Replaceable[] {
  const found = new Map<Sign, OwnFile[]>();
  for (const { file, text } of files) {
    const place = IS_TOOL.test(file) ? 'tools' : 'game';
    const sign = signOf(file, text, place);
    if (sign === null) continue;
    found.set(sign, [...(found.get(sign) ?? []), { file, lines: text.split('\n').length }]);
  }
  return [...found]
    .map(([{ task, use, since, compare }, own]) => ({
      task,
      use,
      since,
      compare,
      files: own.sort((a, b) => b.lines - a.lines),
      lines: own.reduce((sum, { lines }) => sum + lines, 0),
    }))
    .sort((a, b) => b.lines - a.lines);
}

const rank = (version: string): number =>
  version.split('.').reduce((sum, part) => sum * 1000 + Number(part), 0);

/** What a project takes from the engine by name: imported, or a word of several parts that is in its code. */
export function namesIn(texts: readonly string[]): Set<string> {
  const names = new Set<string>();
  for (const text of texts) {
    if (!text.includes('@driftengine/')) continue;
    for (const [word] of text.matchAll(/\b[A-Za-z][A-Za-z0-9]{4,}\b/g))
      if (/[a-z][A-Z]|^[A-Z][a-z]+[A-Z]/.test(word)) names.add(word);
    for (const [, list = ''] of text.matchAll(
      /import(?: type)? \{([^}]*)\} from ['"]@driftengine\//g,
    ))
      for (const one of list.split(',')) {
        const name = /[A-Za-z0-9_]+/.exec(one.replace(/^\s*type /, ''))?.[0];
        if (name !== undefined) names.add(name);
      }
  }
  return names;
}

/** Of every release after `since` up to `now`, what names something this project uses. */
export function newsFor(
  changelog: readonly Release[],
  names: ReadonlySet<string>,
  since: string,
  now: string,
): News[] {
  const [from, to] = [rank(since), rank(now)];
  return changelog
    .filter(({ version }) => rank(version) > from && rank(version) <= to)
    .flatMap(({ version, entries = [] }) =>
      entries.flatMap(({ kind, text, short }) => {
        const said = [...text.matchAll(/`([^`]+)`/g)].flatMap(
          ([, code = '']) => code.match(/[A-Za-z][A-Za-z0-9_]+/g) ?? [],
        );
        const ours = [...new Set(said.filter((word) => names.has(word)))];
        return ours.length === 0 ? [] : [{ version, kind, says: short ?? text, names: ours }];
      }),
    );
}

/** Files of a project as `replaceable` reads them. */
export const readAll = (root: string, files: readonly string[]): { file: string; text: string }[] =>
  files.map((file) => ({ file, text: readFileSync(path.join(root, file), 'utf8') }));
