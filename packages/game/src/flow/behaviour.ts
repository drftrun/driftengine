/**
 * What an object does, kept in its own file: a door that opens, a lamp that flickers, a lift.
 *
 * **As the words it is written in, and never as something that runs by itself.** A `.drft` with a script in it is a model with a text beside it, whoever opens it can read that text, and nothing of it runs until
 * whoever makes the game has let it in. From then on it is a script of that game like any other: seen, changed, drawn as nodes, and held by the compiler to what a game's script may reach. What it gives up is an
 * object that is mended in one place for every game it is in.
 */
import type { Edit } from '../edit/edits.ts';
import type { ComponentData, EntityData, ProjectData } from '../project/types.ts';
import { resolveScript } from '../runtime/compile.ts';

/** The name of the block it is kept under in a `.drft`. */
export const BEHAVIOUR = 'behaviour';

/** What an object does, as the scripts it is written in and what they are set to. */
export interface Behaviour {
  /** The scripts, by the path they had in the game they are from: `scripts/door.drs`. */
  readonly scripts: Readonly<Record<string, string>>;
  /** The components of theirs the object has, with what they are set to. */
  readonly wears: Readonly<Record<string, ComponentData>>;
}

const isWords = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
/** As much as a script is ever long, and no file takes a game's memory by saying more. */
const MOST = 400_000;

/** An object's behaviour as the text its file keeps. */
export const behaviourText = ({ scripts, wears }: Behaviour): string =>
  JSON.stringify({ scripts, wears });

/** Out of the text of a file's block. Null where it is none, whatever it is instead: it comes from outside. */
export function behaviourFrom(text: unknown): Behaviour | null {
  if (typeof text !== 'string' || text.length > MOST) return null;
  let read: unknown;
  try {
    read = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isWords(read) || !isWords(read['scripts'])) return null;
  const scripts: Record<string, string> = {};
  for (const [path, source] of Object.entries(read['scripts'])) {
    if (!/^scripts\/[\w-]+(\/[\w-]+)*\.drs$/.test(path) || typeof source !== 'string') return null;
    scripts[path] = source;
  }
  if (Object.keys(scripts).length === 0) return null;
  const wears: Record<string, ComponentData> = {};
  for (const [name, data] of Object.entries(isWords(read['wears']) ? read['wears'] : {}))
    if (/^[A-Z]\w*$/.test(name) && isWords(data)) wears[name] = data as ComponentData;
  return { scripts, wears };
}

interface Declared {
  readonly name: string;
  readonly path: string;
}
const importsOf = (source: string): readonly string[] =>
  [...source.matchAll(/\bfrom\s+"(\.[^"]*)"/g)].map((one) => one[1] as string);

/** What a thing of a game does by its scripts, to be kept in its file. Null where no script of the game is on it. `declared` is `CompiledScripts.components`. */
export function behaviourOf(
  project: ProjectData,
  thing: EntityData,
  declared: readonly Declared[],
): Behaviour | null {
  const wears: Record<string, ComponentData> = {};
  const scripts: Record<string, string> = {};
  const take = (path: string): void => {
    const source = project.scripts[path];
    if (source === undefined || scripts[path] !== undefined) return;
    scripts[path] = source;
    for (const one of importsOf(source)) {
      const other = resolveScript(one, path);
      if (other !== null) take(other);
    }
  };
  for (const [name, data] of Object.entries(thing.components ?? {})) {
    const from = declared.find((one) => one.name === name);
    if (from === undefined) continue;
    wears[name] = data;
    take(from.path);
  }
  return Object.keys(scripts).length === 0 ? null : { scripts, wears };
}

/** Why something was not let in. */
export class NotLetIn extends Error {}

/**
 * The changes that let a file's scripts into a game, and put on a thing what they are for. A script the game has already, word for word, is that one; another of the same name is kept, and the file's goes in a folder
 * of its own. `name` is what that is called: the model's.
 */
export function lettingIn(
  project: ProjectData,
  place: readonly string[],
  id: string,
  name: string,
  behaviour: Behaviour,
  declared: readonly Declared[],
): readonly Edit[] {
  const own = Object.entries(behaviour.scripts);
  const isTaken = own.some(
    ([path, source]) => project.scripts[path] !== undefined && project.scripts[path] !== source,
  );
  const folder = (() => {
    const base =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'object';
    for (let k = 1; ; k += 1) {
      const one = `scripts/${base}${k === 1 ? '' : `-${k}`}/`;
      if (
        !Object.keys(project.scripts).some(
          (path) =>
            path.startsWith(one) &&
            !own.some(
              ([was, source]) =>
                path === was.replace('scripts/', one) && project.scripts[path] === source,
            ),
        )
      )
        return one;
    }
  })();
  const at = (path: string): string => (isTaken ? path.replace('scripts/', folder) : path);
  const components = own.flatMap(([path, source]) =>
    [...source.matchAll(/^\s*component\s+(\w+)(\s+from\s+host)?/gm)].flatMap((one) =>
      one[2] === undefined ? [{ name: one[1] as string, path: at(path), source }] : [],
    ),
  );
  for (const one of components) {
    const other = declared.find(({ name: known }) => known === one.name);
    if (other !== undefined && project.scripts[other.path] !== one.source)
      throw new NotLetIn(
        `${other.path} has a component called ${one.name} already, and a game can have only one of that name. Give yours another name, and let this one in then.`,
      );
  }
  const known = new Map(
    components.map((one) => [one.name, declared.find(({ name: has }) => has === one.name)?.path]),
  );
  const edits: Edit[] = [];
  for (const [path, source] of own) {
    /* Here already, under whatever path: the same script twice would declare everything twice. */
    if (components.some((one) => one.source === source && known.get(one.name) !== undefined))
      continue;
    if (project.scripts[at(path)] !== source)
      edits.push({ set: ['scripts', at(path)], to: source });
  }
  for (const [component, data] of Object.entries(behaviour.wears))
    edits.push({ set: [...place, 'entities', id, 'components', component], to: data });
  return edits;
}
