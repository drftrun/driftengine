/**
 * The folder of a project that is a program of its own: read as it is, where it is, and written a file at a time.
 *
 * Nothing of it is copied into the browser. Its tree is names, a file is read when somebody opens it, and what is beside the
 * project and not of it (its packages, its builds, its history) is left out of the tree and never touched.
 */
type Walkable = FileSystemDirectoryHandle & {
  entries(): AsyncIterable<[string, FileSystemHandle]>;
};

const ASIDE = new Set(['node_modules', 'dist', 'out', 'build', 'coverage', 'target']);
/** A file of words, by its ending. */
export const WORDS =
  /\.([cm]?[jt]sx?|json5?|drs|wgsl|glsl|vert|frag|css|html?|md|txt|ya?ml|toml|svg|sh|csv|xml|gitignore|npmrc)$|(^|\/)(LICENSE|NOTICE|Dockerfile)$/i;
/** More than this of a file is not opened as words: a page can hold it, and nobody can read it. */
export const MOST_WORDS = 4 * 1024 * 1024;

export class Files {
  /** Every file there is, by its path from the root, in order. */
  private found = new Map<string, FileSystemFileHandle>();

  constructor(readonly root: FileSystemDirectoryHandle) {}

  get paths(): Iterable<string> {
    return this.found.keys();
  }

  has(path: string): boolean {
    return this.found.has(path);
  }

  /** Look at the whole tree again. Answers whether a file came or went. */
  async scan(): Promise<boolean> {
    const now = new Map<string, FileSystemFileHandle>();
    const walk = async (folder: FileSystemDirectoryHandle, prefix: string): Promise<void> => {
      for await (const [name, handle] of (folder as Walkable).entries()) {
        if (handle.kind === 'file') now.set(prefix + name, handle as FileSystemFileHandle);
        else if (!name.startsWith('.') && !ASIDE.has(name))
          await walk(handle as FileSystemDirectoryHandle, `${prefix}${name}/`);
      }
    };
    await walk(this.root, '');
    const sorted = new Map([...now].sort(([a], [b]) => (a < b ? -1 : 1)));
    const same =
      sorted.size === this.found.size && [...sorted.keys()].every((path) => this.found.has(path));
    this.found = sorted;
    return !same;
  }

  async file(path: string): Promise<File | null> {
    return (
      (await this.found
        .get(path)
        ?.getFile()
        .catch(() => null)) ?? null
    );
  }

  async text(path: string): Promise<string | null> {
    const file = await this.file(path);
    return file === null || file.size > MOST_WORDS ? null : file.text();
  }

  private async folder(path: string, create: boolean): Promise<FileSystemDirectoryHandle> {
    let at = this.root;
    for (const part of path.split('/').slice(0, -1))
      at = await at.getDirectoryHandle(part, { create });
    return at;
  }

  /** Write a file whole, making the folders it is in. */
  async write(path: string, content: string | Blob): Promise<File> {
    if (path.startsWith('/') || path.split('/').some((part) => part === '..' || part === ''))
      throw new Error(`${path} is not a place in this folder.`);
    const handle = await (
      await this.folder(path, true)
    ).getFileHandle(path.slice(path.lastIndexOf('/') + 1), { create: true });
    const stream = await handle.createWritable();
    await stream.write(content);
    await stream.close();
    this.found.set(path, handle);
    return handle.getFile();
  }

  async remove(path: string): Promise<void> {
    await (await this.folder(path, false)).removeEntry(path.slice(path.lastIndexOf('/') + 1));
    this.found.delete(path);
  }

  /** A file anywhere, packages among them, which the tree does not show. */
  async outside(path: string): Promise<string | null> {
    try {
      const handle = await (
        await this.folder(path, false)
      ).getFileHandle(path.slice(path.lastIndexOf('/') + 1));
      return await (await handle.getFile()).text();
    } catch {
      return null;
    }
  }

  /** The declarations of the packages a project asks for, for the compiler. The engine's are ours and left out. */
  async declarations(names: readonly string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    let letters = 0;
    for (const name of names) {
      if (name.startsWith('@driftengine/') || name === 'typescript') continue;
      const manifest = await this.outside(`node_modules/${name}/package.json`);
      if (manifest === null) continue;
      out[`/node_modules/${name}/package.json`] = manifest;
      const at = await this.folder(`node_modules/${name}/x`, false);
      const walk = async (folder: FileSystemDirectoryHandle, prefix: string): Promise<void> => {
        for await (const [child, handle] of (folder as Walkable).entries()) {
          /* Enough for what a game is made with. Past it names are only not known, and nothing fails. */
          if (letters > 24e6) return;
          if (handle.kind === 'directory') {
            if (child !== 'node_modules')
              await walk(handle as FileSystemDirectoryHandle, `${prefix}${child}/`);
          } else if (/\.d\.[cm]?ts$/.test(child)) {
            const text = await (await (handle as FileSystemFileHandle).getFile()).text();
            letters += text.length;
            out[`/node_modules/${name}/${prefix}${child}`] = text;
          }
        }
      };
      await walk(at, '');
    }
    return out;
  }
}

/** What a folder says it is: a program on this engine, by what it has installed, or null for anything else. */
export async function programIn(root: FileSystemDirectoryHandle): Promise<{
  readonly name: string;
  readonly engine: string;
  readonly packages: readonly string[];
} | null> {
  try {
    const file = await (await root.getFileHandle('package.json')).getFile();
    const read = JSON.parse(await file.text()) as {
      name?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const all = { ...read.devDependencies, ...read.dependencies };
    const engine = all['@driftengine/core'] ?? all['@driftengine/game'];
    return engine === undefined
      ? null
      : { name: read.name ?? root.name, engine, packages: Object.keys(all) };
  } catch {
    return null;
  }
}
