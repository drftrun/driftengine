/**
 * A project kept in step with a real folder, so that the editor and somebody's own text editor work on the same files.
 *
 * The newer side wins, file by file: what is here was last read here or written here, so a file that is neither is one
 * somebody else changed. Where a browser cannot open a folder, a ZIP does the same by hand, and the editor's own command
 * (`driftengine-editor <folder>`) serves one to any browser (`served.ts`).
 */
import { fromFiles, shaped, toFiles } from '@driftengine/game';
import type { FileProblem, ProjectData } from '@driftengine/game';

/** The parts of the file system's interface that are not in every browser's types. */
interface PickerWindow {
  showDirectoryPicker?(options: {
    readonly id?: string;
    readonly mode: 'readwrite';
  }): Promise<FileSystemDirectoryHandle>;
}
type Walkable = FileSystemDirectoryHandle & {
  entries(): AsyncIterable<[string, FileSystemHandle]>;
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
};

export const canOpenFolders = (): boolean =>
  typeof (window as unknown as PickerWindow).showDirectoryPicker === 'function';

export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return (
      (await (window as unknown as PickerWindow).showDirectoryPicker?.({
        id: 'driftengine',
        mode: 'readwrite',
      })) ?? null
    );
  } catch {
    return null;
  }
}

export async function mayUse(folder: FileSystemDirectoryHandle, ask: boolean): Promise<boolean> {
  const handle = folder as Walkable;
  if ((await handle.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
  return ask && (await handle.requestPermission({ mode: 'readwrite' })) === 'granted';
}

const OURS =
  /^(game\.json|(scenes|prefabs|timelines|moves|screens|materials|animations)\/[^/]+\.json|scripts\/.+\.drs|shaders\/[^/]+\.glsl|code\/.+|assets\/.+)$/;
const SKIP = new Set(['node_modules', '.git', 'dist', 'src', 'public', '.github', 'store']);

/** Whether a path in a folder is part of a game: not under what a program keeps beside one, nor hidden. */
export const isGameFile = (path: string): boolean =>
  OURS.test(path) &&
  path
    .split('/')
    .slice(0, -1)
    .every((part) => !SKIP.has(part) && !part.startsWith('.'));

/**
 * What the link needs of a folder: the files of a game in it, and writing one and taking one away. A browser's own
 * folder is one (`handleAccess`); a folder the editor's command serves is another (`servedAccess`).
 */
export interface FolderAccess {
  /** What the person calls it. */
  readonly name: string;
  /** Every file of a game in it, by its path from the folder. */
  files(): Promise<Map<string, File>>;
  /** Write one, making the folders on its way, and answer its stamp. */
  put(path: string, content: Blob | string): Promise<string>;
  /** Take one away. One already gone is what was asked. */
  drop(path: string): Promise<void>;
}

/** A folder this browser opened. */
export function handleAccess(folder: FileSystemDirectoryHandle): FolderAccess {
  return {
    name: folder.name,
    files: async () => {
      const files = new Map<string, File>();
      await walk(folder, '', files);
      return files;
    },
    put: (path, content) => write(folder, path, content),
    drop: (path) => drop(folder, path),
  };
}

async function walk(
  folder: FileSystemDirectoryHandle,
  prefix: string,
  out: Map<string, File>,
): Promise<void> {
  for await (const [name, handle] of (folder as Walkable).entries()) {
    if (handle.kind === 'directory') {
      if (!SKIP.has(name) && !name.startsWith('.'))
        await walk(handle as FileSystemDirectoryHandle, `${prefix}${name}/`, out);
    } else if (OURS.test(prefix + name))
      out.set(prefix + name, await (handle as FileSystemFileHandle).getFile());
  }
}

async function write(
  folder: FileSystemDirectoryHandle,
  path: string,
  content: Blob | string,
): Promise<string> {
  const parts = path.split('/');
  let at = folder;
  for (const part of parts.slice(0, -1)) at = await at.getDirectoryHandle(part, { create: true });
  const handle = await at.getFileHandle(parts.at(-1) as string, { create: true });
  const stream = await handle.createWritable();
  await stream.write(content);
  await stream.close();
  return stampOf(await handle.getFile());
}

async function drop(folder: FileSystemDirectoryHandle, path: string): Promise<void> {
  const parts = path.split('/');
  let at = folder;
  try {
    for (const part of parts.slice(0, -1)) at = await at.getDirectoryHandle(part);
    await at.removeEntry(parts.at(-1) as string);
  } catch {
    /* Already gone, which is what was asked. */
  }
}

export interface FolderRead {
  readonly project: ProjectData;
  /** The assets that are new, or not what they were when the folder was last read. */
  readonly assets: Map<string, Blob>;
  /** Files that could not be read. The project has what it had in their place, and they are left as they are. */
  readonly problems: FileProblem[];
  /** The files whose newest side was the folder. */
  readonly taken: ReadonlySet<string>;
}

interface Seen {
  readonly text: string | null;
  /** Size and time, which is enough to know a file was not touched. */
  readonly stamp: string;
}

type Found = Map<string, { readonly file: File; readonly seen: Seen }>;

const sameAs = (one: Seen, other: Seen): boolean =>
  one.text === null ? one.stamp === other.stamp : one.text === other.text;
export const stampOf = (file: File): string => `${file.size} ${file.lastModified}`;
const isText = (path: string): boolean =>
  !path.startsWith('assets/') || path === 'assets/credits.json';

/** The file a part of a project comes from, by how `shaped` names the part. */
function fileOf(why: string): string {
  const part = /^(scenes|prefabs|timelines|moves|screens|materials|animations)\.([^. ]+)/.exec(why);
  return part === null ? 'game.json' : `${part[1]}/${part[2]}.json`;
}

/**
 * **A file that cannot be read is never written and never deleted.** Somebody is in the middle of it, and what they
 * have typed is not in the project for the studio to put back. The project keeps the part it had until the file can be
 * read again.
 *
 * **A file is written when the studio changed that part, and only then.** A scene somebody laid out their own way is
 * the same scene, so opening it does not rewrite it.
 */
export class FolderLink {
  /** What is in the folder, as it was last read or written. */
  private theirs = new Map<string, Seen>();
  /** What the project said at the same moment. */
  private ours = new Map<string, string>();
  private broken = new Set<string>();
  private doubt = '';
  private timer: ReturnType<typeof setInterval> | undefined;
  private busy = false;

  constructor(readonly folder: FolderAccess) {}

  /** The folder as a project. `mine` is what is open here, for what the folder has nothing newer of. */
  async read(mine: ProjectData | null = null): Promise<FolderRead> {
    return this.take(await this.look(), mine);
  }

  private async look(): Promise<Found> {
    const files = await this.folder.files();
    const all = new Map<string, { readonly file: File; readonly seen: Seen }>();
    for (const [path, file] of files)
      all.set(path, {
        file,
        seen: { text: isText(path) ? await file.text() : null, stamp: stampOf(file) },
      });
    return all;
  }

  private async take(found: Found, mine: ProjectData | null): Promise<FolderRead> {
    const standIn = mine === null ? new Map<string, string>() : toFiles(mine);
    const texts = new Map<string, string>();
    const binaries = new Map<string, number>();
    const taken = new Set<string>();
    for (const [path, { file, seen }] of found) {
      const held = this.theirs.get(path);
      const untouched = held !== undefined && mine !== null && sameAs(held, seen);
      if (!untouched) taken.add(path);
      if (seen.text === null) {
        if (!untouched || mine.assets[path] !== undefined) binaries.set(path, file.size);
      } else if (!untouched) texts.set(path, seen.text);
      else if (standIn.has(path)) texts.set(path, standIn.get(path) ?? '');
    }
    /* Made here and not written yet: the folder never had them, so it has not taken them away. At the first look
       nothing is known of that, and the folder is the whole of it. */
    const first = this.theirs.size === 0;
    const mineAlone = (path: string): boolean =>
      !first && !found.has(path) && !this.theirs.has(path);
    for (const [path, text] of standIn) if (mineAlone(path)) texts.set(path, text);
    for (const [path, { size }] of Object.entries(mine?.assets ?? {}))
      if (mineAlone(path)) binaries.set(path, size);
    for (const path of this.theirs.keys()) if (!found.has(path)) taken.add(path);

    const problems: FileProblem[] = [];
    const bad = new Set<string>();
    const instead = (problem: FileProblem): void => {
      problems.push(problem);
      bad.add(problem.path);
      const had = standIn.get(problem.path);
      if (had === undefined) texts.delete(problem.path);
      else texts.set(problem.path, had);
    };
    const parse = (): ReturnType<typeof fromFiles> =>
      fromFiles(
        [...texts.keys(), ...binaries.keys()],
        (path) => texts.get(path),
        (path) => binaries.get(path) ?? 0,
      );
    let read = parse();
    /* Each pass takes one more file out of the way, so this ends. */
    for (let pass = 0; pass <= found.size; pass += 1) {
      const fresh = read.problems.filter((one) => !bad.has(one.path));
      const made = shaped(read.project);
      if (fresh.length > 0) fresh.forEach(instead);
      else if ('why' in made && !bad.has(fileOf(made.why)))
        instead({ path: fileOf(made.why), message: `is not right: ${made.why}` });
      else break;
      read = parse();
    }
    const assets = new Map<string, Blob>();
    for (const path of binaries.keys()) {
      const file = taken.has(path) ? found.get(path)?.file : undefined;
      /* Copied: a file from the folder cannot be read any more once it changes there. */
      if (file !== undefined)
        assets.set(path, new Blob([await file.arrayBuffer()], { type: file.type }));
    }
    this.theirs = new Map([...found].map(([path, { seen }]) => [path, seen]));
    this.broken = bad;
    this.settle(read.project, taken);
    return { project: read.project, assets, problems, taken };
  }

  /** These files are the same in the folder and in this project from here on. */
  settle(project: ProjectData, taken: ReadonlySet<string>): void {
    const files = toFiles(project);
    for (const path of taken) {
      const text = files.get(path) ?? (project.assets[path] === undefined ? undefined : '');
      if (text === undefined) this.ours.delete(path);
      else this.ours.set(path, text);
    }
  }

  /** Somebody said that what is here goes over what is there, whatever it is. */
  overwrite(): void {
    this.broken.clear();
  }

  /** Whether the folder has a game in it already. */
  async hasGame(): Promise<boolean> {
    return (await this.folder.files()).has('game.json');
  }

  /**
   * Write what changed here, and take away what is no longer here. Answers the files that were left alone because
   * what is in them cannot be read.
   */
  async write(
    project: ProjectData,
    assets: ReadonlyMap<string, Blob>,
    replaced: ReadonlySet<string> = new Set(),
  ): Promise<string[]> {
    this.busy = true;
    const left: string[] = [];
    try {
      const files = toFiles(project);
      for (const [path, text] of files) {
        if (this.ours.get(path) === text) continue;
        if (this.broken.has(path)) {
          left.push(path);
          continue;
        }
        this.theirs.set(path, { text, stamp: await this.folder.put(path, text) });
        this.ours.set(path, text);
      }
      for (const [path, blob] of assets) {
        if (this.ours.has(path) && !replaced.has(path)) continue;
        this.theirs.set(path, { text: null, stamp: await this.folder.put(path, blob) });
        this.ours.set(path, '');
      }
      for (const path of [...this.ours.keys()]) {
        if (files.has(path) || assets.has(path) || this.broken.has(path)) continue;
        await this.folder.drop(path);
        this.theirs.delete(path);
        this.ours.delete(path);
      }
    } finally {
      this.busy = false;
    }
    return left;
  }

  /** Look every second for what somebody else changed, and say the whole folder when they did. */
  watch(
    mine: () => ProjectData,
    changed: (read: FolderRead) => Promise<void>,
    failed: (message: string) => void,
  ): void {
    this.timer = setInterval(() => {
      if (this.busy || document.visibilityState === 'hidden') return;
      this.busy = true;
      this.check(mine, changed)
        .catch((error: unknown) => {
          this.stop();
          failed(error instanceof Error ? error.message : String(error));
        })
        .finally(() => (this.busy = false));
    }, 1000);
  }

  /** One look at the folder. */
  async check(
    mine: () => ProjectData,
    changed: (read: FolderRead) => Promise<void>,
  ): Promise<void> {
    if (!(await this.differs())) return;
    const found = await this.look();
    /* A file is empty for a moment while its editor writes it. Believe what cannot be read the second time. */
    const broken = [...found]
      .filter(([path, { seen }]) => path.endsWith('.json') && !isJson(seen.text ?? ''))
      .map(([path, { seen }]) => `${path} ${seen.stamp}`)
      .join();
    if (broken !== '' && broken !== this.doubt) {
      this.doubt = broken;
      return;
    }
    await changed(await this.take(found, mine()));
  }

  private async differs(): Promise<boolean> {
    const files = await this.folder.files();
    for (const [path, file] of files) {
      const held = this.theirs.get(path);
      const stamp = stampOf(file);
      if (held === undefined) return true;
      if (held.stamp === stamp) continue;
      if (held.text === null || (await file.text()) !== held.text) return true;
      this.theirs.set(path, { text: held.text, stamp });
    }
    return files.size !== this.theirs.size;
  }

  stop(): void {
    clearInterval(this.timer);
  }
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}
