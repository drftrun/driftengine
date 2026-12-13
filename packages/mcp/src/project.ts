import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
  for (let at = path.resolve(start); ; at = path.dirname(at)) {
    if (
      existsSync(path.join(at, 'package.json')) &&
      existsSync(path.join(at, 'node_modules', '@driftengine', 'core', 'package.json'))
    ) {
      return new Project(at);
    }
    if (path.dirname(at) === at) return new Project(path.resolve(start));
  }
}
