import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * The game this server was started for, and the engine installed in it.
 *
 * Everything here is read from the project and nothing from this package, because the answers have to be
 * about the code the game runs: the API of the version in its `node_modules`, its own photographs taken
 * by that version's instruments, its scripts compiled by the language it pins.
 */
export class Project {
  private readonly require: NodeJS.Require;

  constructor(readonly root: string) {
    this.require = createRequire(path.join(root, 'package.json'));
  }

  /** Where a package is installed, or null where the project has none of that name. */
  packageDir(name: string): string | null {
    /* Walked rather than resolved: a package need not let its manifest be asked for. */
    for (let at = this.root; ; at = path.dirname(at)) {
      const dir = path.join(at, 'node_modules', name);
      if (existsSync(path.join(dir, 'package.json'))) return dir;
      if (path.dirname(at) === at) return null;
    }
  }

  /** The engine packages installed, by name without the scope, each with its version. */
  enginePackages(): { readonly name: string; readonly version: string; readonly dir: string }[] {
    const core = this.packageDir('@driftengine/core');
    if (core === null) return [];
    const scope = path.dirname(core);
    return readdirSync(scope)
      .filter((name) => existsSync(path.join(scope, name, 'package.json')))
      .sort()
      .map((name) => {
        const dir = path.join(scope, name);
        return { name, dir, version: versionIn(dir) };
      });
  }

  /** The installed engine's version. */
  engineVersion(): string | null {
    const core = this.packageDir('@driftengine/core');
    return core === null ? null : versionIn(core);
  }

  /** A module as the project's own code would import it, or an error that says what to install. */
  async load<T>(specifier: string, why: string): Promise<T> {
    let file: string;
    try {
      file = this.require.resolve(specifier);
    } catch {
      const name = specifier
        .split('/')
        .slice(0, specifier.startsWith('@') ? 2 : 1)
        .join('/');
      throw new Error(
        `${why} needs ${name}, which is not installed in ${this.root}: npm install ${name}`,
      );
    }
    return (await import(pathToFileURL(file).href)) as T;
  }

  /** A path the model gave, held inside the project: nothing outside it is read for being asked. */
  inside(relative: string): string {
    const full = path.resolve(this.root, relative);
    const back = path.relative(this.root, full);
    if (back === '..' || back.startsWith(`..${path.sep}`) || path.isAbsolute(back)) {
      throw new Error(`${relative} is outside the project at ${this.root}`);
    }
    if (!existsSync(full)) throw new Error(`there is no ${relative} in ${this.root}`);
    return full;
  }
}

const versionIn = (dir: string): string =>
  (JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')) as { version: string }).version;

/**
 * The project at or above `start` that has the engine installed, or `start` itself where none does, so
 * the tools can say what is missing rather than the server failing to start.
 */
export function findProject(start: string): Project {
  return new Project(rootAbove(start) ?? path.resolve(start));
}

const holdsGame = (at: string): boolean =>
  existsSync(path.join(at, 'package.json')) &&
  existsSync(path.join(at, 'node_modules', '@driftengine', 'core', 'package.json'));

function rootAbove(start: string): string | null {
  for (let at = path.resolve(start); ; at = path.dirname(at)) {
    if (holdsGame(at)) return at;
    if (path.dirname(at) === at) return null;
  }
}

/** How many folders down a game is looked for: `my-game`, and `games/my-game`. */
const DOWN = 2;

/**
 * The root `findProject` would find or, where there is none, that of the game under `start` that was changed last.
 *
 * For a server that was started before the game was: an agent asked for a game in an empty folder makes it in one of
 * its own under that. What was changed last is a folder's own time and its manifest's, so it is the game begun or
 * installed last, and two that are worked on in turn are told apart by being named in each answer.
 */
export function followedRoot(start: string): string {
  const above = rootAbove(start);
  if (above !== null) return above;
  let newest: { readonly at: string; readonly when: number } | null = null;
  const look = (dir: string, down: number): void => {
    let entries: readonly string[] = [];
    try {
      entries = readdirSync(dir, { withFileTypes: true })
        .filter(({ name }) => name !== 'node_modules' && !name.startsWith('.'))
        .filter((entry) => entry.isDirectory())
        .map(({ name }) => path.join(dir, name));
    } catch {
      /* A folder that may not be read holds no game of theirs. */
    }
    for (const at of entries) {
      if (!holdsGame(at)) {
        if (down > 1) look(at, down - 1);
        continue;
      }
      const when = Math.max(statSync(at).mtimeMs, statSync(path.join(at, 'package.json')).mtimeMs);
      if (newest === null || when > newest.when) newest = { at, when };
    }
  };
  look(path.resolve(start), DOWN);
  return (newest as { readonly at: string } | null)?.at ?? path.resolve(start);
}
